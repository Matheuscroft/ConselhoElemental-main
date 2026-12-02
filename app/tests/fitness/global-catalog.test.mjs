import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Item 15 (Matheus, 01/12/2026): the exercise catalog belongs to the app; an account keeps only what the person created.
const out = await build({ stdin: { contents: `export * from './src/lib/workout/global-catalog';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, metafile: true, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', out.outputFiles[0].text)(mod, mod.exports);
const { stableExerciseId } = mod.exports;
const UUID4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

test('the module is pure', () => {
  assert.deepEqual(Object.keys(out.metafile.inputs).filter(path => /stores|services|supabase|backup/.test(path)), []);
});

test('each catalog exercise has one stable id: UUID v4-shaped, the same everywhere, different per exercise', () => {
  const catalog = fixture().fitness.getState().nativeCatalog;
  const ids = catalog.map(exercise => stableExerciseId(exercise.legacyId));
  assert.deepEqual(ids, catalog.map(exercise => exercise.id), 'the catalog uses them');
  assert.ok(ids.every(id => UUID4.test(id)));
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(stableExerciseId('yoga-tadasana'), stableExerciseId('yoga-tadasana'));
});
