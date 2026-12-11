-- Metas do céu, fase 3 (ADR-015): the theme of the year is a fourth kind of goal, `year`, in the same table.
-- Only the check on `kind` changes; no row, column, protection or function is touched.
begin;

alter table progress_sync.period_goals drop constraint period_goals_kind_check;
alter table progress_sync.period_goals add constraint period_goals_kind_check check (kind in ('season','sign','moon','year'));

commit;
