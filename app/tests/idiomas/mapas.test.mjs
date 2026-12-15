import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// Idiomas (ADR-012): o mapa é só dado; aqui se confere que cada um está inteiro e que os ids servem para guardar progresso.
const out = await build({ stdin: { contents: `export * from './src/lib/idiomas/mapa'; export * from './src/lib/idiomas/idiomas';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', out.outputFiles[0].text)(mod, mod.exports);
const { ESCALAS, mapaDe, carregarMapa } = mod.exports;
const CODIGOS = ['en', 'es', 'it', 'fr', 'de', 'ja', 'ko', 'zh'];
await Promise.all(CODIGOS.map(carregarMapa));
const COM_ESCRITA = ['ja', 'ko', 'zh'];

for (const codigo of CODIGOS) {
  const mapa = mapaDe({ codigo });
  const { topicos } = mapa;

  test(`${codigo}: todo tópico tem id único, com o prefixo do idioma, e os textos preenchidos`, () => {
    assert.equal(mapa.idioma, codigo);
    assert.equal(new Set(topicos.map(t => t.id)).size, topicos.length);
    for (const t of topicos) {
      assert.match(t.id, new RegExp(`^${codigo}-[a-z]+(-([a-z]+|[0-9]))*$`), t.id);
      for (const campo of ['nome', 'resumo', 'exemplo']) assert.ok(t[campo].trim(), `${t.id}: ${campo}`);
    }
  });

  test(`${codigo}: gramática, vocabulário e situações cobrem todos os níveis, e cada trilha vem em ordem de nível`, () => {
    const niveis = ESCALAS[mapa.escala];
    const trilhas = ['gramatica', 'vocabulario', 'situacoes', 'pronuncia', ...(COM_ESCRITA.includes(codigo) ? ['escrita'] : [])];
    assert.deepEqual([...new Set(topicos.map(t => t.trilha))].sort(), [...trilhas].sort(), 'trilhas');
    for (const trilha of trilhas) {
      const ordem = topicos.filter(t => t.trilha === trilha).map(t => niveis.indexOf(t.nivel));
      assert.ok(ordem.length && ordem.every((n, i) => n >= 0 && (i === 0 || n >= ordem[i - 1])), trilha);
      if (trilha !== 'pronuncia') assert.deepEqual([...new Set(ordem)], niveis.map((_, i) => i), trilha);
    }
  });
}
