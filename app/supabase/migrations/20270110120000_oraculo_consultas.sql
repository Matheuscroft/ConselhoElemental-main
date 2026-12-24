-- Oráculo, outras artes (ADR-031, fase 9): runas, I Ching, números e as demais guardam uma linha por consulta, um sexto
-- tipo, `consulta`, na mesma tabela. Só a conferência de `kind` muda; nenhuma linha, coluna, proteção ou função é tocada.
begin;

alter table progress_sync.oracle_entries drop constraint oracle_entries_kind_check;
alter table progress_sync.oracle_entries add constraint oracle_entries_kind_check check (kind in ('leitura','tiragem','nota','baralho','estudo','consulta'));

commit;
