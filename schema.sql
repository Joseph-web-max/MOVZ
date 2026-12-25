-- MOVZ Supabase starter schema
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.movies (
  id uuid primary key default gen_random_uuid(),
  tmdb_id bigint unique,
  title text not null,
  overview text,
  poster_path text,
  backdrop_path text,
  release_date date,
  vote_average numeric(3,1),
  genres text[] default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.watchlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  movie_id uuid not null references public.movies(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(user_id, movie_id)
);

create table if not exists public.watch_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  movie_id uuid not null references public.movies(id) on delete cascade,
  progress_seconds integer not null default 0,
  completed boolean not null default false,
  updated_at timestamptz not null default now(),
  unique(user_id, movie_id)
);

-- Store only authorized playback/download sources.
create table if not exists public.media_sources (
  id uuid primary key default gen_random_uuid(),
  movie_id uuid not null references public.movies(id) on delete cascade,
  source_type text not null check (source_type in ('licensed_stream','public_domain_stream','authorized_download','official_trailer')),
  source_url text not null,
  rights_note text not null,
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.movies enable row level security;
alter table public.watchlist enable row level security;
alter table public.watch_history enable row level security;
alter table public.media_sources enable row level security;

create policy "Profiles readable by owner" on public.profiles for select to authenticated using (auth.uid() = id);
create policy "Profiles editable by owner" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create policy "Movies visible to everyone" on public.movies for select to anon, authenticated using (true);
create policy "Watchlist owner access" on public.watchlist for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "History owner access" on public.watch_history for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- Media sources intentionally have no public policy. Serve playback links through a
-- backend function that checks rights, authentication and entitlement before returning a URL.
