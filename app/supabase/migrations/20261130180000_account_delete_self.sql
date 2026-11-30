-- Self-service account deletion (Matheus, 30/11/2026: "depois de excluir apaga tudo").
-- The signed-in person deletes their own login and everything stored for it:
-- the synced progress, its receipts, the private snapshot of a legacy adoption,
-- the former per-table rows and the Google Calendar link. Only the caller's own
-- rows; no other account can be named.
--
-- Order matters: the legacy write guard (progress_private.guard_legacy_write)
-- refuses changes to former rows while the account has a synced archive, so the
-- archive goes first. auth.users then cascades to every table that references it.
begin;

do $preflight$
begin
  if to_regclass('progress_private.account_state') is null
    or to_regclass('progress_private.account_receipts') is null
    or to_regclass('progress_private.legacy_adoptions') is null then
    raise exception 'account_delete_protocol_missing' using errcode='55000';
  end if;
  if to_regprocedure('public.account_delete_self(uuid,text)') is not null then
    raise exception 'account_delete_already_installed' using errcode='55000';
  end if;
end $preflight$;

create function public.account_delete_self(p_expected_user_id uuid, p_confirmation text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $delete$
declare caller uuid := auth.uid();
begin
  if caller is null then raise exception 'account_delete_unauthenticated' using errcode='28000'; end if;
  if p_expected_user_id is distinct from caller then raise exception 'account_delete_identity_mismatch' using errcode='42501'; end if;
  if p_confirmation is distinct from 'EXCLUIR MINHA CONTA' then raise exception 'account_delete_not_confirmed' using errcode='22023'; end if;
  -- Same per-account lock as the sync writes: a save in flight finishes before, or fails after.
  perform pg_advisory_xact_lock(hashtextextended(caller::text,72319));
  delete from progress_private.account_state where user_id = caller;
  delete from progress_private.legacy_adoptions where user_id = caller;
  delete from auth.users where id = caller;
  if not found then raise exception 'account_delete_missing' using errcode='P0002'; end if;
  return jsonb_build_object('deleted', true);
end
$delete$;

revoke all on function public.account_delete_self(uuid,text) from public, anon, authenticated;
grant execute on function public.account_delete_self(uuid,text) to authenticated;

comment on function public.account_delete_self(uuid,text) is 'Deletes the caller''s own login and all data stored for it. Requires the caller''s id and the exact confirmation phrase.';

commit;
