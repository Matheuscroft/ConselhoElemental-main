/**
 * A saudação ao Sol na figura dos Treinos (ADR-031, seção 37): doze posições escritas por onde ficam o quadril, as mãos e os pés, e o caminho entre
 * elas calculado quadro a quadro, para o pé e a mão que estão no chão não escorregarem. A ordem é a de `SAUDACAO`, em `lib/altar/guias/yoga.ts`. Puro.
 */
import { PROPORCOES, Y_CONTATO, easeInOutSine } from '@/components/fitness-kit/figura-rig';
import type { Junta, PadraoDef, Quadro } from '@/components/fitness-kit/figura-tipos';

type Ponto = readonly [x: number, y: number];
interface Posicao { quadril: Ponto; tronco: number; pescoco: number; /** As mãos no chão, aqui, ou o braço no ar, em graus. */ maos?: Ponto; braco?: readonly [braco: number, antebraco: number]; /** O pé que vai para trás primeiro, e o outro. */ pe: Ponto; outro: Ponto }

const C = Y_CONTATO, FRENTE: Ponto = [64, C], MAOS: Ponto = [69, C];
const PRECE: Posicao = { quadril: [63.6, C - 33.3], tronco: 0, pescoco: 2, braco: [12, 148], pe: FRENTE, outro: FRENTE };
const CEU: Posicao = { quadril: [65, C - 33.2], tronco: -9, pescoco: -14, braco: [172, 176], pe: FRENTE, outro: FRENTE };
const DOBRA: Posicao = { quadril: [60.5, C - 33], tronco: 158, pescoco: 166, maos: MAOS, pe: FRENTE, outro: FRENTE };
const MONTANHA: Posicao = { quadril: [39.5, 57.8], tronco: 136, pescoco: 142, maos: MAOS, pe: [22, C - 2], outro: [22, C - 2] };
export const POSICOES: readonly Posicao[] = [
  PRECE, CEU, DOBRA,
  { quadril: [48, 72], tronco: 71, pescoco: 38, maos: MAOS, pe: [21, C - 1.8], outro: FRENTE },
  MONTANHA,
  { quadril: [50.5, 71.3], tronco: 116, pescoco: 98, maos: MAOS, pe: [25.5, C - 2.2], outro: [25.5, C - 2.2] },
  { quadril: [53.5, 83.4], tronco: 48, pescoco: 14, maos: MAOS, pe: [21, C - 1.4], outro: [21, C - 1.4] },
  MONTANHA,
  { quadril: [48, 72], tronco: 71, pescoco: 38, maos: MAOS, pe: FRENTE, outro: [21, C - 1.8] },
  DOBRA, CEU, PRECE,
];

const GRAU = 180 / Math.PI, prende = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** Dois ossos de `de` até `ate`: os ângulos de cada um, com a dobra para o lado pedido. */
function dobrar(de: Ponto, ate: Ponto, a: number, b: number, lado: 1 | -1): [number, number] {
  const dx = ate[0] - de[0], dy = ate[1] - de[1], d = prende(Math.hypot(dx, dy), Math.abs(a - b) + .01, a + b - .01), base = Math.atan2(dx, dy), abre = Math.acos(prende((a * a + d * d - b * b) / (2 * a * d), -1, 1)), g = base + lado * abre;
  const meio: Ponto = [de[0] + a * Math.sin(g), de[1] + a * Math.cos(g)], fim: Ponto = [de[0] + d * Math.sin(base), de[1] + d * Math.cos(base)];
  return [g * GRAU, Math.atan2(fim[0] - meio[0], fim[1] - meio[1]) * GRAU];
}
const entre = (a: number, b: number, u: number) => a + (b - a) * u;
const ponto = (a: Ponto, b: Ponto, u: number, sobe = 0): Ponto => [entre(a[0], b[0], u), entre(a[1], b[1], u) - Math.sin(Math.PI * u) * sobe];
const P = PROPORCOES, ombroDe = (quadril: Ponto, tronco: number): Ponto => [quadril[0] + (P.tronco - P.descidaOmbro) * Math.sin(tronco / GRAU), quadril[1] - (P.tronco - P.descidaOmbro) * Math.cos(tronco / GRAU)];
const bracoDe = (posicao: Posicao): readonly [number, number] => posicao.braco ?? dobrar(ombroDe(posicao.quadril, posicao.tronco), posicao.maos!, P.braco, P.antebraco, -1);

const QUADROS_POR_PASSO = 14;
/** A volta inteira de um lado: em `t = i / 11` está a posição `i`. */
function quadros(espelhada: boolean): Quadro[] {
  const total = (POSICOES.length - 1) * QUADROS_POR_PASSO, saida: Quadro[] = [];
  for (let n = 0; n <= total; n++) {
    const i = Math.min(POSICOES.length - 2, Math.floor(n / QUADROS_POR_PASSO)), u = easeInOutSine(n / QUADROS_POR_PASSO - i), a = POSICOES[i], b = POSICOES[i + 1];
    const quadril = ponto(a.quadril, b.quadril, u), tronco = entre(a.tronco, b.tronco, u), anda = (de: Ponto, ate: Ponto) => ponto(de, ate, u, Math.abs(de[0] - ate[0]) > 12 ? 7 : 0);
    // Com as mãos no chão nos dois lados do caminho, elas não saem do lugar; no ar, é o ângulo que anda.
    const [braco, antebraco] = a.maos && b.maos ? dobrar(ombroDe(quadril, tronco), ponto(a.maos, b.maos, u), P.braco, P.antebraco, -1) : bracoDe(a).map((angulo, k) => entre(angulo, bracoDe(b)[k], u));
    const [coxa, canela] = dobrar(quadril, anda(a.pe, b.pe), P.coxa, P.canela, 1), [outraCoxa, outraCanela] = dobrar(quadril, anda(a.outro, b.outro), P.coxa, P.canela, 1);
    const [E, D] = espelhada ? ['D', 'E'] as const : ['E', 'D'] as const;
    const ang = { tronco, pescoco: entre(a.pescoco, b.pescoco, u), bracoE: braco, antebracoE: antebraco, bracoD: braco + 3, antebracoD: antebraco + 3, [`coxa${E}`]: coxa, [`canela${E}`]: canela, [`coxa${D}`]: outraCoxa, [`canela${D}`]: outraCanela } as Record<Junta, number>;
    saida.push({ t: n / total, pose: { raiz: { x: quadril[0], y: quadril[1] }, ang } });
  }
  return saida;
}
const padrao = (id: string, espelhada: boolean): PadraoDef => ({ id, rotulo: 'Saudação ao Sol', vista: 'lado', equipamento: 'nenhum', duracaoS: 48, modo: 'ciclo', quadros: quadros(espelhada) });
/** Uma para cada lado, na ordem de `LADOS`. */
export const FIGURAS_DA_SAUDACAO = [padrao('saudacao-direita', false), padrao('saudacao-esquerda', true)] as const;
