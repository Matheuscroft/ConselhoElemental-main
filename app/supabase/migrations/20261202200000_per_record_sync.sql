-- Per-record sync, stage 2 (ADR-005, approved by Matheus on 02/12/2026).
-- One row per record, in the tables of the canonical model (docs/01-Domain-Core/00-Entidades.md),
-- written and read only through two functions:
-- * sync_push(operation, changes): applies a batch of changes in one transaction. A change whose
--   base revision is not the row's current one comes back as a conflict, with the current row.
--   Repeating an operation returns the same result and writes nothing.
-- * sync_pull(since, limit): the rows written after a revision, in order, deletions included.
-- Each account has one counter (`rev`): every write takes the next number, under the account's
-- lock, so reading "everything after N" never skips a write.
-- Nothing in the app uses these tables yet (stage 3). The archive tables are not touched.
begin;
create schema progress_sync;
revoke all on schema progress_sync from public, anon, authenticated;
grant usage on schema progress_sync to authenticated;

create table progress_sync.accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  rev bigint not null default 0 check (rev >= 0)
);
create table progress_sync.operations (
  user_id uuid not null references auth.users(id) on delete cascade,
  operation_id uuid not null,
  request_sha256 text not null check (request_sha256 ~ '^[a-f0-9]{64}$'),
  result jsonb not null,
  created_at timestamptz not null default now(),
  primary key (user_id, operation_id)
);

-- The tables of the model: same columns, the record itself in `data`.
do $$
declare t text;
begin
  foreach t in array array['profile','actions','goals','goal_items','sequences','sequence_items','events','drafts',
    'custom_areas','workout_exercises','workout_templates','workout_sessions','body_measurements','workout_ratings'] loop
    execute format($table$
      create table progress_sync.%1$I (
        user_id uuid not null references auth.users(id) on delete cascade,
        id text not null check (char_length(id) between 1 and 200),
        kind text check (char_length(kind) <= 200),
        parent_id text check (char_length(parent_id) <= 200),
        position integer not null default 0,
        rev bigint not null check (rev > 0),
        updated_at timestamptz not null default now(),
        deleted_at timestamptz,
        data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 1048576),
        primary key (user_id, id)
      )$table$, t);
    execute format('create index %I on progress_sync.%I (user_id, rev)', t || '_by_rev', t);
    execute format('alter table progress_sync.%I enable row level security', t);
    execute format('revoke all on progress_sync.%I from public, anon, authenticated', t);
  end loop;
end $$;
alter table progress_sync.accounts enable row level security;
alter table progress_sync.operations enable row level security;
revoke all on progress_sync.accounts, progress_sync.operations from public, anon, authenticated;

-- What each table accepts as `kind`.
alter table progress_sync.profile add check (id = 'profile' and kind is null and parent_id is null);
alter table progress_sync.actions add check (kind in ('task','habit'));
alter table progress_sync.goals add check (kind in ('journey','work','mission'));
alter table progress_sync.goal_items add check (kind in ('tasks','habits','quests') and parent_id is not null);
alter table progress_sync.sequences add check (kind in ('rotation','commitment'));
alter table progress_sync.events add check (kind in ('cycle_completion','daily_entry','task_completion','execution','goal_bonus','clarity','day_close'));
alter table progress_sync.custom_areas add check (kind in ('area','subarea'));
alter table progress_sync.workout_sessions add check (kind in ('done','checkin','active'));

-- One ciclo, one day, one completion (Matheus, 30/11/2026), now kept by the database:
-- a second completion of the same ciclo for the same day, from another device, is refused.
create unique index events_one_completion_per_day on progress_sync.events (user_id, parent_id, (data->>'dateKey'))
  where kind = 'cycle_completion' and deleted_at is null and data ? 'dateKey';

create function progress_sync.tables() returns text[] language sql immutable set search_path = '' as $$
  select array['profile','actions','goals','goal_items','sequences','sequence_items','events','drafts',
    'custom_areas','workout_exercises','workout_templates','workout_sessions','body_measurements','workout_ratings']
$$;

create function progress_sync.push(expected_user_id uuid, operation_id uuid, changes jsonb)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  uid uuid := auth.uid(); digest text; saved progress_sync.operations; change jsonb; tbl text; rid text;
  base bigint; current_rev bigint; current_row jsonb; next_rev bigint; deleting boolean;
  applied jsonb := '[]'; conflicts jsonb := '[]'; rejected jsonb := '[]'; result jsonb;
begin
  if uid is null or expected_user_id is distinct from uid then raise exception 'progress_auth_required' using errcode='42501'; end if;
  if not (select writes_enabled from progress_private.release_gate where singleton) then raise exception 'progress_release_closed' using errcode='55000'; end if;
  if operation_id is null or jsonb_typeof(changes) is distinct from 'array' or jsonb_array_length(changes) > 500 then
    raise exception 'sync_invalid_request' using errcode='22023';
  end if;
  -- Every change is checked before anything is written.
  -- (Step by step: SQL does not promise to stop an `or` at the first true part, so no cast runs before its type is known.)
  for change in select value from jsonb_array_elements(changes) loop
    if jsonb_typeof(change) is distinct from 'object' then raise exception 'sync_invalid_request' using errcode='22023'; end if;
    if coalesce(change->>'table' = any(progress_sync.tables()), false) is false
      or jsonb_typeof(change->'id') is distinct from 'string'
      or coalesce(jsonb_typeof(change->'baseRev'), 'missing') not in ('null','number')
      or coalesce(jsonb_typeof(change->'kind'), 'missing') not in ('null','string')
      or coalesce(jsonb_typeof(change->'parentId'), 'missing') not in ('null','string')
      or jsonb_typeof(change->'position') is distinct from 'number'
      or coalesce(jsonb_typeof(change->'data'), 'missing') not in ('null','object')
    then raise exception 'sync_invalid_request' using errcode='22023'; end if;
    if char_length(change->>'id') not between 1 and 200
      or (change->>'position')::numeric % 1 <> 0 or abs((change->>'position')::numeric) > 2000000000
    then raise exception 'sync_invalid_request' using errcode='22023'; end if;
    if jsonb_typeof(change->'baseRev') = 'number' then
      if (change->>'baseRev')::numeric < 1 or (change->>'baseRev')::numeric % 1 <> 0 or (change->>'baseRev')::numeric > 9000000000000000000 then
        raise exception 'sync_invalid_request' using errcode='22023';
      end if;
    end if;
  end loop;
  digest := encode(sha256(convert_to(changes::text,'UTF8')),'hex');
  perform pg_advisory_xact_lock(hashtextextended(uid::text,72319));
  select * into saved from progress_sync.operations o where o.user_id = uid and o.operation_id = push.operation_id;
  if found then
    if saved.request_sha256 <> digest then raise exception 'sync_operation_reused' using errcode='22023'; end if;
    return saved.result;
  end if;
  insert into progress_sync.accounts(user_id) values (uid) on conflict (user_id) do nothing;
  select a.rev into next_rev from progress_sync.accounts a where a.user_id = uid for update;

  for change in select value from jsonb_array_elements(changes) loop
    tbl := change->>'table'; rid := change->>'id';
    base := case when jsonb_typeof(change->'baseRev') = 'number' then (change->>'baseRev')::bigint end;
    deleting := jsonb_typeof(change->'data') = 'null';
    execute format('select t.rev, jsonb_build_object(''table'',%L,''id'',t.id,''kind'',t.kind,''parentId'',t.parent_id,''position'',t.position,''rev'',t.rev,''updatedAt'',t.updated_at,''deletedAt'',t.deleted_at,''data'',t.data) from progress_sync.%I t where t.user_id = $1 and t.id = $2', tbl, tbl)
      into current_rev, current_row using uid, rid;
    if current_rev is distinct from base then
      -- Another device wrote this record after the version this change started from.
      conflicts := conflicts || jsonb_build_array(jsonb_build_object('table', tbl, 'id', rid, 'current', current_row));
      continue;
    end if;
    if deleting and current_rev is null then
      applied := applied || jsonb_build_array(jsonb_build_object('table', tbl, 'id', rid, 'rev', null));
      continue;
    end if;
    next_rev := next_rev + 1;
    begin
      if deleting then
        -- The record leaves; a mark stays so the other devices learn it was deleted.
        execute format('update progress_sync.%I set rev = $3, deleted_at = now(), updated_at = now(), data = ''{}''::jsonb where user_id = $1 and id = $2', tbl)
          using uid, rid, next_rev;
      else
        execute format('insert into progress_sync.%I as t (user_id, id, kind, parent_id, position, rev, data) values ($1, $2, $3, $4, $5, $6, $7)
          on conflict (user_id, id) do update set kind = excluded.kind, parent_id = excluded.parent_id, position = excluded.position,
          rev = excluded.rev, data = excluded.data, deleted_at = null, updated_at = now()', tbl)
          using uid, rid, change->>'kind', change->>'parentId', (change->>'position')::integer, next_rev, change->'data';
      end if;
      applied := applied || jsonb_build_array(jsonb_build_object('table', tbl, 'id', rid, 'rev', next_rev));
    exception
      when unique_violation then
        next_rev := next_rev - 1;
        rejected := rejected || jsonb_build_array(jsonb_build_object('table', tbl, 'id', rid, 'reason', 'duplicate_completion'));
      when check_violation or not_null_violation then
        raise exception 'sync_invalid_request' using errcode='22023';
    end;
  end loop;

  update progress_sync.accounts set rev = next_rev where user_id = uid;
  result := jsonb_build_object('rev', next_rev, 'applied', applied, 'conflicts', conflicts, 'rejected', rejected);
  insert into progress_sync.operations(user_id, operation_id, request_sha256, result) values (uid, operation_id, digest, result);
  return result;
end
$function$;

create function progress_sync.pull(expected_user_id uuid, since bigint, max_rows integer)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare uid uuid := auth.uid(); query text; found_rows jsonb;
begin
  if uid is null or expected_user_id is distinct from uid then raise exception 'progress_auth_required' using errcode='42501'; end if;
  if since is null or since < 0 or max_rows is null or max_rows not between 1 and 5000 then raise exception 'sync_invalid_request' using errcode='22023'; end if;
  select string_agg(format('select %L as tbl, id, kind, parent_id, position, rev, updated_at, deleted_at, data from progress_sync.%I where user_id = $1 and rev > $2', t, t), ' union all ')
    into query from unnest(progress_sync.tables()) as t;
  execute 'select coalesce(jsonb_agg(jsonb_build_object(''table'', r.tbl, ''id'', r.id, ''kind'', r.kind, ''parentId'', r.parent_id, ''position'', r.position,
      ''rev'', r.rev, ''updatedAt'', r.updated_at, ''deletedAt'', r.deleted_at, ''data'', r.data) order by r.rev), ''[]''::jsonb)
    from (select * from (' || query || ') u order by u.rev limit $3) r'
    into found_rows using uid, since, max_rows;
  return jsonb_build_object('rows', found_rows,
    'next', coalesce((found_rows->-1->>'rev')::bigint, since),
    'more', jsonb_array_length(found_rows) = max_rows);
end
$function$;

revoke all on all functions in schema progress_sync from public, anon, authenticated;
grant execute on function progress_sync.push(uuid, uuid, jsonb), progress_sync.pull(uuid, bigint, integer), progress_sync.tables() to authenticated;
create function public.sync_push(p_expected_user_id uuid, p_operation_id uuid, p_changes jsonb) returns jsonb
  language sql security invoker set search_path = '' as $$ select progress_sync.push(p_expected_user_id, p_operation_id, p_changes) $$;
create function public.sync_pull(p_expected_user_id uuid, p_since bigint, p_limit integer default 1000) returns jsonb
  language sql security invoker set search_path = '' as $$ select progress_sync.pull(p_expected_user_id, p_since, p_limit) $$;
revoke all on function public.sync_push(uuid, uuid, jsonb), public.sync_pull(uuid, bigint, integer) from public, anon;
grant execute on function public.sync_push(uuid, uuid, jsonb), public.sync_pull(uuid, bigint, integer) to authenticated;
comment on function public.sync_push(uuid, uuid, jsonb) is 'ADR-005: applies a batch of per-record changes; conflicts come back per record; idempotent per operation.';
comment on function public.sync_pull(uuid, bigint, integer) is 'ADR-005: rows written after a revision, in order, deletions included.';
commit;
