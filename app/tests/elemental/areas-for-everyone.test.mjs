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
  assert.equal('selectedAreas' in s().onboarding, false);
  assert.equal('linkedSubareasByAreaId' in s(), false);
  for (const gone of ['selectArea', 'deselectArea', 'linkSubarea', 'unlinkSubarea']) assert.equal(s()[gone], undefined, gone);
});
