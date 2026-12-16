import test from 'node:test';
import assert from 'node:assert/strict';
import { avisosDeDormir, juntarAvisos } from '../../src/lib/push/dormir.ts';

test('lembrete de dormir: só horas futuras dentro de 72 h; hora inválida não gera nada', () => {
  const agora = new Date(2026, 11, 16, 23, 0);
  const avisos = avisosDeDormir('22:30', agora);
  assert.deepEqual(avisos.map(a => new Date(a.disparaEm).getDate()), [17, 18, 19]);
  assert.deepEqual(avisosDeDormir('', agora), []);
  assert.deepEqual(avisosDeDormir('25:00', agora), []);
});

test('junta doses e sono numa agenda só, sem repetir e respeitando o teto', () => {
  const a = { disparaEm: '2026-12-17T01:00:00.000Z' }, b = { disparaEm: '2026-12-16T22:00:00.000Z' };
  assert.deepEqual(juntarAvisos([a], [a, b]), [b, a]);
  assert.equal(juntarAvisos([a], [b], 1).length, 1);
});
