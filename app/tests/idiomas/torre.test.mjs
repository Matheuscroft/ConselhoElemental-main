import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// A torre dos Idiomas: as contas que a tela usa e a edição de uma palavra. Nada daqui dá pontos.
const out = await build({ stdin: { contents: "export * from './src/lib/idiomas/torre'; export * from './src/lib/idiomas/idiomas';", resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const T = mod.exports;
await T.carregarMapa('en');

const ingles = async () => { const { core, carregarMapa } = fixture(); await carregarMapa('en'); const s = () => core.getState(); const { id } = s().addIdioma({ codigo: 'en', nivelDesejado: 'B2' }); return { s, id, agora: () => s().idiomas.find(item => item.id === id) }; };

test('um andar por nível, do térreo ao topo, com uma janela por tópico e a meta marcada', async () => {
  const { agora } = await ingles(), andares = T.andaresDe(agora());
  assert.deepEqual(andares.map(item => item.nivel), T.niveisDe(agora()));
  for (const andar of andares) assert.equal(andar.janelas.length, andar.topicos.length);
  assert.deepEqual(andares.filter(item => item.meta).map(item => item.nivel), ['B2']);
  assert.equal(T.andarAtual(andares).nivel, andares[0].nivel, 'sem nada marcado, começa no térreo');
});

test('o próximo tópico: em estudo primeiro, depois revisar, depois o primeiro que ainda não viu', async () => {
  const { s, id, agora } = await ingles(), [a, b, c] = T.andaresDe(agora())[0].topicos;
  assert.equal(T.proximoTopico(agora()).id, a.id);
  s().marcarTopicos(id, [a.id], 'domino');
  assert.equal(T.proximoTopico(agora()).id, b.id);
  s().marcarTopicos(id, [c.id], 'revisar');
  assert.equal(T.proximoTopico(agora()).id, c.id);
  s().marcarTopicos(id, [b.id], 'estudando');
  assert.equal(T.proximoTopico(agora()).id, b.id);
});

test('as janelas cabem em linhas parecidas e os andares enchem o corpo da torre sem buraco', () => {
  for (const total of [1, 7, 23, 60]) { const { colunas, linhas } = T.gradeDeJanelas(total, 4, 1); assert.ok(colunas * linhas >= total && colunas * (linhas - 1) < total); }
  const faixas = T.faixasDosAndares(6);
  for (let i = 1; i < faixas.length; i++) assert.ok(Math.abs(faixas[i].topo + faixas[i].altura - faixas[i - 1].topo) < 1e-9);
});

test('a semana vai de segunda a domingo e marca só os dias com estudo', () => {
  const semana = T.semanaDeEstudo(['2026-12-14', '2026-12-17', '2026-12-07'], '2026-12-17');
  assert.deepEqual([semana[0].dia, semana[6].dia], ['2026-12-14', '2026-12-20']);
  assert.deepEqual(semana.filter(item => item.estudou).map(item => item.nome), ['segunda', 'quinta']);
  assert.equal(semana.find(item => item.hoje).nome, 'quinta');
  assert.equal(T.semanaDeEstudo([], '2026-12-20')[6].hoje, true, 'domingo fecha a semana');
});

test('corrigir uma palavra guarda o resto dela e não aceita repetir outra', async () => {
  const { s, id, agora } = await ingles();
  s().addPalavra(id, { termo: 'although', traducao: 'embora' }); s().addPalavra(id, { termo: 'reliable' });
  const antes = agora().palavras.find(item => item.termo === 'although');
  s().updatePalavra(id, antes.id, { termo: 'although', traducao: 'embora, apesar de', exemplo: 'Although it rained, we went.' });
  const depois = agora().palavras.find(item => item.id === antes.id);
  assert.deepEqual(depois, { ...antes, traducao: 'embora, apesar de', exemplo: 'Although it rained, we went.' });
  assert.throws(() => s().updatePalavra(id, antes.id, { termo: 'Reliable' }), /já está/);
  assert.throws(() => s().updatePalavra(id, antes.id, { termo: ' ' }), /Escreva/);
});
