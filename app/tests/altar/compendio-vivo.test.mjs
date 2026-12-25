import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// O Compêndio vivo (ADR-031, seção 8): "Tenho esta" e "Usar num ritual" nas pedras e ervas. As perigosas continuam só na leitura.
const out = await build({ stdin: { contents: `export { ACERVOS } from './src/lib/altar/compendio'; export { SO_NO_COMPENDIO, doCatalogo, ehMaterial, temEmCasa } from './src/lib/altar/materiais';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;

test('toda pedra e erva do Compêndio se usa, menos as perigosas, e cai no material do mesmo grupo', () => {
  const todos = lib.ACERVOS.flatMap(acervo => acervo.itens.map(item => ({ acervo: acervo.id, ...item })));
  assert.deepEqual(todos.filter(item => !lib.ehMaterial(item.id)).map(item => item.id).sort(), [...lib.SO_NO_COMPENDIO].sort());
  for (const item of todos.filter(({ id }) => lib.ehMaterial(id))) assert.deepEqual([lib.doCatalogo(item.id).grupo, lib.doCatalogo(item.id).nome], [item.acervo, item.nome]);
});

test('marcar guarda uma vez só, desmarcar tira, e o ritual novo leva o material; marcar e criar não pagam', () => {
  const f = fixture(), s = () => f.core.getState(), antes = s().user.totalScore, tem = () => lib.temEmCasa(s().altarItens).has('ametista');
  s().terMaterial('ametista', true); s().terMaterial('ametista', true);
  assert.ok(tem()); assert.equal(s().altarItens.filter(item => item.kind === 'material').length, 1);
  const ritual = s().addRitual({ nome: 'Com ametista', passos: [{ id: 'p', tipo: 'gesto', texto: 'Segure a pedra.' }], materiais: ['ametista'] });
  assert.deepEqual([...ritual.materiais], ['ametista']);
  s().terMaterial('ametista', false); assert.ok(!tem()); assert.equal(s().user.totalScore, antes);
});
