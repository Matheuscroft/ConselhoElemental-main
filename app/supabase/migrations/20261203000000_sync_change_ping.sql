-- Stage 6 of the per-record sync (ADR-005; Matheus, 02/12/2026: "siga e faça"): real-time notice.
-- After a send that wrote something, the account's devices get a notice on their own private
-- channel ('sync:' || user id) and read what changed with sync_pull. The notice carries only the
-- account revision, never progress. Only the signed-in account can listen to its channel.
-- Without Supabase Realtime (the test database), the push works as before and no notice goes out.
begin;

create function progress_sync.notify_change(rev bigint) returns void
 language plpgsql
 security definer
 set search_path to ''
as $function$
begin
  if auth.uid() is null or to_regprocedure('realtime.send(jsonb,text,text,boolean)') is null then return; end if;
  perform realtime.send(jsonb_build_object('rev', rev), 'changed', 'sync:' || auth.uid()::text, true);
exception when others then
  -- A notice that could not go out never undoes a send: the other devices still read it on their next sync.
  return;
end
$function$;
revoke all on function progress_sync.notify_change(bigint) from public, anon, authenticated;

create or replace function public.sync_push(p_expected_user_id uuid, p_operation_id uuid, p_changes jsonb) returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare result jsonb;
begin
  result := progress_sync.push(p_expected_user_id, p_operation_id, p_changes);
  if jsonb_array_length(coalesce(result->'applied', '[]'::jsonb)) > 0 then
    perform progress_sync.notify_change((result->>'rev')::bigint);
  end if;
  return result;
end
$function$;
revoke all on function public.sync_push(uuid, uuid, jsonb) from public, anon;
grant execute on function public.sync_push(uuid, uuid, jsonb) to authenticated;
comment on function public.sync_push(uuid, uuid, jsonb) is 'ADR-005: applies a batch of per-record changes; conflicts come back per record; idempotent per operation; notifies the account''s devices.';

-- Who may listen: only the account itself, only to its own sync channel.
do $realtime$
begin
  if to_regclass('realtime.messages') is not null then
    execute $policy$
      create policy sync_change_own_account on realtime.messages for select to authenticated
        using (extension = 'broadcast' and realtime.topic() = 'sync:' || (select auth.uid())::text)
    $policy$;
  end if;
end $realtime$;

commit;
