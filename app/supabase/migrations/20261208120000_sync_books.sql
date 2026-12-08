-- Módulo de Leitura (ADR-006): the person's books, one row each, in their own table of the per-record
-- sync (ADR-005). Same columns, protections and functions as the other tables: only `sync_push` and
-- `sync_pull` reach it, always for the signed-in account. Nothing existing is changed or removed.
begin;

create table progress_sync.books (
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
create index books_by_rev on progress_sync.books (user_id, rev);
alter table progress_sync.books enable row level security;
revoke all on progress_sync.books from public, anon, authenticated;

create or replace function progress_sync.tables() returns text[] language sql immutable set search_path = '' as $$
  select array['profile','actions','goals','goal_items','sequences','sequence_items','events','drafts',
    'custom_areas','workout_exercises','workout_templates','workout_sessions','body_measurements','workout_ratings','books']
$$;

commit;
