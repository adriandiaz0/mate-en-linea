-- Enforce submission state transitions at the database boundary.
create or replace function private.enforce_task_submission_transition()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  is_student boolean;
  is_task_owner boolean;
begin
  if new.assignment_id is distinct from old.assignment_id then
    raise exception 'A submission cannot be moved to a different assignment.'
      using errcode = '42501';
  end if;

  select exists (
    select 1
    from public.task_assignments a
    where a.id = old.assignment_id
      and a.student_id = (select auth.uid())
  ) into is_student;

  select exists (
    select 1
    from public.task_assignments a
    where a.id = old.assignment_id
      and private.is_teacher()
      and private.owns_task(a.task_id)
  ) into is_task_owner;

  if is_student then
    if old.status <> 'draft' then
      raise exception 'Students cannot modify a submission after it has been sent for review.'
        using errcode = '42501';
    end if;

    if new.status not in ('draft', 'under_review') then
      raise exception 'Students can only save a draft or request review.'
        using errcode = '42501';
    end if;

    if new.status = 'under_review' and new.requested_review_at is null then
      raise exception 'A review request must include its request time.'
        using errcode = '23514';
    end if;

    return new;
  end if;

  if is_task_owner then
    if old.status not in ('draft', 'under_review') or new.status <> 'reviewed' then
      raise exception 'Teachers can only mark a draft or pending submission as reviewed.'
        using errcode = '42501';
    end if;

    if new.content_latex is distinct from old.content_latex
      or new.student_notes is distinct from old.student_notes
      or new.requested_review_at is distinct from old.requested_review_at then
      raise exception 'Teachers cannot alter student submission content.'
        using errcode = '42501';
    end if;

    if not exists (
      select 1
      from public.task_revisions r
      where r.submission_id = old.id
        and r.teacher_id = (select auth.uid())
    ) then
      raise exception 'A teacher revision is required before marking a submission as reviewed.'
        using errcode = '23514';
    end if;

    return new;
  end if;

  raise exception 'Only the assigned student or the owning teacher can update a submission.'
    using errcode = '42501';
end;
$$;

revoke all on function private.enforce_task_submission_transition() from public;

drop trigger if exists enforce_task_submission_transition on public.task_submissions;
create trigger enforce_task_submission_transition
before update on public.task_submissions
for each row execute function private.enforce_task_submission_transition();

drop policy if exists "submissions create by student" on public.task_submissions;
drop policy if exists "submissions update by student or task owner" on public.task_submissions;

create policy "submissions create draft by student" on public.task_submissions
  for insert to authenticated
  with check (
    status = 'draft'
    and exists (
      select 1
      from public.task_assignments a
      where a.id = assignment_id
        and a.student_id = (select auth.uid())
    )
  );

create policy "submissions update draft by student" on public.task_submissions
  for update to authenticated
  using (
    status = 'draft'
    and exists (
      select 1
      from public.task_assignments a
      where a.id = assignment_id
        and a.student_id = (select auth.uid())
    )
  )
  with check (
    status in ('draft', 'under_review')
    and exists (
      select 1
      from public.task_assignments a
      where a.id = assignment_id
        and a.student_id = (select auth.uid())
    )
  );

create policy "submissions mark reviewed by task owner" on public.task_submissions
  for update to authenticated
  using (
    exists (
      select 1
      from public.task_assignments a
      where a.id = assignment_id
        and private.is_teacher()
        and private.owns_task(a.task_id)
    )
  )
  with check (
    status = 'reviewed'
    and exists (
      select 1
      from public.task_assignments a
      where a.id = assignment_id
        and private.is_teacher()
        and private.owns_task(a.task_id)
    )
  );
