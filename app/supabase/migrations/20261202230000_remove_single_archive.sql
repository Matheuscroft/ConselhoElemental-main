-- Stage 5 of the per-record sync (ADR-005; Matheus, 02/12/2026: "Já abriu, siga").
-- Progress lives one row per record in progress_sync since stage 4, and the app no longer reads or
-- writes the single archive. Measured on 02/12/2026: 2 accounts with an archive, both with rows,
-- and no archive saved after its account's first row. The migration refuses to run otherwise.
-- After it: the archive table and its receipts go, with the functions that read, wrote and validated
-- them. Deleting an account removes its rows by cascade (as before) and keeps only the deletion marker.
begin;

do $preflight$
declare pending int;
begin
  if to_regclass('progress_private.account_state') is null then raise exception 'single_archive_already_removed' using errcode='55000'; end if;
  if to_regclass('progress_sync.accounts') is null then raise exception 'per_record_sync_missing' using errcode='55000'; end if;
  select count(*) into pending from progress_private.account_state s
    where not exists (select 1 from progress_sync.accounts a where a.user_id = s.user_id);
  if pending > 0 then raise exception 'archive_not_moved_to_rows: %', pending using errcode='55000'; end if;
end $preflight$;

-- Same as before, without the archive: the account's rows go with its login (foreign keys cascade).
create or replace function public.account_delete_self(p_expected_user_id uuid, p_confirmation text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare caller uuid := auth.uid();
begin
  if caller is null then raise exception 'account_delete_unauthenticated' using errcode='28000'; end if;
  if p_expected_user_id is distinct from caller then raise exception 'account_delete_identity_mismatch' using errcode='42501'; end if;
  if p_confirmation is distinct from 'EXCLUIR MINHA CONTA' then raise exception 'account_delete_not_confirmed' using errcode='22023'; end if;
  -- Same per-account lock as sync_push: a send in flight finishes before, or fails after.
  perform pg_advisory_xact_lock(hashtextextended(caller::text,72319));
  insert into progress_private.deleted_accounts(user_hash)
    values (encode(sha256(convert_to(caller::text,'UTF8')),'hex')) on conflict (user_hash) do nothing;
  delete from auth.users where id = caller;
  if not found then raise exception 'account_delete_missing' using errcode='P0002'; end if;
  return jsonb_build_object('deleted', true);
end
$function$;

drop function public.progress_account_commit(uuid, text, uuid, text, boolean);
drop function public.progress_account_read(uuid);
drop function public.progress_account_receipt(uuid, uuid);
drop function progress_private.commit_account(uuid, text, uuid, text, boolean);
drop function progress_private.read_account(uuid);
drop function progress_private.receipt(uuid, uuid);
drop function progress_private.validate_archive(text);
drop function progress_private.compact_json(json, integer);
drop table progress_private.account_receipts;
drop table progress_private.account_state;

commit;
