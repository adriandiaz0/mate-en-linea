-- Teachers may contribute new exercises to any course, while course ownership
-- remains required for changing or deleting existing exercises.
drop policy if exists "exercises write by course owner" on public.exercises;

create policy "exercises create by teacher" on public.exercises
  for insert to authenticated
  with check ((select private.is_teacher()));

create policy "exercises update by course owner" on public.exercises
  for update to authenticated
  using (
    (select private.is_teacher())
    and exists (
      select 1
      from public.topics topic
      where topic.id = exercises.topic_id
        and private.owns_course(topic.course_id)
    )
  )
  with check (
    (select private.is_teacher())
    and exists (
      select 1
      from public.topics topic
      where topic.id = exercises.topic_id
        and private.owns_course(topic.course_id)
    )
  );

create policy "exercises delete by course owner" on public.exercises
  for delete to authenticated
  using (
    (select private.is_teacher())
    and exists (
      select 1
      from public.topics topic
      where topic.id = exercises.topic_id
        and private.owns_course(topic.course_id)
    )
  );
