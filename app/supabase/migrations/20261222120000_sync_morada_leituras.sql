-- Morada, fase 3a (ADR-026): a leitura de uso do bem (hodômetro, horas) vira um tipo de linha de `home_records`, ao lado do
-- histórico dos cuidados e das faxinas. Só amplia a lista de tipos aceitos; nenhuma linha existente é mudada nem removida.
begin;

alter table progress_sync.home_records drop constraint home_records_kind_check;
alter table progress_sync.home_records add constraint home_records_kind_check check (kind in ('historico','faxina','leitura'));

commit;
