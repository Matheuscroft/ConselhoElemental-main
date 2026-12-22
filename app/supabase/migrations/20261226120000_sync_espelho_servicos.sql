-- Módulo Espelho (ADR-024), fase 2: profissionais e serviços entram na mesma tabela da fase 1 (`progress_sync.self_care_items`).
-- Só amplia os tipos aceitos na coluna `kind`; colunas, proteções e a lista de `progress_sync.tables()` ficam como estão.
-- Nada que existe é mudado nem removido: o que já está guardado (ajustes, manutenções e rotinas) continua valendo.
begin;

alter table progress_sync.self_care_items drop constraint self_care_items_kind_check;
alter table progress_sync.self_care_items add constraint self_care_items_kind_check
  check (kind in ('ajustes','manutencao','rotina','profissional','servico'));

commit;
