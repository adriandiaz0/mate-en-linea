create index if not exists exercises_topic_id_created_at_idx
  on public.exercises (topic_id, created_at);

create index if not exists exercises_published_topic_difficulty_idx
  on public.exercises (topic_id, difficulty)
  where published;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'course-assets',
  'course-assets',
  true,
  5242880,
  array['image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;
