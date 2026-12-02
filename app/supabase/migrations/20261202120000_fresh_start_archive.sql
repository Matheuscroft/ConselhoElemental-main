-- Fresh start of the saved progress (Matheus, 02/12/2026): one Treinos system, no profiles,
-- one format. The account archive's Treinos part is the workout store as it is saved now:
-- version 2, with the person's own exercises, workouts, history, check-ins, body
-- measurements and ratings, and nothing per profile. Older Treinos shapes are refused.
-- Only the validator changes here; its owner and grants stay as they are.
begin;
create or replace function progress_private.validate_archive(raw text)
 returns text
 language plpgsql
 immutable
 set search_path to ''
as $function$
declare doc json; b jsonb; compact text; part text; state jsonb; key text;
  core_lists text[] := array['executionLogs','accounts','customAreas','actions','tasks','habits','cycleSequences','sequenceMemberships','commitments','projects','quests','drafts'];
  core_objects text[] := array['accountDataById','user','onboarding','customSubareas','linkedSubareasByAreaId'];
  fitness_lists text[] := array['customExercises','templates','nativeHistory','bodyMeasurements','ratings'];
  fitness_objects text[] := array['nativeCheckins'];
  fields text[];
begin
  if raw is null or octet_length(raw) > 20971520 then raise exception 'invalid'; end if;
  doc := raw::json;
  -- Validates duplicate/unsafe keys and depth across the entire tree as well.
  perform progress_private.compact_json(doc);
  b := doc::jsonb;
  -- Format 2: the main store carries `events` instead of `actions` and `executionLogs`.
  if b->'schemaVersion' = '2'::jsonb then
    core_lists := array['events','accounts','customAreas','tasks','habits','cycleSequences','sequenceMemberships','commitments','projects','quests','drafts'];
  end if;
  if jsonb_typeof(b) is distinct from 'object' or (select count(*) from jsonb_object_keys(b)) <> 7
    or not b ?& array['format','schemaVersion','appVersion','createdAt','source','stores','checksum']
    or b->>'format' is distinct from 'conselho-elemental-progress' or (b->'schemaVersion' is distinct from '1'::jsonb and b->'schemaVersion' is distinct from '2'::jsonb)
    or jsonb_typeof(b->'appVersion') is distinct from 'string' or coalesce(b->>'appVersion','') !~ '^(0[.]1[.](8[5-9]|9[0-9]|[1-9][0-9]{2,})|0[.]([2-9]|[1-9][0-9]+)[.][0-9]+|[1-9][0-9]*[.][0-9]+[.][0-9]+)$'
    or jsonb_typeof(b->'createdAt') is distinct from 'string'
    or jsonb_typeof(b->'source') is distinct from 'object' or (select count(*) from jsonb_object_keys(b->'source')) <> 2
    or not (b->'source') ?& array['origin','accountId'] or jsonb_typeof(b#>'{source,origin}') is distinct from 'string'
    or jsonb_typeof(b#>'{source,accountId}') not in ('string','null')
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
    fields := case part when 'core' then core_lists || core_objects || array['currentAccountId'] else fitness_lists || fitness_objects || array['activeNativeSession'] end;
    if jsonb_typeof(state) is distinct from 'object' or not state ?& fields
      or (select count(*) from jsonb_object_keys(state)) <> cardinality(fields) then raise exception 'invalid'; end if;
    if part = 'core' and jsonb_typeof(state->'currentAccountId') not in ('null','string') then raise exception 'invalid'; end if;
    if part = 'fitness' and jsonb_typeof(state->'activeNativeSession') not in ('null','object') then raise exception 'invalid'; end if;
    foreach key in array (case part when 'core' then core_lists else fitness_lists end) loop
      if jsonb_typeof(state->key) is distinct from 'array' then raise exception 'invalid'; end if;
    end loop;
    foreach key in array (case part when 'core' then core_objects else fitness_objects end) loop
      if jsonb_typeof(state->key) is distinct from 'object' then raise exception 'invalid'; end if;
    end loop;
  end loop;
  if b#>'{source,accountId}' is distinct from b#>'{stores,core,state,currentAccountId}' then raise exception 'invalid'; end if;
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
  if not found and progress_private.legacy_has_data(uid) then
    return jsonb_build_object('complete',false,'userId',uid,'kind','legacy','revision','legacy');
  end if;
  return jsonb_build_object('complete',true,'userId',uid,'revision',coalesce(row.revision::text,'empty'),
    'kind',case when row.user_id is null then 'empty' else 'snapshot' end,'archive',row.archive,
    'coverage',jsonb_build_object('core',array['executionLogs','accounts','currentAccountId','accountDataById','user','onboarding','customAreas','customSubareas','linkedSubareasByAreaId','actions','tasks','habits','cycleSequences','sequenceMemberships','commitments','projects','quests','drafts'],
      'fitness',array['customExercises','templates','activeNativeSession','nativeHistory','nativeCheckins','bodyMeasurements','ratings']));
end $function$;
commit;
