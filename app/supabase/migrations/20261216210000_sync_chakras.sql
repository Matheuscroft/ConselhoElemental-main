-- Módulo Chakras (ADR-017): the readings, one row each, in their own table of the per-record sync (ADR-005).
-- `kind` already names what the next phases will keep (practices and notes), so they need no new table.
-- Same columns, protections and functions as `oracle_entries`: only `sync_push` and `sync_pull` reach it, always for the
-- signed-in account. Nothing existing is changed or removed.
begin;

create table progress_sync.chakra_entries (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null check (char_length(id) between 1 and 200),
  kind text not null check (kind in ('leitura','pratica','nota')),
  parent_id text check (parent_id is null),
  position integer not null default 0,
  rev bigint not null check (rev > 0),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 1048576),
  primary key (user_id, id)
);
create index chakra_entries_by_rev on progress_sync.chakra_entries (user_id, rev);
alter table progress_sync.chakra_entries enable row level security;
revoke all on progress_sync.chakra_entries from public, anon, authenticated;

-- Adds the table to the list in force, whatever it holds by then, so no table another module added is dropped.
do $$
declare
  current_tables text[] := progress_sync.tables();
begin
  if not 'chakra_entries' = any(current_tables) then
    current_tables := current_tables || 'chakra_entries'::text;
  end if;
  execute format(
    'create or replace function progress_sync.tables() returns text[] language sql immutable set search_path = '''' as $f$ select %L::text[] $f$',
    current_tables);
end $$;

commit;
