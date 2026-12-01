import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './load-progress.mjs';

// Item 14 (01/12/2026): creating and switching profiles left the app; what remains here is the fitness hydration that
// every load still goes through.

const json = value => JSON.parse(JSON.stringify(value));
const projection = core => core.persist.getOptions().partialize(core.getState());
const content = core => {
  const { accounts, currentAccountId, accountDataById, ...data } = projection(core);
  return json(data);
};
function activity(core) {
  core.getState().addDraft('Ideia preservada', 'Notas');
  const task = core.getState().addTask({ title: 'Estudar', elementId: 'ar', baseValue: 2, plannedTimeMinutes: 5, effortLevel: 2 });
  core.getState().completeTask(task.id, 5);
  const habit = core.getState().addHabit({ name: 'Praticar', elementId: 'agua', plannedPoints: 3, plannedTimeMinutes: 5 });
  core.getState().configureHabitDailyTracking(habit.id, { unit: 'vez', target: 3, step: 1 });
  core.getState().recordHabitQuantity(habit.id, new Date(2026, 9, 27, 12));
}

test('fitness initial hydration completes and explicit reload notifies once with the active projection', async () => {
  const f = fixture();
  assert.equal(f.fitness.persist.hasHydrated(), true);
  const a = f.core.getState().createAccount('A', false);
  const workout = f.fitness.getState().createWorkout({ name: 'Plano A', effortLevel: 1, exercises: [] });
  assert.ok(workout);
  const native = { nativeCatalog: [], templates: [{ id: 'template-a', name: 'Plano nativo' }], sequences: [], nativeCheckins: {}, activeNativeSession: null, nativeHistory: [{ id: 'session-a', status: 'completed' }] };
  f.fitness.setState({ nativeDataById: { [a.id]: native } });
  f.fitness.getState().syncAccountContext(a.id);
  const before = json(f.fitness.persist.getOptions().partialize(f.fitness.getState()));
  const xp = content(f.core).user;
  let finished = 0;
  f.fitness.persist.onFinishHydration(state => { finished++; assert.equal(state.currentAccountId, a.id); assert.deepEqual(json(state.nativeHistory), native.nativeHistory); });
  await f.fitness.persist.rehydrate();
  assert.equal(finished, 1);
  assert.equal(f.fitness.persist.hasHydrated(), true);
  assert.deepEqual(json(f.fitness.persist.getOptions().partialize(f.fitness.getState())), before);
  assert.deepEqual(content(f.core).user, xp);
  const reload = fixture([...f.memory]);
  assert.equal(reload.fitness.persist.hasHydrated(), true);
  assert.equal(reload.fitness.getState().currentAccountId, a.id);
  assert.deepEqual(json(reload.fitness.getState().nativeHistory), native.nativeHistory);
  assert.equal(reload.fitness.getState().getWorkoutById(workout.id)?.name, 'Plano A');
});

test('backup refuses capture while fitness hydration is pending or failed', async () => {
  const f = fixture(); let resolveRead;
  f.fitness.persist.setOptions({ storage: { getItem: () => new Promise(resolve => { resolveRead = resolve; }), setItem() {}, removeItem() {} } });
  const pending = f.fitness.persist.rehydrate();
  assert.equal(f.fitness.persist.hasHydrated(), false);
  assert.throws(() => f.captureProgress('http://example.test'), /carregamento/);
  resolveRead(null); await pending;
  assert.equal(f.fitness.persist.hasHydrated(), true);
  assert.doesNotThrow(() => f.captureProgress('http://example.test'));
  f.fitness.persist.setOptions({ storage: { getItem() { throw new Error('Read failed'); }, setItem() {}, removeItem() {} } });
  await f.fitness.persist.rehydrate();
  assert.equal(f.fitness.persist.hasHydrated(), false);
  assert.throws(() => f.captureProgress('http://example.test'), /carregamento/);
});
