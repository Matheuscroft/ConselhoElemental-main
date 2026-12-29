import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { build } from 'esbuild';

// A estufa do Jardim: a ordem da bancada, quem aparece com sede e a foto de cada tipo.
const out = await build({ stdin: { contents: `export * from './src/lib/jardim/retratos'; export { registrarRega, registrarUmida } from './src/lib/jardim/rega'; export { TIPOS_DE_PLANTA } from './src/lib/jardim/tipos';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { vasosDaEstufa, fotoDaPlanta, registrarRega, registrarUmida, TIPOS_DE_PLANTA } = mod.exports;

const HOJE = '2026-03-20';
const planta = (id, nome, ultimaRega, resto = {}) => ({ id, kind: 'planta', nome, rega: { cadaDias: 7 }, ultimaRega, cadastro: '2026-03-01', ...resto });
const plantas = [planta('a', 'Avenca', '2026-03-19'), planta('b', 'Zamioculca', '2026-03-10'), planta('c', 'Jiboia', '2026-03-13'), planta('d', 'Rosa', '2026-03-01', { guardada: true }),
  planta('e', 'Alface', '2026-03-01', { tipo: 'horta', plantiosAntigos: [{ id: 'p', cultura: 'Alface', plantadoEm: '2026-01-01', ate: '2026-03-01' }] })];

test('quem pede água vem primeiro na bancada; guardada não aparece e canteiro descansando não tem sede', () => {
  const vasos = vasosDaEstufa(plantas, [], HOJE);
  assert.deepEqual(vasos.map(vaso => vaso.id), ['c', 'b', 'a', 'e']);
  assert.deepEqual(vasos.map(vaso => vaso.sede), [true, true, false, false]);
  assert.equal(vasos.at(-1).vazio, true);
});

test('responder não muda a ordem dos vasos: regada fica molhada, "ainda úmida" só perde a sede', () => {
  const antes = vasosDaEstufa(plantas, [], HOJE).map(vaso => vaso.id), registros = [registrarRega(plantas[2], [], HOJE), registrarUmida(plantas[1], HOJE)], depois = vasosDaEstufa(plantas, registros, HOJE);
  assert.deepEqual(depois.map(vaso => vaso.id), antes);
  assert.deepEqual(depois.slice(0, 2).map(({ sede, molhada }) => [sede, molhada]), [[false, true], [false, false]]);
});

test('cada tipo de planta tem a sua foto, e sem tipo vale a de folhagem', () => {
  for (const tipo of [...TIPOS_DE_PLANTA.map(item => item.id), 'broto', undefined]) assert.ok(existsSync(`public${fotoDaPlanta(tipo)}`), String(tipo));
});
