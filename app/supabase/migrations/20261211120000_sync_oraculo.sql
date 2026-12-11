-- Módulo Oráculo (ADR-014): tarot readings, one row each, in their own table of the per-record sync (ADR-005).
-- `kind` already names what the next phases will keep (own spreads, notes on a card, own decks), so they need no new table.
-- Same columns, protections and functions as `languages`: only `sync_push` and `sync_pull` reach it, always for the
-- signed-in account. Nothing existing is changed or removed.
begin;

create table progress_sync.oracle_entries (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null check (char_length(id) between 1 and 200),
  kind text not null check (kind in ('leitura','tiragem','nota','baralho')),
  parent_id text check (parent_id is null),
  position integer not null default 0,
  rev bigint not null check (rev > 0),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 1048576),
  primary key (user_id, id)
);
create index oracle_entries_by_rev on progress_sync.oracle_entries (user_id, rev);
alter table progress_sync.oracle_entries enable row level security;
revoke all on progress_sync.oracle_entries from public, anon, authenticated;

create or replace function progress_sync.tables() returns text[] language sql immutable set search_path = '' as $$
  select array['profile','actions','goals','goal_items','sequences','sequence_items','events','drafts',
    'custom_areas','workout_exercises','workout_templates','workout_sessions','body_measurements','workout_ratings','books','mood_entries',
    'work_jobs','work_exceptions','work_shifts','sleep_entries','food_entries','pantry_foods','languages','oracle_entries']
$$;

commit;
