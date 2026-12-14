import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TAU, faseParaFrente } from '../../src/components/sanctuary/constelacao-fisica.ts';
import {
  JANELA_DO_BUSTO, PROFUNDIDADE_DO_ROTULO, PROPORCAO, cobreOProtegido, enquadrar, estadosDasOrbes, marcosDoMago,
  posicionarRotulos, retangulosSeCruzam,
} from '../../src/components/sanctuary/santuario-enquadramento.ts';
import { balanco, folego, subidaDoPeito } from '../../src/lib/personagem/pulso.ts';

const raiz = new URL('../../', import.meta.url);
const ler = (caminho) => readFileSync(new URL(caminho, raiz), 'utf8');

const ORDEM = ['fogo', 'ar', 'agua', 'terra'];
// Medidas na página (Chromium, mago com busto): caixa do avatar dentro da caixa da órbita, já com a escala do CSS.
const TELAS = [
  { vw: 320, largura: 280, altura: 380, caixa: { x: 58.215, y: -5.472, w: 163.48, h: 370.88, escalaCss: 1.22, fade: [0.78, 1] } },
  { vw: 375, largura: 335, altura: 380, caixa: { x: 69.311, y: -5.472, w: 196.42, h: 370.88, escalaCss: 1.22, fade: [0.78, 1] } },
  { vw: 430, largura: 379, altura: 380, caixa: { x: 78.01, y: -5.472, w: 222.04, h: 370.88, escalaCss: 1.22, fade: [0.78, 1] } },
];
const MAGOS = [];
for (const forma of ['feminino', 'masculino']) for (const chapeu of [true, false]) MAGOS.push({ forma, chapeu });
// Tamanhos medidos dos nomes, com folga.
const ROTULOS = [{ w: 54, h: 26 }, { w: 38, h: 26 }, { w: 55, h: 26 }, { w: 60, h: 28 }];

const enquadramentoDe = (tela, mago) => enquadrar(
  { imagem: { w: 864, h: 1152 }, janela: JANELA_DO_BUSTO, marcos: marcosDoMago(mago.forma, mago.chapeu) },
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

test('os nomes não colidem entre si, com o rosto, com o pingente nem com a dica de arrastar', () => {
  for (const tela of TELAS) for (const mago of MAGOS) {
    const e = enquadramentoDe(tela, mago);
    // A dica fica centrada no pé da órbita (2% acima da base), com a folga que a Constelação lhe dá.
    const dica = { x: tela.largura / 2 - 77, y: tela.altura * 0.98 - 28, w: 154, h: 28 };
    const obstaculos = [
      { x: e.rosto.x - e.rosto.rx, y: e.rosto.y - e.rosto.ry, w: e.rosto.rx * 2, h: e.rosto.ry * 2 },
      { x: e.pingente.x - e.pingente.r - 6, y: e.pingente.y - e.pingente.r - 6, w: e.pingente.r * 2 + 12, h: e.pingente.r * 2 + 12 },
      { x: dica.x - 10, y: dica.y - 10, w: dica.w + 20, h: dica.h + 14 },
    ];
    const limites = { x: 2, y: 0, w: e.largura - 4, h: e.altura };
    for (let i = 0; i < 4; i += 1) {
      const estados = estadosDasOrbes(ORDEM, faseParaFrente(i, 0), e, [0, 0, 0, 0]);
      const postos = posicionarRotulos(
        estados.map((o, indice) => ({ indice, x: o.x, y: o.y, raio: o.diametro / 2, profundidade: o.profundidade })),
        ROTULOS, obstaculos, limites,
      );
      const vistos = postos.filter((p, k) => p.caixa && estados[k].profundidade >= PROFUNDIDADE_DO_ROTULO).map((p) => p.caixa);
      assert.ok(vistos.length >= 3, 'os nomes da frente e dos lados aparecem');
      for (let a = 0; a < vistos.length; a += 1) {
        const c = vistos[a];
        assert.ok(c.x >= limites.x - 1e-6 && c.x + c.w <= limites.x + limites.w + 1e-6, 'o nome fica dentro da órbita');
        for (let b = a + 1; b < vistos.length; b += 1) assert.ok(!retangulosSeCruzam(c, vistos[b]), `${tela.vw}px, ${mago.forma}: dois nomes se cruzam`);
        for (const ob of obstaculos) assert.ok(!retangulosSeCruzam(c, ob), `${tela.vw}px, ${mago.forma}${mago.chapeu ? ' com chapéu' : ''}: um nome cobre um obstáculo com ${ORDEM[i]} na frente`);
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
