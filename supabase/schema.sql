-- Study Circle schema for Supabase (run in SQL editor)

-- Ensure functions used below are available
create extension if not exists pgcrypto;

-- Profiles (mirror of auth.users, plus extra fields)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  name text,
  university text,
  department text,
  semester text,
  year int,
  avatar_url text,
  created_at timestamp with time zone default now()
);

-- Groups
create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  course_name text not null,
  course_code text not null,
  description text not null,
  topics text,
  is_public boolean not null default true,
  max_capacity int not null check (max_capacity between 3 and 10),
  preferred_location text,
  schedule_pref text,
  created_at timestamp with time zone default now()
);

-- Memberships
create table if not exists public.group_memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  group_id uuid not null references public.groups(id) on delete cascade,
  role text not null check (role in ('creator','member')),
  status text not null default 'active' check (status in ('active','removed')),
  joined_at timestamp with time zone default now(),
  unique (user_id, group_id)
);

-- Join requests
create table if not exists public.join_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  group_id uuid not null references public.groups(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamp with time zone default now(),
  acted_at timestamp with time zone
);

-- Sessions
create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  title text not null,
  agenda text,
  location text,
  start_time timestamp with time zone not null,
  end_time timestamp with time zone not null,
  created_by uuid not null references auth.users(id) on delete cascade,
  status text not null default 'scheduled' check (status in ('scheduled','canceled'))
);

-- RSVP
create table if not exists public.rsvps (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null check (status in ('attending','maybe','cannot')),
  updated_at timestamp with time zone default now(),
  unique (session_id, user_id)
);

-- Helper view for counts
create or replace view public.groups_with_counts as
select g.*, (
  select count(*) from public.group_memberships gm
  where gm.group_id = g.id and gm.status = 'active'
) as members_count
from public.groups g;

-- Suggested RLS policies (simple dev-friendly)
alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_memberships enable row level security;
alter table public.join_requests enable row level security;
alter table public.sessions enable row level security;
alter table public.rsvps enable row level security;

-- profiles: users can read all and upsert own
drop policy if exists "profiles_read_all" on public.profiles;
create policy "profiles_read_all" on public.profiles for select using (true);
drop policy if exists "profiles_upsert_own" on public.profiles;
create policy "profiles_upsert_own" on public.profiles for insert with check (auth.uid() = id);
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id);

-- groups
drop policy if exists "groups_read_all" on public.groups;
create policy "groups_read_all" on public.groups for select using (true);
drop policy if exists "groups_insert_auth" on public.groups;
create policy "groups_insert_auth" on public.groups for insert with check (auth.uid() = creator_id);
drop policy if exists "groups_update_creator" on public.groups;
create policy "groups_update_creator" on public.groups for update using (auth.uid() = creator_id);
drop policy if exists "groups_delete_creator" on public.groups;
create policy "groups_delete_creator" on public.groups for delete using (auth.uid() = creator_id);

-- memberships: members can see; users can insert themselves; creator can manage
drop policy if exists "gm_select_member" on public.group_memberships;
-- Avoid recursion: allow read by anyone for simplicity in competition context
create policy "gm_select_any" on public.group_memberships for select using (true);
drop policy if exists "gm_insert_self" on public.group_memberships;
create policy "gm_insert_self" on public.group_memberships for insert with check (user_id = auth.uid());
drop policy if exists "gm_delete_self_or_creator" on public.group_memberships;
create policy "gm_delete_self_or_creator" on public.group_memberships for delete using (
  user_id = auth.uid() or exists(select 1 from public.groups g where g.id = group_memberships.group_id and g.creator_id = auth.uid())
);

-- join requests
drop policy if exists "jr_read_member_or_creator" on public.join_requests;
create policy "jr_read_member_or_creator" on public.join_requests for select using (
  exists(select 1 from public.groups g where g.id = join_requests.group_id and (g.creator_id = auth.uid()))
);
drop policy if exists "jr_insert_self" on public.join_requests;
create policy "jr_insert_self" on public.join_requests for insert with check (user_id = auth.uid());
drop policy if exists "jr_update_creator" on public.join_requests;
create policy "jr_update_creator" on public.join_requests for update using (
  exists(select 1 from public.groups g where g.id = join_requests.group_id and g.creator_id = auth.uid())
);

-- sessions
drop policy if exists "sessions_read_member" on public.sessions;
create policy "sessions_read_member" on public.sessions for select using (
  exists(select 1 from public.group_memberships gm where gm.group_id = sessions.group_id and gm.user_id = auth.uid() and gm.status = 'active')
);
drop policy if exists "sessions_insert_member" on public.sessions;
create policy "sessions_insert_member" on public.sessions for insert with check (
  exists(select 1 from public.group_memberships gm where gm.group_id = sessions.group_id and gm.user_id = auth.uid() and gm.status = 'active')
);
drop policy if exists "sessions_modify_creator_or_member" on public.sessions;
create policy "sessions_modify_creator_or_member" on public.sessions for update using (
  exists(select 1 from public.group_memberships gm where gm.group_id = sessions.group_id and gm.user_id = auth.uid() and gm.status = 'active')
);

-- rsvps
drop policy if exists "rsvps_member" on public.rsvps;
create policy "rsvps_member" on public.rsvps for select using (
  exists(select 1 from public.sessions s join public.group_memberships gm on gm.group_id = s.group_id where s.id = rsvps.session_id and gm.user_id = auth.uid() and gm.status = 'active')
);
drop policy if exists "rsvps_upsert_member" on public.rsvps;
create policy "rsvps_upsert_member" on public.rsvps for insert with check (
  exists(select 1 from public.sessions s join public.group_memberships gm on gm.group_id = s.group_id where s.id = rsvps.session_id and gm.user_id = auth.uid() and gm.status = 'active')
);
drop policy if exists "rsvps_update_member" on public.rsvps;
create policy "rsvps_update_member" on public.rsvps for update using (
  user_id = auth.uid()
);

-- Resources table for file/link sharing
create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  uploaded_by uuid not null references auth.users(id) on delete cascade,
  filename text,
  url text,
  mime_type text,
  uploaded_at timestamp with time zone default now()
);
alter table public.resources enable row level security;
drop policy if exists "resources_member_select" on public.resources;
create policy "resources_member_select" on public.resources for select using (
  exists(select 1 from public.group_memberships gm where gm.group_id = resources.group_id and gm.user_id = auth.uid() and gm.status = 'active')
);
drop policy if exists "resources_member_insert" on public.resources;
create policy "resources_member_insert" on public.resources for insert with check (
  exists(select 1 from public.group_memberships gm where gm.group_id = resources.group_id and gm.user_id = auth.uid() and gm.status = 'active')
);
drop policy if exists "resources_owner_delete" on public.resources;
create policy "resources_owner_delete" on public.resources for delete using (
  uploaded_by = auth.uid() or exists(select 1 from public.groups g where g.id = resources.group_id and g.creator_id = auth.uid())
);

-- Storage bucket for resources
insert into storage.buckets (id, name, public) values ('resources','resources', true)
on conflict (id) do nothing;
drop policy if exists "resources_public_read" on storage.objects;
create policy "resources_public_read" on storage.objects for select using (bucket_id = 'resources');
drop policy if exists "resources_member_upload" on storage.objects;
create policy "resources_member_upload" on storage.objects for insert with check (bucket_id = 'resources' and auth.role() = 'authenticated');

-- Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null,
  data jsonb,
  is_read boolean default false,
  created_at timestamp with time zone default now()
);
alter table public.notifications enable row level security;
drop policy if exists "notif_read_own" on public.notifications;
create policy "notif_read_own" on public.notifications for select using (user_id = auth.uid());
drop policy if exists "notif_insert_system_or_self" on public.notifications;
create policy "notif_insert_system_or_self" on public.notifications for insert with check (user_id = auth.uid());
drop policy if exists "notif_update_own" on public.notifications;
create policy "notif_update_own" on public.notifications for update using (user_id = auth.uid());
-- Storage: create avatars bucket (public) and policies
insert into storage.buckets (id, name, public) values ('avatars','avatars', true)
on conflict (id) do nothing;

-- Enable simple policies for avatars bucket
drop policy if exists "avatars_public_read" on storage.objects;
create policy "avatars_public_read" on storage.objects for select using (
  bucket_id = 'avatars'
);

drop policy if exists "avatars_authenticated_upload" on storage.objects;
create policy "avatars_authenticated_upload" on storage.objects for insert with check (
  bucket_id = 'avatars' and auth.role() = 'authenticated'
);

drop policy if exists "avatars_update_own" on storage.objects;
create policy "avatars_update_own" on storage.objects for update using (
  bucket_id = 'avatars' and owner = auth.uid()
);

drop policy if exists "avatars_delete_own" on storage.objects;
create policy "avatars_delete_own" on storage.objects for delete using (
  bucket_id = 'avatars' and owner = auth.uid()
);


