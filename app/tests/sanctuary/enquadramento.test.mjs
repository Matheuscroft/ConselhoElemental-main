import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TAU, faseParaFrente } from '../../src/components/sanctuary/constelacao-fisica.ts';
import {
  JANELA_DO_SANTUARIO, PROPORCAO, cobreOProtegido, enquadrar, estadosDasOrbes, marcosDoMago,
} from '../../src/components/sanctuary/santuario-enquadramento.ts';
import { balanco, folego, subidaDoPeito } from '../../src/lib/personagem/pulso.ts';

const raiz = new URL('../../', import.meta.url);
const ler = (caminho) => readFileSync(new URL(caminho, raiz), 'utf8');

const ORDEM = ['fogo', 'ar', 'agua', 'terra'];
// Medidas na página (Chromium, mago com busto): caixa do avatar dentro da caixa da órbita, já com a escala do CSS.
const TELAS = [
  { vw: 320, largura: 280, altura: 380, caixa: { x: 28.789, y: -5.472, w: 222.33, h: 370.88, escalaCss: 1.22, fade: [0.95, 1], fim: 0.89 } },
  { vw: 375, largura: 335, altura: 380, caixa: { x: 33.955, y: -5.472, w: 267.13, h: 370.88, escalaCss: 1.22, fade: [0.95, 1], fim: 0.89 } },
  { vw: 430, largura: 379, altura: 380, caixa: { x: 38.043, y: -5.472, w: 301.97, h: 370.88, escalaCss: 1.22, fade: [0.95, 1], fim: 0.89 } },
];
const MAGOS = [];
for (const forma of ['feminino', 'masculino']) for (const chapeu of [true, false]) MAGOS.push({ forma, chapeu });
// Tamanhos medidos dos nomes, com folga.

const enquadramentoDe = (tela, mago) => enquadrar(
  { imagem: { w: 864, h: 1152 }, janela: JANELA_DO_SANTUARIO, marcos: marcosDoMago(mago.forma, mago.chapeu) },
  tela.caixa, tela.largura, tela.altura,
);
const fases = (passos) => Array.from({ length: passos }, (_, i) => (i / passos) * TAU);

test('nenhuma esfera à frente do corpo cobre o rosto, o chapéu ou o pingente, em toda a volta', () => {
  for (const tela of TELAS) for (const mago of MAGOS) {
    const e = enquadramentoDe(tela, mago);
    for (const fase of fases(720)) {
      for (const o of estadosDasOrbes(ORDEM, fase, e, [0, 0, 0, 0])) {
        if (o.profundidade < 0) continue;
        const nucleo = { x: o.x, y: o.y, r: o.diametro / 2 };
        assert.ok(!cobreOProtegido(nucleo, e), `${tela.vw}px, ${mago.forma}${mago.chapeu ? ' com chapéu' : ''}: ${o.elemento} cobre o protegido na fase ${fase.toFixed(3)}`);
      }
    }
  }
});

test('a esfera em foco não encolheu: pelo menos o tamanho de antes da reforma (95 px em 375)', () => {
  const tela = TELAS[1];
  for (const mago of MAGOS) {
    const e = enquadramentoDe(tela, mago);
    const frente = estadosDasOrbes(ORDEM, faseParaFrente(0, 0), e, [0, 0, 0, 0])[0];
    assert.equal(frente.foco, 1);
    assert.ok(frente.diametro >= 95, `diâmetro em foco ${frente.diametro.toFixed(1)} px`);
  }
});

test('a órbita é aberta: as esferas de frente e de trás não se sobrepõem', () => {
  for (const tela of TELAS) for (const mago of MAGOS) {
    const e = enquadramentoDe(tela, mago);
    for (let i = 0; i < 4; i += 1) {
      const estados = estadosDasOrbes(ORDEM, faseParaFrente(i, 0), e, [0, 0, 0, 0]);
      const frente = estados[i];
      const tras = estados[(i + 2) % 4];
      const distancia = Math.hypot(frente.x - tras.x, frente.y - tras.y);
      assert.ok(distancia > (frente.diametro + tras.diametro) / 2 * 0.6, `${tela.vw}px: frente e trás quase coincidem`);
      assert.ok(frente.y > tras.y, 'a de frente fica abaixo da de trás');
    }
  }
});

test('as esferas dos lados não saem da tela além da margem que o canvas desenha', () => {
  for (const tela of TELAS) for (const mago of MAGOS) {
    const e = enquadramentoDe(tela, mago);
    for (const fase of fases(360)) {
      for (const o of estadosDasOrbes(ORDEM, fase, e, [0, 0, 0, 0])) {
        const r = o.diametro / 2;
        assert.ok(o.x - r >= -PROPORCAO.sangria - 6 && o.x + r <= tela.largura + PROPORCAO.sangria + 6, `${tela.vw}px: ${o.elemento} sai da tela`);
      }
    }
  }
});

test('o fôlego e o balanço lidos pelos efeitos são as mesmas curvas do corpo do mago', () => {
  const cena = ler('src/components/personagem/cena-do-mago.ts');
  assert.ok(cena.includes('float folego = sin(t * 1.45 + 0.35 * sin(t * 0.31));'), 'fôlego igual ao do vertex shader');
  assert.ok(cena.includes('float r = folego + 0.18 * sin(t * 2.9);'), 'subida do peito igual');
  assert.ok(cena.includes('(sin(t * 0.37) + 0.35 * sin(t * 0.83)) * 4.5'), 'balanço igual');
  for (let t = 0; t < 60; t += 0.37) {
    assert.ok(Math.abs(folego(t)) <= 1 + 1e-9);
    const s = subidaDoPeito(t);
    assert.ok(s >= -0.5 && s <= 5, `subida ${s}`);
    assert.ok(Math.abs(balanco(t)) <= 4.5 * 1.35 + 1e-9);
  }
});

test('o Santuário não usa backdrop-filter (a única exceção do app é a capa de aba)', () => {
  for (const arquivo of ['src/components/sanctuary/constelacao.css', 'src/pages/elemental-preview.css']) {
    assert.ok(!/backdrop-filter\s*:/.test(ler(arquivo)), `${arquivo} usa backdrop-filter`);
  }
});

test('a barra de XP no anel cobre comprimento igual para XP igual', async () => {
  const { parametroDoArco } = await import('../../src/components/sanctuary/santuario-enquadramento.ts');
  assert.equal(parametroDoArco(0, 160, 26), 0);
  assert.equal(parametroDoArco(1, 160, 26), 1);
  // Por simetria, um quarto, metade e três quartos do comprimento caem nos mesmos pontos do parâmetro.
  for (const f of [0.25, 0.5, 0.75]) assert.ok(Math.abs(parametroDoArco(f, 160, 26) - f) < 1e-3, `${f}`);
  // Num anel achatado a frente e o fundo são longos: 10% do comprimento anda menos que 10% do parâmetro.
  assert.ok(parametroDoArco(0.1, 160, 26) < 0.1);
  // Num círculo, comprimento e parâmetro são o mesmo.
  assert.ok(Math.abs(parametroDoArco(0.1, 50, 50) - 0.1) < 1e-3);
  let anterior = 0;
  for (let f = 0.01; f < 1; f += 0.01) { const p = parametroDoArco(f, 160, 26); assert.ok(p > anterior); anterior = p; }
  assert.equal(parametroDoArco(Number.NaN, 160, 26), 0);
});
