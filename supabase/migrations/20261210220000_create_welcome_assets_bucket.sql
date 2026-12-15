insert into storage.buckets (id, name, public)
values ('welcome-assets', 'welcome-assets', true)
on conflict (id) do update set public = true;
