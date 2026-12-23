-- Módulo Espelho (ADR-024), fase 5: o registro das fotos de progresso entra na mesma tabela das fases anteriores
-- (`progress_sync.self_care_items`). Só amplia os tipos aceitos na coluna `kind`; colunas, proteções e a lista de
-- `progress_sync.tables()` ficam como estão. Os arquivos usam o balde privado `espelho` que já existe. Nada é removido.
begin;

alter table progress_sync.self_care_items drop constraint self_care_items_kind_check;
alter table progress_sync.self_care_items add constraint self_care_items_kind_check
  check (kind in ('ajustes','manutencao','rotina','profissional','servico','produto','peca','look','uso','desejo','progresso'));

commit;
