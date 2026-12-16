-- Módulo Finanças, o Cofre (ADR-016): what repeats or is agreed (income, bills, subscriptions, debts) and what happened
-- (money in, money out, the balance the person typed), one row each, in two tables of the per-record sync (ADR-005).
-- Same columns, protections and functions as `period_goals`: only `sync_push` and `sync_pull` reach them, always for the
-- signed-in account. Nothing existing is changed or removed.
begin;

create table progress_sync.finance_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null check (char_length(id) between 1 and 200),
  kind text not null check (kind in ('income','bill','subscription','debt')),
  parent_id text check (parent_id is null),
  position integer not null default 0,
  rev bigint not null check (rev > 0),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 1048576),
  primary key (user_id, id)
);
create index finance_items_by_rev on progress_sync.finance_items (user_id, rev);
alter table progress_sync.finance_items enable row level security;
revoke all on progress_sync.finance_items from public, anon, authenticated;

create table progress_sync.finance_entries (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null check (char_length(id) between 1 and 200),
  kind text not null check (kind in ('in','out','balance')),
  parent_id text check (parent_id is null),
  position integer not null default 0,
  rev bigint not null check (rev > 0),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 1048576),
  primary key (user_id, id)
);
create index finance_entries_by_rev on progress_sync.finance_entries (user_id, rev);
alter table progress_sync.finance_entries enable row level security;
revoke all on progress_sync.finance_entries from public, anon, authenticated;

-- Adds both tables to the list in force, whatever it holds by then, so no table another module added is dropped.
do $$
declare
  current_tables text[] := progress_sync.tables();
  new_table text;
begin
  foreach new_table in array array['finance_items','finance_entries'] loop
    if not new_table = any(current_tables) then
      current_tables := current_tables || new_table;
    end if;
  end loop;
  execute format(
    'create or replace function progress_sync.tables() returns text[] language sql immutable set search_path = '''' as $f$ select %L::text[] $f$',
    current_tables);
end $$;

commit;
