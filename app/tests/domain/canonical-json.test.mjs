import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// One canonicalJson for the account merge, format 2 and the record sync (cleanup of 04/12/2026).
// The sync compares saved and merged content through it, so its text must never drift.
const out = await build({
  stdin: {
    contents: `export { canonicalJson } from './src/lib/core/canonical-json';
export { canonicalJson as fromMerge } from './src/lib/backup/account-merge';
export { canonicalJson as fromFormat2 } from './src/lib/domain/format2';`,
    resolveDir: process.cwd(), loader: 'ts',
  },
  bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent',
});
const mod = { exports: {} };
new Function('module', 'exports', out.outputFiles[0].text)(mod, mod.exports);
const { canonicalJson, fromMerge, fromFormat2 } = mod.exports;

test('the account merge and format 2 use the same canonicalJson', () => {
  assert.equal(fromMerge, canonicalJson);
  assert.equal(fromFormat2, canonicalJson);
});

test('pinned texts: sorted keys, undefined fields dropped, undefined in arrays as null', () => {
  assert.equal(canonicalJson({ b: 1, a: [3, undefined, { d: null, c: 'x' }], z: undefined }), '{"a":[3,null,{"c":"x","d":null}],"b":1}');
  assert.equal(canonicalJson(undefined), 'null');
  assert.equal(canonicalJson([]), '[]');
  assert.equal(canonicalJson({}), '{}');
  assert.equal(canonicalJson('ação'), '"ação"');
  assert.equal(canonicalJson(Number.NaN), 'null');
});

// The two copies that existed before 04/12/2026, kept here to prove the merge changed no text.
const record = value => !!value && typeof value === 'object' && !Array.isArray(value);
function oldMerge(value) {
  if (Array.isArray(value)) return `[${value.map(oldMerge).join(',')}]`;
  if (record(value)) return `{${Object.keys(value).sort().filter(key => value[key] !== undefined).map(key => `${JSON.stringify(key)}:${oldMerge(value[key])}`).join(',')}}`;
  return JSON.stringify(value) ?? 'null';
}
function oldFormat2(value) {
  if (Array.isArray(value)) return `[${value.map(item => oldFormat2(item === undefined ? null : item)).join(',')}]`;
  if (record(value)) return `{${Object.keys(value).filter(key => value[key] !== undefined).sort().map(key => `${JSON.stringify(key)}:${oldFormat2(value[key])}`).join(',')}}`;
  return JSON.stringify(value) ?? 'null';
}

test('the shared copy gives the same text as both old copies on varied values', () => {
  let seed = 7;
  const rand = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const leaf = () => [undefined, null, true, false, 0, -1.5, 42, 'a', '', 'ç', Number.NaN][Math.floor(rand() * 11)];
  const value = depth => {
    const r = rand();
    if (depth > 3 || r < 0.4) return leaf();
    if (r < 0.7) return Array.from({ length: Math.floor(rand() * 4) }, () => value(depth + 1));
    return Object.fromEntries(Array.from({ length: Math.floor(rand() * 5) }, () => [['b', 'a', 'id', 'z', 'Á'][Math.floor(rand() * 5)], value(depth + 1)]));
  };
  for (let i = 0; i < 2000; i++) {
    const sample = value(0);
    assert.equal(canonicalJson(sample), oldMerge(sample));
    assert.equal(canonicalJson(sample), oldFormat2(sample));
  }
});
