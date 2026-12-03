import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { fakeIndexedDB, memoryStorage } from '../support/fake-indexeddb.mjs';

// PENDENCIAS item 6: the two stores live in IndexedDB, read through a copy in memory.
const out = await build({ stdin: { contents: `export * from './src/lib/storage/progress-storage'; export { STORE_KEYS } from './src/lib/backup/progress-backup'; export { rawLocalCopy, clearThisDevice } from './src/lib/backup/device-repair';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { createProgressStorage, PROGRESS_KEYS, PROGRESS_DATABASE, STORE_KEYS, rawLocalCopy, clearThisDevice } = mod.exports;

const CORE = STORE_KEYS.core, FITNESS = STORE_KEYS.fitness;
const saved = (idb, key) => idb.data.get(PROGRESS_DATABASE)?.get('stores')?.get(key);
const tick = () => new Promise(resolve => setTimeout(resolve, 20));

test('the progress keys are the two stores', () => {
  assert.deepEqual([...PROGRESS_KEYS], [STORE_KEYS.core, STORE_KEYS.fitness]);
});

test('the first opening moves the stores out of localStorage, read back first; the rest stays; the next opening reads IndexedDB', async () => {
  const local = memoryStorage([[CORE, '{"state":{"a":1}}'], [FITNESS, '{"state":{"b":2}}'], ['link', 'x']]), idb = fakeIndexedDB();
  const storage = await createProgressStorage({ localStorage: local, indexedDB: idb });
  assert.equal(storage.place, 'indexeddb');
  assert.equal(storage.getItem(CORE), '{"state":{"a":1}}');
  assert.equal(saved(idb, FITNESS), '{"state":{"b":2}}');
  assert.deepEqual([...local.map.keys()], ['link'], 'only the stores left localStorage');
  assert.equal(storage.getItem('link'), 'x');
  const again = await createProgressStorage({ localStorage: local, indexedDB: idb });
  assert.equal(again.getItem(CORE), '{"state":{"a":1}}');
});

test('a write is read back at once and reaches IndexedDB right after; a removal too; other keys go to localStorage', async () => {
  const local = memoryStorage(), idb = fakeIndexedDB();
  const storage = await createProgressStorage({ localStorage: local, indexedDB: idb });
  storage.setItem(CORE, 'one'); storage.setItem(CORE, 'two');
  assert.equal(storage.getItem(CORE), 'two');
  await storage.settled();
  assert.equal(saved(idb, CORE), 'two', 'writes land in order');
  assert.equal(local.getItem(CORE), null);
  storage.removeItem(CORE); await storage.settled();
  assert.equal(storage.getItem(CORE), null); assert.equal(saved(idb, CORE), undefined);
  storage.setItem('pref', 'p'); assert.equal(local.getItem('pref'), 'p');
});

test('another tab hears each write as a storage event, with the new value already readable there', async () => {
  const local = memoryStorage(), idb = fakeIndexedDB();
  const events = [];
  const tab = (storageEvents) => createProgressStorage({ localStorage: local, indexedDB: idb, BroadcastChannel,
    StorageEvent: class { constructor(type, init) { this.type = type; this.key = init.key; } }, dispatchEvent: event => { storageEvents.push(event); return true; } });
  const first = await tab([]), second = await tab(events);
  first.setItem(FITNESS, 'from the first tab');
  await tick();
  assert.equal(second.getItem(FITNESS), 'from the first tab');
  assert.deepEqual(events.map(event => [event.type, event.key]), [['storage', FITNESS]]);
  first.removeItem(FITNESS); await tick();
  assert.equal(second.getItem(FITNESS), null);
});

test('where IndexedDB is refused, the progress stays in localStorage as before', async () => {
  const local = memoryStorage([[CORE, 'kept']]);
  const storage = await createProgressStorage({ localStorage: local, indexedDB: fakeIndexedDB({ fail: true }) });
  assert.equal(storage.place, 'localstorage');
  assert.equal(storage.getItem(CORE), 'kept');
  storage.setItem(CORE, 'new'); assert.equal(local.getItem(CORE), 'new');
  const none = await createProgressStorage({ localStorage: memoryStorage([[CORE, 'x']]) });
  assert.equal(none.place, 'localstorage'); assert.equal(none.getItem(CORE), 'x');
});

test('a write IndexedDB refuses after opening (quota) is kept in localStorage, not lost', async () => {
  const local = memoryStorage(), idb = fakeIndexedDB();
  const storage = await createProgressStorage({ localStorage: local, indexedDB: idb });
  idb.failWrites = true;
  storage.setItem(CORE, 'must survive'); await storage.settled();
  assert.equal(local.getItem(CORE), 'must survive');
});

test('a move that does not read back leaves localStorage untouched', async () => {
  const local = memoryStorage([[CORE, 'original']]), idb = fakeIndexedDB();
  idb.failWrites = true;
  const storage = await createProgressStorage({ localStorage: local, indexedDB: idb });
  assert.equal(storage.place, 'localstorage');
  assert.equal(local.getItem(CORE), 'original');
});

test('repair and account deletion still see and clear everything: the raw copy lists the stores, clearing empties IndexedDB', async () => {
  const local = memoryStorage([[CORE, 'c'], ['link', 'l']]), idb = fakeIndexedDB();
  const storage = await createProgressStorage({ localStorage: local, indexedDB: idb });
  assert.deepEqual(rawLocalCopy(storage, 'https://app').entries, { [CORE]: 'c', link: 'l' });
  clearThisDevice(storage, memoryStorage());
  await storage.settled();
  assert.equal(storage.length, 0); assert.equal(local.length, 0); assert.equal(saved(idb, CORE), undefined);
});

test('the app opens the progress storage before reading progress, and the stores and progress screens use it', () => {
  const main = readFileSync('src/main.tsx', 'utf8');
  assert.match(main, /void openProgressStorage\(\)\.catch\(\(\) => undefined\)\.then\(route\);/);
  assert.doesNotMatch(main, /window\.localStorage/);
  for (const store of ['src/stores/appStore.ts', 'src/stores/workoutStore.ts']) {
    assert.match(readFileSync(store, 'utf8'), /storage: createJSONStorage\(\(\) => progressStorage\(\)\)/, store);
  }
  for (const file of ['src/mount-account-app.ts', 'src/mount-account-resume.ts', 'src/mount-device-repair.ts', 'src/components/backup/AccountWorkspace.tsx',
    'src/components/backup/RestoreActions.tsx', 'src/components/backup/RestoreWorkspace.tsx', 'src/components/backup/SimpleImportActions.tsx',
    'src/components/reminders/ReminderWorkspace.tsx', 'src/components/backup/AccountDeleteSection.tsx']) {
    assert.doesNotMatch(readFileSync(file, 'utf8'), /window\.localStorage|wipeThisDevice\(window\)/, file);
  }
});
