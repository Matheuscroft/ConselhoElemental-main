import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// Only a clear yes from the server makes a device erase its copy of an account (Matheus, 01/12/2026).
const out = await build({ stdin: { contents: `export * from './src/lib/backup/account-deleted';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', out.outputFiles[0].text)(mod, mod.exports);
const { accountWasDeleted, takeAccountDeletedNotice, ACCOUNT_DELETED_NOTICE_KEY } = mod.exports;
const config = { url: 'https://example.supabase.co/', key: 'anon-key' };
const id = '6b1f0f6e-1c2d-4e3f-8a9b-0c1d2e3f4a5b';
const reply = (status, body) => async () => ({ ok: status < 300, status, json: async () => body });

test('asks the server with the anonymous key and believes only a plain true', async () => {
  let asked;
  assert.equal(await accountWasDeleted(config, id, async (url, init) => { asked = { url, init }; return reply(200, true)(); }), true);
  assert.equal(asked.url, 'https://example.supabase.co/rest/v1/rpc/account_was_deleted');
  assert.equal(JSON.parse(asked.init.body).p_user_id, id);
  for (const answer of [reply(200, false), reply(200, 'true'), reply(200, null), reply(500, true), async () => { throw new TypeError('offline'); }, async () => ({ ok: true, json: async () => { throw new Error('bad json'); } })]) {
    assert.equal(await accountWasDeleted(config, id, answer), false);
  }
  assert.equal(await accountWasDeleted({}, id, reply(200, true)), false, 'no server configured');
  assert.equal(await accountWasDeleted(config, 'não é um id', reply(200, true)), false);
});

test('the sign-in notice shows once', () => {
  const memory = new Map([[ACCOUNT_DELETED_NOTICE_KEY, '1']]);
  const storage = { getItem: k => memory.get(k) ?? null, removeItem: k => memory.delete(k) };
  assert.equal(takeAccountDeletedNotice(storage), true);
  assert.equal(takeAccountDeletedNotice(storage), false);
  assert.equal(takeAccountDeletedNotice(undefined), false);
});
