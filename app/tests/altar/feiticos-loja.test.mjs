import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from '../backup/load-progress.mjs';

// Feitiços e materiais na loja (ADR-031, seção 15). Se feitiço vale ponto, quem decide é Matheus: até lá, só o diário.
const novo = () => { const f = fixture(); return () => f.core.getState(); };
const entrada = { nome: 'Nó', feitico: true, materiais: ['Fita ou linha', 'fita', 'Concha'], passos: [{ tipo: 'gesto', texto: 'Dê um nó.', elemento: 'fogo', minutos: 5 }] };

test('fazer um feitiço, da pessoa ou pronto, entra no diário e não paga', () => {
  const s = novo(), antes = s().user.totalScore, feitico = s().addRitual(entrada);
  assert.deepEqual([feitico.feitico, [...feitico.materiais]], [true, ['fita', 'Concha']]);
  const feitos = [s().registrarFeitico(feitico, { minutos: 30 }), s().registrarRitual(feitico.id), s().registrarFeitico({ ...feitico, id: 'feitico:pote-da-casa' })];
  assert.ok(feitos.every(feito => !feito.paga && !feito.ciclo)); assert.equal(s().altarRegistros.filter(item => item.kind === 'feito').length, 3); assert.equal(s().user.totalScore, antes);
  s().removerDoDiarioDoAltar(feitos[0].id); assert.equal(s().user.totalScore, antes);
  assert.throws(() => s().registrarFeitico({ ...feitico, feitico: undefined }), /feitiço/);
});

test('um ritual comum continua pagando, e só ele vai para os Ciclos', () => {
  const s = novo(), antes = s().user.totalScore, ritual = s().addRitual({ ...entrada, feitico: undefined }), feitico = s().addRitual(entrada);
  s().registrarRitual(ritual.id); assert.ok(s().user.totalScore > antes);
  assert.throws(() => s().repetirNoAltar(`ritual:${feitico.id}`, { nome: 'x', agenda: { type: 'DAILY', config: {} } }), /Ciclos/);
  s().updateRitual(feitico.id, { ...entrada, feitico: undefined, nome: 'Outro' }); assert.equal(s().altarItens.find(item => item.id === feitico.id).feitico, true, 'editar não o transforma em ritual');
});

test('ter, pôr no altar, mover, tirar e acabar', () => {
  const s = novo(), sal = () => s().altarItens.find(item => item.kind === 'material');
  s().terMaterial('Sal', true); s().terMaterial('sal', true); assert.equal(s().altarItens.length, 1); assert.equal(sal().lugar, undefined);
  s().materialNaMesa('sal'); assert.ok(sal().lugar); s().porNaMesa(sal().id, { x: 10, y: 200 }); assert.deepEqual({ ...sal().lugar }, { x: 10, y: 100 });
  s().porNaMesa(sal().id); assert.equal('lugar' in sal(), false); s().terMaterial('sal', false); assert.equal(sal(), undefined);
  assert.throws(() => s().terMaterial(' ', true)); assert.throws(() => s().materialNaMesa('vela'));
});
