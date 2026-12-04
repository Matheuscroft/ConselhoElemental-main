import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { createMemoryRouter, matchRoutes } from 'react-router-dom';
import ts from 'typescript';

const source = await readFile(new URL('../../src/components/elemental/navigation.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const { ELEMENT_ORDER, SANCTUARY_HOME, PILARES_HOME, parseElement, elementHref, areaHref, elementReturnHref, areaFilters, updateAreaFilters, matchesAreaName, preserveAreaFilterScroll, filterNavigationRoutes } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);

// Use the literal routes registered in App; no browser, auth or store is started.
const appSource = await readFile(new URL('../../src/App.tsx', import.meta.url), 'utf8');
const ast = ts.createSourceFile('App.tsx', appSource, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const routes = [];
function visit(node) {
  if (ts.isJsxSelfClosingElement(node) && node.tagName.getText(ast) === 'Route') {
    const path = node.attributes.properties.find((prop) => ts.isJsxAttribute(prop) && prop.name.getText(ast) === 'path');
    if (path?.initializer && ts.isStringLiteral(path.initializer)) routes.push({ path: path.initializer.text });
  }
  ts.forEachChild(node, visit);
}
visit(ast);

test('four element URLs match their registered route, never the wildcard', () => {
  assert.equal(new Set(ELEMENT_ORDER).size, 4);
  for (const id of ELEMENT_ORDER) {
    const match = matchRoutes(routes, elementHref(id)).at(-1);
    assert.equal(match.route.path, `${PILARES_HOME}/:elementId`);
    assert.equal(parseElement(match.params.elementId), id);
  }
  for (const invalid of ['__proto__', 'constructor', 'fogo/../terra', 'FOGO', '', null, undefined]) {
    assert.equal(parseElement(invalid), undefined);
  }
});

test('an area lives under its element in Pilares, and the way back keeps only the element filters', () => {
  const match = matchRoutes(routes, areaHref('terra', 'area-nutricao')).at(-1);
  assert.equal(match.route.path, `${PILARES_HOME}/:elementId/:areaId`);
  assert.deepEqual([match.params.elementId, match.params.areaId], ['terra', 'area-nutricao']);
  assert.equal(areaHref('ar', 'a b/c'), '/pilares/ar/a%20b%2Fc');
  const back = new URL(elementReturnHref('terra', 'busca=Sa%C3%BAde&areas=ativas&returnTo=https://example.com'), 'https://example.test');
  assert.equal(back.pathname, elementHref('terra'));
  assert.deepEqual(areaFilters(back.search), { query: 'Saúde', activeOnly: true });
  assert.equal(back.searchParams.has('returnTo'), false);
  for (const junk of [undefined, {}, '//example.com']) assert.equal(elementReturnHref('agua', junk), elementHref('agua'));
});

test('filter changes are immutable, preserve other params and clear defaults', () => {
  const original = new URLSearchParams('origem=portal');
  const edited = updateAreaFilters(original, { query: 'Casa & Família', activeOnly: true });
  assert.equal(original.toString(), 'origem=portal');
  assert.deepEqual(areaFilters(edited), { query: 'Casa & Família', activeOnly: true });
  assert.equal(updateAreaFilters(edited, { query: '', activeOnly: false }).toString(), 'origem=portal');
  assert.equal(areaFilters('?areas=invalido').activeOnly, false);
  assert.equal(matchesAreaName('Exercício Físico', '  EXERCICIO  '), true);
  assert.equal(matchesAreaName('Saúde Física', 'saude'), true);
  assert.equal(matchesAreaName('Finanças', 'saude'), false);
});

test('memory navigation preserves the filtered URL on back/forward and direct entry', async () => {
  const router = createMemoryRouter(routes, { initialEntries: [SANCTUARY_HOME] });
  try {
    await router.navigate(elementHref('terra'));
    const params = updateAreaFilters(new URLSearchParams(), { query: 'saúde', activeOnly: true });
    await router.navigate(`${elementHref('terra')}?${params}`, { replace: true });
    await router.navigate(elementHref('agua'));
    await router.navigate(-1);
    assert.equal(router.state.location.pathname, elementHref('terra'));
    assert.deepEqual(areaFilters(router.state.location.search), { query: 'saúde', activeOnly: true });
    const reloaded = createMemoryRouter(routes, { initialEntries: [router.state.location.pathname + router.state.location.search] });
    assert.deepEqual(areaFilters(reloaded.state.location.search), { query: 'saúde', activeOnly: true });
    reloaded.dispose();
    await router.navigate(-1);
    assert.equal(router.state.location.pathname, SANCTUARY_HOME);
    await router.navigate(1);
    assert.equal(router.state.location.pathname, elementHref('terra'));
  } finally {
    router.dispose();
  }
});


test('scroll exception is restricted to marked filters on the same valid elemental page', () => {
  const terra = elementHref('terra');
  assert.equal(preserveAreaFilterScroll(terra, terra, { elementalFilter: true }), true);
  for (const [before, after, state] of [
    [undefined, terra, { elementalFilter: true }],
    [elementHref('agua'), terra, { elementalFilter: true }],
    [terra, terra, null],
    [terra, terra, { elementalFilter: false }],
    ['/treinos', '/treinos', { elementalFilter: true }],
    [`${PILARES_HOME}/void`, `${PILARES_HOME}/void`, { elementalFilter: true }],
    [areaHref('terra', 'x'), areaHref('terra', 'x'), { elementalFilter: true }],
  ]) assert.equal(preserveAreaFilterScroll(before, after, state), false);
});


test('navigation search reveals specific Fitness destinations and handles accents or no matches', () => {
  const routes = [
    { id: 'treinos', group: 'Treino', label: 'Treinos', description: 'Biblioteca' },
    { id: 'corpo', group: 'Treino', label: 'Corpo', description: 'Avaliações corporais' },
    { id: 'calendario', group: 'Tempo', label: 'Calendário', description: 'Planejamento' },
  ];
  assert.deepEqual(filterNavigationRoutes(routes, '').map(r => r.id), ['treinos', 'calendario']);
  assert.deepEqual(filterNavigationRoutes(routes, '  CORPO  ').map(r => r.id), ['corpo']);
  assert.deepEqual(filterNavigationRoutes(routes, 'avaliacoes').map(r => r.id), ['corpo']);
  assert.deepEqual(filterNavigationRoutes(routes, 'calendario').map(r => r.id), ['calendario']);
  assert.deepEqual(filterNavigationRoutes(routes, 'inexistente'), []);
  assert.equal(routes.length, 3);
});


test('only the unified routes remain: the old element and Domínios addresses fall to the wildcard', () => {
  for (const old of ['/santuario/elementos/terra', '/previa-elemental', '/previa-elemental/elementos/agua', '/dominios', '/dominios/area-nutricao']) {
    assert.equal(matchRoutes(routes, old).at(-1).route.path, '*', old);
  }
  assert.equal(matchRoutes(routes, SANCTUARY_HOME).at(-1).route.path, SANCTUARY_HOME);
  assert.equal(matchRoutes(routes, PILARES_HOME).at(-1).route.path, PILARES_HOME);
  assert.equal(matchRoutes(routes, '/dominios/yoga/pose-1').at(-1).route.path, '/dominios/yoga/:poseId', 'module detail pages stay');
});
