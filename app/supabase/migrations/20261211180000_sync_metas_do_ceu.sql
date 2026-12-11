-- Metas da estação, do signo e da Lua (ADR-015): one row per goal, its id being the period's, in its own table of the
-- per-record sync (ADR-005). Same columns, protections and functions as `languages`: only `sync_push` and `sync_pull`
-- reach it, always for the signed-in account. Nothing existing is changed or removed.
begin;

create table progress_sync.period_goals (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null check (char_length(id) between 1 and 200),
  kind text not null check (kind in ('season','sign','moon')),
  parent_id text check (parent_id is null),
  position integer not null default 0,
  rev bigint not null check (rev > 0),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 1048576),
  primary key (user_id, id)
);
create index period_goals_by_rev on progress_sync.period_goals (user_id, rev);
alter table progress_sync.period_goals enable row level security;
revoke all on progress_sync.period_goals from public, anon, authenticated;

-- Adds `period_goals` to the list in force, whatever it holds by then, so no table another module added is dropped.
do $$
declare
  current_tables text[] := progress_sync.tables();
begin
  if not 'period_goals' = any(current_tables) then
    execute format(
      'create or replace function progress_sync.tables() returns text[] language sql immutable set search_path = '''' as $f$ select %L::text[] $f$',
      current_tables || 'period_goals'::text);
  end if;
end $$;

commit;
