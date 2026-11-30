import { accountDigest } from './account-intent';
import { inspectProgressBackup, type ProgressSnapshot } from './progress-backup';
import { decodeRestoreJournalPayload, encodeRestoreJournalPayload } from './restore-journal-codec';

/**
 * Copy of the archive of the last revision this device and the account agreed
 * on: the common ancestor that lets the automatic merge tell "removed here"
 * from "created there". Compressed, keyed by the archive hash held in the
 * binding, and always optional: a missing, stale or unreadable copy only makes
 * the next merge fall back to the union rules (nothing is lost).
 *
 * Kept in IndexedDB (item 6, 30/11/2026), so it does not compete with the
 * progress itself for the small localStorage quota (iPhone). localStorage is
 * only the fallback where IndexedDB is missing or fails, and where a base saved
 * by an earlier version is still read once.
 */
export const ACCOUNT_SYNC_BASE_KEY = 'conselho-elemental-account-sync-base-v1';
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** Where the base lives when not in localStorage. */
export interface SyncBaseBox { get(): Promise<string | null>; set(value: string): Promise<void>; clear(): Promise<void> }

const DATABASE = 'conselho-elemental-sync', STORE = 'base', KEY = 'current';
let connection: Promise<IDBDatabase> | null = null;
function open(factory: IDBFactory): Promise<IDBDatabase> {
  connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = factory.open(DATABASE, 1);
    request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE); };
    request.onsuccess = () => {
      const db = request.result;
      // Deleted elsewhere (account deletion, device repair): reopen next time.
      db.onversionchange = () => { db.close(); connection = null; };
      resolve(db);
    };
    request.onerror = () => { connection = null; reject(request.error); };
    request.onblocked = () => { connection = null; reject(new Error('blocked')); };
  });
  return connection;
}
function run<T>(factory: IDBFactory, mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest): Promise<T> {
  return open(factory).then(db => new Promise<T>((resolve, reject) => {
    const transaction = db.transaction(STORE, mode), request = action(transaction.objectStore(STORE));
    transaction.oncomplete = () => resolve(request.result as T);
    transaction.onerror = transaction.onabort = () => reject(transaction.error ?? request.error);
  }));
}
function indexedBox(factory: IDBFactory): SyncBaseBox {
  return {
    get: () => run<unknown>(factory, 'readonly', store => store.get(KEY)).then(value => typeof value === 'string' ? value : null),
    set: value => run<unknown>(factory, 'readwrite', store => store.put(value, KEY)).then(() => {}),
    clear: () => run<unknown>(factory, 'readwrite', store => store.delete(KEY)).then(() => {}),
  };
}

let override: SyncBaseBox | null | undefined;
/** Tests choose the box (`null`: none, localStorage only). */
export function useSyncBaseBox(box: SyncBaseBox | null | undefined): void { override = box; }
function box(): SyncBaseBox | null {
  if (override !== undefined) return override;
  return typeof indexedDB === 'undefined' ? null : indexedBox(indexedDB);
}

export async function saveSyncBase(storage: Storage, archive: string, archiveSha256: string): Promise<void> {
  let record: string;
  try { record = JSON.stringify({ archiveSha256, payload: await encodeRestoreJournalPayload(archive) }); }
  catch { return; }
  const target = box();
  if (target) {
    try {
      await target.set(record);
      // The copy an earlier version left in localStorage is no longer needed there.
      try { storage.removeItem(ACCOUNT_SYNC_BASE_KEY); } catch { /* nothing else to do */ }
      return;
    } catch { /* IndexedDB refused (private mode, quota): fall back below */ }
  }
  try { storage.setItem(ACCOUNT_SYNC_BASE_KEY, record); }
  catch {
    // Quota: the base is an optimisation, never a requirement.
    try { storage.removeItem(ACCOUNT_SYNC_BASE_KEY); } catch { /* nothing else to do */ }
  }
}

/** The stored record: IndexedDB first, then localStorage (fallback or a base saved by an earlier version). */
async function stored(storage: Pick<Storage, 'getItem'>): Promise<{ archiveSha256?: unknown; payload?: unknown } | null> {
  const source = box();
  let raw: string | null = null;
  if (source) { try { raw = await source.get(); } catch { raw = null; } }
  if (raw === null) { try { raw = storage.getItem(ACCOUNT_SYNC_BASE_KEY); } catch { raw = null; } }
  if (!raw) return null;
  try { return JSON.parse(raw) as { archiveSha256?: unknown; payload?: unknown }; } catch { return null; }
}

export async function hasSyncBase(storage: Pick<Storage, 'getItem'>, archiveSha256: string): Promise<boolean> {
  return (await stored(storage))?.archiveSha256 === archiveSha256;
}

export async function loadSyncBase(storage: Pick<Storage, 'getItem'>, archiveSha256: string): Promise<ProgressSnapshot | null> {
  try {
    const value = await stored(storage);
    if (!value || value.archiveSha256 !== archiveSha256 || typeof value.payload !== 'string') return null;
    const archive = await decodeRestoreJournalPayload(value.payload);
    if (await accountDigest(archive) !== archiveSha256) return null;
    return (await inspectProgressBackup(archive)).backup;
  } catch { return null; }
}

/** Forgets the base everywhere (switching accounts on this device). */
export async function clearSyncBase(storage: Pick<Storage, 'removeItem'>): Promise<void> {
  try { storage.removeItem(ACCOUNT_SYNC_BASE_KEY); } catch { /* nothing else to do */ }
  const target = box();
  if (target) { try { await target.clear(); } catch { /* a stale base is never used: it is keyed by the archive hash */ } }
}
