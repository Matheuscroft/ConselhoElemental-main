-- Módulo Espelho (ADR-024), fase 3: os produtos da prateleira entram na mesma tabela das fases 1 e 2
-- (`progress_sync.self_care_items`). Só amplia os tipos aceitos na coluna `kind`; colunas, proteções e a lista de
-- `progress_sync.tables()` ficam como estão. Os potes moram no próprio produto. Nada que existe é mudado nem removido.
begin;

alter table progress_sync.self_care_items drop constraint self_care_items_kind_check;
alter table progress_sync.self_care_items add constraint self_care_items_kind_check
  check (kind in ('ajustes','manutencao','rotina','profissional','servico','produto'));

commit;
