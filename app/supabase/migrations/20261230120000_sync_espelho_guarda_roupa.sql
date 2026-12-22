-- Módulo Espelho (ADR-024), fase 4: peças, looks, o diário do que vesti e a lista de desejos entram na mesma tabela das
-- fases anteriores (`progress_sync.self_care_items`). Só amplia os tipos aceitos na coluna `kind`; colunas, proteções e a
-- lista de `progress_sync.tables()` ficam como estão. As fotos usam o balde `espelho` que já existe. Nada é removido.
begin;

alter table progress_sync.self_care_items drop constraint self_care_items_kind_check;
alter table progress_sync.self_care_items add constraint self_care_items_kind_check
  check (kind in ('ajustes','manutencao','rotina','profissional','servico','produto','peca','look','uso','desejo'));

commit;
