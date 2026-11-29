import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import '../../tools/revisar-migracao.js';

const review = globalThis.ArchiveReview;
const sha = text => createHash('sha256').update(text).digest('hex');
function fixture({ tasks = [], xp = 0, workouts = [] } = {}) {
  const state = {
    executionLogs: [], accounts: [], customAreas: [], actions: [], tasks, habits: [],
    cycleSequences: [], sequenceMemberships: [], commitments: [], projects: [], quests: [], drafts: [],
    accountDataById: {}, user: { xp_earth: xp, xp_fire: 0, xp_water: 0, xp_air: 0 },
    onboarding: {}, customSubareas: {}, linkedSubareasByAreaId: {}, currentAccountId: null,
  };
  const snapshot = {
    format: 'conselho-elemental-progress', schemaVersion: 1, appVersion: '0.1.145',
    createdAt: '2026-11-17T00:00:00.000Z', source: { origin: 'http://localhost', accountId: null },
    stores: {
      core: { key: 'conselho-elemental-storage', version: 0, state },
      fitness: { key: 'dominio-do-mago-workout-storage-v1', version: 0,
        state: { currentAccountId: 'profile', accountDataById: { profile: { workouts } }, nativeDataById: {} } },
    },
  };
  return JSON.stringify({ ...snapshot, checksum: { algorithm: 'SHA-256', value: sha(JSON.stringify(snapshot)) } });
}

test('compara por ID e preserva títulos repetidos como registros separados', async () => {
  const local = await review.parseArchive(fixture({ tasks: [
    { id: 'a', title: 'Treino de peito', completed: true },
    { id: 'b', title: 'Treino de peito', completed: false },
  ], xp: 51.705, workouts: [{ id: 'w', name: 'Treino salvo' }] }), 'pc.json');
  const pending = await review.parseArchive(fixture({ tasks: [
    { id: 'a', title: 'Treino de peito', completed: true },
    { id: 'b', title: 'Treino de peito', completed: false },
  ], xp: 51.705, workouts: [{ id: 'w', name: 'Treino salvo' }] }), 'pendente.json');
  const online = await review.parseArchive(fixture(), 'online.json');
  const comparison = review.compare(local, pending, online);
  const tasks = comparison.sections.find(section => section.name === 'Jornada / Rituais');
  assert.deepEqual(tasks.counts, { local: 2, pending: 2, online: 0 });
  assert.deepEqual(tasks.rows.map(row => row.status), ['Só no PC', 'Só no PC']);
  assert.notEqual(tasks.rows[0].key, tasks.rows[1].key);
  assert.equal(comparison.sameCore, true);
  assert.equal(comparison.sameFitness, true);
  assert.equal(comparison.xp.local, 51.705);
  const choice = { ...tasks.rows[0].here, status: tasks.rows[0].status };
  const plan = review.plan(local, pending, online, [choice]);
  assert.equal(plan.propostasExclusao.length, 1);
  assert.equal(plan.propostasExclusao[0].id, 'a');
  assert.equal(plan.arquivos.pc.sha256, sha(fixture({ tasks: [
    { id: 'a', title: 'Treino de peito', completed: true },
    { id: 'b', title: 'Treino de peito', completed: false },
  ], xp: 51.705, workouts: [{ id: 'w', name: 'Treino salvo' }] })));
  assert.equal(JSON.stringify(plan).includes('completed'), false);
});

test('recusa arquivo alterado após exportação', async () => {
  const valid = fixture({ tasks: [{ id: 'a', title: 'Original' }] });
  await assert.rejects(review.parseArchive(valid.replace('Original', 'Alterado'), 'alterado.json'), /integridade/);
});
