-- Morada, fase 3b (ADR-026): documentos do veículo (`home_items`, tipo `documento`), gastos do veículo e pedaladas do Treinos
-- atribuídas a uma bike (`home_records`, tipos `gasto` e `pedalada`). Só amplia os tipos aceitos; nada que existe é mudado.
begin;

alter table progress_sync.home_items drop constraint home_items_kind_check;
alter table progress_sync.home_items add constraint home_items_kind_check check (kind in ('bem','cuidado','lista','documento'));

alter table progress_sync.home_records drop constraint home_records_kind_check;
alter table progress_sync.home_records add constraint home_records_kind_check check (kind in ('historico','faxina','leitura','gasto','pedalada'));

commit;
