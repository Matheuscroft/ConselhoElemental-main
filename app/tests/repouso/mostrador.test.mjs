import test from 'node:test';
import assert from 'node:assert/strict';
import { minutoNoMostrador, naVolta, ponto } from '../../src/lib/repouso/relogio.ts';

test('o dedo no mostrador volta a ser hora: ida e volta, passo de 5 e virada da meia-noite', () => {
  for (const minuto of [0, 365, 720, 1085, 1410]) {
    const p = ponto(minuto, 92, 120);
    assert.equal(minutoNoMostrador(p.x, p.y, 120, 120), minuto);
  }
  const quase = ponto(1438, 92, 120);
  assert.equal(minutoNoMostrador(quase.x, quase.y, 120, 120), 0);
  assert.equal(naVolta(-10), 1430);
});
