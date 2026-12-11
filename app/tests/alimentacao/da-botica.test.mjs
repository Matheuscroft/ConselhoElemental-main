import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { webcrypto } from 'node:crypto';
import { build } from 'esbuild';

// Botica → Caldeirão (ADR-011): um suplemento ligado pergunta antes de lançar; desmarcar a dose apaga o que ela lançou.
const out = await build({ stdin: { contents: `export { useAppStore as core } from './src/stores/appStore'; export { useMesaStore as mesa } from './src/stores/mesaStore';
  export * from './src/lib/alimentacao/da-botica'; export * from './src/lib/botica/assistente'; export { chaveDoDia, diasAntes } from './src/lib/repouso/noites';`,
resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });

function app() {
  const memory = new Map(), storage = { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value), removeItem: key => memory.delete(key) };
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', 'window', 'localStorage', 'crypto', out.outputFiles[0].text)(createRequire(import.meta.url), mod, mod.exports, { localStorage: storage }, storage, webcrypto);
  const s = mod.exports.core.getState;
  const vitamina = s().savePantryFood({ nome: 'Vitamina', base: 'g', kcal: 150, proteina: 8, carbo: 20, gordura: 3, medidas: [] });
  const hiper = (extra = {}) => s().saveBoticaItem({
    nome: 'Hiper caseiro', forma: 'po', categoria: 'suplemento', necessario: false, horarios: [{ hora: '09:00', dose: 150 }, { hora: '16:00', dose: 150 }],
    recurrenceType: 'DAILY', recurrenceConfig: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] }, inicio: mod.exports.chaveDoDia(mod.exports.diasAntes(new Date(), 10)),
    mesa: { tipo: 'alimento', id: vitamina.id, gramas: 400, refeicaoId: 'lanche' }, ...extra,
  });
  return { ...mod.exports, s, vitamina, hiper, perguntas: () => mod.exports.mesa.getState().perguntas };
}
const lancar = (a, pergunta) => a.s().addFood({ dia: pergunta.dia, refeicaoId: 'lanche', dose: pergunta.chave }, a.vitamina, 'despensa', { quantidade: 400 });

test('marcar a dose só pergunta; nada entra sem a pessoa confirmar, e item sem ligação nem pergunta', () => {
  const a = app(), item = a.hiper();
  a.s().takeBoticaDose(item.id, item.horarios[0].id);
  assert.equal(a.perguntas().length, 1);
  assert.equal(a.s().foodEntries.length, 0);
  a.s().takeBoticaDose(item.id, item.horarios[0].id);
  assert.equal(a.perguntas().length, 1, 'marcar de novo não repete a pergunta');
  const creatina = a.hiper({ nome: 'Creatina', mesa: undefined });
  a.s().takeBoticaDose(creatina.id, creatina.horarios[0].id);
  assert.equal(a.perguntas().length, 1);
});

test('desmarcar ou pular apaga o que a dose lançou, e só isso', () => {
  const a = app(), item = a.hiper(), [manha, tarde] = item.horarios;
  a.s().takeBoticaDose(item.id, manha.id);
  a.s().takeBoticaDose(item.id, tarde.id);
  for (const pergunta of a.perguntas()) lancar(a, pergunta);
  const [primeiro] = a.s().foodEntries;
  assert.equal(a.s().repeatFoods([primeiro.id], { dia: primeiro.dia }), 1);
  assert.equal(a.s().foodEntries.length, 3);
  a.s().undoBoticaDose(item.id, manha.id);
  assert.equal(a.s().foodEntries.length, 2, 'a cópia repetida e a outra dose ficam');
  assert.equal(a.perguntas().filter(p => p.chave.includes(manha.id)).length, 0);
  a.s().skipBoticaDose(item.id, tarde.id);
  assert.deepEqual(a.s().foodEntries.map(entry => entry.dose), [undefined]);
});

test('uso avulso também pergunta e desfaz; dia antigo demais não pergunta', () => {
  const a = app(), item = a.hiper({ necessario: true, horarios: [] });
  const uso = a.s().useBoticaAsNeeded(item.id, 150);
  assert.equal(a.perguntas().length, 1);
  lancar(a, a.perguntas()[0]);
  a.s().undoBoticaUse(uso);
  assert.deepEqual([a.s().foodEntries.length, a.perguntas().length], [0, 0]);
  a.s().useBoticaAsNeeded(item.id, 150, a.diasAntes(new Date(), 9));
  assert.equal(a.perguntas().length, 0);
});

test('o cadastro guarda a ligação, valida a quantidade e a dose em pó passa de 100 g', () => {
  const a = app(), item = a.hiper();
  const rascunho = a.rascunhoDe(item, null, false);
  assert.deepEqual(a.entradaDe(rascunho).mesa, item.mesa);
  assert.match(a.validarEtapa('estoque', { ...rascunho, mesa: { ...rascunho.mesa, gramas: '' } }), /quanto vai/);
  assert.equal('mesa' in a.entradaDe({ ...rascunho, mesa: undefined }), false);
  assert.throws(() => a.hiper({ horarios: [{ hora: '09:00', dose: 600 }] }), /até 500/);
  assert.throws(() => a.hiper({ forma: 'capsula' }), /até 100/);
  assert.equal(a.previaDaMesa(item.mesa, a.s().pantryFoods, []).kcal, 600);
  a.s().setPantryFoodArchived(a.vitamina.id, true);
  assert.equal(a.previaDaMesa(item.mesa, a.s().pantryFoods, []), null);
});
