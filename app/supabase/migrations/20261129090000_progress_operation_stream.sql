-- Append-only operation stream foundation for bidirectional account sync.
-- This migration is additive and is NOT applied to the hosted Supabase project.
begin;

do $$
begin
  if to_regnamespace('progress_private') is null
    or to_regclass('progress_private.account_state') is null
    or to_regclass('progress_private.account_receipts') is null
    or to_regprocedure('auth.uid()') is null then
    raise exception 'progress_operation_stream_dependencies' using errcode='55000';
  end if;
end $$;

create table progress_private.account_operations (
  cursor bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  operation_id uuid not null,
  device_id uuid not null,
  device_sequence bigint not null check (device_sequence > 0),
  entity_type text not null check (length(entity_type) between 1 and 512),
  entity_id text not null check (length(entity_id) between 1 and 512),
  mutation text not null check (mutation in ('upsert','delete')),
  base_hash text check (base_hash is null or base_hash ~ '^[a-f0-9]{64}$'),
  payload jsonb,
  created_at timestamptz not null default now(),
  constraint account_operations_shape check (
    (mutation='upsert' and jsonb_typeof(payload)='object') or
    (mutation='delete' and payload is null)
  ),
  constraint account_operations_unique_id unique(user_id,operation_id),
  constraint account_operations_unique_device_sequence unique(user_id,device_id,device_sequence)
);
create index account_operations_user_cursor on progress_private.account_operations(user_id,cursor);
alter table progress_private.account_operations enable row level security;
revoke all on progress_private.account_operations from public, anon, authenticated;

create function progress_private.push_account_operations(expected_user_id uuid, batch jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); item jsonb; saved progress_private.account_operations; result jsonb:='[]'::jsonb;
  op uuid; device uuid; seq bigint; kind text; entity_type text; entity_id text; base text; body jsonb;
begin
  if uid is null or expected_user_id is distinct from uid then raise exception 'progress_auth_required' using errcode='42501'; end if;
  if jsonb_typeof(batch) is distinct from 'array' then
    raise exception 'progress_operations_batch_invalid' using errcode='22023';
  end if;
  if jsonb_array_length(batch)>250 or octet_length(batch::text)>1048576 then
    raise exception 'progress_operations_batch_invalid' using errcode='22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(uid::text,72319));
  for item in select value from jsonb_array_elements(batch) as entries(value) loop
    if jsonb_typeof(item) is distinct from 'object'
      or (select count(*) from jsonb_object_keys(item))<>9
      or not item ?& array['operationId','deviceId','sequence','entityType','entityId','kind','baseHash','payload','createdAt'] then
      raise exception 'progress_operation_invalid' using errcode='22023';
    end if;
    if jsonb_typeof(item->'operationId') is distinct from 'string'
      or jsonb_typeof(item->'deviceId') is distinct from 'string'
      or jsonb_typeof(item->'sequence') is distinct from 'number'
      or jsonb_typeof(item->'entityType') is distinct from 'string'
      or jsonb_typeof(item->'entityId') is distinct from 'string'
      or jsonb_typeof(item->'kind') is distinct from 'string'
      or (item->'baseHash' is distinct from 'null'::jsonb and jsonb_typeof(item->'baseHash') is distinct from 'string')
      or jsonb_typeof(item->'createdAt') is distinct from 'string' then
      raise exception 'progress_operation_invalid' using errcode='22023';
    end if;
    op:=(item->>'operationId')::uuid; device:=(item->>'deviceId')::uuid; seq:=(item->>'sequence')::bigint;
    kind:=item->>'kind'; entity_type:=item->>'entityType'; entity_id:=item->>'entityId';
    base:=nullif(item->>'baseHash',''); body:=item->'payload';
    if seq<1 or entity_type !~ '^[a-z][a-z0-9_./~@-]{0,511}$' or coalesce(length(entity_id),0) not between 1 and 512
      or kind not in ('upsert','delete') or (base is not null and base !~ '^[a-f0-9]{64}$')
      or octet_length(item::text)>262144
      or (kind='upsert' and jsonb_typeof(body) is distinct from 'object')
      or (kind='delete' and body is distinct from 'null'::jsonb) then
      raise exception 'progress_operation_invalid' using errcode='22023';
    end if;
    select * into saved from progress_private.account_operations where user_id=uid and operation_id=op;
    if found then
      if saved.device_id<>device or saved.device_sequence<>seq or saved.entity_type<>entity_type or saved.entity_id<>entity_id
        or saved.mutation<>kind or saved.base_hash is distinct from base or saved.payload is distinct from body then
        raise exception 'progress_operation_reused' using errcode='22023';
      end if;
    else
      insert into progress_private.account_operations(user_id,operation_id,device_id,device_sequence,entity_type,entity_id,mutation,base_hash,payload)
      values(uid,op,device,seq,entity_type,entity_id,kind,base,case when kind='delete' then null else body end)
      returning * into saved;
    end if;
    result:=result||jsonb_build_array(jsonb_build_object('operationId',saved.operation_id,'cursor',saved.cursor));
  end loop;
  return jsonb_build_object('userId',uid,'acknowledged',result);
exception when unique_violation then
  raise exception 'progress_operation_sequence_conflict' using errcode='40001';
end $$;

create function progress_private.pull_account_operations(expected_user_id uuid, after_cursor bigint, max_rows integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); rows jsonb; next_cursor bigint;
begin
  if uid is null or expected_user_id is distinct from uid then raise exception 'progress_auth_required' using errcode='42501'; end if;
  if after_cursor is null or after_cursor<0 or max_rows is null or max_rows not between 1 and 250 then raise exception 'progress_operations_cursor_invalid' using errcode='22023'; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'cursor',cursor,'operationId',operation_id,'deviceId',device_id,'sequence',device_sequence,
    'entityType',entity_type,'entityId',entity_id,'kind',mutation,'baseHash',base_hash,'payload',payload,'createdAt',created_at
  ) order by cursor),'[]'::jsonb),coalesce(max(cursor),after_cursor)
  into rows,next_cursor
  from (select * from progress_private.account_operations where user_id=uid and cursor>after_cursor order by cursor limit max_rows) page;
  return jsonb_build_object('userId',uid,'operations',rows,'nextCursor',next_cursor,'hasMore',jsonb_array_length(rows)=max_rows);
end $$;

revoke all on function progress_private.push_account_operations(uuid,jsonb),progress_private.pull_account_operations(uuid,bigint,integer) from public,anon,authenticated;
grant execute on function progress_private.push_account_operations(uuid,jsonb),progress_private.pull_account_operations(uuid,bigint,integer) to authenticated;
create function public.progress_account_sync_push(p_expected_user_id uuid,p_operations jsonb)
returns jsonb language sql security invoker set search_path='' as $$ select progress_private.push_account_operations(p_expected_user_id,p_operations) $$;
create function public.progress_account_sync_pull(p_expected_user_id uuid,p_after_cursor bigint,p_limit integer)
returns jsonb language sql security invoker set search_path='' as $$ select progress_private.pull_account_operations(p_expected_user_id,p_after_cursor,p_limit) $$;
revoke all on function public.progress_account_sync_push(uuid,jsonb),public.progress_account_sync_pull(uuid,bigint,integer) from public,anon;
grant execute on function public.progress_account_sync_push(uuid,jsonb),public.progress_account_sync_pull(uuid,bigint,integer) to authenticated;
comment on table progress_private.account_operations is 'Append-only per-user mutation stream. Clients must not merge/apply operations until the domain reducer handles conflicts and receipt dependencies.';
commit;
