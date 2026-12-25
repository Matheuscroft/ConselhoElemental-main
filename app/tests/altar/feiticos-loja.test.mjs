import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from '../backup/load-progress.mjs';

// Feitiços e materiais na loja (ADR-031, seção 15). Feitiço vale ponto igual a ritual (Matheus, 24/12/2026).
const novo = () => { const f = fixture(); return () => f.core.getState(); };
const entrada = { nome: 'Nó', feitico: true, materiais: ['Fita ou linha', 'fita', 'Concha'], passos: [{ tipo: 'gesto', texto: 'Dê um nó.', elemento: 'fogo', minutos: 5 }] };
const parcelas = s => s().habits.flatMap(habit => habit.completions.flatMap(feita => (feita.xpShares ?? []).map(parte => [parte.elementId, parte.xp])));

test('feitiço da pessoa, feitiço pronto e ritual pagam o mesmo, com a mesma divisão', () => {
  const ganho = fazer => { const s = novo(), antes = s().user.totalScore; fazer(s); return [s().user.totalScore - antes, parcelas(s)]; };
  const ritual = ganho(s => s().registrarRitual(s().addRitual({ ...entrada, feitico: undefined }).id, { minutos: 30 }));
  assert.ok(ritual[0] > 0); assert.deepEqual(ritual[1].map(([id]) => id).sort(), ['agua', 'fogo']);
  assert.deepEqual(ganho(s => s().registrarRitual(s().addRitual(entrada).id, { minutos: 30 })), ritual);
  assert.deepEqual(ganho(s => s().registrarPronto({ ...s().addRitual(entrada), id: 'feitico:pote-da-casa' }, { minutos: 30 })), ritual);
});

test('o mesmo feitiço paga uma vez por dia, e apagar do diário não tira pontos', () => {
  const s = novo(), pronto = { ...s().addRitual(entrada), id: 'feitico:pote-da-casa' }, feito = s().registrarPronto(pronto), depois = s().user.totalScore;
  const outro = s().registrarPronto(pronto); assert.equal(s().user.totalScore, depois);
  s().removerDoDiarioDoAltar(outro.id); s().removerDoDiarioDoAltar(feito.id); assert.equal(s().user.totalScore, depois);
  assert.throws(() => s().registrarPronto({ ...pronto, feitico: undefined }), /não encontrado/);
});

test('cadastrar e ter material não pagam; o da pessoa pode ir para os Ciclos, e editar não o tira do livro', () => {
  const s = novo(), antes = s().user.totalScore, feitico = s().addRitual(entrada);
  assert.deepEqual([feitico.feitico, [...feitico.materiais]], [true, ['fita', 'Concha']]);
  s().terMaterial('fita', true); assert.equal(s().user.totalScore, antes);
  s().repetirNoAltar(`ritual:${feitico.id}`, { nome: 'Nó', agenda: { type: 'DAILY', config: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] } } });
  const ciclo = s().habits.find(habit => habit.sourceRefId === `ritual:${feitico.id}`); s().completeHabit(ciclo.id, 0, new Date());
  const pago = s().user.totalScore; assert.ok(pago > antes); s().registrarRitual(feitico.id); assert.equal(s().user.totalScore, pago, 'não paga de novo no Altar');
  s().updateRitual(feitico.id, { ...entrada, feitico: undefined, nome: 'Outro' }); assert.equal(s().altarItens.find(item => item.id === feitico.id).feitico, true);
});

test('ter, pôr no altar, mover, tirar e acabar', () => {
  const s = novo(), sal = () => s().altarItens.find(item => item.kind === 'material');
  s().terMaterial('Sal', true); s().terMaterial('sal', true); assert.equal(s().altarItens.length, 1); assert.equal(sal().lugar, undefined);
  s().materialNaMesa('sal'); assert.ok(sal().lugar); s().porNaMesa(sal().id, { x: 10, y: 200 }); assert.deepEqual({ ...sal().lugar }, { x: 10, y: 100 });
  s().porNaMesa(sal().id); assert.equal('lugar' in sal(), false); s().terMaterial('sal', false); assert.equal(sal(), undefined);
  assert.throws(() => s().terMaterial(' ', true)); assert.throws(() => s().materialNaMesa('vela'));
});
