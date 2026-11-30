import { accountDigest } from './account-intent';
import { inspectProgressBackup, type ProgressSnapshot } from './progress-backup';
import { decodeRestoreJournalPayload, encodeRestoreJournalPayload } from './restore-journal-codec';

/**
 * Copy of the archive of the last revision this device and the account agreed
 * on: the common ancestor that lets the automatic merge tell "removed here"
 * from "created there". Compressed, keyed by the archive hash held in the
 * binding, and always optional: a missing, stale or unreadable copy only makes
 * the next merge fall back to the union rules (nothing is lost).
 */
export const ACCOUNT_SYNC_BASE_KEY = 'conselho-elemental-account-sync-base-v1';
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem' | 'removeItem'>;

export async function saveSyncBase(storage: Storage, archive: string, archiveSha256: string): Promise<void> {
  try {
    const payload = await encodeRestoreJournalPayload(archive);
    storage.setItem(ACCOUNT_SYNC_BASE_KEY, JSON.stringify({ archiveSha256, payload }));
  } catch {
    // Quota or compression failure: the base is an optimisation, never a requirement.
    try { storage.removeItem(ACCOUNT_SYNC_BASE_KEY); } catch { /* nothing else to do */ }
  }
}

export function hasSyncBase(storage: Pick<Storage, 'getItem'>, archiveSha256: string): boolean {
  try {
    const raw = storage.getItem(ACCOUNT_SYNC_BASE_KEY);
    return !!raw && (JSON.parse(raw) as { archiveSha256?: unknown }).archiveSha256 === archiveSha256;
  } catch { return false; }
}

export async function loadSyncBase(storage: Pick<Storage, 'getItem'>, archiveSha256: string): Promise<ProgressSnapshot | null> {
  try {
    const raw = storage.getItem(ACCOUNT_SYNC_BASE_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as { archiveSha256?: unknown; payload?: unknown };
    if (value.archiveSha256 !== archiveSha256 || typeof value.payload !== 'string') return null;
    const archive = await decodeRestoreJournalPayload(value.payload);
    if (await accountDigest(archive) !== archiveSha256) return null;
    return (await inspectProgressBackup(archive)).backup;
  } catch { return null; }
}
