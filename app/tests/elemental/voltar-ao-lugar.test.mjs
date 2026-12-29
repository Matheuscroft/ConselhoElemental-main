import test from 'node:test';
import assert from 'node:assert/strict';
import { loadComponent } from './load-component.mjs';

// Ao voltar, a tela abre na altura em que estava (pedido de Matheus, 27/12/2026). Aqui, o percurso; a tela de verdade se confere no navegador.
const { PERCURSO_VAZIO, andar, guardarLugar } = loadComponent('src/components/layout/voltar-ao-lugar.ts');
const marca = { tipo: 'a', chave: '/altar?cabala=', vez: 0, topo: 320 };
const EXPLORAR = '/altar?aba=explorar', PORTA = '/altar?porta=povo', PAGINA = '/altar?talismas=';

/** Explorar, a porta e a página, cada uma deixada numa altura. */
const ateAPagina = () => {
  let { percurso } = andar(PERCURSO_VAZIO, 'POP', 'default', EXPLORAR); percurso = guardarLugar(percurso, 900, marca);
  percurso = andar(percurso, 'PUSH', 'b', PORTA).percurso; percurso = guardarLugar(percurso, 450, marca);
  return andar(percurso, 'PUSH', 'c', PAGINA).percurso;
};

test('página nova abre no topo; o voltar do celular reabre na altura e no botão tocado', () => {
  assert.equal(andar(PERCURSO_VAZIO, 'POP', 'default', EXPLORAR).volta, undefined);
  const percurso = ateAPagina(); assert.equal(percurso.paradas.length, 3); assert.equal(percurso.paradas[2].y, 0);
  const passo = andar(percurso, 'POP', 'b', PORTA); assert.equal(passo.volta.y, 450); assert.deepEqual(passo.volta.marca, marca);
  assert.equal(andar(passo.percurso, 'POP', 'default', EXPLORAR).volta.y, 900);
});

test('o elo com a seta também volta para a altura, um passo de cada vez, mesmo depois de trocar de cena', () => {
  let percurso = guardarLugar(ateAPagina(), 200);
  percurso = andar(percurso, 'REPLACE', 'd', `${PAGINA}nos`).percurso; assert.equal(percurso.paradas.length, 3); assert.equal(percurso.paradas[2].y, 200);
  const porta = andar(percurso, 'PUSH', 'e', PORTA, true); assert.equal(porta.volta.y, 450);
  const explorar = andar(porta.percurso, 'PUSH', 'f', EXPLORAR, true); assert.equal(explorar.volta.y, 900);
});

test('um elo comum para uma página já vista abre no topo, e o elo de voltar para uma página não vista também', () => {
  assert.equal(andar(ateAPagina(), 'PUSH', 'e', PORTA).volta, undefined);
  assert.equal(andar(ateAPagina(), 'PUSH', 'e', '/altar?porta=fe', true).volta, undefined);
  assert.equal(andar(ateAPagina(), 'POP', 'desconhecida', PORTA).volta, undefined);
});

test('o percurso não cresce sem fim, e a mesma parada não conta duas vezes', () => {
  let percurso = ateAPagina(); assert.equal(andar(percurso, 'PUSH', 'c', PAGINA).percurso.paradas.length, 3);
  for (let i = 0; i < 200; i++) percurso = andar(percurso, 'PUSH', `n${i}`, PAGINA).percurso;
  assert.ok(percurso.paradas.length <= 60); assert.equal(percurso.onde, percurso.paradas.length - 1);
});
