import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';

// Hermetismo por dentro (ADR-031; Matheus, 24/12/2026): vertentes, sete leis, sete esferas e o uso na vida real.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/hermetismo'; export * from './src/lib/altar/vertentes'; export * from './src/lib/altar/compendio'; export { CAMINHOS } from './src/lib/altar/caminhos'; export { MODELOS } from './src/lib/altar/modelos'; export { LIMITES, elementosDosPassos } from './src/lib/altar/tipos';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, cenas = Object.values(lib.SEQUENCIAS).flatMap(sequencia => sequencia.cenas);

test('vertentes: existem no catálogo, têm um pai só e saem da lista sem deixar de poder ser escolhidas', () => {
  const ids = Object.values(lib.VERTENTES).flat().map(item => item.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of [...Object.keys(lib.VERTENTES), ...ids]) assert.ok(lib.CAMINHOS.some(item => item.id === id), id);
  for (const pai of Object.keys(lib.VERTENTES)) assert.equal(lib.paiDaVertente(pai), undefined, 'vertente não tem vertente');
  const lista = lib.semVertentes(lib.CAMINHOS);
  assert.equal(lista.length, lib.CAMINHOS.length - ids.length);
  assert.ok(lista.some(item => item.id === 'hermetismo') && !lista.some(item => item.id === 'caibalion'));
  for (const id of Object.keys(lib.SEQUENCIAS)) assert.ok(ids.includes(id), id);
});

test('sete leis e sete esferas, cada uma no seu dia da semana', () => {
  for (const [ficha, sequencia] of Object.entries(lib.SEQUENCIAS)) {
    assert.equal(sequencia.cenas.length, 7, ficha);
    assert.deepEqual([...sequencia.semana].sort(), sequencia.cenas.map(cena => cena.id).sort(), ficha);
  }
  // As leis são as do levantamento, na mesma ordem.
  const dados = JSON.parse(readFileSync('src/data/compendio.json', 'utf8'));
  assert.deepEqual(lib.SEQUENCIAS.caibalion.cenas.map(cena => cena.nome), dados.listas.leis.map(item => item.nome));
  // 24/12/2026 é quinta-feira: Júpiter. 27/12 é domingo: Sol.
  assert.equal(lib.cenaDoDia('corpus-hermeticum', '2026-12-24').id, 'jupiter');
  assert.equal(lib.cenaDoDia('corpus-hermeticum', '2026-12-27').id, 'sol');
  assert.equal(lib.cenaDoDia('caibalion', '2026-12-28').id, 'mentalismo');
});

test('toda cena serve para a vida: exemplo, pergunta, gestos que cabem num encargo e caminhos que existem', () => {
  const rotas = readFileSync('src/App.tsx', 'utf8'), modelos = new Set(lib.MODELOS.map(item => item.id));
  for (const cena of cenas) {
    assert.ok(cena.diz && cena.exemplo && cena.observe.endsWith('?'), cena.id);
    assert.ok(cena.gestos.length >= 3, cena.id);
    for (const gesto of cena.gestos) assert.ok(gesto.length <= lib.LIMITES.nome, gesto);
    if (cena.atalho) assert.ok(rotas.includes(`path="${cena.atalho.para.split('?')[0]}"`), cena.atalho.para);
    assert.ok(modelos.has(cena.modelo ?? lib.RITUAL_DO_DIA), cena.id);
  }
  // O ritual novo é só Água: paga pela regra de sempre, sem parte de outro elemento.
  assert.deepEqual(lib.elementosDosPassos(lib.MODELOS.find(item => item.id === lib.RITUAL_DO_DIA).passos), ['agua']);
  for (const guia of Object.values(lib.GUIAS)) {
    for (const { ficha, cena, frase } of guia.situacoes) assert.ok(lib.cenaPorId(ficha, cena), frase);
    for (const { id } of guia.legado) assert.ok(lib.fichaPorId(id), id);
    for (const { url } of guia.fontes) assert.equal(new URL(url).protocol, 'https:');
  }
});

test('o que pesa tem limite escrito, e nada promete', () => {
  const de = id => cenas.find(cena => cena.id === id).cuidado;
  assert.match(de('mentalismo'), /não são culpa/);
  assert.match(de('causa-e-efeito'), /culpar quem sofreu/);
  assert.match(de('ritmo'), /procurar ajuda/);
  assert.match(de('genero'), /homens e mulheres/);
  assert.match(de('saturno'), /segurança/);
  assert.doesNotMatch(JSON.stringify([lib.SEQUENCIAS, lib.GUIAS]), /garante|vai curar|passo a passo|magia (branca|negra)|[[\]*⚠].*⚠/i);
});

test('a busca acha o que está dentro, e o endereço antigo das leis continua valendo', () => {
  for (const [busca, id] of [['pendulo', 'caibalion'], ['polaridade', 'caibalion'], ['estou com medo', 'hermetismo']]) assert.ok(lib.buscarNoCompendio(busca).fichas.some(ficha => ficha.id === id), busca);
  assert.equal(lib.temaPorId('leis'), undefined);
  assert.equal(lib.enderecoAtual('tema-leis'), 'caibalion');
  assert.equal(lib.enderecoAtual('wicca'), 'wicca');
});
