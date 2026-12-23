-- Apagar não retira pontos (Matheus, 23/12/2026): o que um item apagado já tinha pago vira um evento.
-- Só amplia os tipos aceitos em progress_sync.events; nenhuma linha existente muda.
alter table progress_sync.events drop constraint events_kind_check1;
alter table progress_sync.events add constraint events_kind_check1
  check (kind in ('cycle_completion','daily_entry','task_completion','execution','goal_bonus','clarity','day_close','kept_points'));
