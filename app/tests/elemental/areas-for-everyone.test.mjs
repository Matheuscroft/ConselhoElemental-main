import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from '../backup/load-progress.mjs';

// Item 15 (Matheus, 01/12/2026): every area and subarea belongs to everyone; a person keeps only what they create.
const CORE_KEY = 'conselho-elemental-storage';

test('creating an area or a subarea keeps it as the person\'s own, with no choice of areas recorded', () => {
  const f = fixture(), s = () => f.core.getState();
  const area = s().addCustomArea('Estudo profundo', 'ar');
  s().addCustomSubarea(area.id, 'Leitura técnica', 'ar', area.color);
  assert.deepEqual(s().customAreas.map(item => item.name), ['Estudo profundo']);
  assert.deepEqual(s().customSubareas[area.id].map(item => item.name), ['Leitura técnica']);
  assert.deepEqual(s().onboarding.selectedAreas, []);
  assert.deepEqual(s().linkedSubareasByAreaId, {});
  for (const gone of ['selectArea', 'deselectArea', 'linkSubarea', 'unlinkSubarea']) assert.equal(s()[gone], undefined, gone);
});

test('a choice of areas saved by an older version is dropped on load, in every profile, and nothing else changes', () => {
  const first = fixture(), s = () => first.core.getState();
  s().createAccount('Primeiro', true);
  const draft = s().addDraft('Ideia');
  s().createAccount('Segundo', false);
  const saved = JSON.parse(first.memory.get(CORE_KEY));
  saved.state.onboarding = { ...saved.state.onboarding, selectedAreas: ['saude', 'carreira'] };
  saved.state.linkedSubareasByAreaId = { saude: ['sub-saude-yoga'] };
  for (const profile of Object.values(saved.state.accountDataById)) {
    profile.onboarding = { ...profile.onboarding, selectedAreas: ['relacionamentos'] };
    profile.linkedSubareasByAreaId = { carreira: ['x'] };
  }
  first.memory.set(CORE_KEY, JSON.stringify(saved));

  const reopened = fixture([...first.memory]), state = reopened.core.getState();
  assert.deepEqual(state.onboarding.selectedAreas, []);
  assert.deepEqual(state.linkedSubareasByAreaId, {});
  for (const profile of Object.values(state.accountDataById)) {
    assert.deepEqual(profile.onboarding.selectedAreas, []);
    assert.deepEqual(profile.linkedSubareasByAreaId, {});
  }
  const stored = JSON.parse(reopened.memory.get(CORE_KEY)).state;
  assert.deepEqual(stored.onboarding.selectedAreas, [], 'and it is saved that way');
  assert.ok(Object.values(stored.accountDataById).some(profile => profile.drafts?.some(item => item.id === draft.id)), 'the rest of the profiles is intact');
});
