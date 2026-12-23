-- Módulo Listas (ADR-028), fase 3: os Emprestados entram na mesma tabela das fases anteriores (`progress_sync.list_items`).
-- Só amplia os tipos aceitos na coluna `kind`; colunas, proteções e a lista de `progress_sync.tables()` ficam como estão.
-- Nada que existe é mudado nem removido.
begin;

alter table progress_sync.list_items drop constraint list_items_kind_check;
alter table progress_sync.list_items add constraint list_items_kind_check
  check (kind in ('lista','item','sempre','desejo','emprestado'));

commit;
