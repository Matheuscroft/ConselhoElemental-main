import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve, dirname } from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { fileURLToPath } from 'node:url';

const require = createRequire(new URL('../../package.json', import.meta.url));
const root = fileURLToPath(new URL('../../', import.meta.url));

// The survey now names the sign behind an aura, so it reaches the zodiac,
// which reads ZODIAC_SIGNS. Only that declaration is lifted out of the
// constants barrel, exactly as the sky and zodiac tests do, so this test
// never pulls leveling, storage or account code in behind it.
const constantsSource = readFileSync(resolve(root, 'src/constants/index.ts'), 'utf8');
const constantsAst = ts.createSourceFile('constants.ts', constantsSource, ts.ScriptTarget.Latest, true);
const liftedConstants = constantsAst.statements
  .filter((node) => ts.isVariableStatement(node)
    && node.declarationList.declarations.some((d) => d.name.getText(constantsAst) === 'ZODIAC_SIGNS'))
  .map((node) => node.getText(constantsAst))
  .join('\n');
const constantsModule = { exports: {} };
new Function('exports', ts.transpileModule(liftedConstants, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText)(constantsModule.exports);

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
    if (id === '@/constants') return constantsModule.exports;
    if (id.startsWith('@/')) {
      const base = 'src/' + id.slice(2);
      return load(['.ts', '.tsx'].map((ext) => base + ext).find((c) => existsSync(resolve(root, c))));
    }
    if (!id.startsWith('.')) return require(id);
    const target = resolve(dirname(path), id);
    return load(['.ts', '.tsx'].map((ext) => target + ext).find(existsSync));
  }, module, module.exports);
  cache.set(path, module.exports);
  return module.exports;
}

const firstRun = load('src/lib/sanctuary/first-run.ts');
const {
  MAX_NAME_LENGTH,
  forgetAwakeningSeen,
  getOpeningName,
  hasSeenAwakening,
  initialFirstRunStep,
  nextFirstRunStep,
  normaliseName,
  rememberAwakeningSeen,
  setOpeningName,
  clearOpeningAreas,
} = firstRun;

const withStorage = (run, { denied = false } = {}) => {
  const store = new Map();
  globalThis.window = {
    localStorage: {
      getItem: (key) => {
        if (denied) throw new Error('storage denied');
        return store.has(key) ? store.get(key) : null;
      },
      setItem: (key, value) => {
        if (denied) throw new Error('storage denied');
        store.set(key, value);
      },
      removeItem: (key) => {
        if (denied) throw new Error('storage denied');
        store.delete(key);
      },
    },
  };
  try {
    return run(store);
  } finally {
    delete globalThis.window;
  }
};

test('the name is tidied, never trusted raw, and capped', () => {
  assert.equal(normaliseName('  Fábio   Rodrigues  '), 'Fábio Rodrigues');
  assert.equal(normaliseName('\n\t  '), '');
  assert.equal(normaliseName('a'.repeat(120)).length, MAX_NAME_LENGTH);
});

test('the opening remembers the awakening, and settings can make it forget', () => {
  withStorage(() => {
    assert.equal(hasSeenAwakening(), false);
    rememberAwakeningSeen();
    assert.equal(hasSeenAwakening(), true);
    forgetAwakeningSeen();
    assert.equal(hasSeenAwakening(), false);
  });
});

test('an unanswered name is not stored, so nothing empty is kept', () => {
  withStorage((store) => {
    setOpeningName('   ');
    assert.equal(store.has('ce:inicio:nome'), false);
    setOpeningName(' Lia ');
    assert.equal(getOpeningName(), 'Lia');
  });
});

test('a browser with storage denied still opens, it just starts over', () => {
  withStorage(() => {
    assert.doesNotThrow(() => rememberAwakeningSeen());
    assert.doesNotThrow(() => forgetAwakeningSeen());
    assert.doesNotThrow(() => setOpeningName('Lia'));
    assert.equal(hasSeenAwakening(), false);
    assert.equal(getOpeningName(), '');
  }, { denied: true });
});

test('the opening runs awakening, questions, entry — and is skipped once seen', () => {
  assert.equal(initialFirstRunStep(false), 'despertar');
  assert.equal(initialFirstRunStep(true), 'entrada');
  assert.equal(nextFirstRunStep('despertar'), 'pesquisa');
  assert.equal(nextFirstRunStep('pesquisa'), 'entrada');
  assert.equal(nextFirstRunStep('entrada'), 'entrada');
});

test('each question can be answered or left for later', () => {
  const { PesquisaInicial } = load('src/components/entry/PesquisaInicial.tsx');
  const markup = renderToStaticMarkup(
    React.createElement(PesquisaInicial, { onConcluir() {}, onPular() {} }),
  );

  assert.ok(markup.includes('Como o Conselho deve chamar você?'));
  assert.ok(markup.includes('Pergunta 1 de 4'), 'a screen reader hears where it is');
  assert.ok(markup.includes('Responder depois'), 'the survey must be skippable');
  assert.ok(markup.includes('maxLength="40"') || markup.includes('maxlength="40"'), 'the name field is capped');
});

test('the narrated questions and the ones on screen are the same four, in the same order', () => {
  const fonte = readFileSync(resolve(root, 'src/components/entry/PesquisaInicial.tsx'), 'utf8');
  const falas = [...fonte.matchAll(/fala: '(\w+)', titulo: '([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(falas, ['nome', 'lugar', 'nascimento', 'foco']);
  assert.match(fonte, /A data fica neste aparelho/, 'the date says where it is kept');
  assert.match(fonte, /<EscolhaDoLugar \/>/);
  const lugar = renderToStaticMarkup(React.createElement(load('src/components/temporal/EscolhaDoLugar.tsx').EscolhaDoLugar));
  assert.ok(lugar.includes('Usar minha localização') && lugar.includes('Ou procure a cidade'), 'the place comes from the device or from a search');
  assert.ok(lugar.includes('Recife'), 'the sky in use until then is named');
});

test('no areas are chosen in the opening any more: a choice left by an older version is only removed', () => {
  // Every area belongs to everyone (Matheus, 01/12/2026).
  assert.equal(firstRun.getOpeningAreas, undefined);
  assert.equal(firstRun.setOpeningAreas, undefined);
  withStorage((store) => {
    store.set('ce:inicio:areas', '["area-saude"]');
    clearOpeningAreas();
    assert.equal(store.has('ce:inicio:areas'), false);
  });
  withStorage(() => { assert.doesNotThrow(() => clearOpeningAreas()); }, { denied: true });
});
