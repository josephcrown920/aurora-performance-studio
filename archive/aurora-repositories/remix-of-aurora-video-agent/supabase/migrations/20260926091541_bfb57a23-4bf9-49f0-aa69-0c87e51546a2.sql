-- Aurora studio cloud sync schema
create table public.studio_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null default 'Untitled project',
  state jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);

create table public.creations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  client_id bigint not null,
  prompt text not null,
  model text not null,
  kind text not null check (kind in ('image','video')),
  aspect text not null default '1:1',
  status text not null default 'pending' check (status in ('pending','done','error')),
  url text,
  error text,
  created_at timestamptz not null default now(),
  unique (user_id, client_id)
);

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role text not null check (role in ('u','a')),
  text text not null,
  created_at timestamptz not null default now()
);

create table public.prompt_packs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  prompt text not null,
  kind text not null default 'image' check (kind in ('image','video')),
  created_at timestamptz not null default now()
);

create table public.storyboards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null default 'Untitled storyboard',
  concept text not null,
  reference_urls jsonb not null default '[]'::jsonb,
  shots jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table public.director_drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  input text not null,
  output text not null,
  model text not null,
  action text not null default 'treat' check (action in ('treat','film')),
  created_at timestamptz not null default now()
);

-- Grants (same migration, public schema needs explicit grants)
grant select, insert, update, delete on public.studio_projects to authenticated;
grant all on public.studio_projects to service_role;
grant select, insert, update, delete on public.creations to authenticated;
grant all on public.creations to service_role;
grant select, insert, delete on public.chat_messages to authenticated;
grant all on public.chat_messages to service_role;
grant select, insert, update, delete on public.prompt_packs to authenticated;
grant all on public.prompt_packs to service_role;
grant select, insert, update, delete on public.storyboards to authenticated;
grant all on public.storyboards to service_role;
grant select, insert, delete on public.director_drafts to authenticated;
grant all on public.director_drafts to service_role;

-- Row level security: every table scoped to its owner
alter table public.studio_projects enable row level security;
alter table public.creations enable row level security;
alter table public.chat_messages enable row level security;
alter table public.prompt_packs enable row level security;
alter table public.storyboards enable row level security;
alter table public.director_drafts enable row level security;

create policy "owner_full_access_projects" on public.studio_projects
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "owner_full_access_creations" on public.creations
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "owner_full_access_chat" on public.chat_messages
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "owner_full_access_packs" on public.prompt_packs
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "owner_full_access_storyboards" on public.storyboards
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "owner_full_access_drafts" on public.director_drafts
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Keep updated_at fresh on studio_projects
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger touch_studio_projects
  before update on public.studio_projects
  for each row execute function public.touch_updated_at();

create index creations_user_created on public.creations (user_id, created_at desc);
create index chat_messages_user_created on public.chat_messages (user_id, created_at);
create index prompt_packs_user_created on public.prompt_packs (user_id, created_at desc);
create index storyboards_user_created on public.storyboards (user_id, created_at desc);
create index director_drafts_user_created on public.director_drafts (user_id, created_at desc);
