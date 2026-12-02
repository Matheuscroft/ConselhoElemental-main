-- Fresh start of the saved progress (Matheus, 02/12/2026): one Treinos system, no profiles,
-- one format, no compatibility with older saved progress.
-- * One format: an archive is format 2 (`schemaVersion` 2); the main store carries `events`
--   and no copies of derived values; there is no choice of areas (`linkedSubareasByAreaId`).
-- * One account is one character: the archive's origin carries no profile, and the main store
--   has no `accounts`, `currentAccountId` or `accountDataById`.
-- * Treinos is the workout store as it is saved now (version 2: own exercises, workouts,
--   history, check-ins, body measurements and ratings).
-- * The adoption of progress kept by the first versions of the app is gone: its functions and
--   the copies it kept (`progress_private.legacy_adoptions`) are dropped.
-- Owners and grants of the replaced functions stay as they are.
begin;
create or replace function progress_private.validate_archive(raw text)
 returns text
 language plpgsql
 immutable
 set search_path to ''
as $function$
declare doc json; b jsonb; compact text; part text; state jsonb; key text;
  core_lists text[] := array['events','customAreas','tasks','habits','cycleSequences','sequenceMemberships','commitments','projects','quests','drafts'];
  core_objects text[] := array['user','onboarding','customSubareas'];
  fitness_lists text[] := array['customExercises','templates','nativeHistory','bodyMeasurements','ratings'];
  fitness_objects text[] := array['nativeCheckins'];
  fields text[];
begin
  if raw is null or octet_length(raw) > 20971520 then raise exception 'invalid'; end if;
  doc := raw::json;
  -- Validates duplicate/unsafe keys and depth across the entire tree as well.
  perform progress_private.compact_json(doc);
  b := doc::jsonb;
  if jsonb_typeof(b) is distinct from 'object' or (select count(*) from jsonb_object_keys(b)) <> 7
    or not b ?& array['format','schemaVersion','appVersion','createdAt','source','stores','checksum']
    or b->>'format' is distinct from 'conselho-elemental-progress' or b->'schemaVersion' is distinct from '2'::jsonb
    or jsonb_typeof(b->'appVersion') is distinct from 'string' or coalesce(b->>'appVersion','') !~ '^(0[.]1[.](8[5-9]|9[0-9]|[1-9][0-9]{2,})|0[.]([2-9]|[1-9][0-9]+)[.][0-9]+|[1-9][0-9]*[.][0-9]+[.][0-9]+)$'
    or jsonb_typeof(b->'createdAt') is distinct from 'string'
    or jsonb_typeof(b->'source') is distinct from 'object' or (select count(*) from jsonb_object_keys(b->'source')) <> 1
    or not (b->'source') ? 'origin' or jsonb_typeof(b#>'{source,origin}') is distinct from 'string'
    or jsonb_typeof(b->'stores') is distinct from 'object' or (select count(*) from jsonb_object_keys(b->'stores')) <> 2
    or not (b->'stores') ?& array['core','fitness']
    or jsonb_typeof(b->'checksum') is distinct from 'object' or (select count(*) from jsonb_object_keys(b->'checksum')) <> 2
    or not (b->'checksum') ?& array['algorithm','value'] or b#>>'{checksum,algorithm}' is distinct from 'SHA-256'
    or jsonb_typeof(b#>'{checksum,value}') is distinct from 'string' or coalesce(b#>>'{checksum,value}','') !~ '^[a-f0-9]{64}$' then raise exception 'invalid'; end if;
  perform (b->>'createdAt')::timestamptz;
  foreach part in array array['core','fitness'] loop
    state := b#>array['stores',part];
    if jsonb_typeof(state) is distinct from 'object' or (select count(*) from jsonb_object_keys(state)) <> 3
      or not state ?& array['key','version','state']
      or state->'version' is distinct from (case part when 'core' then '0' else '2' end)::jsonb
      or state->>'key' is distinct from (case part when 'core' then 'conselho-elemental-storage' else 'dominio-do-mago-workout-storage-v1' end)
      then raise exception 'invalid'; end if;
    state := state->'state';
    fields := case part when 'core' then core_lists || core_objects else fitness_lists || fitness_objects || array['activeNativeSession'] end;
    if jsonb_typeof(state) is distinct from 'object' or not state ?& fields
      or (select count(*) from jsonb_object_keys(state)) <> cardinality(fields) then raise exception 'invalid'; end if;
    if part = 'fitness' and jsonb_typeof(state->'activeNativeSession') not in ('null','object') then raise exception 'invalid'; end if;
    foreach key in array (case part when 'core' then core_lists else fitness_lists end) loop
      if jsonb_typeof(state->key) is distinct from 'array' then raise exception 'invalid'; end if;
    end loop;
    foreach key in array (case part when 'core' then core_objects else fitness_objects end) loop
      if jsonb_typeof(state->key) is distinct from 'object' then raise exception 'invalid'; end if;
    end loop;
  end loop;
  select '{' || string_agg(to_json(x.key)::text || ':' || progress_private.compact_json(x.value), ',' order by x.n) || '}' into compact
    from json_each(doc) with ordinality as x(key,value,n) where x.key <> 'checksum';
  if encode(sha256(convert_to(compact,'UTF8')),'hex') is distinct from b#>>'{checksum,value}' then raise exception 'invalid'; end if;
  return encode(sha256(convert_to(raw,'UTF8')),'hex');
exception when others then raise exception 'progress_invalid_archive' using errcode='22023';
end $function$;

-- What a read covers, as the app compares it with what it holds: the Treinos fields are the new ones.
create or replace function progress_private.read_account(expected_user_id uuid)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare uid uuid := auth.uid(); row progress_private.account_state;
begin
  if uid is null or expected_user_id is distinct from uid then raise exception 'progress_auth_required' using errcode='42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(uid::text,72319));
  select * into row from progress_private.account_state where user_id=uid;
  return jsonb_build_object('complete',true,'userId',uid,'revision',coalesce(row.revision::text,'empty'),
    'kind',case when row.user_id is null then 'empty' else 'snapshot' end,'archive',row.archive,
    'coverage',jsonb_build_object('core',array['executionLogs','user','onboarding','customAreas','customSubareas','actions','tasks','habits','cycleSequences','sequenceMemberships','commitments','projects','quests','drafts'],
      'fitness',array['customExercises','templates','activeNativeSession','nativeHistory','nativeCheckins','bodyMeasurements','ratings']));
end $function$;

-- A first save no longer asks about progress kept by the first versions of the app.
create or replace function progress_private.commit_account(expected_user_id uuid, expected_revision text, operation_id uuid, archive text, all_profiles_confirmed boolean)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare uid uuid := auth.uid(); digest text; saved progress_private.account_receipts; current_row progress_private.account_state; next_revision uuid := gen_random_uuid();
begin
  if uid is null or expected_user_id is distinct from uid then raise exception 'progress_auth_required' using errcode='42501'; end if;
  if not (select writes_enabled from progress_private.release_gate where singleton) then raise exception 'progress_release_closed' using errcode='55000'; end if;
  if all_profiles_confirmed is distinct from true or operation_id is null or expected_revision is null then raise exception 'progress_consent_required' using errcode='22023'; end if;
  digest := progress_private.validate_archive(archive);
  perform pg_advisory_xact_lock(hashtextextended(uid::text,72319));
  select * into saved from progress_private.account_receipts where user_id=uid and account_receipts.operation_id=commit_account.operation_id;
  if found then
    if saved.archive_sha256 <> digest or saved.expected_revision <> commit_account.expected_revision then raise exception 'progress_operation_reused' using errcode='22023'; end if;
    return progress_private.receipt(uid,operation_id);
  end if;
  select * into current_row from progress_private.account_state where user_id=uid;
  if coalesce(current_row.revision::text,'empty') <> expected_revision then raise exception 'progress_revision_conflict' using errcode='40001'; end if;
  insert into progress_private.account_state(user_id,revision,archive,archive_sha256) values(uid,next_revision,archive,digest)
    on conflict(user_id) do update set revision=excluded.revision,archive=excluded.archive,archive_sha256=excluded.archive_sha256,updated_at=now();
  insert into progress_private.account_receipts(user_id,operation_id,expected_revision,committed_revision,archive_sha256)
    values(uid,operation_id,expected_revision,next_revision,digest);
  return progress_private.receipt(uid,operation_id);
end $function$;

-- Deleting an account no longer touches the adoption copies (they are gone).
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
  perform pg_advisory_xact_lock(hashtextextended(caller::text,72319));
  insert into progress_private.deleted_accounts(user_hash)
    values (encode(sha256(convert_to(caller::text,'UTF8')),'hex')) on conflict (user_hash) do nothing;
  delete from progress_private.account_state where user_id = caller;
  delete from auth.users where id = caller;
  if not found then raise exception 'account_delete_missing' using errcode='P0002'; end if;
  return jsonb_build_object('deleted', true);
end
$function$;

-- The adoption of the first versions' progress: its entry point, helpers and copies.
drop function if exists public.progress_account_adopt_legacy(uuid, text, uuid, text, boolean, boolean);
drop function if exists progress_private.adopt_legacy_account(uuid, text, uuid, text, boolean, boolean);
drop function if exists progress_private.snapshot_legacy(uuid);
drop function if exists progress_private.legacy_has_data(uuid);
drop table if exists progress_private.legacy_adoptions;
commit;

