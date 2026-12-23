-- "Em casa" do Caldeirão (ADR-011): os alimentos que a pessoa quer acompanhar pela validade, um registro por embalagem. Mesmas
-- colunas, proteções e funções das outras tabelas da sincronização por registro (ADR-005): só `sync_push` e `sync_pull` chegam a
-- ela, sempre para a conta que entrou. Nada que existe é mudado nem removido.
begin;

create table progress_sync.pantry_stock (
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
create index pantry_stock_by_rev on progress_sync.pantry_stock (user_id, rev);
alter table progress_sync.pantry_stock enable row level security;
revoke all on progress_sync.pantry_stock from public, anon, authenticated;

-- Soma a tabela à lista em vigor, seja qual for, para não perder tabela que outro módulo tenha somado.
do $$
declare
  current_tables text[] := progress_sync.tables();
begin
  if not 'pantry_stock' = any(current_tables) then
    execute format(
      'create or replace function progress_sync.tables() returns text[] language sql immutable set search_path = '''' as $f$ select %L::text[] $f$',
      current_tables || 'pantry_stock'::text);
  end if;
end $$;

commit;
