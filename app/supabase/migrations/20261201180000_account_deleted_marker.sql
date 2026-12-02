-- Other devices learn that an account was deleted (Matheus, 01/12/2026).
-- Deleting an account keeps only a marker: the SHA-256 of its id and the moment, nothing else.
-- A device still holding that account's progress asks, with the id it was bound to, whether the
-- account was deleted; when it was, the device erases its own copy. Without the marker a deleted
-- account looks like an expired session, and the device would keep the data.
-- Changes: one table (private, no grants), `account_delete_self` writes the marker before the
-- deletion (otherwise unchanged), one read-only function anyone may call with an id.
begin;

do $preflight$
begin
  if to_regprocedure('public.account_delete_self(uuid,text)') is null then
    raise exception 'account_delete_missing' using errcode='55000';
  end if;
  if to_regclass('progress_private.deleted_accounts') is not null
    or to_regprocedure('public.account_was_deleted(uuid)') is not null then
    raise exception 'account_deleted_marker_already_installed' using errcode='55000';
  end if;
end $preflight$;

create table progress_private.deleted_accounts (
  user_hash text primary key check (user_hash ~ '^[a-f0-9]{64}$'),
  deleted_at timestamptz not null default now()
);
alter table progress_private.deleted_accounts enable row level security;
revoke all on table progress_private.deleted_accounts from public, anon, authenticated;

create or replace function public.account_delete_self(p_expected_user_id uuid, p_confirmation text)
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
  -- Only a marker stays, so the account's other devices erase their copies too.
  insert into progress_private.deleted_accounts(user_hash)
    values (encode(sha256(convert_to(caller::text,'UTF8')),'hex')) on conflict (user_hash) do nothing;
  delete from progress_private.account_state where user_id = caller;
  delete from progress_private.legacy_adoptions where user_id = caller;
  delete from auth.users where id = caller;
  if not found then raise exception 'account_delete_missing' using errcode='P0002'; end if;
  return jsonb_build_object('deleted', true);
end
$delete$;

create function public.account_was_deleted(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $was$
  select exists(select 1 from progress_private.deleted_accounts
    where user_hash = encode(sha256(convert_to(p_user_id::text,'UTF8')),'hex'));
$was$;

revoke all on function public.account_was_deleted(uuid) from public;
grant execute on function public.account_was_deleted(uuid) to anon, authenticated;
comment on function public.account_was_deleted(uuid) is 'True when the account with this id was deleted. Reveals nothing else.';

commit;
