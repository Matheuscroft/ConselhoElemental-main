import test from 'node:test';
import assert from 'node:assert/strict';
import { loadComponent } from '../elemental/load-component.mjs';

const { avisosDaMare } = loadComponent('src/lib/push/mare.ts');

test('lembrete da Maré: avisa hoje só enquanto não há registro, e segue nos outros dias', () => {
  const agora = new Date(2026, 11, 17, 10, 0), dias = registrou => avisosDaMare('21:00', agora, registrou).map(a => new Date(a.disparaEm).getDate());
  assert.deepEqual(dias(false), [17, 18, 19]);
  assert.deepEqual(dias(true), [18, 19]);
  assert.deepEqual(avisosDaMare('', agora, false), []);
});
