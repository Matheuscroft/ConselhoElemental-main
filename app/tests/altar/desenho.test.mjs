import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Altar (ADR-031): o sigilo de linha limpa e o símbolo que marca um ritual ou um objeto.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/desenho'; export * from './src/lib/altar/simbolos'; export { LIMITES_DO_SIGILO, limparTracos } from './src/lib/altar/camada';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const raioDe = (x, y, cx = 500, cy = 500) => Math.hypot(x - cx, y - cy);
const pares = traco => lib.emPontos(traco);

test('o traço livre perde o tremor: quase reto vira reta, e quem volta ao começo fecha', () => {
  const tremida = Array.from({ length: 41 }, (_, i) => [100 + i * 20, 500 + (i % 2 ? 6 : -6)]).flat();
  assert.deepEqual(plain(lib.alisar(tremida)), [100, 494, 900, 494]);
  const volta = Array.from({ length: 60 }, (_, i) => [500 + 300 * Math.cos(i * Math.PI / 30) + (i % 2 ? 4 : -4), 500 + 300 * Math.sin(i * Math.PI / 30)]).flat(), lisa = pares(lib.alisar(volta));
  assert.deepEqual(lisa[0], lisa.at(-1), 'fechada');
  assert.ok(lisa.every(([x, y]) => Math.abs(raioDe(x, y) - 300) < 25), 'continua redonda');
  assert.deepEqual(plain(lib.alisar([5, 5])), [5, 5]);
});

test('a linha encaixa no centro, nas guias e na ponta do que já foi desenhado; longe, fica onde está', () => {
  assert.deepEqual(plain(lib.encaixar([520, 480], [])), [500, 500]);
  assert.deepEqual(plain(lib.encaixar([310, 700], [[300, 690, 10, 10]])), [300, 690]);
  assert.deepEqual(plain(lib.encaixar([600, 600], [])), [600, 600]);
});

test('a curva é um arco exato, para o lado do gesto; o círculo tem o raio pedido', () => {
  for (const sinal of [1, -1]) {
    const arco = pares(lib.curva([200, 500, 500, 500 + sinal * 300, 800, 500], [200, 500], [800, 500]));
    assert.deepEqual([arco[0], arco.at(-1)], [[200, 500], [800, 500]]);
    assert.ok(arco.every(([x, y]) => Math.abs(raioDe(x, y) - 300) < 2 && sinal * (y - 500) >= -1), `lado ${sinal}`);
  }
  // Uma barriga maior que meia volta também sai certa.
  const funda = pares(lib.curva([400, 500, 500, 900, 600, 500], [400, 500], [600, 500]));
  assert.ok(Math.max(...funda.map(([, y]) => y)) > 895 && funda.every(([, y]) => y >= 499));
  assert.deepEqual(plain(lib.curva([0, 0, 50, 2, 100, 0], [0, 0], [100, 0])), [0, 0, 100, 0]);
  assert.ok(pares(lib.circulo([400, 400], 100)).every(([x, y]) => Math.abs(raioDe(x, y, 400, 400) - 100) < 1.5));
  assert.deepEqual([lib.raioEncaixado([500, 500], 405), lib.raioEncaixado([500, 500], 300), lib.raioEncaixado([400, 500], 405)], [420, 300, 405]);
});

test('repetir faz cópias em volta do centro, sem desenhar por cima do que é igual', () => {
  assert.deepEqual(plain(lib.repetir([500, 100, 600, 100], 'espelho')), [[500, 100, 600, 100], [500, 100, 400, 100]]);
  assert.equal(lib.repetir([500, 500, 500, 100], '6').length, 6);
  assert.equal(lib.repetir(lib.circulo([500, 500], 200), '8').length, 1);
  assert.equal(lib.repetir([500, 100, 500, 900], '4').length, 2);
});

test('todos os símbolos cabem no quadro e têm nome próprio', () => {
  assert.equal(new Set(lib.SIMBOLOS.map(item => item.nome)).size, lib.SIMBOLOS.length);
  for (const { nome, tracos } of lib.SIMBOLOS) {
    assert.ok(tracos.flat().every(valor => Number.isInteger(valor) && valor >= 0 && valor <= 1000), nome);
    assert.deepEqual(plain(lib.limparTracos(tracos)), plain(tracos), nome);
  }
});

test('a marca vale no ritual e no objeto, não paga, e some quando o sigilo é apagado', () => {
  const f = fixture(), s = () => f.core.getState(), antes = s().user.totalScore, passos = [{ tipo: 'gesto', texto: 'Acender' }];
  const ritual = s().addRitual({ nome: 'R', passos, marca: 'simbolo:triskle' }), sigilo = s().guardarSigilo({ nome: 'Meu', tracos: [[1, 1, 9, 9]] }), objeto = s().addConsagrado({ nome: 'Anel', tipo: 'anel', marca: `sigilo:${sigilo.id}` });
  assert.deepEqual([ritual.marca, objeto.marca, s().user.totalScore], ['simbolo:triskle', `sigilo:${sigilo.id}`, antes]);
  assert.equal(lib.desenhoDaMarca(objeto.marca, s().altarItens).nome, 'Meu');
  assert.equal(s().addRitual({ nome: 'R2', passos, marca: 'simbolo:nada' }).marca, undefined);
  s().updateRitual(ritual.id, { nome: 'R', passos });
  assert.equal(s().altarItens.find(item => item.id === ritual.id).marca, undefined);
  s().removerDaCamada(sigilo.id);
  assert.equal(lib.desenhoDaMarca(objeto.marca, s().altarItens), undefined);
});
