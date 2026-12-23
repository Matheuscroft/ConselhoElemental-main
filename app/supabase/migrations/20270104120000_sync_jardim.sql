-- Módulo Jardim (ADR-029): plantas e cuidados em uma tabela; as regas, os cuidados feitos e o diário, que crescem com o tempo, em
-- outra. Mesmas colunas, proteções e funções das outras tabelas da sincronização por registro (ADR-005): só `sync_push` e
-- `sync_pull` chegam a elas, sempre para a conta que entrou. O tipo `diario` é da fase 2 e já entra na lista, para não precisar de
-- outra migração. Nada que existe é mudado nem removido.
begin;

create table progress_sync.plant_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null check (char_length(id) between 1 and 200),
  kind text not null check (kind in ('planta','cuidado')),
  parent_id text check (char_length(parent_id) <= 200),
  position integer not null default 0,
  rev bigint not null check (rev > 0),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 1048576),
  primary key (user_id, id)
);
create index plant_items_by_rev on progress_sync.plant_items (user_id, rev);
alter table progress_sync.plant_items enable row level security;
revoke all on progress_sync.plant_items from public, anon, authenticated;

create table progress_sync.plant_records (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null check (char_length(id) between 1 and 200),
  kind text not null check (kind in ('rega','feito','diario')),
  parent_id text check (char_length(parent_id) <= 200),
  position integer not null default 0,
  rev bigint not null check (rev > 0),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 1048576),
  primary key (user_id, id)
);
create index plant_records_by_rev on progress_sync.plant_records (user_id, rev);
alter table progress_sync.plant_records enable row level security;
revoke all on progress_sync.plant_records from public, anon, authenticated;

-- Soma as tabelas à lista em vigor, seja qual for, para não perder tabela que outro módulo tenha somado.
do $$
declare
  current_tables text[] := progress_sync.tables();
  new_table text;
begin
  foreach new_table in array array['plant_items','plant_records'] loop
    if not new_table = any(current_tables) then
      current_tables := current_tables || new_table;
    end if;
  end loop;
  execute format(
    'create or replace function progress_sync.tables() returns text[] language sql immutable set search_path = '''' as $f$ select %L::text[] $f$',
    current_tables);
end $$;

commit;
