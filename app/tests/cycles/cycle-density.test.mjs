import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const ler = (caminho) => readFileSync(new URL(`../../${caminho}`, import.meta.url), 'utf8');
function carregar(caminho) {
  const js = ts.transpileModule(ler(caminho), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const modulo = { exports: {} };
  new Function('module', 'exports', js)(modulo, modulo.exports);
  return modulo.exports;
}
const { CYCLE_DENSITIES, CYCLE_DENSITY_STORAGE_KEY, DEFAULT_CYCLE_DENSITY, readCycleDensity, saveCycleDensity } = carregar('src/components/cycles/cycle-density.ts');
const memoria = (inicial = {}) => {
  const dados = new Map(Object.entries(inicial));
  return { getItem: (k) => dados.get(k) ?? null, setItem: (k, v) => void dados.set(k, String(v)), dados };
};

test('são exatamente três densidades, com a Conta por último, numa chave própria', () => {
  assert.deepEqual(CYCLE_DENSITIES.map((d) => d.id), ['detalhado', 'linha', 'conta']);
  assert.equal(CYCLE_DENSITY_STORAGE_KEY, 'ce:ciclos:densidade');
  assert.notEqual(CYCLE_DENSITY_STORAGE_KEY, 'ce:ciclos:visao-padrao');
});

test('sem escolha salva, ou com valor estranho, os cartões abrem em Detalhado', () => {
  assert.equal(DEFAULT_CYCLE_DENSITY, 'detalhado');
  assert.equal(readCycleDensity(memoria()), 'detalhado');
  assert.equal(readCycleDensity(memoria({ [CYCLE_DENSITY_STORAGE_KEY]: 'grade' })), 'detalhado');
  assert.equal(readCycleDensity(null), 'detalhado');
  assert.equal(readCycleDensity({ getItem() { throw new Error('bloqueado'); }, setItem() {} }), 'detalhado');
});

test('a última escolha é gravada e lida de volta, e falha de armazenamento não quebra a página', () => {
  const armazenamento = memoria();
  saveCycleDensity('linha', armazenamento);
  assert.equal(armazenamento.dados.get(CYCLE_DENSITY_STORAGE_KEY), 'linha');
  assert.equal(readCycleDensity(armazenamento), 'linha');
  saveCycleDensity('conta', armazenamento);
  assert.equal(readCycleDensity(armazenamento), 'conta');
  assert.doesNotThrow(() => saveCycleDensity('detalhado', { getItem: () => null, setItem() { throw new Error('cheio'); } }));
  assert.doesNotThrow(() => saveCycleDensity('detalhado', null));
});

test('a página lê a densidade do aparelho, grava a cada troca e a barra fica numa linha própria', () => {
  const pagina = ler('src/pages/Ciclos.tsx');
  assert.match(pagina, /useState<CycleDensity>\(readCycleDensity\)/);
  assert.match(pagina, /saveCycleDensity\(/);
  const barra = ler('src/components/cycles/CycleRoutineToolbar.tsx');
  assert.ok(barra.includes('className="cycle-density-row"'));
  assert.ok(barra.includes('CYCLE_DENSITIES.map'));
  assert.ok(!/Tornar padrão[^]*density/i.test(barra.slice(barra.indexOf('cycle-density-row'))), 'density has no "tornar padrão"');
});
