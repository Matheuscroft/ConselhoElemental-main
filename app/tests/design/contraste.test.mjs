import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import ts from 'typescript';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));

const load = (file) => {
  const output = ts.transpileModule(readFileSync(resolve(root, file), 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText;
  const module = { exports: {} };
  new Function('require', 'module', 'exports', output)(() => ({}), module, module.exports);
  return module.exports;
};

const { ACENTO, TINTA, AURA } = load('src/lib/design/palette.ts');

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const canal = (v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const luz = ([r, g, b]) => 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
const razao = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

const CANVAS = [8, 11, 18];
const SURFACE = [20, 27, 39];
const RAISED = [32, 43, 58];
const TEXTO = [242, 239, 231];
const MUTED = [170, 180, 196];
const OURO = [213, 182, 111];

test('o acento de cada elemento passa 4.5 sobre canvas, surface e raised', () => {
  for (const [el, cor] of Object.entries(ACENTO)) {
    for (const [nome, fundo] of [['canvas', CANVAS], ['surface', SURFACE], ['raised', RAISED]]) {
      const r = razao(hex(cor), fundo);
      assert.ok(r >= 4.5, `ACENTO.${el} ${cor} sobre ${nome}: ${r.toFixed(2)}`);
    }
  }
});

test('a aura de cada elemento passa 4.5 sobre canvas e surface', () => {
  for (const [el, cor] of Object.entries(AURA)) {
    for (const [nome, fundo] of [['canvas', CANVAS], ['surface', SURFACE]]) {
      const r = razao(hex(cor), fundo);
      assert.ok(r >= 4.5, `AURA.${el} ${cor} sobre ${nome}: ${r.toFixed(2)}`);
    }
  }
});

test('texto e muted passam 4.5 sobre cada tinta', () => {
  for (const [el, cor] of Object.entries(TINTA)) {
    for (const [nome, fg] of [['texto', TEXTO], ['muted', MUTED]]) {
      const r = razao(fg, hex(cor));
      assert.ok(r >= 4.5, `${nome} sobre TINTA.${el} ${cor}: ${r.toFixed(2)}`);
    }
  }
});

test('o canvas sobre o ouro passa 4.5', () => {
  const r = razao(CANVAS, OURO);
  assert.ok(r >= 4.5, `canvas sobre ouro: ${r.toFixed(2)}`);
});

test('o anel do selo passa 3 sobre canvas e surface', () => {
  for (const [nome, fundo] of [['canvas', CANVAS], ['surface', SURFACE]]) {
    const r = razao(hex('#4b6a8f'), fundo);
    assert.ok(r >= 3, `--selo-anel sobre ${nome}: ${r.toFixed(2)}`);
  }
});
