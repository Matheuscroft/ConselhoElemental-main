import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { build } from 'esbuild';

// The relics of the ofensiva (16/12/2026): one chest every seventh day in a row, worked out from the history.
const out = await build({ stdin: { contents: `export * from './src/lib/ofensiva/reliquias';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, metafile: true, logLevel: 'silent', alias: { '@': `${process.cwd()}/src` } });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const r = mod.exports;

const feita = (d, h = 9) => ({ id: `c${d}-${h}`, habitId: 'h', completionDate: new Date(2026, 10, d, h).toISOString(), timeSpentMinutes: 0, scoreEarned: 0 });
const ciclo = (elementId, dias, extra = {}) => ({ id: elementId, title: elementId, elementId, completions: dias.map((d) => feita(d)), childHabits: [], ...extra });
const ate = (n, de = 1) => Array.from({ length: n }, (_, i) => de + i);
const estado = (...habits) => ({ habits, tasks: [], actions: [] });

test('pure: no stores, storage or network', () => {
  assert.deepEqual(Object.keys(out.metafile.inputs).filter((p) => /stores|services|supabase|backup|momentos-vistos/.test(p)), []);
});

test('twelve relics, three for each element, with unique ids and names', () => {
  assert.equal(r.RELIQUIAS.length, 12);
  for (const e of ['fogo', 'agua', 'ar', 'terra']) assert.equal(r.reliquiasDoElemento(e).length, 3);
  assert.equal(new Set(r.RELIQUIAS.map((x) => x.id)).size, 12);
  assert.equal(new Set(r.RELIQUIAS.map((x) => x.nome)).size, 12);
});

test('six days in a row open nothing; the seventh opens one, the fourteenth another', () => {
  assert.equal(r.bausAbertos(estado(ciclo('agua', ate(6)))).length, 0);
  assert.deepEqual(r.bausAbertos(estado(ciclo('agua', ate(7)))).map((b) => [b.dia, b.reliquia.id, b.vez]), [['2026-11-07', 'calice', 1]]);
  assert.deepEqual(r.bausAbertos(estado(ciclo('agua', ate(14)))).map((b) => [b.dia, b.reliquia.id]), [['2026-11-07', 'calice'], ['2026-11-14', 'concha']]);
});

test('a gap starts the count again, and the chests already open stay', () => {
  const baus = r.bausAbertos(estado(ciclo('ar', [...ate(8), ...ate(6, 10)])));
  assert.deepEqual(baus.map((b) => b.dia), ['2026-11-07']);
  const depois = r.bausAbertos(estado(ciclo('ar', [...ate(8), ...ate(7, 10)])));
  assert.deepEqual(depois.map((b) => b.dia), ['2026-11-07', '2026-11-16']);
});

test('the relic follows the element of the six days before, and what is done on the day itself never swaps it', () => {
  const antes = estado(ciclo('terra', ate(7)), ciclo('fogo', [2, 3]));
  const [um] = r.bausAbertos(antes);
  assert.equal(um.reliquia.elemento, 'terra');
  const muitasHoje = { ...ciclo('fogo', [2, 3]), completions: [feita(2), feita(3), ...Array.from({ length: 9 }, (_, i) => feita(7, 8 + i))] };
  assert.equal(r.bausAbertos(estado(ciclo('terra', ate(7)), muitasHoje))[0].reliquia.id, um.reliquia.id);
});

test('a tie goes to the element practised last, and sub-ciclos count', () => {
  assert.equal(r.bausAbertos(estado(ciclo('fogo', [1, 2, 3]), ciclo('ar', [4, 5, 6, 7])))[0].reliquia.elemento, 'ar');
  const filho = ciclo('agua', ate(7));
  assert.equal(r.bausAbertos(estado({ ...ciclo('fogo', [1]), childHabits: [filho] }))[0].reliquia.elemento, 'agua');
});

test('the fourth relic of an element is the first again, for the second time', () => {
  const baus = r.bausAbertos(estado(ciclo('fogo', ate(28))));
  assert.deepEqual(baus.map((b) => [b.reliquia.id, b.vez]), [['lanterna', 1], ['adaga', 1], ['coroa', 1], ['lanterna', 2]]);
  const estante = r.estante(baus);
  assert.equal(estante.length, 12);
  assert.deepEqual(estante.filter((i) => i.vezes).map((i) => [i.reliquia.id, i.vezes, i.desde]), [['lanterna', 2, '2026-11-07'], ['adaga', 1, '2026-11-14'], ['coroa', 1, '2026-11-21']]);
});

test('days known only from encargos still open a chest', () => {
  const tasks = ate(7).map((d) => ({ id: `t${d}`, isCompleted: true, updatedAt: new Date(2026, 10, d, 10) }));
  assert.equal(r.bausAbertos({ habits: [], tasks, actions: [] }).length, 1);
});

test('how many days are left, and on which day the chest opens', () => {
  assert.deepEqual([1, 6, 7, 8, 13, 14].map(r.faltamParaOBau), [6, 1, 0, 6, 1, 0]);
  assert.equal(r.diaDoBau(5, '2026-11-30'), '2026-12-02');
  assert.equal(r.diaDoBau(7, '2026-11-30'), '2026-11-30');
  assert.equal(r.bauDoDia(estado(ciclo('agua', ate(7))), '2026-11-07').reliquia.id, 'calice');
  assert.equal(r.bauDoDia(estado(ciclo('agua', ate(7))), '2026-11-06'), null);
});

test('the sentence in the Grimório tells when the next chest opens, also on a day not yet practised', () => {
  assert.match(r.fraseDoBau(4, 3), /em 3 dias/);
  assert.match(r.fraseDoBau(6, 5), /abre amanhã/);
  assert.match(r.fraseDoBau(7, 6), /hoje já abriu/);
  assert.match(r.fraseDoBau(0, 6), /Conclua algo hoje/);
  assert.match(r.fraseDoBau(0, 0), /Faltam 7 dias/);
});

test('every relic has its picture, and so does the chest', () => {
  for (const nome of [...r.RELIQUIAS.map((x) => x.id), 'bau-fechado', 'bau-aberto']) assert.ok(existsSync(`public/reliquias/${nome}.webp`), nome);
});

test('the chest scene keeps its lights on from the start and lets go of the graphics card', () => {
  const cena = readFileSync('src/components/reliquias/bau-cena.ts', 'utf8');
  assert.doesNotMatch(cena, /relic\.add\(lume\)/, 'a light that appears with the relic recompiles every material');
  for (const arquivo of ['bau-cena', 'vitrine-cena']) {
    const fonte = readFileSync(`src/components/reliquias/${arquivo}.ts`, 'utf8');
    assert.match(fonte, /compileAsync/); assert.match(fonte, /forceContextLoss/);
  }
});
