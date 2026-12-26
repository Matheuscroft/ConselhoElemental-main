import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve, dirname } from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { fileURLToPath } from 'node:url';

const require = createRequire(new URL('../../package.json', import.meta.url));
const root = fileURLToPath(new URL('../../', import.meta.url));
const cache = new Map();
function load(file) {
  const path = resolve(root, file);
  if (cache.has(path)) return cache.get(path);
  const output = ts.transpileModule(readFileSync(path, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const module = { exports: {} };
  new Function('require', 'module', 'exports', output)((id) => {
    if (id.endsWith('.css')) return {};
    const base = id.startsWith('@/') ? resolve(root, 'src', id.slice(2)) : id.startsWith('.') ? resolve(dirname(path), id) : null;
    return base ? load(['.ts', '.tsx'].map((ext) => base + ext).find(existsSync)) : require(id);
  }, module, module.exports);
  cache.set(path, module.exports);
  return module.exports;
}

const N = load('src/lib/intro/narracao.ts');
const Q = load('src/lib/intro/qualidade.ts');
const C = load('src/lib/intro/cerimonia.ts');
const T = load('src/lib/intro/textos.ts');
const P = load('src/lib/calendario/passos.ts');

test('narration: the story weighs at most 150 KB, the epigraph 40 more, and every line sits inside its file, in order', () => {
  const peso = (url) => statSync(resolve(root, 'public', url.slice(1))).size / 1024;
  const { citacao, lenda, perguntas } = N.ARQUIVO_DE_VOZ;
  assert.ok(peso(lenda) + peso(perguntas) <= 150);
  assert.ok(peso(citacao) <= 40);
  for (const arquivo of Object.keys(N.ARQUIVO_DE_VOZ)) {
    let fim = 0;
    for (const f of Object.values(N.FALA).filter((x) => x.arquivo === arquivo)) { assert.ok(f.inicio >= fim); fim = f.inicio + f.duracao; }
  }
});

test('narration: each clause of the legend has its own time, always moving forward', () => {
  const total = T.LENDA.reduce((n, p) => n + p.length, 0);
  let antes = null;
  for (let i = 0; i < total; i += 1) {
    const o = N.tempoDaOracao(i);
    assert.ok(o.fim > o.inicio, `clause ${i}`);
    if (antes && antes.fala === o.fala) assert.equal(o.inicio, antes.fim);
    antes = o;
  }
});

test('epigraph: words follow each other, the lines cover all of them, and it always carries its credit', () => {
  const c = N.CITACAO;
  if (!c) return; // the opening goes straight to the book
  c.palavras.forEach(([, de, ate], i) => { assert.ok(ate > de); if (i) assert.ok(de >= c.palavras[i - 1][2]); });
  assert.ok(c.palavras.at(-1)[2] <= N.FALA.citacao.duracao);
  assert.equal(c.versos[0], 0);
  assert.ok(c.versos.every((v, i) => !i || (v > c.versos[i - 1] && v < c.palavras.length)));
  assert.ok(c.autor && c.obra);
});

test('the first screen asks for sound or no sound, and "Já tenho conta" is there from the start only on the first open', () => {
  const { Prologo } = load('src/components/intro/Prologo.tsx');
  const props = { ponte: { current: { selo: () => null, pronta: false } }, aoEscolher() {}, aoAbrir() {}, aoTerminar() {} };
  const primeira = renderToStaticMarkup(React.createElement(Prologo, { ...props, jaTenhoConta: true }));
  for (const t of [T.TEXTO.comSom, T.TEXTO.semSom, T.TEXTO.jaTenhoConta, 'href="/auth"']) assert.ok(primeira.includes(t), t);
  assert.ok(!renderToStaticMarkup(React.createElement(Prologo, props)).includes('href="/auth"'));
});

test('nothing of the 3D is asked for before the first touch', () => {
  const fonte = readFileSync(resolve(root, 'src/components/intro/Abertura.tsx'), 'utf8');
  assert.match(fonte, /lazy\(\(\) => import\('\.\/GrimorioCena'\)\)/);
  assert.match(fonte, /entrada \? \(/);
  for (const f of ['Abertura.tsx', 'Prologo.tsx', 'faiscas.ts']) {
    assert.doesNotMatch(readFileSync(resolve(root, 'src/components/intro', f), 'utf8'), /^import (?!type)[^;]*from '(three|\.\/cena|\.\/GrimorioCena)/m, f);
  }
});

test('the questions can start from any beat and end in the same hand-over', () => {
  const total = 10;
  for (const fase of ['poster', 'abrindo', 'lenda', 'gesto', 'conselho', 'final']) {
    const e = C.avancar({ ...C.ESTADO_INICIAL, fase }, { tipo: 'perguntar' }, total);
    assert.equal(e.fase, 'perguntas');
    assert.equal(C.avancar(e, { tipo: 'comecar' }, total).fase, 'concluido');
  }
});

test('quality: the version follows what the device can hold, not only its API', () => {
  const base = { movimentoReduzido: false, webgpu: true, webgl2: true };
  assert.equal(Q.nivelInicial({ ...base, placa: 'Apple GPU', nucleos: 6 }), 'A');
  assert.equal(Q.nivelInicial({ ...base, placa: 'Adreno (TM) 610', memoria: 4 }), 'B');
  assert.equal(Q.nivelInicial({ ...base, memoria: 2 }), 'B');
  assert.equal(Q.nivelInicial({ ...base, placa: 'Google SwiftShader' }), 'C');
  assert.equal(Q.nivelInicial({ ...base, economia: true }), 'C');
  assert.deepEqual(Q.ajustarPeloEnsaio(4), { escala: 0, desistir: false });
  assert.equal(Q.ajustarPeloEnsaio(20).escala, 2);
  assert.equal(Q.ajustarPeloEnsaio(140).desistir, true);
  assert.equal(Q.ajustarPeloEnsaio(Infinity).desistir, false);
});

test('calendar: dates are read strictly and months keep their real length', () => {
  assert.deepEqual(P.lerDia('1996-02-29'), { ano: 1996, mes: 1, dia: 29 });
  for (const ruim of ['1995-02-29', '1995-13-01', '1995-6-15', '', null]) assert.equal(P.lerDia(ruim), null);
  const casas = P.casasDoMes(1990, 5);
  assert.equal(casas.indexOf(1), new Date(1990, 5, 1).getDay());
  assert.equal(casas.at(-1), 30);
});

test('calendar: the future is closed, and years stand in rows of five', () => {
  const max = '2026-12-25';
  assert.equal(P.diaLivre('2026-12-26', { max }), false);
  assert.equal(P.mesLivre(2026, 11, { max }), true);
  assert.equal(P.mesLivre(2027, 0, { max }), false);
  const linhas = P.linhasDeAnos(1988, 1996);
  assert.deepEqual(linhas[0], [null, null, null, 1988, 1989]);
  assert.deepEqual(linhas.at(-1), [1995, 1996, null, null, null]);
});

test('calendar: arrows skip what is closed and stop at the edge', () => {
  const livres = [true, false, true, true, true, true, true, false];
  assert.equal(P.andarNaGrade(0, 'ArrowRight', 7, livres), 2);
  assert.equal(P.andarNaGrade(0, 'ArrowDown', 7, livres), null);
  assert.equal(P.andarNaGrade(0, 'ArrowLeft', 7, livres), null);
  assert.equal(P.andarNaGrade(3, 'End', 7, livres), 6);
  assert.equal(P.andarNaGrade(3, 'a', 7, livres), null);
});
