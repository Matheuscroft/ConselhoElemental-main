/**
 * The account side of the per-record sync (ADR-005): `sync_push` and `sync_pull`, through an
 * explicitly supplied Supabase client. A failure that may pass by itself (no connection, server
 * hiccup) is an `AccountTransientError`, retried by the sync; the rest stop it.
 */
import { ACCOUNT_TRANSIENT_ERROR, type AccountRpcClient } from '@/lib/backup/account-transport';
import { SYNC_TABLES } from './records';
import { RecordSyncBlocked, type PullResult, type PushResult, type RemoteRow, type SyncChange, type SyncTransport } from './record-sync';

type Data = Record<string, unknown>;
const record = (value: unknown): value is Data => !!value && typeof value === 'object' && !Array.isArray(value);
const transient = (message: string): never => { const error = new Error(message); error.name = ACCOUNT_TRANSIENT_ERROR; throw error; };
const tables: readonly string[] = SYNC_TABLES;

function remoteRow(value: unknown): RemoteRow {
  if (!record(value) || !tables.includes(value.table as string) || typeof value.id !== 'string' || typeof value.rev !== 'number' || !record(value.data)
    || typeof value.position !== 'number' || !(value.kind === null || typeof value.kind === 'string') || !(value.parentId === null || typeof value.parentId === 'string')
    || !(value.deletedAt === null || typeof value.deletedAt === 'string')) {
    throw new RecordSyncBlocked('A conta respondeu num formato inesperado.');
  }
  return value as unknown as RemoteRow;
}

export function createSyncTransport(client: AccountRpcClient, userId: string): SyncTransport {
  async function call(name: 'sync_push' | 'sync_pull', args: Data): Promise<Data> {
    let result;
    try { result = await client.rpc(name, args); }
    catch { return transient('Sem conexão com a conta. Suas edições continuam neste aparelho.'); }
    if (result.error) {
      const message = record(result.error) && typeof result.error.message === 'string' ? result.error.message : '';
      if (message.includes('progress_auth_required')) throw new RecordSyncBlocked('Entre novamente na conta para voltar a sincronizar. Suas edições continuam neste aparelho.');
      if (message.includes('sync_invalid_request') || message.includes('sync_operation_reused')) throw new RecordSyncBlocked('A conta recusou o envio deste aparelho. Suas edições continuam aqui.');
      if (message.includes('progress_release_closed')) throw new RecordSyncBlocked('A sincronização está fechada no servidor. Suas edições continuam neste aparelho.');
      return transient('A conta não respondeu agora. Suas edições continuam neste aparelho; tentando de novo em instantes.');
    }
    if (!record(result.data)) throw new RecordSyncBlocked('A conta respondeu num formato inesperado.');
    return result.data;
  }
  return {
    async push(operationId: string, changes: SyncChange[]): Promise<PushResult> {
      const data = await call('sync_push', { p_expected_user_id: userId, p_operation_id: operationId, p_changes: changes });
      if (typeof data.rev !== 'number' || !Array.isArray(data.applied) || !Array.isArray(data.conflicts) || !Array.isArray(data.rejected)) {
        throw new RecordSyncBlocked('A conta respondeu num formato inesperado.');
      }
      return {
        rev: data.rev,
        applied: data.applied as PushResult['applied'],
        conflicts: (data.conflicts as Data[]).map(item => ({ table: item.table, id: item.id, current: item.current === null ? null : remoteRow(item.current) })) as PushResult['conflicts'],
        rejected: data.rejected as PushResult['rejected'],
      };
    },
    async pull(since: number, limit: number): Promise<PullResult> {
      const data = await call('sync_pull', { p_expected_user_id: userId, p_since: since, p_limit: limit });
      if (!Array.isArray(data.rows) || typeof data.next !== 'number' || typeof data.more !== 'boolean') throw new RecordSyncBlocked('A conta respondeu num formato inesperado.');
      return { rows: data.rows.map(remoteRow), next: data.next, more: data.more };
    },
  };
}
