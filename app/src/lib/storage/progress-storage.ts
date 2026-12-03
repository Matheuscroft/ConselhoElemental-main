/**
 * Where the progress itself lives (PENDENCIAS item 6; Matheus, 02/12/2026: "fazer as duas").
 *
 * The two stores (`STORE_KEYS`) live in IndexedDB, which is not bound by localStorage's ~5 MB.
 * Everything else (links, journals, preferences) stays in localStorage. The app reads and writes
 * the progress synchronously, as it always did: this page keeps a copy in memory, loaded once at
 * opening (`openProgressStorage`), and every write goes to memory at once and to IndexedDB right
 * after, in order.
 *
 * - The first opening moves the stores out of localStorage: copied to IndexedDB, read back, and
 *   only then removed from localStorage.
 * - Other tabs of the app hear each write (BroadcastChannel) and receive it as a `storage` event,
 *   exactly what a localStorage write used to give them.
 * - Where IndexedDB is missing or refuses (private mode, an old browser), the stores stay in
 *   localStorage, as before.
 */

export const PROGRESS_DATABASE = 'conselho-elemental-progress';
const OBJECTS = 'stores';
const CHANNEL = 'conselho-elemental-progress';
/** The two stores (`STORE_KEYS` in progress-backup.ts; kept literal so opening the app loads nothing else). */
export const PROGRESS_KEYS: readonly string[] = ['conselho-elemental-storage', 'dominio-do-mago-workout-storage-v1'];
const KEYS = PROGRESS_KEYS;
const isProgressKey = (key: string) => KEYS.includes(key);

/** The part of `Storage` the app uses, all synchronous. */
export interface ProgressStorage {
  readonly length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  clear(): void;
  /** Resolves when every write made so far reached IndexedDB (or failed and stayed in localStorage). */
  settled(): Promise<void>;
  readonly place: 'indexeddb' | 'localstorage';
}

interface Surface {
  localStorage: Storage;
  indexedDB?: IDBFactory;
  BroadcastChannel?: typeof BroadcastChannel;
  dispatchEvent?: (event: Event) => boolean;
  StorageEvent?: typeof StorageEvent;
}

function request<T>(action: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => { action.onsuccess = () => resolve(action.result); action.onerror = () => reject(action.error); });
}
function openDatabase(factory: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const opening = factory.open(PROGRESS_DATABASE, 1);
    opening.onupgradeneeded = () => { if (!opening.result.objectStoreNames.contains(OBJECTS)) opening.result.createObjectStore(OBJECTS); };
    opening.onsuccess = () => resolve(opening.result);
    opening.onerror = () => reject(opening.error);
    opening.onblocked = () => reject(new Error('blocked'));
  });
}
function transact(db: IDBDatabase, mode: IDBTransactionMode, action: (store: IDBObjectStore) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(OBJECTS, mode);
    action(transaction.objectStore(OBJECTS));
    transaction.oncomplete = () => resolve();
    transaction.onerror = transaction.onabort = () => reject(transaction.error);
  });
}

/** localStorage as it always was: the fallback, and what tests and tools get by default. */
function inLocalStorage(local: Storage): ProgressStorage {
  return {
    get length() { return local.length; },
    key: index => local.key(index),
    getItem: key => local.getItem(key),
    setItem: (key, value) => local.setItem(key, value),
    removeItem: key => local.removeItem(key),
    clear: () => local.clear(),
    settled: () => Promise.resolve(),
    place: 'localstorage',
  };
}

let opened: ProgressStorage | null = null;

/** The progress storage of this page. Before `openProgressStorage` finishes, it is plain localStorage. */
export function progressStorage(): ProgressStorage {
  return opened ?? inLocalStorage(pageLocalStorage());
}
/**
 * The page's `window.localStorage`, as zustand's default storage read it (a test may hand in its own
 * window). Outside a page with storage, a copy in memory: nothing is kept, as zustand did there.
 */
const outsideAPage = new Map<string, string>();
function pageLocalStorage(): Storage {
  if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  if (typeof localStorage !== 'undefined' && typeof localStorage?.setItem === 'function') return localStorage;
  return {
    get length() { return outsideAPage.size; },
    key: (index: number) => [...outsideAPage.keys()][index] ?? null,
    getItem: (key: string) => outsideAPage.get(key) ?? null,
    setItem: (key: string, value: string) => { outsideAPage.set(key, String(value)); },
    removeItem: (key: string) => { outsideAPage.delete(key); },
    clear: () => outsideAPage.clear(),
  } as Storage;
}

/** Opens the progress storage once per page, before anything reads the progress. */
export async function openProgressStorage(surface: Surface = globalThis as unknown as Surface): Promise<ProgressStorage> {
  if (opened) return opened;
  opened = await createProgressStorage(surface);
  return opened;
}

/** Exported for tests: a progress storage over the given browser surface. */
export async function createProgressStorage(surface: Surface): Promise<ProgressStorage> {
  const local = surface.localStorage;
  if (!surface.indexedDB) return inLocalStorage(local);
  let db: IDBDatabase;
  const memory = new Map<string, string>();
  try {
    db = await openDatabase(surface.indexedDB);
    // Every request of a transaction is made before the first wait, so the transaction stays open.
    const read = db.transaction(OBJECTS, 'readonly').objectStore(OBJECTS);
    const stored = await Promise.all(KEYS.map(key => request(read.get(key))));
    KEYS.forEach((key, index) => { const value = stored[index]; if (typeof value === 'string') memory.set(key, value); });
    // First opening with this version: the stores move out of localStorage, read back before removal.
    const moving = KEYS.filter(key => !memory.has(key) && local.getItem(key) !== null);
    if (moving.length) {
      await transact(db, 'readwrite', store => { for (const key of moving) store.put(local.getItem(key), key); });
      const check = db.transaction(OBJECTS, 'readonly').objectStore(OBJECTS);
      const written = await Promise.all(moving.map(key => request(check.get(key))));
      moving.forEach((key, index) => {
        const value = local.getItem(key)!;
        if (written[index] !== value) throw new Error('progress-not-moved');
        memory.set(key, value);
      });
      for (const key of moving) local.removeItem(key);
    }
  } catch {
    // IndexedDB refused: the progress stays where it was.
    return inLocalStorage(local);
  }
  db.onversionchange = () => { db.close(); }; // deleted elsewhere (account deletion, repair): this page is leaving anyway
  let queue: Promise<void> = Promise.resolve();
  const save = (key: string, value: string | null) => {
    queue = queue.then(() => transact(db, 'readwrite', store => { if (value === null) store.delete(key); else store.put(value, key); }))
      .catch(() => {
        // IndexedDB failed after opening (quota, closed): keep this write in localStorage so it is not lost.
        try { if (value === null) local.removeItem(key); else local.setItem(key, value); } catch { /* nothing else to try */ }
      });
  };
  const channel = surface.BroadcastChannel ? new surface.BroadcastChannel(CHANNEL) : null;
  // Outside a browser (tests, tools) the channel must not keep the process alive.
  (channel as unknown as { unref?: () => void } | null)?.unref?.();
  const announce = (key: string | null, value: string | null) => { try { channel?.postMessage({ key, value }); } catch { /* other tabs reload on their next opening */ } };
  channel?.addEventListener('message', event => {
    const data = (event as MessageEvent).data as { key?: unknown; value?: unknown } | null;
    if (!data || !(data.key === null || (typeof data.key === 'string' && isProgressKey(data.key)))) return;
    if (data.key === null) memory.clear();
    else if (typeof data.value === 'string') memory.set(data.key, data.value);
    else memory.delete(data.key);
    // The same signal a localStorage write from another tab used to give.
    if (surface.dispatchEvent && surface.StorageEvent) surface.dispatchEvent(new surface.StorageEvent('storage', { key: data.key as string | null }));
  });

  const keys = () => [...KEYS.filter(key => memory.has(key)), ...Array.from({ length: local.length }, (_, index) => local.key(index)).filter((key): key is string => key !== null && !isProgressKey(key))];
  return {
    get length() { return keys().length; },
    key: index => keys()[index] ?? null,
    getItem: key => isProgressKey(key) ? memory.get(key) ?? null : local.getItem(key),
    setItem(key, value) {
      if (!isProgressKey(key)) { local.setItem(key, value); return; }
      memory.set(key, value); save(key, value); announce(key, value);
    },
    removeItem(key) {
      if (!isProgressKey(key)) { local.removeItem(key); return; }
      memory.delete(key); save(key, null); announce(key, null);
    },
    clear() {
      local.clear(); memory.clear();
      for (const key of KEYS) save(key, null);
      announce(null, null);
    },
    settled: () => queue,
    place: 'indexeddb',
  };
}
