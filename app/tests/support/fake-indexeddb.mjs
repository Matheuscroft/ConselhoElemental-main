/**
 * A small in-memory IndexedDB for tests: open (with upgrade), one object store per database,
 * get/put/delete in transactions that complete asynchronously, deleteDatabase and databases().
 * `fail` makes `open` refuse (private mode); `failWrites` makes write transactions abort (quota).
 */
export function fakeIndexedDB({ fail = false } = {}) {
  const databases = new Map(); // name -> Map(storeName -> Map)
  const later = fn => setTimeout(fn, 0);
  const factory = {
    failWrites: false,
    data: databases,
    open(name) {
      const request = {};
      later(() => {
        if (fail) { request.error = new Error('refused'); request.onerror?.(); return; }
        const fresh = !databases.has(name);
        if (fresh) databases.set(name, new Map());
        const stores = databases.get(name);
        const db = {
          objectStoreNames: { contains: store => stores.has(store) },
          createObjectStore: store => { stores.set(store, new Map()); },
          close() {},
          transaction(store, mode) {
            const objects = stores.get(store), pending = [];
            const transaction = {
              objectStore: () => ({
                get: key => { const r = {}; pending.push(() => { r.result = objects.get(key); r.onsuccess?.(); }); return r; },
                put: (value, key) => { const r = {}; pending.push(() => { if (mode !== 'readwrite') throw new Error('readonly'); objects.set(key, value); r.onsuccess?.(); }); return r; },
                delete: key => { const r = {}; pending.push(() => { objects.delete(key); r.onsuccess?.(); }); return r; },
              }),
            };
            later(() => {
              if (mode === 'readwrite' && factory.failWrites) { transaction.error = new Error('quota'); transaction.onabort?.(); return; }
              for (const step of pending) step();
              transaction.oncomplete?.();
            });
            return transaction;
          },
        };
        request.result = db;
        if (fresh) request.onupgradeneeded?.();
        request.onsuccess?.();
      });
      return request;
    },
    deleteDatabase(name) { const request = {}; later(() => { databases.delete(name); request.onsuccess?.(); }); return request; },
    databases: async () => [...databases.keys()].map(name => ({ name })),
  };
  return factory;
}

/** A localStorage-like store over a Map. */
export function memoryStorage(entries = []) {
  const map = new Map(entries);
  return {
    map,
    get length() { return map.size; },
    key: index => [...map.keys()][index] ?? null,
    getItem: key => map.has(key) ? map.get(key) : null,
    setItem: (key, value) => { map.set(key, String(value)); },
    removeItem: key => { map.delete(key); },
    clear: () => map.clear(),
  };
}
