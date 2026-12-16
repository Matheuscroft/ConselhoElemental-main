-- Cofre, fase 2 (ADR-016): reserva de emergência e metas de economia são um tipo a mais em `finance_items`.
-- Só alarga a conferência do tipo; nenhuma linha muda e nada é removido.
begin;
alter table progress_sync.finance_items drop constraint finance_items_kind_check;
alter table progress_sync.finance_items add constraint finance_items_kind_check check (kind in ('income','bill','subscription','debt','goal'));
commit;
