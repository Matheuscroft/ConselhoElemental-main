import assert from 'node:assert/strict';
import test from 'node:test';
import { loadComponent } from '../elemental/load-component.mjs';

const { abrirDescanso, comMaisTempo, parteDescansada, relogioMs, restanteMs } = loadComponent('src/lib/workout/descanso.ts');

const inicio = Date.parse('2026-12-22T10:00:00.000Z');
const sessao = { startedAt: new Date(inicio).toISOString(), pausedSeconds: 0 };
const descanso = { sessao: 's1', serie: 'a', comeco: 60_000, total: 90 };

test('o descanso conta no relógio da sessão e para na pausa', () => {
  assert.equal(restanteMs(descanso, relogioMs(sessao, inicio + 90_000)), 60_000);
  const pausada = { ...sessao, pausedAt: new Date(inicio + 90_000).toISOString() };
  assert.equal(restanteMs(descanso, relogioMs(pausada, inicio + 900_000)), 60_000);
  // Retomou depois de cinco minutos parada: o descanso segue de onde estava.
  assert.equal(restanteMs(descanso, relogioMs({ ...sessao, pausedSeconds: 300 }, inicio + 390_000)), 60_000);
});

test('sem descanso o fogo fica inteiro, e a parte vai de 0 a 1', () => {
  assert.equal(parteDescansada(null, 0), 1);
  assert.equal(parteDescansada(descanso, 60_000), 0);
  assert.equal(parteDescansada(descanso, 105_000), .5);
  assert.equal(parteDescansada(descanso, 999_000), 1);
});

test('o descanso guardado só volta na mesma sessão e enquanto falta tempo', () => {
  const texto = JSON.stringify(descanso);
  assert.deepEqual(abrirDescanso(texto, 's1', 100_000), descanso);
  assert.equal(abrirDescanso(texto, 's2', 100_000), null);
  assert.equal(abrirDescanso(texto, 's1', 150_000), null);
  assert.equal(abrirDescanso(texto, 's1', 10_000), null, 'começo no futuro');
});

test('texto estragado não vira descanso', () => {
  for (const ruim of [null, '', '{', 'null', '[]', '{"sessao":"s1"}', JSON.stringify({ ...descanso, total: 0 }), JSON.stringify({ ...descanso, total: '90' }), JSON.stringify({ ...descanso, serie: 3 })]) assert.equal(abrirDescanso(ruim, 's1', 100_000), null);
});

test('mais tempo soma ao total, até meia hora, sem encurtar o que já era maior', () => {
  assert.equal(comMaisTempo(descanso, 30).total, 120);
  assert.equal(comMaisTempo({ ...descanso, total: 1790 }, 30).total, 1800);
  assert.equal(comMaisTempo({ ...descanso, total: 2400 }, 30).total, 2400);
});
