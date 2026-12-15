create or replace function private.promote_user_to_teacher(p_email text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'administrator'
  ) then
    raise exception 'Only administrators can promote accounts.'
      using errcode = '42501';
  end if;

  update public.profiles as profile
  set role = 'teacher'
  from auth.users as user_account
  where user_account.id = profile.id
    and profile.role = 'student'
    and lower(user_account.email) = lower(trim(p_email));

  if not found then
    raise exception 'No student account was found for that email.'
      using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.promote_user_to_teacher(p_email text)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.promote_user_to_teacher(p_email);
$$;

revoke all on function private.promote_user_to_teacher(text) from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.promote_user_to_teacher(text) to authenticated;
revoke all on function public.promote_user_to_teacher(text) from public, anon;
grant execute on function public.promote_user_to_teacher(text) to authenticated;
