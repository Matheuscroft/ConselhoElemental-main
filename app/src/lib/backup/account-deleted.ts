/**
 * Was this account deleted on another device? (Matheus, 01/12/2026: after a deletion every device
 * erases its copy.) The server keeps only a marker of deleted accounts
 * (supabase/migrations/20261201180000_account_deleted_marker.sql) and answers yes or no for an id.
 *
 * Only a clear "yes" from the server counts: no connection, an error or anything unexpected is
 * "no", so a device never erases its progress over a doubt.
 */
export const ACCOUNT_DELETED_NOTICE_KEY = 'conselho-elemental-account-deleted-notice';

export async function accountWasDeleted(config: { url?: string; key?: string }, userId: string, fetchImpl: typeof fetch = fetch): Promise<boolean> {
  if (!config.url || !config.key || !/^[0-9a-f-]{36}$/i.test(userId)) return false;
  try {
    const response = await fetchImpl(`${config.url.replace(/\/+$/, '')}/rest/v1/rpc/account_was_deleted`, {
      method: 'POST',
      headers: { apikey: config.key, Authorization: `Bearer ${config.key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_user_id: userId }),
    });
    if (!response.ok) return false;
    return (await response.json()) === true;
  } catch {
    return false;
  }
}

/** The notice the sign-in screen shows once, after this device erased a deleted account's copy. */
export function takeAccountDeletedNotice(storage: Pick<Storage, 'getItem' | 'removeItem'> | undefined): boolean {
  try {
    if (storage?.getItem(ACCOUNT_DELETED_NOTICE_KEY) !== '1') return false;
    storage.removeItem(ACCOUNT_DELETED_NOTICE_KEY);
    return true;
  } catch {
    return false;
  }
}

/** The same question, with this build's account server. */
export function accountWasDeletedHere(userId: string): Promise<boolean> {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
  return accountWasDeleted({ url: env.VITE_SUPABASE_URL, key: env.VITE_SUPABASE_ANON_KEY }, userId);
}
