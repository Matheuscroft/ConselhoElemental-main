import test from 'node:test';
import assert from 'node:assert/strict';
import { loadComponent } from '../elemental/load-component.mjs';

const A = loadComponent('src/lib/foco/ampulheta.ts');

test('a areia de cima só desce e a de baixo só sobe, sem passar do vidro', () => {
  for (const liquido of [false, true]) {
    let antes = Infinity, monte = Infinity;
    for (let i = 0; i <= 100; i++) {
      const cima = A.areiaDeCima(i / 100, liquido), baixo = A.areiaDeBaixo(i / 100, liquido);
      const nivel = cima?.ate ?? 0, ponta = baixo?.centro ?? A.BOJO;
      assert.ok(nivel <= antes && nivel <= A.BOJO, `cima em ${i}%`);
      assert.ok(ponta <= monte + 1e-9 && ponta > .05, `baixo em ${i}%: ${ponta}`);
      antes = nivel; monte = ponta;
    }
    assert.equal(A.areiaDeCima(1, liquido), null); assert.equal(A.areiaDeBaixo(0, liquido), null);
  }
});

test('o que sai de cima é o que chega embaixo, medido em volume', () => {
  const total = A.volumeAte(A.BOJO);
  for (const f of [.1, .25, .5, .75, .9]) {
    const cima = A.volumeAte(A.areiaDeCima(f, true).ate), baixo = total - A.volumeAte(A.areiaDeBaixo(f, true).de);
    assert.ok(Math.abs(cima + baixo - A.AREIA) < A.AREIA * .01, `${f}: ${cima} + ${baixo}`);
  }
});

test('com plano a ampulheta mede o plano; sem plano ela vira a cada dez minutos', () => {
  assert.equal(A.fracaoDaAmpulheta(300, 1500), .2); assert.equal(A.fracaoDaAmpulheta(9999, 1500), 1);
  assert.equal(A.fracaoDaAmpulheta(300), .5); assert.equal(A.fracaoDaAmpulheta(600), 0); assert.equal(A.fracaoDaAmpulheta(NaN, 1500), 0);
});

test('o que falta e a hora do fim saem do tempo já contado', () => {
  assert.equal(A.falta(90, 1500), 1410); assert.equal(A.falta(1600, 1500), 0);
  assert.equal(A.horaDoFim(300, 1500, new Date(2026, 11, 17, 8, 50)), '09:10');
});
