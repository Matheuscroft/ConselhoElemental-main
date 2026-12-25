import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// A cerimônia de consagração e o objeto no mago (ADR-031, seção 4). Nenhuma regra nova de pontos: paga como um ritual, uma vez por dia.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/cerimonia'; export { TIPOS_DE_OBJETO } from './src/lib/altar/consagrados'; export { LIMITES } from './src/lib/altar/tipos'; export { dailyDateKey } from './src/lib/cycles/daily-tracking';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, HOJE = lib.dailyDateKey(new Date());
const novo = () => { const f = fixture(); return () => f.core.getState(); };
const anel = { nome: 'Anel da avó', tipo: 'anel', paraQue: 'Coragem', frase: 'Eu vou.' };

test('os jeitos: tatuagem não passa pelos elementos, e "um ritual meu" só com ritual escrito', () => {
  const ids = (tipo, tem) => lib.jeitosPara(tipo, tem).map(jeito => jeito.id);
  assert.deepEqual(ids('colar', false), ['elementos', 'bencao', 'recebido', 'simples']);
  assert.deepEqual(ids('tatuagem', true), ['bencao', 'meu', 'recebido', 'simples']);
});

test('os passos: os quatro elementos uma vez cada, a frase da pessoa na entrega, e a renovação é a mais curta', () => {
  const cheia = lib.cerimoniaDe('elementos', anel), bencao = lib.cerimoniaDe('bencao', anel), renovar = lib.cerimoniaDe('renovar', anel);
  assert.deepEqual(cheia.passos.flatMap(passo => passo.elemento ?? []), ['terra', 'agua', 'ar', 'fogo']);
  for (const ritual of [cheia, bencao, renovar]) {
    assert.ok(lib.ehCerimonia(ritual)); assert.ok(ritual.passos.some(passo => passo.texto.includes('“Eu vou.”')));
    assert.equal(new Set(ritual.passos.map(passo => passo.id)).size, ritual.passos.length);
    assert.ok(ritual.passos.every(passo => passo.texto.length <= lib.LIMITES.texto));
  }
  assert.ok(renovar.passos.length < bencao.passos.length && bencao.passos.length < cheia.passos.length);
  assert.match(lib.cerimoniaDe('bencao', { nome: 'Cruz', tipo: 'colar' }).passos[3].texto, /para que ele serve\.$/);
  assert.ok(lib.cerimoniaDe('renovar', { nome: 'x'.repeat(500), tipo: 'colar' }).nome.length <= lib.LIMITES.nome);
});

test('a luz vai de apagado a inteiro', () => {
  assert.deepEqual([-1, 0, 2, 4, 9].map(passo => lib.luzDoObjeto(passo, 4)), [0, 0, .5, 1, 1]);
});

test('no mago: cada tipo tem lugar, menos a tatuagem; lugar cheio fica só na lista, e dois nunca se sobrepõem', () => {
  for (const forma of ['feminino', 'masculino']) {
    for (const { id: tipo } of lib.TIPOS_DE_OBJETO) assert.equal(lib.objetosNoMago([{ id: 'a', nome: 'x', tipo }], forma).length, tipo === 'tatuagem' ? 0 : 1, tipo);
    const muitos = lib.objetosNoMago(['anel', 'anel', 'anel', 'colar', 'medalha', 'terco', 'vela', 'baralho'].map((tipo, i) => ({ id: `${i}`, nome: 'x', tipo })), forma);
    assert.deepEqual(muitos.map(item => item.id), ['0', '1', '3', '4', '6', '7']);
    assert.equal(new Set(muitos.map(item => `${item.x},${item.y}`)).size, muitos.length);
  }
});

test('a cerimônia paga como um ritual igual, uma vez por dia; guardar o objeto não paga', () => {
  const ganho = fazer => { const s = novo(), antes = s().user.totalScore; fazer(s); return s().user.totalScore - antes; };
  const cheia = lib.cerimoniaDe('elementos', anel), outra = lib.cerimoniaDe('elementos', { ...anel, nome: 'Colar' }), renovar = lib.cerimoniaDe('renovar', anel);
  const ritual = minutos => ganho(s => s().registrarRitual(s().addRitual({ nome: cheia.nome, passos: cheia.passos }).id, { minutos }));
  const uma = ritual(10); assert.ok(uma > 0); assert.equal(ganho(s => s().registrarPronto(cheia, { minutos: 10 })), uma);
  assert.equal(ganho(s => { const { id } = s().addConsagrado(anel); s().renovarConsagrado(id, HOJE); s().marcarComigo(id, true); }), 0);
  // A regra dos rituais: repetir no mesmo dia não paga de novo, só soma os minutos.
  assert.equal(ganho(s => { for (const vez of [cheia, outra, renovar]) s().registrarPronto(vez, { minutos: 10 }); }), ritual(30));
  assert.equal(ganho(s => { for (const vez of [cheia, outra, renovar]) s().registrarPronto(vez); }), ganho(s => s().registrarPronto(cheia)));
});

test('conferir antes de começar usa as regras do cadastro e não grava nada', () => {
  const s = novo(), entrada = { nome: 'Terço', tipo: 'terco', dia: HOJE };
  s().conferirConsagrado(entrada); assert.equal(s().altarItens.length, 0);
  assert.throws(() => s().conferirConsagrado({ ...entrada, nome: ' ' }), /nome/);
  assert.throws(() => s().conferirConsagrado({ ...entrada, poder: 'compromisso', frase: '' }), /frase/);
});
