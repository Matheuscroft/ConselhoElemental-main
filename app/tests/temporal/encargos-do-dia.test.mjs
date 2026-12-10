import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { webcrypto } from 'node:crypto';

// "Encargos de hoje" nos Ciclos (Matheus, 10/12/2026): a consulta da quinta aparece na tela do dia, à parte dos ciclos.
const out = await build({
  stdin: { contents: `
    export { useAppStore } from './src/stores/appStore';
    export { encargosDoDia, VistaEncargosDoDia, MAX_ATRASADOS } from './src/components/temporal/EncargosDoDia';
    export { dueOnDate } from './src/lib/domain/day-close';
    export { renderToStaticMarkup } from 'react-dom/server';
    export { createElement } from 'react';
    export { MemoryRouter } from 'react-router-dom';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent', loader: { '.css': 'empty' }, jsx: 'automatic',
  alias: { '@': `${process.cwd()}/src` }, define: { 'import.meta.env': '{}' },
});
const memory = new Map();
const storage = { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value), removeItem: key => memory.delete(key) };
const mod = { exports: {} };
new Function('require', 'module', 'exports', 'window', 'localStorage', 'crypto', out.outputFiles[0].text)(createRequire(import.meta.url), mod, mod.exports, { localStorage: storage }, storage, webcrypto);
const { useAppStore, encargosDoDia, VistaEncargosDoDia, MAX_ATRASADOS, dueOnDate, renderToStaticMarkup, createElement: h, MemoryRouter } = mod.exports;
const s = () => useAppStore.getState();
const render = element => renderToStaticMarkup(h(MemoryRouter, null, element));
const HOJE = '2026-12-10';

test('the day shows the encargos with that day as deadline, the same the day close counts, and no period encargo', () => {
  const consulta = s().addTask({ title: 'Consulta no dentista', dueDate: '2026-12-10' });
  const prova = s().addTask({ title: 'Prova de solfejo', dueDate: '2026-12-11' });
  s().addTask({ title: 'Entregar relatório', dueScope: 'week', dueDate: '2026-12-13' });
  s().addTask({ title: 'Organizar as fotos' });
  const hoje = encargosDoDia(s().tasks, HOJE, HOJE);
  assert.deepEqual(hoje.linhas.map(l => l.titulo), ['Consulta no dentista']);
  assert.deepEqual(dueOnDate(s(), HOJE).filter(d => d.ref.startsWith('task:')).map(d => d.ref), [`task:${consulta.id}`], 'the same list the day close counts');
  assert.deepEqual(encargosDoDia(s().tasks, '2026-12-11', HOJE).linhas.map(l => l.id), [prova.id], 'another day: only that day');

  // Done today: it stays, crossed, after the pending ones.
  s().addTask({ title: 'Buscar documento', dueDate: '2026-12-10' });
  s().completeTask(consulta.id, 5);
  const depois = encargosDoDia(s().tasks, HOJE, HOJE).linhas;
  assert.deepEqual(depois.map(l => [l.titulo, l.feito]), [['Buscar documento', false], ['Consulta no dentista', true]]);
});

test('on today the late ones come too, the latest first, up to a few; other days do not carry them', () => {
  for (const [titulo, dia] of [['Pagar boleto', '2026-12-08'], ['Ligar para a escola', '2026-12-09'], ['Feito ontem', '2026-12-09']]) {
    const t = s().addTask({ title: titulo, dueDate: dia });
    if (titulo === 'Feito ontem') s().completeTask(t.id, 5);
  }
  const { linhas } = encargosDoDia(s().tasks, HOJE, HOJE);
  const atrasados = linhas.filter(l => l.atrasado);
  assert.deepEqual(atrasados.map(l => l.titulo), ['Ligar para a escola', 'Pagar boleto'], 'the late undone ones, the latest first; done ones stay in their day');
  assert.equal(encargosDoDia(s().tasks, '2026-12-11', HOJE).linhas.some(l => l.atrasado), false);
  for (let d = 1; d <= 7; d++) s().addTask({ title: `Velho ${d}`, dueDate: `2026-11-0${d}` });
  const cheio = encargosDoDia(s().tasks, HOJE, HOJE);
  assert.equal(cheio.linhas.filter(l => l.atrasado).length, MAX_ATRASADOS);
  assert.equal(cheio.outros, 2 + 7 - MAX_ATRASADOS);
});

test('the block: its title, a line per encargo, the late date and the way to the rest; nothing when empty', () => {
  const linhas = [
    { id: 'a', titulo: 'Consulta no dentista', feito: false, dia: HOJE, atrasado: false },
    { id: 'b', titulo: 'Pagar boleto', feito: false, dia: '2026-12-08', atrasado: true },
  ];
  const html = render(h(VistaEncargosDoDia, { dia: HOJE, hoje: HOJE, linhas, outros: 3, onAlternar: () => {} }));
  assert.match(html, /Encargos de hoje/);
  assert.match(html, /2 pendentes/);
  assert.match(html, /aria-label="Concluir Consulta no dentista"/);
  assert.match(html, /era para 08\/12/);
  assert.match(html, /Mais 3 atrasados em Encargos/);
  assert.match(render(h(VistaEncargosDoDia, { dia: '2026-12-11', hoje: HOJE, linhas: [linhas[0]], outros: 0, onAlternar: () => {} })), /Encargos de 11\/12/);
  assert.equal(render(h(VistaEncargosDoDia, { dia: HOJE, hoje: HOJE, linhas: [], outros: 0, onAlternar: () => {} })), '');
});

test('the Ciclos page mounts the block for the chosen day, apart from the ciclos', () => {
  const source = readFileSync(new URL('../../src/pages/Ciclos.tsx', import.meta.url), 'utf8');
  assert.match(source, /<EncargosDoDia data=\{selectedDate\} \/>/);
});
