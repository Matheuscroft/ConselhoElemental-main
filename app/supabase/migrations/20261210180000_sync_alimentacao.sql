-- Módulo Alimentação, o Caldeirão (ADR-011): the food diary (one row per entry) and the personal pantry (one row per
-- food), in two tables of the per-record sync (ADR-005). Same columns, protections and functions as `sleep_entries`:
-- only `sync_push` and `sync_pull` reach them, always for the signed-in account. Nothing existing is changed or removed.
-- It is health data: the rows are the person's alone, deleted with the account (on delete cascade) or by the app's
-- "apagar tudo" (deleted rows, as everywhere in the sync).
begin;

create table progress_sync.food_entries (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null check (char_length(id) between 1 and 200),
  kind text check (kind is null),
  parent_id text check (parent_id is null),
  position integer not null default 0,
  rev bigint not null check (rev > 0),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 1048576),
  primary key (user_id, id)
);
create index food_entries_by_rev on progress_sync.food_entries (user_id, rev);
alter table progress_sync.food_entries enable row level security;
revoke all on progress_sync.food_entries from public, anon, authenticated;

create table progress_sync.pantry_foods (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null check (char_length(id) between 1 and 200),
  kind text check (kind is null),
  parent_id text check (parent_id is null),
  position integer not null default 0,
  rev bigint not null check (rev > 0),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 1048576),
  primary key (user_id, id)
);
create index pantry_foods_by_rev on progress_sync.pantry_foods (user_id, rev);
alter table progress_sync.pantry_foods enable row level security;
revoke all on progress_sync.pantry_foods from public, anon, authenticated;

create or replace function progress_sync.tables() returns text[] language sql immutable set search_path = '' as $$
  select array['profile','actions','goals','goal_items','sequences','sequence_items','events','drafts',
    'custom_areas','workout_exercises','workout_templates','workout_sessions','body_measurements','workout_ratings','books','mood_entries',
    'work_jobs','work_exceptions','work_shifts','sleep_entries','food_entries','pantry_foods']
$$;

commit;
