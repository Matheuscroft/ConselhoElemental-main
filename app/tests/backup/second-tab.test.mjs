import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { randomUUID } from 'node:crypto';

// The second tab of the app follows the first instead of "Seu progresso está em uso" (Matheus, 30/11/2026).
const out = await build({ stdin: { contents: `export * from './src/lib/backup/progress-startup';export * from './src/lib/backup/account-binding';export * from './src/lib/backup/following-sync';export * from './src/lib/backup/progress-mode';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { startProgressSession, awaitProgressLease, hasExclusiveProgressSession, sealAccountBinding, ACCOUNT_BINDING_KEY, createFollowingSync, isRestoredLocalDocument } = mod.exports;
const origin = 'http://fixture.test';
const tick = () => new Promise(r => setImmediate(r));

/** One tab already holds the exclusive lease; a waiting request gets it when that tab ends. */
function heldLocks() {
  let release, waiting = null;
  const held = new Promise(r => { release = r; });
  return {
    async request(name, options, callback) {
      if (options.ifAvailable) return callback(null);
      waiting = callback;
      await held;
      return callback({ name, mode: 'exclusive' });
    },
    closeFirstTab() { release(); },
    get waiting() { return !!waiting; },
  };
}
const binding = () => sealAccountBinding({ format: 'conselho-elemental-account-binding', version: 1, origin, userId: randomUUID(), operationId: randomUUID(), revision: randomUUID(), expectedRevision: 'empty', archiveSha256: 'a'.repeat(64), createdAt: new Date().toISOString(), baselineDigest: 'b'.repeat(64) });
function storage(entries) { const memory = new Map(entries); return () => ({ getItem: key => memory.get(key) ?? null }); }

test('a second tab of a linked device follows the first instead of showing "busy"', async () => {
  const events = [];
  await startProgressSession({ storage: storage([[ACCOUNT_BINDING_KEY, await binding()]]), origin, locks: heldLocks(), exclusive: true,
    load: async () => events.push('load'), follow: async () => events.push('follow'), blocked: reason => events.push(reason) });
  assert.deepEqual(events, ['follow']);
  assert.equal(isRestoredLocalDocument(), true, 'the follower never builds the legacy auth client');
  assert.equal(hasExclusiveProgressSession(), false, 'a follower does not hold the lease');
});

test('without a link, or with something halfway, the second tab still shows "busy"', async () => {
  const cases = [
    [],
    [[ACCOUNT_BINDING_KEY, 'not a binding']],
    [[ACCOUNT_BINDING_KEY, await binding()], ['conselho-elemental-restore-journal-v1', '{}']],
    [[ACCOUNT_BINDING_KEY, await binding()], ['conselho-elemental-account-resolution-v1', '{}']],
  ];
  for (const entries of cases) {
    const events = [];
    await startProgressSession({ storage: storage(entries), origin, locks: heldLocks(), exclusive: true,
      load: async () => events.push('load'), follow: async () => events.push('follow'), blocked: reason => events.push(reason) });
    assert.deepEqual(events, ['busy'], JSON.stringify(entries.map(([k]) => k)));
  }
  const events = [];
  await startProgressSession({ storage: storage([[ACCOUNT_BINDING_KEY, await binding()]]), origin, locks: heldLocks(), exclusive: true,
    load: async () => events.push('load'), blocked: reason => events.push(reason) });
  assert.deepEqual(events, ['busy'], 'callers that do not offer to follow keep the old behaviour');
});

test('when the first tab closes, the follower gets the lease and takes over under it', async () => {
  const locks = heldLocks(), seen = [];
  void awaitProgressLease(locks, async () => { seen.push(hasExclusiveProgressSession()); });
  await tick();
  assert.equal(locks.waiting, true);
  assert.deepEqual(seen, []);
  locks.closeFirstTab(); await tick(); await tick();
  assert.deepEqual(seen, [true]);
});

test('the follower reports "following", saves nothing itself, refuses account actions, then hands over to the real sync', async () => {
  const { sync, promote } = createFollowingSync();
  let notified = 0; sync.subscribe(() => { notified++; });
  assert.equal(sync.getSnapshot().status, 'following');
  await sync.flush();
  await assert.rejects(sync.deleteAccount(), /outra aba/);
  await assert.rejects(sync.changePassword('nova-senha-1'), /outra aba/);
  assert.equal(sync.forgetAccess(), false);
  const listeners = new Set(); let view = { status: 'saved', message: 'Tudo salvo na conta.' };
  const calls = [];
  const real = { getSnapshot: () => view, subscribe: fn => { listeners.add(fn); return () => listeners.delete(fn); }, flush: async () => calls.push('flush'), invalidate() {}, forgetAccess: () => true, deleteAccount: async () => calls.push('delete'), changePassword: async () => 'changed', stop() {} };
  promote(real);
  assert.equal(notified, 1);
  assert.equal(sync.getSnapshot().status, 'saved');
  await sync.flush(); await sync.deleteAccount();
  assert.deepEqual(calls, ['flush', 'delete']);
  view = { status: 'saving', message: '' }; for (const fn of listeners) fn();
  assert.equal(notified, 2, 'the real sync notifies the app through the follower');
});
