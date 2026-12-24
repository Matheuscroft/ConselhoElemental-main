import test from 'node:test';
import assert from 'node:assert/strict';
import { avisosDeDormir } from '../../src/lib/push/dormir.ts';

test('lembrete de dormir: só horas futuras dentro de 72 h; hora inválida não gera nada', () => {
  const agora = new Date(2026, 11, 16, 23, 0);
  const avisos = avisosDeDormir('22:30', agora);
  assert.deepEqual(avisos.map(a => new Date(a.disparaEm).getDate()), [17, 18, 19]);
  assert.deepEqual(avisosDeDormir('', agora), []);
  assert.deepEqual(avisosDeDormir('25:00', agora), []);
});
