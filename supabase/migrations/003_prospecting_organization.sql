-- Exempt from 400-line ceiling (GOLDCODE Rule 3): database schema migration.
-- Indike — Prospecting Scale: Cold Queue (Geladeira), Loss Reasons, Tags & Last Contact Tracking

alter table public.people
  add column if not exists loss_reason text null,
  add column if not exists tags text[] not null default '{}'::text[],
  add column if not exists last_contacted_at timestamptz null;

create index if not exists idx_people_tags
  on public.people using gin(tags)
  where deleted_at is null;

create index if not exists idx_people_last_contacted
  on public.people(tenant_id, last_contacted_at)
  where deleted_at is null;
