import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Magnum Opus (ADR-031, fase 8): sem prazo, sem pontos e sem vínculo com as Grandes Obras. O que paga são os rituais.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/opus'; export { MODELOS } from './src/lib/altar/modelos'; export { elementosDosPassos } from './src/lib/altar/tipos'; export { dailyDateKey } from './src/lib/cycles/daily-tracking';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, plain = value => JSON.parse(JSON.stringify(value)), HOJE = lib.dailyDateKey(new Date());
const novo = () => { const f = fixture(); return () => f.core.getState(); };

test('começar, escrever, mudar de fase e completar não pagam nem viram Grande Obra', () => {
  const s = novo(), antes = s().user.totalScore, obras = JSON.stringify(s().trails ?? null), { id } = s().guardarOpus({ nome: ' Pedir ajuda ', fase: 'nigredo', de: 'medo', para: 'coragem', notas: { nigredo: ' x ', albedo: ' ' } });
  const atual = () => s().altarItens.find(item => item.id === id);
  assert.deepEqual(plain(atual()), { id, kind: 'opus', nome: 'Pedir ajuda', fase: 'nigredo', de: 'medo', para: 'coragem', notas: { nigredo: 'x' }, cadastro: HOJE });
  s().guardarOpus({ ...atual(), fase: 'rubedo' }, id);
  s().completarOpus(id, true);
  assert.equal(atual().completa, HOJE);
  s().guardarOpus({ ...atual(), fase: 'albedo' }, id);
  assert.deepEqual([atual().completa, atual().fase], [HOJE, 'albedo'], 'as fases vão e voltam');
  s().completarOpus(id, false);
  assert.deepEqual([atual().completa, s().user.totalScore, JSON.stringify(s().trails ?? null)], [undefined, antes, obras]);
});

test('a citrinitas é opcional, e tirá-la devolve à albedo', () => {
  assert.deepEqual([...lib.fasesDa({})].map(fase => fase.id), ['nigredo', 'albedo', 'rubedo']);
  assert.equal(lib.fasesDa({ comCitrinitas: true }).length, 4);
  const s = novo(), { id } = s().guardarOpus({ nome: 'x', fase: 'citrinitas', comCitrinitas: true }), atual = () => s().altarItens.find(item => item.id === id);
  assert.equal(atual().fase, 'citrinitas');
  s().guardarOpus({ ...atual(), comCitrinitas: false }, id);
  assert.deepEqual([atual().fase, 'comCitrinitas' in atual()], ['albedo', false]);
});

test('entradas: nome e fase conhecidos; só liga ritual que existe', () => {
  const s = novo(), ritual = s().addRitual({ nome: 'R', passos: [{ tipo: 'silencio', texto: 'x' }] });
  assert.throws(() => s().guardarOpus({ nome: ' ', fase: 'nigredo' }), /mudando/);
  assert.throws(() => s().guardarOpus({ nome: 'x', fase: 'ouro' }), /fases/);
  assert.deepEqual([...s().guardarOpus({ nome: 'x', fase: 'nigredo', rituais: [ritual.id, ritual.id, 'sumiu'] }).rituais], [ritual.id]);
});

test('guardar, trazer de volta e apagar; o ritual e os pontos ficam', () => {
  const s = novo(), antes = s().user.totalScore, ritual = s().addRitual({ nome: 'R', passos: [{ tipo: 'silencio', texto: 'x' }] }), { id } = s().guardarOpus({ nome: 'x', fase: 'nigredo', rituais: [ritual.id] });
  s().registrarRitual(ritual.id);
  s().arquivarNoAltar(id, true);
  assert.equal(s().altarItens.find(item => item.id === id).guardada, true);
  s().arquivarNoAltar(id, false);
  assert.equal('guardada' in s().altarItens.find(item => item.id === id), false);
  s().removerDaCamada(id);
  assert.deepEqual([s().altarItens.map(item => item.id), s().user.totalScore], [[ritual.id], antes + 5]);
});

test('a transmutação reconhece antes de mudar, é só Água e não promete cura', () => {
  const modelo = [...lib.MODELOS].find(item => item.id === lib.RITUAL_DE_TRANSMUTACAO);
  assert.match(modelo.passos[1].texto, /nome ao que você sente/);
  assert.deepEqual([...lib.elementosDosPassos(modelo.passos)], ['agua']);
  assert.doesNotMatch(JSON.stringify([modelo, lib.FASES_DA_OPUS]), /cura|garant|sempre|elimin/i);
});
