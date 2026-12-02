-- Run only for the dedicated personal blog posts table.
-- Replace YOUR_USER_UID in both places with your actual Auth user UID.
-- Preserves existing posts, but replaces ALL policies on public.posts.
begin;
create table if not exists public.posts (
  id bigint generated always as identity primary key,
  title text not null,
  content text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.posts enable row level security;
revoke all on public.posts from public, anon, authenticated;
grant select, insert, update, delete on public.posts to authenticated;
do $$
declare p record;
begin
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = 'posts' loop
    execute format('drop policy %I on public.posts', p.policyname);
  end loop;
end $$;
create policy "Only owner can access posts" on public.posts
for all to authenticated
using (auth.uid() = 'YOUR_USER_UID'::uuid)
with check (auth.uid() = 'YOUR_USER_UID'::uuid);
create or replace function public.update_post_date() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  new.created_at = old.created_at;
  return new;
end;
$$;
drop trigger if exists posts_updated on public.posts;
create trigger posts_updated before update on public.posts
for each row execute function public.update_post_date();
commit;
