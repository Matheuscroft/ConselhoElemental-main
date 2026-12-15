import assert from 'node:assert/strict';
import test from 'node:test';
import { loadComponent } from '../elemental/load-component.mjs';

const nivel = loadComponent('src/lib/cerimonia/nivel.ts');

test('o roteiro tem seis fases em ordem e termina em 6 s, no compasso do sistema de movimento', () => {
  const { ROTEIRO } = nivel;
  assert.deepEqual({ ...ROTEIRO }, { fundo: 240, faixa: 1380, explosao: 1980, circulo: 2400, resultado: 4500, cartoes: 6000 });
  const fases = Object.values(ROTEIRO);
  assert.deepEqual(fases, [...fases].sort((a, b) => a - b));
  for (const instante of fases) assert.equal(instante % 60, 0, 'every instant is a whole stagger step');
});

test('o anel fecha e o número vira dentro da cena de resultado; o anel recomeça logo depois', () => {
  const { ANEL, ROTEIRO } = nivel;
  assert.ok(ROTEIRO.circulo < ANEL.fecha && ANEL.fecha < ANEL.recomeca && ANEL.recomeca < ROTEIRO.resultado);
  assert.equal(nivel.nivelEm(ANEL.fecha - 1, 4, 5), 4);
  assert.equal(nivel.nivelEm(ANEL.fecha, 4, 5), 5);
});

test('o anel vai de onde estava até 1, espera cheio, volta a zero e sobe até a fração nova, sem trancos', () => {
  const { ANEL, ROTEIRO } = nivel;
  assert.equal(nivel.fracaoDoAnelEm(0, 0.35, 0.4), 0.35);
  assert.equal(nivel.fracaoDoAnelEm(ROTEIRO.circulo, 0.35, 0.4), 0.35);
  assert.equal(nivel.fracaoDoAnelEm(ANEL.fecha, 0.35, 0.4), 1);
  assert.equal(nivel.fracaoDoAnelEm(ANEL.recomeca - 1, 0.35, 0.4), 1);
  assert.equal(nivel.fracaoDoAnelEm(ANEL.recomeca, 0.35, 0.4), 0);
  assert.equal(nivel.fracaoDoAnelEm(ROTEIRO.resultado, 0.35, 0.4), 0.4);
  assert.equal(nivel.fracaoDoAnelEm(ROTEIRO.cartoes, 0.35, 0.4), 0.4, 'it stays where it ended');
  let anterior = 0.35;
  for (let t = ROTEIRO.circulo; t < ANEL.fecha; t += 20) {
    const f = nivel.fracaoDoAnelEm(t, 0.35, 0.4);
    assert.ok(f >= anterior - 1e-9, 'the first fill never goes back');
    anterior = f;
  }
  anterior = 0;
  for (let t = ANEL.recomeca; t <= ROTEIRO.resultado; t += 20) {
    const f = nivel.fracaoDoAnelEm(t, 0.35, 0.4);
    assert.ok(f >= anterior - 1e-9 && f <= 0.4 + 1e-9, 'the second fill rises to the new fraction');
    anterior = f;
  }
  assert.equal(nivel.fracaoDoAnelEm(Number.NaN, 0.35, 0.4), 0.35, 'a broken clock leaves the ring at its start');
});

test('os três cartões entram um a um, depois do resultado, e cabem nos 6 s', () => {
  const { CARTAO_INICIO, CARTAO_PASSO, CARTOES, ROTEIRO } = nivel;
  assert.equal(CARTOES, 3);
  assert.equal(CARTAO_INICIO, ROTEIRO.resultado);
  assert.equal(CARTAO_PASSO, 360);
  assert.ok(CARTAO_INICIO + (CARTOES - 1) * CARTAO_PASSO < ROTEIRO.cartoes);
  assert.equal(nivel.cartoesEm(CARTAO_INICIO - 1), 0);
  assert.equal(nivel.cartoesEm(CARTAO_INICIO), 1);
  assert.equal(nivel.cartoesEm(CARTAO_INICIO + CARTAO_PASSO), 2);
  assert.equal(nivel.cartoesEm(CARTAO_INICIO + 2 * CARTAO_PASSO), 3);
  assert.equal(nivel.cartoesEm(ROTEIRO.cartoes), 3);
});

test('os toques soam em ordem: faixa, explosão, anel fechando e um por cartão', () => {
  const { TOQUES, ROTEIRO, ANEL, CARTAO_INICIO, CARTAO_PASSO } = nivel;
  assert.deepEqual([...TOQUES], [ROTEIRO.fundo, ROTEIRO.faixa, ANEL.fecha, CARTAO_INICIO, CARTAO_INICIO + CARTAO_PASSO, CARTAO_INICIO + 2 * CARTAO_PASSO]);
  assert.deepEqual([...TOQUES], [...TOQUES].sort((a, b) => a - b));
});

test('a fração de antes do pedido é sempre usável, e o padrão é 0,35', () => {
  assert.equal(nivel.FRACAO_ANTES_PADRAO, 0.35);
  assert.equal(nivel.fracaoAntesValida(undefined), 0.35);
  assert.equal(nivel.fracaoAntesValida(Number.NaN), 0.35);
  assert.equal(nivel.fracaoAntesValida(0.6), 0.6);
  assert.equal(nivel.fracaoAntesValida(-1), 0);
  assert.ok(nivel.fracaoAntesValida(1) < 1, 'there is always some ring left to fill');
  const xp = nivel.xpParaNivel(4);
  const meio = nivel.progressoDoNivel(xp + 30);
  assert.ok(Math.abs(nivel.fracaoAntesDoGanho(xp + 30, 4) - meio.fracao) < 1e-9);
  assert.equal(nivel.fracaoAntesDoGanho(xp + 30, 9), 0.35, 'a gain that skipped levels falls back to the default');
});

test('a tabela do anel mede por comprimento de arco, como o dashoffset do SVG', () => {
  const t = nivel.tabelaDoAnel(64);
  assert.equal(t.length, 65 * 2);
  const perto = (a, b) => Math.abs(a - b) < 1e-3;
  assert.ok(perto(t[0], 0) && perto(t[1], 1), 'starts at six o\'clock, the front');
  assert.ok(perto(t[16 * 2], -1) && perto(t[16 * 2 + 1], 0), 'a quarter of the length is nine o\'clock');
  assert.ok(perto(t[32 * 2], 0) && perto(t[32 * 2 + 1], -1), 'half is twelve o\'clock');
  assert.ok(perto(t[64 * 2], 0) && perto(t[64 * 2 + 1], 1), 'and it closes');
  const p = { x: 0, y: 0 };
  nivel.pontoDoAnel(t, 0.25, p);
  assert.ok(perto(p.x, -1) && perto(p.y, 0));
  nivel.pontoDoAnel(t, 2, p);
  assert.ok(perto(p.x, 0) && perto(p.y, 1), 'out of range is clamped');
});

test('o elemento que acende a cena é o de maior nível; empate é terra', () => {
  const n = (fogo, agua, ar, terra) => ({ fogo, agua, ar, terra });
  assert.equal(nivel.elementoDominante(n(1, 1, 1, 1)), 'terra');
  assert.equal(nivel.elementoDominante(n(5, 2, 2, 5)), 'terra', 'a tie with earth is earth');
  assert.equal(nivel.elementoDominante(n(5, 2, 2, 3)), 'fogo');
  assert.equal(nivel.elementoDominante(n(1, 4, 2, 3)), 'agua');
  assert.equal(nivel.elementoDominante(n(1, 2, 6, 3)), 'ar');
  assert.equal(nivel.elementoDominante(n(1, 4, 4, 3)), 'agua', 'a tie without earth keeps the fire, water, air order');
});

test('as partículas e a nitidez se adaptam à tela', () => {
  assert.equal(nivel.quantidadeDeParticulas(390), 600);
  assert.equal(nivel.quantidadeDeParticulas(1280), 600);
  assert.equal(nivel.quantidadeDeParticulas(375), 300);
  assert.equal(nivel.pixelRatioMaximo(390), 1.5);
  assert.equal(nivel.pixelRatioMaximo(1024), 2);
});

test('o nível de cada elemento sai do mesmo calculador, e sem usuário é 1', () => {
  assert.deepEqual({ ...nivel.niveisDosElementos(null) }, { fogo: 1, agua: 1, ar: 1, terra: 1 });
  const xp = nivel.xpParaNivel(4);
  assert.equal(nivel.niveisDosElementos({ xp_fire: xp, xp_water: 0 }).fogo, 4);
});
