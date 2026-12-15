-- Restrict teachers to resources they own. Administrators can audit tasks only.

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'administrator'
  );
$$;

create or replace function private.is_teacher()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'teacher'
  );
$$;

revoke all on function private.is_admin() from public;
revoke all on function private.is_teacher() from public;
grant execute on function private.is_admin() to authenticated;
grant execute on function private.is_teacher() to authenticated;

create or replace function public.get_administration_metrics()
returns table (
  registered_students integer,
  registered_teachers integer,
  published_courses integer,
  topics integer,
  published_exercises integer,
  assigned_tasks integer,
  saved_submissions integer,
  pending_reviews integer,
  published_revisions integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Only administrators can access administrative metrics.'
      using errcode = '42501';
  end if;

  return query
  select
    (select count(*)::integer from public.profiles where role = 'student'),
    (select count(*)::integer from public.profiles where role = 'teacher'),
    (select count(*)::integer from public.courses where published),
    (select count(*)::integer from public.topics),
    (select count(*)::integer from public.exercises where published),
    (select count(*)::integer from public.task_assignments),
    (select count(*)::integer from public.task_submissions),
    (select count(*)::integer from public.task_submissions where status = 'under_review'),
    (select count(*)::integer from public.task_revisions);
end;
$$;

revoke all on function public.get_administration_metrics() from public, anon;
grant execute on function public.get_administration_metrics() to authenticated;

drop policy if exists "profiles select" on public.profiles;
create policy "profiles select own" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

drop policy if exists "courses read" on public.courses;
drop policy if exists "courses create" on public.courses;
drop policy if exists "courses update" on public.courses;
drop policy if exists "courses delete" on public.courses;
create policy "courses public read" on public.courses
  for select to anon, authenticated using (published);
create policy "courses owner read" on public.courses
  for select to authenticated
  using (private.is_teacher() and created_by = (select auth.uid()));
create policy "courses create by teacher" on public.courses
  for insert to authenticated
  with check (private.is_teacher() and created_by = (select auth.uid()));
create policy "courses update by owner" on public.courses
  for update to authenticated
  using (private.is_teacher() and created_by = (select auth.uid()))
  with check (private.is_teacher() and created_by = (select auth.uid()));
create policy "courses delete by owner" on public.courses
  for delete to authenticated
  using (private.is_teacher() and created_by = (select auth.uid()));

drop policy if exists "topics read" on public.topics;
drop policy if exists "topics write" on public.topics;
create policy "topics public read" on public.topics
  for select to anon, authenticated
  using (exists (select 1 from public.courses c where c.id = course_id and c.published));
create policy "topics owner read" on public.topics
  for select to authenticated
  using (private.is_teacher() and private.owns_course(course_id));
create policy "topics write by course owner" on public.topics
  for all to authenticated
  using (private.is_teacher() and private.owns_course(course_id))
  with check (private.is_teacher() and private.owns_course(course_id));

drop policy if exists "exercises read" on public.exercises;
drop policy if exists "exercises write" on public.exercises;
create policy "exercises public read" on public.exercises
  for select to anon, authenticated using (published);
create policy "exercises owner read" on public.exercises
  for select to authenticated
  using (
    private.is_teacher()
    and exists (
      select 1 from public.topics t
      where t.id = topic_id and private.owns_course(t.course_id)
    )
  );
create policy "exercises write by course owner" on public.exercises
  for all to authenticated
  using (
    private.is_teacher()
    and exists (
      select 1 from public.topics t
      where t.id = topic_id and private.owns_course(t.course_id)
    )
  )
  with check (
    private.is_teacher()
    and exists (
      select 1 from public.topics t
      where t.id = topic_id and private.owns_course(t.course_id)
    )
  );

drop policy if exists "steps read" on public.exercise_steps;
drop policy if exists "steps write" on public.exercise_steps;
create policy "steps read" on public.exercise_steps
  for select to anon, authenticated
  using (exists (select 1 from public.exercises e where e.id = exercise_id));
create policy "steps write by course owner" on public.exercise_steps
  for all to authenticated
  using (
    private.is_teacher()
    and exists (
      select 1
      from public.exercises e
      join public.topics t on t.id = e.topic_id
      where e.id = exercise_id and private.owns_course(t.course_id)
    )
  )
  with check (
    private.is_teacher()
    and exists (
      select 1
      from public.exercises e
      join public.topics t on t.id = e.topic_id
      where e.id = exercise_id and private.owns_course(t.course_id)
    )
  );

drop policy if exists "tasks read" on public.tasks;
drop policy if exists "tasks create" on public.tasks;
drop policy if exists "tasks write" on public.tasks;
drop policy if exists "tasks delete" on public.tasks;
create policy "tasks public read" on public.tasks
  for select to anon, authenticated using (published);
create policy "tasks owner read" on public.tasks
  for select to authenticated
  using (private.is_teacher() and created_by = (select auth.uid()));
create policy "tasks administrator read" on public.tasks
  for select to authenticated using (private.is_admin());
create policy "tasks assigned student read" on public.tasks
  for select to authenticated
  using (
    exists (
      select 1 from public.task_assignments a
      where a.task_id = public.tasks.id
        and a.student_id = (select auth.uid())
    )
  );
create policy "tasks create by teacher" on public.tasks
  for insert to authenticated
  with check (private.is_teacher() and created_by = (select auth.uid()));
create policy "tasks update by owner" on public.tasks
  for update to authenticated
  using (private.is_teacher() and created_by = (select auth.uid()))
  with check (private.is_teacher() and created_by = (select auth.uid()));
create policy "tasks delete by owner" on public.tasks
  for delete to authenticated
  using (private.is_teacher() and created_by = (select auth.uid()));

drop policy if exists "task exercises read" on public.task_exercises;
drop policy if exists "task exercises write" on public.task_exercises;
create policy "task exercises read" on public.task_exercises
  for select to anon, authenticated
  using (exists (select 1 from public.tasks t where t.id = task_id));
create policy "task exercises write by owner" on public.task_exercises
  for all to authenticated
  using (private.is_teacher() and private.owns_task(task_id))
  with check (private.is_teacher() and private.owns_task(task_id));

drop policy if exists "assignments read" on public.task_assignments;
drop policy if exists "assignments create" on public.task_assignments;
drop policy if exists "assignments delete" on public.task_assignments;
create policy "assignments student read" on public.task_assignments
  for select to authenticated using (student_id = (select auth.uid()));
create policy "assignments task owner read" on public.task_assignments
  for select to authenticated
  using (private.is_teacher() and private.owns_task(task_id));
create policy "assignments create by task owner" on public.task_assignments
  for insert to authenticated
  with check (
    private.is_teacher()
    and private.owns_task(task_id)
    and assigned_by = (select auth.uid())
  );
create policy "assignments delete by task owner" on public.task_assignments
  for delete to authenticated
  using (private.is_teacher() and private.owns_task(task_id));

drop policy if exists "submissions read" on public.task_submissions;
drop policy if exists "submissions create" on public.task_submissions;
drop policy if exists "submissions update" on public.task_submissions;
create policy "submissions student read" on public.task_submissions
  for select to authenticated
  using (exists (select 1 from public.task_assignments a where a.id = assignment_id and a.student_id = (select auth.uid())));
create policy "submissions task owner read" on public.task_submissions
  for select to authenticated
  using (exists (select 1 from public.task_assignments a where a.id = assignment_id and private.is_teacher() and private.owns_task(a.task_id)));
create policy "submissions create by student" on public.task_submissions
  for insert to authenticated
  with check (exists (select 1 from public.task_assignments a where a.id = assignment_id and a.student_id = (select auth.uid())));
create policy "submissions update by student or task owner" on public.task_submissions
  for update to authenticated
  using (
    exists (
      select 1 from public.task_assignments a
      where a.id = assignment_id
        and (a.student_id = (select auth.uid()) or (private.is_teacher() and private.owns_task(a.task_id)))
    )
  )
  with check (
    exists (
      select 1 from public.task_assignments a
      where a.id = assignment_id
        and (a.student_id = (select auth.uid()) or (private.is_teacher() and private.owns_task(a.task_id)))
    )
  );

drop policy if exists "revisions read" on public.task_revisions;
drop policy if exists "revisions create" on public.task_revisions;
create policy "revisions student read" on public.task_revisions
  for select to authenticated
  using (
    exists (
      select 1
      from public.task_submissions s
      join public.task_assignments a on a.id = s.assignment_id
      where s.id = submission_id and a.student_id = (select auth.uid())
    )
  );
create policy "revisions task owner read" on public.task_revisions
  for select to authenticated
  using (
    exists (
      select 1
      from public.task_submissions s
      join public.task_assignments a on a.id = s.assignment_id
      where s.id = submission_id and private.is_teacher() and private.owns_task(a.task_id)
    )
  );
create policy "revisions create by task owner" on public.task_revisions
  for insert to authenticated
  with check (
    teacher_id = (select auth.uid())
    and private.is_teacher()
    and exists (
      select 1
      from public.task_submissions s
      join public.task_assignments a on a.id = s.assignment_id
      where s.id = submission_id and private.owns_task(a.task_id)
    )
  );
