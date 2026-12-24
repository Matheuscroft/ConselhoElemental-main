-- Altar (ADR-031, fases 4, 5 e 8): `practice_items` passa a aceitar também `intencao`, `sigilo`, `servidor`, `presenca` e `preparo`
-- (fase 4), `sombra` (fase 5) e `opus` (fase 8). Os tipos que já existem continuam; nada é apagado nem alterado.
begin;

alter table progress_sync.practice_items drop constraint practice_items_kind_check;
alter table progress_sync.practice_items add constraint practice_items_kind_check
  check (kind in ('caminho','ritual','roda','consagrado','intencao','sigilo','servidor','presenca','preparo','sombra','opus'));

commit;
