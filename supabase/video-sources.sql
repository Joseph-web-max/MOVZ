-- MOVZ authorized video sources
-- Run in Supabase SQL Editor. Only administrators with app_metadata.role=admin
-- can add, edit or delete source records. Public clients can read only verified,
-- enabled records. Store provider secrets outside this table and outside the browser.
create extension if not exists pgcrypto;

create table if not exists public.movz_video_sources (
  id uuid primary key default gen_random_uuid(),
  tmdb_movie_id bigint,
  movie_title text not null,
  provider text not null,
  source_type text not null check (source_type in ('direct','youtube','external')),
  stream_url text,
  download_url text,
  actions text[] not null default array['stream']::text[],
  quality text not null default '1080p' check (quality in ('480p','720p','1080p','4K','Varies')),
  rights_note text not null,
  rights_verified boolean not null default false,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint movz_source_has_action check (cardinality(actions) > 0 and actions <@ array['stream','download']::text[]),
  constraint movz_source_has_url check (stream_url is not null or download_url is not null)
);

create index if not exists movz_video_sources_movie_idx
  on public.movz_video_sources (tmdb_movie_id);

alter table public.movz_video_sources enable row level security;

drop policy if exists "Public can read verified MOVZ sources" on public.movz_video_sources;
create policy "Public can read verified MOVZ sources"
  on public.movz_video_sources for select
  using (enabled = true and rights_verified = true);

drop policy if exists "MOVZ admins manage video sources" on public.movz_video_sources;
create policy "MOVZ admins manage video sources"
  on public.movz_video_sources for all
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- For 4K, use quality='4K' only when the provider actually supplies it.
-- Never mark a title rights_verified until distribution rights are checked.

-- Explicit API privileges for the browser roles; row-level security still controls each row.
grant select on public.movz_video_sources to anon, authenticated;
grant insert, update, delete on public.movz_video_sources to authenticated;
