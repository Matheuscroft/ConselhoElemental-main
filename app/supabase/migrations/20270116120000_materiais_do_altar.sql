-- Altar (ADR-031, seção 15): `practice_items` passa a aceitar também `material`, o que a pessoa tem em casa para feitiços e rituais.
-- Os tipos que já existem continuam; nada é apagado nem alterado.
begin;

alter table progress_sync.practice_items drop constraint practice_items_kind_check;
alter table progress_sync.practice_items add constraint practice_items_kind_check
  check (kind in ('caminho','ritual','roda','consagrado','intencao','sigilo','servidor','presenca','preparo','sombra','opus','material'));

commit;
