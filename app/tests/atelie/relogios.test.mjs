import test from 'node:test';
import assert from 'node:assert/strict';
import { loadComponent } from '../elemental/load-component.mjs';

const R = loadComponent('src/lib/atelie/relogios.ts'), T = loadComponent('src/lib/atelie/tintas.ts');
const T0 = 1_000_000, s = n => T0 + n * 1000;

test('pausar e voltar não conta o tempo parado, e fechar o app não perde nada', () => {
  let todos = R.ligarRelogio({}, 'sessao:a', T0);
  todos = R.pausarRelogio(todos, 'sessao:a', s(60));
  assert.equal(R.segundosDoRelogio(todos['sessao:a'], s(600)), 60);
  todos = R.lerRelogios(JSON.stringify(R.ligarRelogio(todos, 'sessao:a', s(600))));
  assert.equal(R.segundosDoRelogio(todos['sessao:a'], s(630)), 90);
  assert.deepEqual(R.apagarRelogio(todos, 'sessao:a'), {});
});

test('o mesmo minuto não conta para duas artes, mas o croqui corre junto', () => {
  let todos = R.ligarRelogio(R.ligarRelogio({}, 'croqui:b', T0), 'sessao:a', T0);
  todos = R.ligarRelogio(todos, 'blocos:b', s(100));
  assert.equal(todos['sessao:a'].desde, null);
  assert.equal(R.segundosDoRelogio(todos['sessao:a'], s(500)), 100);
  assert.equal(todos['croqui:b'].desde, T0);
  assert.equal(R.ligarRelogio(todos, 'blocos:b', s(200)), todos, 'ligar de novo não recomeça');
});

test('o que foi guardado estragado fica de fora', () => {
  assert.deepEqual(R.lerRelogios('{'), {});
  assert.deepEqual(R.lerRelogios('[1]'), {});
  assert.deepEqual(R.lerRelogios(JSON.stringify({ 'sessao:a': { antes: -1, desde: null }, 'outro:a': { antes: 1, desde: null }, 'croqui:a': { antes: 3, desde: null, pose: 45, quantidade: 5 }, 'blocos:a': { antes: 0, desde: null, blocos: [{ nome: 'Escalas', minutos: 5 }, { nome: 3 }] } })),
    { 'croqui:a': { antes: 3, desde: null, quantidade: 5 }, 'blocos:a': { antes: 0, desde: null, blocos: [{ nome: 'Escalas', minutos: 5 }] } });
});

test('cada bloco é uma camada com a altura do tempo dele', () => {
  const camadas = T.camadasDosBlocos([{ nome: 'a', minutos: 10 }, { nome: 'b', minutos: 10 }, { nome: 'c', minutos: 20 }]);
  assert.deepEqual(camadas.map(c => c.ate), [.25, .5, 1]);
  assert.equal(new Set(camadas.map(c => c.cor)).size, 3);
  assert.equal(T.camadasDosBlocos([]).length, 1);
});
