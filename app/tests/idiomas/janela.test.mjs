import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Em 16/12/2026 `.idiomas { position: relative }` venceu o `fixed` das janelas, que têm a mesma classe, e elas abriam fora da tela.
test('nenhuma regra de Idiomas tira a janela do lugar', () => {
  const css = readFileSync(new URL('../../src/pages/idiomas.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const culpadas = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, seletor, corpo]) =>
    seletor.split(/,(?![^(]*\))/).some(parte => /^\.idiomas$/.test(parte.trim())) && /(^|[;\s])position\s*:/.test(corpo));
  assert.deepEqual(culpadas.map(item => item[1].trim()), []);
});
