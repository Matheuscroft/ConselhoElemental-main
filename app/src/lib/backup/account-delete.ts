import type { AccountRpcClient } from './account-transport';
import { clearThisDevice, deleteLocalDatabases, type StorageLike } from './device-repair';

/** Must match `public.account_delete_self` (supabase/migrations/20261130180000_account_delete_self.sql). */
export const ACCOUNT_DELETE_PHRASE = 'EXCLUIR MINHA CONTA';

/**
 * Deletes the signed-in person's account and everything stored for it on the
 * server (Matheus, 30/11/2026: "depois de excluir apaga tudo"). The server only
 * accepts the caller's own id and the exact phrase; nothing else can be named.
 */
export async function deleteAccountOnServer(client: AccountRpcClient, userId: string): Promise<void> {
  let result;
  try { result = await client.rpc('account_delete_self', { p_expected_user_id: userId, p_confirmation: ACCOUNT_DELETE_PHRASE }); }
  catch { throw new Error('Sem conexão com a conta. Nada foi excluído; tente de novo com internet.'); }
  const data = result?.data as { deleted?: unknown } | null | undefined;
  if (result?.error || !data || data.deleted !== true) throw new Error('Não foi possível excluir a conta agora. Nada foi excluído.');
}

/** After the account is gone, this device forgets it too: progress, access, photos. */
export async function wipeThisDevice(win: { localStorage: StorageLike & { settled?: () => Promise<void> }; sessionStorage: StorageLike; indexedDB?: IDBFactory }): Promise<void> {
  clearThisDevice(win.localStorage, win.sessionStorage);
  // The progress kept in IndexedDB is emptied by `clear` too; its writes finish before the databases go.
  await win.localStorage.settled?.();
  await deleteLocalDatabases(win.indexedDB);
}
