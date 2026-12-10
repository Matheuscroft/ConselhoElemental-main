import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './load-store.mjs';

const fields = { terra: 'xp_earth', fogo: 'xp_fire', agua: 'xp_water', ar: 'xp_air' };
const values = state => Object.fromEntries(Object.entries(fields).map(([element, key]) => [element, state.user[key]]));

// Since 10/12/2026 (Matheus) an encargo with no area has no element: what it earns waits, in no element, for an area.
test('an encargo with no area keeps its points in no element through completion, reload and exact Undo', async () => {
  for (const elementId of Object.keys(fields)) {
    const { store } = fixture();
    const before = values(store.getState());
    const task = store.getState().addTask({ title: `Ritual ${elementId}`, elementId, areaId: null });
    assert.equal(task.elementId, elementId);
    assert.equal(store.getState().actions.find(action => action.id === task.id).elementId, elementId);
    store.getState().completeTask(task.id, 20);
    const current = store.getState().tasks.find(item => item.id === task.id);
    const receipt = current.completionXp;
    assert.ok(receipt.amount > 0);
    assert.equal(receipt.guardado, true);
    // No element moves, not the stored one, not Fogo's Faísca: the points wait for an area.
    assert.deepEqual(values(store.getState()), before);
    await store.persist.rehydrate();
    assert.equal(store.getState().tasks.find(item => item.id === task.id).completionXp.guardado, true);
    store.getState().completeTask(task.id, 20);
    assert.deepEqual(values(store.getState()), before);
    store.getState().uncompleteTask(task.id);
    assert.deepEqual(values(store.getState()), before);
  }
});

test('primary area classification aligns root/canonical action, nested item and custom area; the area given later receives what was kept', () => {
  const { store } = fixture();
  const area = store.getState().addCustomArea('Conexões QA', 'agua');
  const task = store.getState().addTask({ title: 'Ritual QA', areaId: area.id });
  assert.equal(task.elementId, 'agua');
  store.getState().updateTask(task.id, { areaId: null, elementId: 'ar' });
  assert.equal(store.getState().tasks[0].elementId, 'ar');
  store.getState().completeTask(task.id, 15);
  const userBefore = values(store.getState());
  const paid = store.getState().tasks[0].completionXp;
  assert.equal(paid.guardado, true, 'done with no area: kept');
  store.getState().updateTask(task.id, { areaId: area.id });
  assert.equal(store.getState().tasks[0].elementId, 'agua');
  assert.equal(store.getState().actions.find(action => action.id === task.id).elementId, 'agua');
  assert.deepEqual(store.getState().tasks[0].completionXp, paid, 'the receipt itself is not rewritten');
  // The custom area of Água receives what was kept, and Fogo its Faísca; Ar, the element it had, nothing.
  assert.equal(store.getState().user.xp_water, userBefore.agua + paid.amount);
  assert.equal(store.getState().user.xp_fire, userBefore.fogo + paid.fireSpark);
  assert.equal(store.getState().user.xp_air, userBefore.ar);
  store.getState().uncompleteTask(task.id);
  assert.deepEqual(values(store.getState()), userBefore);
  const parent = store.getState().addTask({ title: 'Pai', elementId: 'terra' });
  store.getState().addTaskItem(parent.id, { title: 'Filho', areaId: area.id });
  let child = store.getState().tasks.find(item => item.id === parent.id).childItems[0];
  assert.equal(child.elementId, 'agua');
  store.getState().updateTaskItem(parent.id, child.id, { areaId: null, elementId: 'ar' });
  store.getState().updateTaskItem(parent.id, child.id, { areaId: area.id });
  child = store.getState().tasks.find(item => item.id === parent.id).childItems[0];
  assert.equal(child.elementId, 'agua');
});
