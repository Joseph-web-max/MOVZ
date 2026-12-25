-- MOVZ multi-provider integrations
create table if not exists public.movz_source_providers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  mode text not null check (mode in ('embed','api')),
  base_url text not null,
  endpoint_template text,
  auth_type text not null default 'none' check (auth_type in ('none','header','query')),
  auth_name text,
  api_key text,
  response_path text,
  video_url_path text,
  embed_url_template text,
  rights_note text not null,
  rights_verified boolean not null default false,
  enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.movz_source_providers enable row level security;
drop policy if exists "MOVZ admins manage providers" on public.movz_source_providers;
create policy "MOVZ admins manage providers" on public.movz_source_providers
 for all to authenticated
 using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
 with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
revoke all on public.movz_source_providers from anon, authenticated;
grant select, insert, update, delete on public.movz_source_providers to authenticated;
-- API keys are stored only in this admin-only table. Never add them to movz-config.js.
