-- RLS policies call these non-exposed helper functions during authorization.
grant usage on schema private to anon, authenticated;
grant execute on function private.is_staff() to anon, authenticated;
grant execute on function private.owns_course(uuid) to authenticated;
grant execute on function private.owns_task(uuid) to authenticated;
