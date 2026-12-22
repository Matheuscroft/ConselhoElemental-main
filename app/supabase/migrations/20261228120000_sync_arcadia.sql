-- Módulo Arcádia (ADR-025): a fila do que a pessoa quer ver, jogar ou visitar e os tetos dela em uma tabela; os momentos de
-- lazer, que crescem com o tempo, em outra. Mesmas colunas, proteções e funções das outras tabelas da sincronização por
-- registro (ADR-005): só `sync_push` e `sync_pull` chegam a elas, sempre para a conta que entrou.
-- Nada que existe é mudado nem removido.
begin;

create table progress_sync.leisure_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null check (char_length(id) between 1 and 200),
  kind text not null check (kind in ('fila','teto')),
  parent_id text check (parent_id is null),
  position integer not null default 0,
  rev bigint not null check (rev > 0),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 1048576),
  primary key (user_id, id)
);
create index leisure_items_by_rev on progress_sync.leisure_items (user_id, rev);
alter table progress_sync.leisure_items enable row level security;
revoke all on progress_sync.leisure_items from public, anon, authenticated;

create table progress_sync.leisure_records (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null check (char_length(id) between 1 and 200),
  kind text not null check (kind in ('momento')),
  parent_id text check (parent_id is null),
  position integer not null default 0,
  rev bigint not null check (rev > 0),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 1048576),
  primary key (user_id, id)
);
create index leisure_records_by_rev on progress_sync.leisure_records (user_id, rev);
alter table progress_sync.leisure_records enable row level security;
revoke all on progress_sync.leisure_records from public, anon, authenticated;

-- Soma as duas tabelas à lista em vigor, seja qual for, para não perder tabela que outro módulo tenha somado.
do $$
declare
  current_tables text[] := progress_sync.tables();
  new_table text;
begin
  foreach new_table in array array['leisure_items','leisure_records'] loop
    if not new_table = any(current_tables) then
      current_tables := current_tables || new_table;
    end if;
  end loop;
  execute format(
    'create or replace function progress_sync.tables() returns text[] language sql immutable set search_path = '''' as $f$ select %L::text[] $f$',
    current_tables);
end $$;

commit;
