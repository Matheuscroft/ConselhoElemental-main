-- Módulo Ofício (ADR-008): the person's jobs, exceptions and recorded shifts, one row each, in their own tables
-- of the per-record sync (ADR-005). Same columns, protections and functions as the other tables (see `books`):
-- only `sync_push` and `sync_pull` reach them, always for the signed-in account. Nothing existing is changed or removed.
-- Leave categories are stored as a category only, never a diagnosis.
begin;

create table progress_sync.work_jobs (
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
create index work_jobs_by_rev on progress_sync.work_jobs (user_id, rev);
alter table progress_sync.work_jobs enable row level security;
revoke all on progress_sync.work_jobs from public, anon, authenticated;

create table progress_sync.work_exceptions (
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
create index work_exceptions_by_rev on progress_sync.work_exceptions (user_id, rev);
alter table progress_sync.work_exceptions enable row level security;
revoke all on progress_sync.work_exceptions from public, anon, authenticated;

create table progress_sync.work_shifts (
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
create index work_shifts_by_rev on progress_sync.work_shifts (user_id, rev);
alter table progress_sync.work_shifts enable row level security;
revoke all on progress_sync.work_shifts from public, anon, authenticated;

create or replace function progress_sync.tables() returns text[] language sql immutable set search_path = '' as $$
  select array['profile','actions','goals','goal_items','sequences','sequence_items','events','drafts',
    'custom_areas','workout_exercises','workout_templates','workout_sessions','body_measurements','workout_ratings','books','mood_entries',
    'work_jobs','work_exceptions','work_shifts']
$$;

commit;
