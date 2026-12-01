import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Item 15 (Matheus, 01/12/2026): the exercise catalog belongs to the app; an account keeps only what the person created.
const out = await build({ stdin: { contents: `export * from './src/lib/workout/global-catalog';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, metafile: true, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', out.outputFiles[0].text)(mod, mod.exports);
const { stableExerciseId, moveCatalogOutOfAccount } = mod.exports;
const UUID4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const FITNESS_KEY = 'dominio-do-mago-workout-storage-v1';

test('the module is pure', () => {
  assert.deepEqual(Object.keys(out.metafile.inputs).filter(path => /stores|services|supabase|backup/.test(path)), []);
});

test('each catalog exercise has one stable id: UUID v4-shaped, the same everywhere, different per exercise', () => {
  const catalog = fixture().fitness.getState().getExerciseCatalog();
  const ids = catalog.map(exercise => stableExerciseId(exercise.id));
  assert.ok(ids.every(id => UUID4.test(id)));
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(stableExerciseId('yoga-tadasana'), stableExerciseId('yoga-tadasana'));
});

test('moving the catalog out: copies leave, plans and sessions point at the stable ids, own exercises stay', () => {
  const copy = { id: '11111111-1111-4111-8111-111111111111', legacyId: 'yoga-tadasana', name: 'Montanha' };
  const own = { id: '22222222-2222-4222-8222-222222222222', legacyId: '22222222-2222-4222-8222-222222222222', name: 'Meu exercício', source: 'custom' };
  const session = exercises => ({ id: 's', exerciseResults: exercises.map(exerciseId => ({ exerciseId, exerciseNameSnapshot: 'x' })) });
  const data = { nativeCatalog: [copy, own], templates: [{ id: 't', exercises: [{ exerciseId: copy.id }, { exerciseId: own.id }] }],
    nativeHistory: [session([copy.id])], activeNativeSession: session([copy.id, own.id]), nativeCheckins: { h: session([copy.id]) }, sequences: [] };
  const moved = moveCatalogOutOfAccount(data, new Set(['yoga-tadasana']));
  const stable = stableExerciseId('yoga-tadasana');
  assert.deepEqual(moved.nativeCatalog, [own]);
  assert.deepEqual(moved.templates[0].exercises.map(e => e.exerciseId), [stable, own.id]);
  assert.equal(moved.nativeHistory[0].exerciseResults[0].exerciseId, stable);
  assert.deepEqual(moved.activeNativeSession.exerciseResults.map(e => e.exerciseId), [stable, own.id]);
  assert.equal(moved.nativeCheckins.h.exerciseResults[0].exerciseId, stable);
  assert.equal(moved.nativeHistory[0].exerciseResults[0].exerciseNameSnapshot, 'x', 'the record of what was done is untouched otherwise');
  assert.equal(moveCatalogOutOfAccount(moved, new Set(['yoga-tadasana'])), moved, 'once moved, nothing more to do');
});

test('a profile saved the old way opens with the catalog from the app and its plans still find their exercises', () => {
  const first = fixture(), w = () => first.fitness.getState();
  const own = w().saveCustomExercise({ name: 'Prancha com giro', modality: 'calisthenics', measureMode: 'duration' });
  const tadasana = w().nativeCatalog.find(e => e.legacyId === 'yoga-tadasana');
  // Rewrite the saved state as older versions did: a copy of the whole catalog with random ids, and a plan using one.
  const saved = JSON.parse(first.memory.get(FITNESS_KEY));
  const randomId = '33333333-3333-4333-8333-333333333333';
  const copies = w().nativeCatalog.filter(e => e.legacyId !== own.id).map(e => e.legacyId === 'yoga-tadasana' ? { ...e, id: randomId } : { ...e, id: crypto.randomUUID() });
  saved.state.nativeDataById.local = { ...saved.state.nativeDataById.local, nativeCatalog: [...copies, own],
    templates: [{ id: '44444444-4444-4444-8444-444444444444', name: 'Plano antigo', modality: 'yoga', source: 'custom', createdAt: '2026-11-01T00:00:00Z', updatedAt: '2026-11-01T00:00:00Z',
      estimatedDurationMinutes: 10, exercises: [{ id: '55555555-5555-4555-8555-555555555555', exerciseId: randomId, order: 1, exerciseNameSnapshot: 'Montanha', sets: [] }] }] };
  saved.state.accountDataById.local = { ...saved.state.accountDataById.local, exercisesCatalog: [...w().getExerciseCatalog().filter(e => e.id !== own.id), ...saved.state.accountDataById.local.exercisesCatalog] };
  const before = JSON.stringify(saved).length;
  first.memory.set(FITNESS_KEY, JSON.stringify(saved));

  const reopened = fixture([...first.memory]), r = () => reopened.fitness.getState();
  const stored = JSON.parse(reopened.memory.get(FITNESS_KEY)).state;
  assert.deepEqual(stored.nativeDataById.local.nativeCatalog.map(e => e.name), ['Prancha com giro'], 'only what the person created is saved');
  assert.deepEqual(stored.accountDataById.local.exercisesCatalog.map(e => e.name), ['Prancha com giro']);
  assert.equal(stored.nativeDataById.local.templates[0].exercises[0].exerciseId, tadasana.id, 'the plan points at the stable id');
  assert.ok(r().nativeCatalog.some(e => e.id === tadasana.id && e.name === tadasana.name), 'and the app finds it in the catalog');
  assert.ok(r().nativeCatalog.some(e => e.id === own.id));
  assert.ok(JSON.stringify(stored).length < before / 5, 'the saved workout data shrinks');
});
