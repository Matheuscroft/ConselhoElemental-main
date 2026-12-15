import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// Idiomas (ADR-012): perguntas do nivelamento de inglês. Aqui se confere a forma; se o conteúdo está certo, quem domina o inglês é que diz.
const out = await build({ stdin: { contents: `export * from './src/lib/idiomas/nivelamento-ingles'; export { MAPA_INGLES } from './src/lib/idiomas/mapa-ingles';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', out.outputFiles[0].text)(mod, mod.exports);
const { PERGUNTAS_DE_NIVEL_INGLES: perguntas, MAPA_INGLES } = mod.exports;
const NIVEIS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

test('são doze perguntas por nível, de A1 a C2, com ids únicos', () => {
  assert.equal(perguntas.length, 72);
  for (const nivel of NIVEIS) assert.equal(perguntas.filter(item => item.nivel === nivel).length, 12, nivel);
  assert.equal(new Set(perguntas.map(item => item.id)).size, 72);
  assert.deepEqual([...new Set(perguntas.map(item => item.nivel))], NIVEIS, 'em ordem, do mais fácil ao mais difícil');
});

test('cada pergunta confere um tópico do mapa, do mesmo nível, e nenhum tópico aparece mais de duas vezes (só o C2, que tem seis tópicos, repete)', () => {
  const topicos = new Map(MAPA_INGLES.topicos.map(item => [item.id, item]));
  for (const pergunta of perguntas) {
    const topico = topicos.get(pergunta.topicoId);
    assert.ok(topico, `${pergunta.id}: o tópico ${pergunta.topicoId} não existe no mapa`);
    assert.equal(topico.nivel, pergunta.nivel, `${pergunta.id}: o tópico é do nível ${topico.nivel}`);
    assert.ok(['gramatica', 'vocabulario'].includes(topico.trilha), `${pergunta.id}: só gramática e vocabulário cabem em múltipla escolha`);
  }
  const vezes = new Map();
  for (const pergunta of perguntas) vezes.set(pergunta.topicoId, (vezes.get(pergunta.topicoId) ?? 0) + 1);
  for (const [topico, quantas] of vezes) assert.ok(quantas <= (topico && perguntas.find(item => item.topicoId === topico).nivel === 'C2' ? 2 : 1), `${topico} aparece ${quantas} vezes`);
});

test('quatro alternativas diferentes, uma certa dentro delas, com enunciado e explicação', () => {
  for (const pergunta of perguntas) {
    assert.equal(pergunta.opcoes.length, 4, pergunta.id);
    assert.equal(new Set(pergunta.opcoes.map(item => item.toLowerCase())).size, 4, `${pergunta.id}: alternativas repetidas`);
    assert.ok(pergunta.opcoes.every(item => item.trim() && item === item.trim()), `${pergunta.id}: alternativa vazia ou com espaço sobrando`);
    assert.ok([0, 1, 2, 3].includes(pergunta.certa), pergunta.id);
    assert.ok(pergunta.enunciado.trim().length > 10 && pergunta.explicacao.trim().length > 20, pergunta.id);
    assert.ok(pergunta.enunciado.includes('___') || /\?|means|completes/.test(pergunta.enunciado), `${pergunta.id}: o enunciado não pede nada`);
  }
});

test('a certa não fica sempre no mesmo lugar: cada letra é a certa 18 vezes, e nunca três seguidas', () => {
  for (const lugar of [0, 1, 2, 3]) assert.equal(perguntas.filter(item => item.certa === lugar).length, 18, `letra ${lugar}`);
  for (let i = 2; i < perguntas.length; i++) assert.ok(!(perguntas[i].certa === perguntas[i - 1].certa && perguntas[i].certa === perguntas[i - 2].certa), `três seguidas em ${perguntas[i].id}`);
});
