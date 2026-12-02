import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// The fresh start (Matheus, 02/12/2026): a device holding anything from before is cleared once.
const out = await build({ stdin: { contents: `export * from './src/lib/backup/fresh-start';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, metafile: true, logLevel: 'silent', alias: { '@': `${process.cwd()}/src` } });
const mod = { exports: {} };
new Function('module', 'exports', out.outputFiles[0].text)(mod, mod.exports);
const { freshStartStep, takeFreshStartNotice, FRESH_START_KEY, FRESH_START_NOTICE_KEY } = mod.exports;

function storage(entries = {}) {
  const map = new Map(Object.entries(entries));
  return { map, get length() { return map.size; }, key: index => [...map.keys()][index] ?? null, getItem: key => map.get(key) ?? null, removeItem: key => map.delete(key) };
}

test('a device with progress, account links or a session from before is cleared once', () => {
  for (const key of ['conselho-elemental-storage', 'dominio-do-mago-workout-storage-v1', 'conselho-elemental-account-binding-v1', 'sb-project-auth-token'])
    assert.equal(freshStartStep(storage({ [key]: 'x' })), 'clear', key);
});

test('a new device is only marked; a marked device does nothing', () => {
  assert.equal(freshStartStep(storage()), 'mark');
  assert.equal(freshStartStep(storage({ 'ce:diario:v1': '{}' })), 'mark', 'preferences of the screens are not progress');
  assert.equal(freshStartStep(storage({ [FRESH_START_KEY]: 'done', 'conselho-elemental-storage': 'x' })), 'none');
});

test('the sign-in notice is shown once', () => {
  const session = storage({ [FRESH_START_NOTICE_KEY]: '1' });
  assert.equal(takeFreshStartNotice(session), true);
  assert.equal(takeFreshStartNotice(session), false);
  assert.equal(takeFreshStartNotice(undefined), false);
});
