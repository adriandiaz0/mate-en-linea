-- Publish a teacher-owned task and assign it to students atomically.
create or replace function private.get_assignable_students()
returns table (id uuid, first_name text, last_name text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_teacher() then
    raise exception 'Only teachers can list students for task assignments.'
      using errcode = '42501';
  end if;

  return query
  select profile.id, profile.first_name, profile.last_name
  from public.profiles profile
  where profile.role = 'student'
  order by profile.first_name, profile.last_name nulls last;
end;
$$;

create or replace function private.publish_task(
  p_task_id uuid,
  p_student_ids uuid[],
  p_due_at timestamptz
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_teacher() or not private.owns_task(p_task_id) then
    raise exception 'Only the owning teacher can publish this task.'
      using errcode = '42501';
  end if;

  if coalesce(cardinality(p_student_ids), 0) = 0 then
    raise exception 'Select at least one student before publishing the task.'
      using errcode = '23514';
  end if;

  if exists (
    select 1
    from unnest(p_student_ids) as requested_student(id)
    where not exists (
      select 1
      from public.profiles profile
      where profile.id = requested_student.id
        and profile.role = 'student'
    )
  ) then
    raise exception 'Every assigned account must belong to a student.'
      using errcode = '23514';
  end if;

  update public.tasks
  set due_at = p_due_at,
      published = true
  where id = p_task_id
    and created_by = (select auth.uid())
    and not published;

  if not found then
    raise exception 'The task is already published or no longer belongs to this teacher.'
      using errcode = 'P0002';
  end if;

  insert into public.task_assignments (task_id, student_id, assigned_by, due_at)
  select p_task_id, student_id, (select auth.uid()), p_due_at
  from (select distinct unnest(p_student_ids) as student_id) as selected_students
  on conflict (task_id, student_id) do nothing;
end;
$$;

revoke all on function private.get_assignable_students() from public;
revoke all on function private.publish_task(uuid, uuid[], timestamptz) from public;
grant execute on function private.get_assignable_students() to authenticated;
grant execute on function private.publish_task(uuid, uuid[], timestamptz) to authenticated;

create or replace function public.get_assignable_students()
returns table (id uuid, first_name text, last_name text)
language sql
stable
security invoker
set search_path = ''
as $$
  select * from private.get_assignable_students();
$$;

create or replace function public.publish_task(
  p_task_id uuid,
  p_student_ids uuid[],
  p_due_at timestamptz
)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.publish_task(p_task_id, p_student_ids, p_due_at);
$$;

revoke all on function public.get_assignable_students() from public, anon;
revoke all on function public.publish_task(uuid, uuid[], timestamptz) from public, anon;
grant execute on function public.get_assignable_students() to authenticated;
grant execute on function public.publish_task(uuid, uuid[], timestamptz) to authenticated;
