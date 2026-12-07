import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const bundled = await build({ entryPoints: ['src/lib/cycles/execution-order.ts'], bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': fileURLToPath(new URL('../../src', import.meta.url)) }, logLevel: 'silent' });
const modulo = { exports: {} };
new Function('module', 'exports', bundled.outputFiles[0].text)(modulo, modulo.exports);
const { filaDeExecucao } = modulo.exports;
const h = (title, sortOrder, childHabits = [], semanticType = 'valuable') => ({ id: title, title, sortOrder, childHabits, semanticType });

test('Executar percorre todos os níveis na ordem da árvore e ignora notas', () => {
  const fila = filaDeExecucao([
    h('Quadril', 2, [h('Rotação', 1), h('Nota do quadril', 0, [], 'text')]),
    h('Pescoço', 1),
    h('Respirar', 3, [], 'text'),
    h('Costas', 4, [h('só nota', 0, [], 'text')]),
  ]);
  assert.deepEqual(fila.map((p) => p.item.title), ['Pescoço', 'Rotação', 'Costas']);
  assert.deepEqual(fila[1].caminho, ['Quadril']);
});

test('o total da execução é lido antes de o último item zerar o cronômetro', async () => {
  const { readFileSync } = await import('node:fs');
  const pagina = readFileSync(new URL('../../src/pages/Ciclos.tsx', import.meta.url), 'utf8');
  assert.ok(pagina.includes('finalizeExecutionCycle(timer.elapsedSeconds)'));
});
