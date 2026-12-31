-- Restrict public reads to content that has been explicitly published.
-- Teachers retain access to their own drafts through the existing owner policies.

drop policy if exists "steps read" on public.exercise_steps;

create policy "steps public read published exercises"
on public.exercise_steps
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.exercises e
    where e.id = exercise_id
      and e.published
  )
);

drop policy if exists "task exercises read" on public.task_exercises;

create policy "task exercises public read published tasks"
on public.task_exercises
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.tasks t
    where t.id = task_id
      and t.published
  )
);
