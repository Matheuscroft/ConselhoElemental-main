-- Morada, fase 5 (ADR-026): a reforma, com etapas e orçamentos (`home_items`, tipos `reforma`, `etapa` e `orcamento`). O gasto da reforma
-- usa o tipo `gasto`, que já existe em `home_records`. Só amplia os tipos aceitos; nada que existe é mudado.
begin;

alter table progress_sync.home_items drop constraint home_items_kind_check;
alter table progress_sync.home_items add constraint home_items_kind_check check (kind in ('bem','cuidado','lista','documento','reforma','etapa','orcamento'));

commit;
