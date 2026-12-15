-- Oráculo, fase 4 (ADR-014): the study mode keeps one row per studied card, a fifth kind, `estudo`, in the same table.
-- Only the check on `kind` changes; no row, column, protection or function is touched.
begin;

alter table progress_sync.oracle_entries drop constraint oracle_entries_kind_check;
alter table progress_sync.oracle_entries add constraint oracle_entries_kind_check check (kind in ('leitura','tiragem','nota','baralho','estudo'));

commit;
