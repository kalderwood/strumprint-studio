-- Strumprint Studio · Supabase schema
-- Run this once in your Supabase project: Dashboard -> SQL Editor -> New query -> paste -> Run.
-- It creates the tables, the storage bucket for shared loops, and Row Level Security rules so every player
-- can only read and change their own data (plus songs they were invited to).
-- Public domain (Unlicense). See docs/supabase-setup.md for the full walkthrough.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- players (one row per account)
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text check (char_length(display_name) <= 60),
  instrument text,
  -- the training choice is asked right after the first sign-in; null = not answered yet
  training_opt_in boolean not null default false,
  training_answered_at timestamptz,
  -- the player's persona from the studio: preferences, taught notes, corrections, chords, patches, loop settings
  data jsonb not null default '{}'::jsonb,
  data_updated_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "read own profile"   on public.profiles for select using (auth.uid() = id);
create policy "create own profile" on public.profiles for insert with check (auth.uid() = id);
create policy "update own profile" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- ---------------------------------------------------------------- shared training data (only from players who said yes)
create table if not exists public.training_samples (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null check (kind in ('fix','position','taught','chord','camera')),
  instrument text,
  payload jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.training_samples enable row level security;
create policy "read own samples" on public.training_samples for select using (auth.uid() = user_id);
create policy "delete own samples" on public.training_samples for delete using (auth.uid() = user_id);
create policy "share samples only after saying yes" on public.training_samples for insert with check (
  auth.uid() = user_id and exists (select 1 from public.profiles p where p.id = auth.uid() and p.training_opt_in));

-- the public library everyone builds on: samples without any account id, readable by anyone (CC0)
create or replace view public.library_samples with (security_invoker = false) as
  select id, kind, instrument, payload, created_at from public.training_samples;
grant select on public.library_samples to anon, authenticated;

-- ---------------------------------------------------------------- songs built together (save and send)
create table if not exists public.songs (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null default 'Untitled song' check (char_length(title) <= 80),
  tempo real not null default 90,
  beats_per_bar int not null default 4,
  loop_mode text not null default 'line',
  invite_code text not null unique default encode(gen_random_bytes(6), 'hex'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.song_members (
  song_id uuid references public.songs on delete cascade,
  user_id uuid references auth.users on delete cascade,
  display_name text,
  joined_at timestamptz not null default now(),
  primary key (song_id, user_id)
);
create table if not exists public.song_loops (
  id bigint generated always as identity primary key,
  song_id uuid not null references public.songs on delete cascade,
  slot int not null check (slot between 0 and 6),
  player uuid not null default auth.uid() references auth.users on delete cascade,
  player_name text,
  path text not null,
  created_at timestamptz not null default now()
);
alter table public.songs enable row level security;
alter table public.song_members enable row level security;
alter table public.song_loops enable row level security;

create or replace function public.is_song_member(s uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.song_members m where m.song_id = s and m.user_id = auth.uid())
      or exists (select 1 from public.songs x where x.id = s and x.owner = auth.uid());
$$;

create policy "members read songs" on public.songs for select using (public.is_song_member(id));
create policy "owners create songs" on public.songs for insert with check (owner = auth.uid());
create policy "members update songs" on public.songs for update using (public.is_song_member(id));
create policy "owners delete songs" on public.songs for delete using (owner = auth.uid());
create policy "members read members" on public.song_members for select using (public.is_song_member(song_id));
create policy "add yourself" on public.song_members for insert with check (user_id = auth.uid() and public.is_song_member(song_id));
create policy "leave a song" on public.song_members for delete using (user_id = auth.uid());
create policy "members read loops" on public.song_loops for select using (public.is_song_member(song_id));
create policy "members add loops" on public.song_loops for insert with check (player = auth.uid() and public.is_song_member(song_id));
create policy "remove own loops" on public.song_loops for delete using (player = auth.uid());

-- opening a share link: the invite code adds you to that song
create or replace function public.join_song(code text, name text default null) returns uuid language plpgsql security definer set search_path = public as $$
declare s uuid;
begin
  if auth.uid() is null then raise exception 'sign in first'; end if;
  select id into s from public.songs where invite_code = code;
  if s is null then raise exception 'no song with that link'; end if;
  insert into public.song_members (song_id, user_id, display_name) values (s, auth.uid(), name) on conflict do nothing;
  return s;
end $$;
grant execute on function public.join_song(text, text) to authenticated;

-- ---------------------------------------------------------------- loop audio files
insert into storage.buckets (id, name, public) values ('loops', 'loops', false) on conflict (id) do nothing;
create policy "members read loop audio" on storage.objects for select
  using (bucket_id = 'loops' and public.is_song_member((split_part(name, '/', 1))::uuid));
create policy "members upload loop audio" on storage.objects for insert
  with check (bucket_id = 'loops' and public.is_song_member((split_part(name, '/', 1))::uuid));
create policy "uploader removes loop audio" on storage.objects for delete
  using (bucket_id = 'loops' and owner = auth.uid());

-- ---------------------------------------------------------------- leaving for good
-- "Delete my account" in the app calls this: it removes the account and, through the cascades above,
-- the profile, shared training samples, songs you own and loops you added.
create or replace function public.delete_my_account() returns void language sql security definer set search_path = public, auth as $$
  delete from auth.users where id = auth.uid();
$$;
grant execute on function public.delete_my_account() to authenticated;
