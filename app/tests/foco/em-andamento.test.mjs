import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// A barra de foco com mais de um tempo: quem aparece, em que ordem, e a pausa que vale para o app inteiro.
const guardado = new Map();
globalThis.localStorage = { getItem: chave => guardado.get(chave) ?? null, setItem: (chave, valor) => guardado.set(chave, valor), removeItem: chave => guardado.delete(chave) };
const out = await build({ stdin: { contents: `export * from './src/lib/foco/em-andamento'; export { alternarFaxina, guardarAtiva, lerAtiva } from './src/components/morada/faxina-ativa'; export { alternarRelogio } from './src/components/atelie/relogio';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, external: ['react'], logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const corre = (chave, extra = {}) => ({ chave, correndo: true, ...extra }), parado = (chave, extra = {}) => ({ chave, correndo: false, ...extra });
const ordem = fila => fila.map(item => item.chave).join(' ');

test('quem começa a correr vai para a frente, e pausar não troca ninguém de lugar', () => {
  let fila = lib.proximaFila([], [corre('foco', { sempre: true })]);
  fila = lib.proximaFila(fila, [corre('foco', { sempre: true }), corre('faxina')]);
  assert.equal(ordem(fila), 'faxina foco');
  fila = lib.proximaFila(fila, [corre('foco', { sempre: true }), parado('faxina')]);
  assert.equal(ordem(fila), 'faxina foco', 'a faxina pausada continua à mão');
  fila = lib.proximaFila(fila, [parado('foco', { sempre: true }), parado('faxina')]);
  fila = lib.proximaFila(fila, [corre('foco', { sempre: true }), parado('faxina')]);
  assert.equal(ordem(fila), 'foco faxina', 'retomar traz para a frente');
});

test('o que já estava parado ao abrir o app não aparece, menos o cronômetro dos Ciclos', () => {
  assert.equal(ordem(lib.proximaFila([], [parado('foco', { sempre: true }), parado('faxina'), parado('sessao:a')])), 'foco');
});

test('tirar da barra vale até retomar, e o que acabou sai da fila', () => {
  let fila = lib.proximaFila([], [corre('sessao:a')]);
  fila = lib.tirarDaFila(lib.proximaFila(fila, [parado('sessao:a')]), 'sessao:a');
  assert.equal(ordem(lib.proximaFila(fila, [parado('sessao:a')])), '');
  assert.equal(ordem(lib.proximaFila(fila, [corre('sessao:a')])), 'sessao:a');
  assert.equal(ordem(lib.proximaFila([corre('faxina')], [])), '');
});

test('sem mudança, a fila é a mesma (a tela não se redesenha à toa)', () => {
  const agora = [corre('foco', { sempre: true }), parado('faxina')], fila = lib.proximaFila([], agora);
  assert.equal(lib.proximaFila(fila, agora), fila);
});

test('a pausa da barra é a da faxina: guarda a hora, e voltar não conta o tempo parado', () => {
  lib.guardarAtiva({ listaId: 'l', inicio: Date.now() - 60000, marcados: ['a'] });
  lib.alternarFaxina();
  assert.equal(typeof lib.lerAtiva().pausadaEm, 'number');
  assert.equal(typeof JSON.parse(guardado.get('morada:faxina-ativa')).pausadaEm, 'number', 'fica guardada no aparelho');
  lib.alternarFaxina();
  assert.equal(lib.lerAtiva().pausadaEm, undefined);
  assert.deepEqual(lib.lerAtiva().marcados, ['a']);
  lib.guardarAtiva(null); lib.alternarFaxina();
  assert.equal(lib.lerAtiva(), null);
});

test('a pausa da barra é a do Ateliê, e retomar uma arte para a outra', () => {
  const ler = () => JSON.parse(guardado.get('atelie:relogios'));
  lib.alternarRelogio('sessao:a'); assert.notEqual(ler()['sessao:a'].desde, null);
  lib.alternarRelogio('sessao:a'); assert.equal(ler()['sessao:a'].desde, null);
  lib.alternarRelogio('sessao:a'); lib.alternarRelogio('sessao:b');
  assert.equal(ler()['sessao:a'].desde, null); assert.notEqual(ler()['sessao:b'].desde, null);
});
