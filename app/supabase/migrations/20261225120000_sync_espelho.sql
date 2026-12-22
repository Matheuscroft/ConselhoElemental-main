-- Módulo Espelho (ADR-024), fase 1: os ajustes (interruptores e Lua), as manutenções e as rotinas em uma tabela. Mesmas colunas,
-- proteções e funções das outras tabelas da sincronização por registro (ADR-005): só `sync_push` e `sync_pull` chegam a ela,
-- sempre para a conta que entrou. Quando foi feito cada cuidado fica nas conclusões do ciclo (já sincronizadas com os ciclos);
-- a fase 1 não tem tabela de registros. Serviços e fotos (fase 2) ampliam os tipos aceitos aqui e criam o espaço privado de fotos.
-- Nada que existe é mudado nem removido.
begin;

create table progress_sync.self_care_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null check (char_length(id) between 1 and 200),
  kind text not null check (kind in ('ajustes','manutencao','rotina')),
  parent_id text check (char_length(parent_id) <= 200),
  position integer not null default 0,
  rev bigint not null check (rev > 0),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 1048576),
  primary key (user_id, id)
);
create index self_care_items_by_rev on progress_sync.self_care_items (user_id, rev);
alter table progress_sync.self_care_items enable row level security;
revoke all on progress_sync.self_care_items from public, anon, authenticated;

-- Soma a tabela à lista em vigor, seja qual for, para não perder tabela que outro módulo tenha somado.
do $$
declare
  current_tables text[] := progress_sync.tables();
  new_table text;
begin
  foreach new_table in array array['self_care_items'] loop
    if not new_table = any(current_tables) then
      current_tables := current_tables || new_table;
    end if;
  end loop;
  execute format(
    'create or replace function progress_sync.tables() returns text[] language sql immutable set search_path = '''' as $f$ select %L::text[] $f$',
    current_tables);
end $$;

commit;
