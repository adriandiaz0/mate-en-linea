create extension if not exists unaccent with schema extensions;

create or replace function private.slugify(p_value text)
returns text
language sql
immutable
set search_path = pg_catalog, extensions
as $$
  select trim(both '-' from regexp_replace(lower(extensions.unaccent(coalesce(p_value, ''))), '[^a-z0-9]+', '-', 'g'));
$$;

create or replace function private.assign_content_slug()
returns trigger
language plpgsql
set search_path = pg_catalog, private
as $$
declare
  base_slug text;
  candidate_slug text;
  suffix integer := 2;
  slug_exists boolean;
begin
  if tg_op = 'UPDATE' and new.name is not distinct from old.name then
    return new;
  end if;

  base_slug := private.slugify(new.name);
  if base_slug = '' then
    base_slug := 'item';
  end if;

  candidate_slug := base_slug;
  loop
    execute format('select exists (select 1 from public.%I where slug = $1 and id <> $2)', tg_table_name)
      into slug_exists using candidate_slug, new.id;
    exit when not slug_exists;
    candidate_slug := base_slug || '-' || suffix;
    suffix := suffix + 1;
  end loop;

  new.slug := candidate_slug;
  return new;
end;
$$;

create trigger courses_assign_slug
before insert or update of name on public.courses
for each row execute function private.assign_content_slug();

create trigger topics_assign_slug
before insert or update of name on public.topics
for each row execute function private.assign_content_slug();
