-- Keep privileged aggregation outside the public API schema.
create or replace function private.get_administration_metrics()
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

revoke all on function private.get_administration_metrics() from public;
grant execute on function private.get_administration_metrics() to authenticated;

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
language sql
stable
security invoker
set search_path = ''
as $$
  select * from private.get_administration_metrics();
$$;

revoke all on function public.get_administration_metrics() from public, anon;
grant execute on function public.get_administration_metrics() to authenticated;
