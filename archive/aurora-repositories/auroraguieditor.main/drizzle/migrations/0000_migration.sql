create table public.profiles (id uuid primary key references auth.users(id) on delete cascade, display_name text, created_at timestamptz not null default now());
grant select, insert, update on public.profiles to authenticated; grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "own profile read" on public.profiles for select to authenticated using (auth.uid() = id);
create policy "own profile insert" on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "own profile update" on public.profiles for update to authenticated using (auth.uid() = id);
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin insert into public.profiles (id, display_name) values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.email)) on conflict do nothing; return new; end; $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table public.gallery_items (id uuid primary key default gen_random_uuid(), user_id uuid not null, kind text not null, name text not null, prompt text, storage_path text not null, created_at timestamptz not null default now());
create table public.studio_sessions (id uuid primary key default gen_random_uuid(), user_id uuid not null, name text not null default 'Untitled', state jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now());
create table public.editor_generations (id uuid primary key default gen_random_uuid(), owner_id uuid not null, kind text not null, mime_type text not null, storage_path text not null, model text not null default '', name text not null default '', prompt text not null default '', metadata jsonb not null default '{}'::jsonb, created_at timestamptz not null default now());
grant select, insert, update, delete on public.gallery_items, public.studio_sessions, public.editor_generations to authenticated;
grant all on public.gallery_items, public.studio_sessions, public.editor_generations to service_role;
alter table public.gallery_items enable row level security;
alter table public.studio_sessions enable row level security;
alter table public.editor_generations enable row level security;
create policy "own gallery" on public.gallery_items for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own sessions" on public.studio_sessions for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own generations" on public.editor_generations for all to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create policy "own files read" on storage.objects for select to authenticated using (bucket_id = 'generations' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own files write" on storage.objects for insert to authenticated with check (bucket_id = 'generations' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own files delete" on storage.objects for delete to authenticated using (bucket_id = 'generations' and (storage.foldername(name))[1] = auth.uid()::text);