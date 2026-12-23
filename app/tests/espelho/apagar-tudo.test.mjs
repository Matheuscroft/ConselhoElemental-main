import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Espelho (ADR-024, Privacidade): "apagar tudo do Espelho".
const out = await build({ stdin: { contents: `export * from './src/lib/espelho/tipos';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;

test('apagar tudo: somem os registros, os ciclos do módulo encerram, e pontos, encargos e Cofre ficam', () => {
  const f = fixture(), s = () => f.core.getState();
  s().salvarAjustesDoEspelho({ interruptores: { cabelo: true, roupas: true } });
  const corte = s().addManutencaoDoCatalogo('corte-de-cabelo');
  s().fazerManutencao(corte.id);
  const peca = s().addPeca({ nome: 'Calça', categoria: 'calca' });
  s().pedirCuidadoDaPeca(peca.id, 'costureira', new Date().toLocaleDateString('sv-SE'));
  const produto = s().addProduto({ nome: 'Pomada', tipo: 'pomada' });
  s().lancarPoteNoCofre(produto.id, s().abrirPote(produto.id, undefined, 2000).id);
  const pontos = s().user.totalScore, tarefas = s().tasks.length, gastos = s().cofreLancamentos.length;
  const ciclos = () => s().habits.filter(habit => habit.sourceModule === 'modulo_espelho');
  assert.ok(ciclos().length);

  s().apagarTudoDoEspelho();

  assert.equal(s().espelhoItens.length, 0);
  assert.ok(ciclos().every(habit => habit.recurrenceConfig.until), 'nenhum ciclo do módulo segue aberto');
  assert.ok(ciclos().some(habit => habit.completions?.length || habit.childHabits?.some(filho => filho.completions?.length)), 'o histórico fica');
  assert.deepEqual([s().user.totalScore, s().tasks.length, s().cofreLancamentos.length], [pontos, tarefas, gastos]);
});

test('temFotos acha foto de serviço, peça, look e progresso', () => {
  const ha = item => lib.temFotos([item]);
  assert.equal(ha({ kind: 'peca' }), false);
  assert.equal(ha({ kind: 'servico', resultado: [] }), false);
  assert.ok(ha({ kind: 'peca', foto: 'foto:u/a.jpg' }));
  assert.ok(ha({ kind: 'progresso', foto: 'foto:u/a.jpg' }));
  assert.ok(ha({ kind: 'servico', referencia: ['foto:u/a.jpg'] }));
});
