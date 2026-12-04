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
const { CYCLE_VIEWS, CYCLE_VIEW_STORAGE_KEY, DEFAULT_CYCLE_VIEW, cycleViewOf, cycleViewState, readDefaultCycleView, saveDefaultCycleView } = carregar('src/components/cycles/cycle-views.ts');
const memoria = (inicial = {}) => {
  const dados = new Map(Object.entries(inicial));
  return { getItem: (k) => dados.get(k) ?? null, setItem: (k, v) => void dados.set(k, String(v)), dados };
};

test('cada visão pede um estado e uma separação, e a visão em vigor volta a ser a mesma', () => {
  assert.deepEqual(CYCLE_VIEWS.map((v) => v.id), ['all', 'pending', 'completed', 'time', 'element']);
  assert.deepEqual(cycleViewState('all'), { status: 'all', layout: 'flat' });
  assert.deepEqual(cycleViewState('pending'), { status: 'pending', layout: 'flat' });
  assert.deepEqual(cycleViewState('completed'), { status: 'completed', layout: 'flat' });
  assert.deepEqual(cycleViewState('element'), { status: 'all', layout: 'element' });
  assert.deepEqual(cycleViewState('time'), { status: 'all', layout: 'time' });
  for (const { id } of CYCLE_VIEWS) {
    const { status, layout } = cycleViewState(id);
    assert.equal(cycleViewOf(status, layout), id);
  }
});

test('sem padrão salvo, ou com valor estranho, a rotina abre em Todos', () => {
  assert.equal(DEFAULT_CYCLE_VIEW, 'all');
  assert.equal(readDefaultCycleView(memoria()), 'all');
  assert.equal(readDefaultCycleView(memoria({ [CYCLE_VIEW_STORAGE_KEY]: 'por-horario' })), 'all');
  assert.equal(readDefaultCycleView(null), 'all');
  assert.equal(readDefaultCycleView({ getItem() { throw new Error('bloqueado'); }, setItem() {} }), 'all');
});

test('o padrão escolhido é gravado e lido de volta, e falha de armazenamento não quebra a página', () => {
  const armazenamento = memoria();
  saveDefaultCycleView('element', armazenamento);
  assert.equal(armazenamento.dados.get(CYCLE_VIEW_STORAGE_KEY), 'element');
  assert.equal(readDefaultCycleView(armazenamento), 'element');
  assert.doesNotThrow(() => saveDefaultCycleView('pending', { getItem: () => null, setItem() { throw new Error('cheio'); } }));
  assert.doesNotThrow(() => saveDefaultCycleView('pending', null));
});

test('a página liga as visões ao filtro de estado e à separação, e só a visão plana deixa mover itens', () => {
  const pagina = ler('src/pages/Ciclos.tsx');
  assert.match(pagina, /readDefaultCycleView/);
  assert.match(pagina, /const cycleView = cycleViewOf\(cycleFilters\.status, cycleLayout\)/);
  assert.match(pagina, /canReorderVisibleCards = !hasCycleFilters\(cycleFilters\) && cycleLayout === 'flat'/);
  assert.match(pagina, /if \(cycleLayout === 'flat'\) \{/);
  assert.ok(pagina.includes('className="cyc-selados-div"'), 'the sealed ones sit behind a counted divider in the flat views');
  assert.ok(!pagina.includes('cyclesViewMode'), 'the old order picker is gone');
});
