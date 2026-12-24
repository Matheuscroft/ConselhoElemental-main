import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Altar (ADR-031), fase 5: Sombras. Reconhecer e integrar não pagam; a sessão paga pela prática, uma vez por dia. O app só pergunta.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/sombras'; export * from './src/lib/altar/portas'; export { MODELOS } from './src/lib/altar/modelos'; export { elementosDosPassos } from './src/lib/altar/tipos';
  export { calcularMapa } from './src/lib/astrologia/mapa'; export { dailyDateKey } from './src/lib/cycles/daily-tracking';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const HOJE = lib.dailyDateKey(new Date());
const novo = () => { const f = fixture(); return () => f.core.getState(); };

test('os quatro passos em qualquer ordem, sem pagar por reconhecer nem por integrar', () => {
  const s = novo(), antes = s().user.totalScore, { id } = s().guardarSombra({ nome: ' A apressada ', porta: 'elemento', pista: 'Fogo, no excesso', elemento: 'fogo' }), atual = () => s().altarItens.find(item => item.id === id);
  assert.deepEqual(plain(atual()), { id, kind: 'sombra', nome: 'A apressada', porta: 'elemento', pista: 'Fogo, no excesso', elemento: 'fogo', cadastro: HOJE });
  assert.equal(lib.passoDaSombra(atual()), 'escutar');
  s().guardarSombra({ ...atual(), protege: 'O medo de decepcionar' }, id);
  assert.equal(lib.passoDaSombra(atual()), 'dom');
  s().guardarSombra({ ...atual(), dom: 'Coragem' }, id);
  assert.equal(lib.passoDaSombra(atual()), 'integrar');
  s().integrarSombra(id, true);
  assert.equal(atual().integrada, HOJE);
  s().guardarSombra({ ...atual(), nota: 'x' }, id);
  assert.equal(atual().integrada, HOJE, 'escrever mais não desfaz');
  s().integrarSombra(id, false);
  assert.deepEqual([atual().integrada, s().user.totalScore], [undefined, antes]);
});

test('entradas: nome obrigatório, porta conhecida e só os quatro elementos', () => {
  const s = novo();
  assert.throws(() => s().guardarSombra({ nome: ' ', porta: 'livre' }), /nome/);
  assert.throws(() => s().guardarSombra({ nome: 'x', porta: 'janela' }), /onde/);
  assert.throws(() => s().guardarSombra({ nome: 'x', porta: 'livre', elemento: 'eter' }), /quatro/);
});

test('a sessão paga 5 em Água, uma vez no dia, e apagar a sombra não tira', () => {
  const s = novo(), antes = s().user.totalScore, { id } = s().guardarSombra({ nome: 'A', porta: 'livre' });
  s().registrarPratica('sombra', { intencao: 'A' });
  s().registrarPratica('sombra', { intencao: 'A' });
  assert.equal(s().user.totalScore, antes + 5);
  s().removerDaCamada(id);
  assert.deepEqual([s().altarItens.length, s().user.totalScore], [0, antes + 5]);
});

test('o gesto vira encargo uma vez, sem levar nada da sombra; gesto novo pode virar outro', () => {
  const s = novo(), { id } = s().guardarSombra({ nome: 'Segredo', porta: 'livre' });
  assert.throws(() => s().gestoViraEncargo(id), /gesto/);
  s().guardarSombra({ nome: 'Segredo', porta: 'livre', gesto: 'Dizer não' }, id);
  const tarefa = s().gestoViraEncargo(id);
  assert.equal(tarefa.title, 'Dizer não');
  assert.doesNotMatch(JSON.stringify(s().tasks), /Segredo/);
  assert.throws(() => s().gestoViraEncargo(id), /já é/);
  s().guardarSombra({ nome: 'Segredo', porta: 'livre', gesto: 'Descansar' }, id);
  assert.notEqual(s().gestoViraEncargo(id).id, tarefa.id);
});

test('tirar da lista guarda, e trazer de volta não perde nada', () => {
  const s = novo(), { id } = s().guardarSombra({ nome: 'A', porta: 'livre', dom: 'Calma' }), atual = () => s().altarItens.find(item => item.id === id);
  s().arquivarNoAltar(id, true);
  assert.equal(atual().guardada, true);
  s().arquivarNoAltar(id, false);
  assert.deepEqual([atual().guardada, atual().dom], [undefined, 'Calma']);
});

test('elementos: oito pistas; com o mapa, o que falta e o que sobra vêm antes; mapa igual não aponta nada', () => {
  assert.equal(lib.pistasDosElementos().length, 8);
  const com = lib.pistasDosElementos({ fogo: 2, terra: 20, ar: 8, agua: 8 });
  assert.deepEqual(plain(com.slice(0, 2).map(item => item.id)), ['fogo:falta', 'terra:excesso']);
  assert.match(com[0].pergunta, /menos aparece/);
  assert.ok(lib.pistasDosElementos({ fogo: 5, terra: 5, ar: 5, agua: 5 }).every(item => !/mapa/.test(item.pergunta)));
});

test('mapa: cinco pontos sempre, e as casas 8 e 12 só com a hora', () => {
  const sem = lib.pistasDoMapa(lib.calcularMapa('1990-05-10', { semHora: true }));
  assert.deepEqual(plain(sem.map(item => item.id)), ['saturno', 'plutao', 'lilith', 'quiron', 'nodoSul']);
  const com = lib.pistasDoMapa(lib.calcularMapa('1990-05-10', { hora: '08:30', cidade: { nome: 'São Paulo', latitude: -23.55, longitude: -46.63, fuso: 'America/Sao_Paulo' } }));
  assert.deepEqual(plain(com.slice(5).map(item => item.id)), ['casa-8', 'casa-12']);
  assert.match(com[0].pista, /^Saturno em \S+, na casa \d+$/);
});

test('Oráculo: só carta virada e invertida, da mais nova, sem repetir', () => {
  const carta = (id, invertida, virada = true) => ({ posicao: 'p', carta: id, invertida, virada });
  const pistas = lib.pistasDoOraculo([{ dia: '2026-12-01', mesa: [carta('maior-louco', true), carta('maior-mago', false)] }, { dia: '2026-12-09', mesa: [carta('maior-diabo', true), carta('maior-louco', true), carta('maior-morte', true, false)] }]);
  assert.deepEqual(plain(pistas.map(item => item.pista)), ['O Diabo, invertida', 'O Louco, invertida']);
});

test('o app pergunta, nunca afirma: nenhuma pista diz "sua sombra é" nem fala de mal', () => {
  const textos = [...lib.pistasDosElementos(), ...lib.pistasDosChakras(), ...lib.pistasDoMapa(lib.calcularMapa('1990-05-10', { semHora: true }))].map(item => `${item.pista} ${item.pergunta}`).join(' ');
  assert.doesNotMatch(textos, /sua sombra é|você é|demônio|trevas|obsessor/i);
  assert.equal(lib.pistasDosChakras().length, 14);
});

test('o ritual de integração existe, é só Água e termina voltando ao corpo', () => {
  const modelo = lib.MODELOS.find(item => item.id === lib.RITUAL_DE_INTEGRACAO);
  assert.deepEqual(plain(lib.elementosDosPassos(modelo.passos)), ['agua']);
  assert.match(modelo.passos.at(-1).texto, /três coisas/);
});

test('os gestos sugeridos seguem a origem da sombra, e o encargo leva só o elemento dela', () => {
  assert.equal(lib.gestosPara({}).length, 3);
  assert.equal(lib.gestosPara({ elemento: 'fogo' }).length, 2);
  assert.notDeepEqual(plain(lib.gestosPara({ elemento: 'fogo', pista: 'Fogo, na falta' })), plain(lib.gestosPara({ elemento: 'fogo', pista: 'Fogo, no excesso' })));
  assert.match(lib.gestosPara({ elemento: 'fogo', luz: true })[0], /admiro/);
  const s = novo(), { id } = s().guardarSombra({ nome: 'Segredo', porta: 'elemento', elemento: 'ar', gesto: 'Perguntar' }), tarefa = s().gestoViraEncargo(id);
  assert.deepEqual([tarefa.elementId, tarefa.areaId], ['ar', null]);
  assert.doesNotMatch(JSON.stringify(s().tasks), /Segredo/);
});
