-- Remove the former per-table progress (item 17; Matheus, 01/12/2026).
-- Before the account archive, progress lived in ten public tables. Every account that had rows there
-- was adopted into the archive (its copy is in progress_private.legacy_adoptions), so the tables only
-- hold a stale duplicate. Measured on 01/12/2026: 2 accounts with rows, both with an archive and an
-- adoption copy. The migration refuses to run otherwise.
-- After it: "has former data?" always answers no (read and save work as before), adopting former
-- data is refused (there is none), the ten tables, their policies and triggers go, and so does the
-- write guard that only those triggers used. The Google Calendar tables stay.
begin;

do $preflight$
declare pending int;
begin
  if to_regclass('public.tasks') is null then raise exception 'legacy_tables_already_removed' using errcode='55000'; end if;
  select count(*) into pending from (
    select user_id from public.tasks union select user_id from public.habits union select user_id from public.projects
    union select user_id from public.quests union select user_id from public.drafts union select user_id from public.cycle_sequences
    union select user_id from public.sequence_memberships union select user_id from public.custom_areas union select user_id from public.custom_subareas
  ) owners
  where not exists (select 1 from progress_private.account_state s where s.user_id = owners.user_id)
     or not exists (select 1 from progress_private.legacy_adoptions a where a.user_id = owners.user_id);
  if pending > 0 then raise exception 'legacy_rows_not_adopted: %', pending using errcode='55000'; end if;
end $preflight$;

-- Nothing former is left: reading and saving behave as for any account.
create or replace function progress_private.legacy_has_data(owner_id uuid)
returns boolean language sql stable set search_path = '' as $fn$ select false $fn$;

-- No former data to snapshot any more.
create or replace function progress_private.snapshot_legacy(owner_id uuid)
returns jsonb language plpgsql stable set search_path = '' as $fn$
begin
  raise exception 'progress_legacy_removed' using errcode='55000';
end $fn$;

drop table public.sequence_memberships, public.cycle_sequences, public.drafts, public.quests, public.projects,
  public.habits, public.tasks, public.custom_subareas, public.custom_areas, public.profiles;

drop function progress_private.guard_legacy_write();

commit;
