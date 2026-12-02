/**
 * Where a device keeps its per-record base (ADR-005, stage 4): the last version of each record it
 * and the account agreed on, with the account's revision, and the cursor. One entry per account,
 * in IndexedDB (it can grow with the progress; localStorage is small on the iPhone).
 *
 * Where IndexedDB is missing or refuses (private mode, quota), the base lives in memory for this
 * page. Nothing is lost that way: without a base the next sync unites both sides, at the cost of a
 * deletion made elsewhere coming back once (the same rule the account always had without a base).
 */
import type { BaseEntry, BaseStore, SyncBase } from './record-sync';

export const RECORD_BASE_DATABASE = 'conselho-elemental-record-sync';
const STORE = 'base';
const memory = new Map<string, SyncBase>();
const connections = new WeakMap<IDBFactory, Promise<IDBDatabase>>();

function open(factory: IDBFactory): Promise<IDBDatabase> {
  let connection = connections.get(factory);
  if (!connection) {
    connection = new Promise<IDBDatabase>((resolve, reject) => {
      const request = factory.open(RECORD_BASE_DATABASE, 1);
      request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE); };
      request.onsuccess = () => {
        const db = request.result;
        // Deleted elsewhere (account deletion, device repair): reopen next time.
        db.onversionchange = () => { db.close(); connections.delete(factory); };
        resolve(db);
      };
      request.onerror = () => { connections.delete(factory); reject(request.error); };
      request.onblocked = () => { connections.delete(factory); reject(new Error('blocked')); };
    });
    connections.set(factory, connection);
  }
  return connection;
}
function run<T>(factory: IDBFactory, mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest): Promise<T> {
  return open(factory).then(db => new Promise<T>((resolve, reject) => {
    const transaction = db.transaction(STORE, mode), request = action(transaction.objectStore(STORE));
    transaction.oncomplete = () => resolve(request.result as T);
    transaction.onerror = transaction.onabort = () => reject(transaction.error ?? request.error);
  }));
}

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
/** A stored base that is not exactly this shape is ignored (the next sync unites, nothing is lost). */
function valid(value: unknown): SyncBase | null {
  if (!record(value) || !Number.isSafeInteger(value.cursor) || (value.cursor as number) < 0 || !record(value.entries)) return null;
  for (const entry of Object.values(value.entries)) {
    if (!record(entry) || !Number.isSafeInteger(entry.rev) || !(entry.row === null || record(entry.row))) return null;
  }
  return { cursor: value.cursor as number, entries: value.entries as Record<string, BaseEntry> };
}

export function recordBaseStore(userId: string, factory: IDBFactory | undefined = globalThis.indexedDB): BaseStore {
  return {
    async load() {
      if (factory) {
        try { const stored = valid(await run<unknown>(factory, 'readonly', store => store.get(userId))); if (stored) return stored; }
        catch { /* fall back to this page's copy */ }
      }
      const kept = memory.get(userId);
      return kept ? structuredClone(kept) : null;
    },
    async save(base) {
      memory.set(userId, structuredClone(base));
      if (!factory) return;
      try { await run<unknown>(factory, 'readwrite', store => store.put(base, userId)); }
      catch { /* kept in memory for this page */ }
    },
  };
}

/** Forgets every account's base on this device (switching accounts). */
export async function clearRecordBases(factory: IDBFactory | undefined = globalThis.indexedDB): Promise<void> {
  memory.clear();
  if (!factory) return;
  try { await run<unknown>(factory, 'readwrite', store => store.clear()); }
  catch { /* a base of another account is keyed by its id and never read for this one */ }
}
