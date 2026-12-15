-- Mate platform: PostgreSQL schema, authorization helpers, and RLS policies.
create schema if not exists private;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text not null,
  last_name text,
  phone text,
  role text not null default 'student' check (role in ('student', 'teacher', 'administrator')),
  created_at timestamptz not null default now()
);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  published boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.topics (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete restrict,
  name text not null,
  slug text not null unique,
  description text
);

create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics(id) on delete restrict,
  title text not null,
  statement_latex text not null,
  explanation_latex text not null,
  difficulty smallint not null check (difficulty between 1 and 5),
  answer_latex text,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.exercise_steps (
  id uuid primary key default gen_random_uuid(),
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  position integer not null check (position > 0),
  content_latex text not null,
  unique (exercise_id, position)
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  due_at timestamptz,
  published boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.task_exercises (
  task_id uuid not null references public.tasks(id) on delete cascade,
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  position integer not null default 1 check (position > 0),
  primary key (task_id, exercise_id),
  unique (task_id, position)
);

create table public.task_assignments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  assigned_by uuid references public.profiles(id) on delete set null,
  assigned_at timestamptz not null default now(),
  due_at timestamptz,
  notes text,
  unique (task_id, student_id)
);

create table public.task_submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null unique references public.task_assignments(id) on delete cascade,
  status text not null default 'draft' check (status in ('draft', 'under_review', 'reviewed')),
  content_latex text,
  student_notes text,
  requested_review_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.task_revisions (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.task_submissions(id) on delete cascade,
  teacher_id uuid not null references public.profiles(id) on delete restrict,
  correction_latex text not null,
  teacher_feedback text,
  score numeric(5, 2) check (score is null or score between 0 and 100),
  created_at timestamptz not null default now()
);

create index topics_course_id_idx on public.topics(course_id);
create index exercise_steps_exercise_position_idx on public.exercise_steps(exercise_id, position);
create index task_exercises_exercise_id_idx on public.task_exercises(exercise_id);
create index task_assignments_student_id_idx on public.task_assignments(student_id);
create index task_revisions_submission_created_at_idx on public.task_revisions(submission_id, created_at);

create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, first_name, last_name)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'first_name'), ''), nullif(split_part(coalesce(new.email, ''), '@', 1), ''), 'Student'),
    nullif(trim(new.raw_user_meta_data ->> 'last_name'), '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function private.handle_new_user();

create or replace function private.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end;
$$;

create trigger set_exercises_updated_at before update on public.exercises
for each row execute function private.set_updated_at();
create trigger set_task_submissions_updated_at before update on public.task_submissions
for each row execute function private.set_updated_at();

create or replace function private.is_staff()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role in ('teacher', 'administrator'));
$$;

create or replace function private.owns_course(p_course_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.courses where id = p_course_id and created_by = (select auth.uid()));
$$;

create or replace function private.owns_task(p_task_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.tasks where id = p_task_id and created_by = (select auth.uid()));
$$;

revoke all on function private.handle_new_user() from public;
revoke all on function private.is_staff() from public;
revoke all on function private.owns_course(uuid) from public;
revoke all on function private.owns_task(uuid) from public;

create or replace function public.get_exercise_steps(p_exercise_id uuid)
returns table(id uuid, exercise_id uuid, "position" integer, content_latex text)
language sql stable security invoker set search_path = '' as $$
  select es.id, es.exercise_id, es.position, es.content_latex
  from public.exercise_steps es where es.exercise_id = p_exercise_id order by es.position;
$$;

alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.topics enable row level security;
alter table public.exercises enable row level security;
alter table public.exercise_steps enable row level security;
alter table public.tasks enable row level security;
alter table public.task_exercises enable row level security;
alter table public.task_assignments enable row level security;
alter table public.task_submissions enable row level security;
alter table public.task_revisions enable row level security;

create policy "profiles select" on public.profiles for select to authenticated using (id = (select auth.uid()) or private.is_staff());
create policy "profiles update own" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "courses read" on public.courses for select using (published or created_by = (select auth.uid()) or private.is_staff());
create policy "courses create" on public.courses for insert to authenticated with check (private.is_staff() and created_by = (select auth.uid()));
create policy "courses update" on public.courses for update to authenticated using (created_by = (select auth.uid()) or private.is_staff()) with check (created_by = (select auth.uid()) or private.is_staff());
create policy "courses delete" on public.courses for delete to authenticated using (created_by = (select auth.uid()) or private.is_staff());

create policy "topics read" on public.topics for select using (exists (select 1 from public.courses c where c.id = course_id and (c.published or c.created_by = (select auth.uid()) or private.is_staff())));
create policy "topics write" on public.topics for all to authenticated using (private.owns_course(course_id) or private.is_staff()) with check (private.owns_course(course_id) or private.is_staff());

create policy "exercises read" on public.exercises for select using (published or exists (select 1 from public.topics t join public.courses c on c.id = t.course_id where t.id = topic_id and (c.created_by = (select auth.uid()) or private.is_staff())));
create policy "exercises write" on public.exercises for all to authenticated using (exists (select 1 from public.topics t where t.id = topic_id and (private.owns_course(t.course_id) or private.is_staff()))) with check (exists (select 1 from public.topics t where t.id = topic_id and (private.owns_course(t.course_id) or private.is_staff())));

create policy "steps read" on public.exercise_steps for select using (exists (select 1 from public.exercises e where e.id = exercise_id));
create policy "steps write" on public.exercise_steps for all to authenticated using (exists (select 1 from public.exercises e join public.topics t on t.id = e.topic_id where e.id = exercise_id and (private.owns_course(t.course_id) or private.is_staff()))) with check (exists (select 1 from public.exercises e join public.topics t on t.id = e.topic_id where e.id = exercise_id and (private.owns_course(t.course_id) or private.is_staff())));

create policy "tasks read" on public.tasks for select using (published or created_by = (select auth.uid()) or private.is_staff() or exists (select 1 from public.task_assignments a where a.task_id = id and a.student_id = (select auth.uid())));
create policy "tasks create" on public.tasks for insert to authenticated with check (private.is_staff() and created_by = (select auth.uid()));
create policy "tasks write" on public.tasks for update to authenticated using (created_by = (select auth.uid()) or private.is_staff()) with check (created_by = (select auth.uid()) or private.is_staff());
create policy "tasks delete" on public.tasks for delete to authenticated using (created_by = (select auth.uid()) or private.is_staff());

create policy "task exercises read" on public.task_exercises for select using (exists (select 1 from public.tasks t where t.id = task_id));
create policy "task exercises write" on public.task_exercises for all to authenticated using (private.owns_task(task_id) or private.is_staff()) with check (private.owns_task(task_id) or private.is_staff());

create policy "assignments read" on public.task_assignments for select to authenticated using (student_id = (select auth.uid()) or private.owns_task(task_id) or private.is_staff());
create policy "assignments create" on public.task_assignments for insert to authenticated with check ((private.owns_task(task_id) or private.is_staff()) and assigned_by = (select auth.uid()));
create policy "assignments delete" on public.task_assignments for delete to authenticated using (private.owns_task(task_id) or private.is_staff());

create policy "submissions read" on public.task_submissions for select to authenticated using (exists (select 1 from public.task_assignments a where a.id = assignment_id and (a.student_id = (select auth.uid()) or private.owns_task(a.task_id) or private.is_staff())));
create policy "submissions create" on public.task_submissions for insert to authenticated with check (exists (select 1 from public.task_assignments a where a.id = assignment_id and a.student_id = (select auth.uid())));
create policy "submissions update" on public.task_submissions for update to authenticated using (exists (select 1 from public.task_assignments a where a.id = assignment_id and (a.student_id = (select auth.uid()) or private.owns_task(a.task_id) or private.is_staff()))) with check (exists (select 1 from public.task_assignments a where a.id = assignment_id and (a.student_id = (select auth.uid()) or private.owns_task(a.task_id) or private.is_staff())));

create policy "revisions read" on public.task_revisions for select to authenticated using (exists (select 1 from public.task_submissions s join public.task_assignments a on a.id = s.assignment_id where s.id = submission_id and (a.student_id = (select auth.uid()) or private.owns_task(a.task_id) or private.is_staff())));
create policy "revisions create" on public.task_revisions for insert to authenticated with check (teacher_id = (select auth.uid()) and exists (select 1 from public.task_submissions s join public.task_assignments a on a.id = s.assignment_id where s.id = submission_id and (private.owns_task(a.task_id) or private.is_staff())));

revoke update(role) on public.profiles from authenticated;
