import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// Idiomas (ADR-012): o mapa é só dado; aqui se confere que ele está inteiro e que os ids servem para guardar progresso.
const out = await build({ stdin: { contents: `export * from './src/lib/idiomas/mapa'; export * from './src/lib/idiomas/mapa-ingles';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', out.outputFiles[0].text)(mod, mod.exports);
const { MAPA_INGLES, ESCALAS } = mod.exports;
const { topicos } = MAPA_INGLES;

test('todo tópico tem id único, com o prefixo do idioma, e os textos preenchidos', () => {
  assert.equal(new Set(topicos.map(t => t.id)).size, topicos.length);
  for (const t of topicos) {
    assert.match(t.id, /^en-[a-z]+(-[a-z]+)*$/, t.id);
    for (const campo of ['nome', 'resumo', 'exemplo']) assert.ok(t[campo].trim(), `${t.id}: ${campo}`);
  }
});

test('gramática, vocabulário e situações cobrem todos os níveis, e cada trilha vem em ordem de nível', () => {
  const niveis = ESCALAS[MAPA_INGLES.escala];
  for (const trilha of ['gramatica', 'vocabulario', 'situacoes', 'pronuncia']) {
    const ordem = topicos.filter(t => t.trilha === trilha).map(t => niveis.indexOf(t.nivel));
    assert.ok(ordem.length && ordem.every((n, i) => n >= 0 && (i === 0 || n >= ordem[i - 1])), trilha);
    if (trilha !== 'pronuncia') assert.deepEqual([...new Set(ordem)], niveis.map((_, i) => i), trilha);
  }
});
