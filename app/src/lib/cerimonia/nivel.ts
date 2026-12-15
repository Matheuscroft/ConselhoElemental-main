import { LevelingCalculatorService } from '../../services/leveling-calculator.ts';
import { STAGGER } from '../motion/motion.ts';
import type { Premio } from './cerimonia.ts';

/**
 * The ceremony for the mage's level (the number on the HUD seal). Pure logic
 * only: what each beat shows, how far the bar to the next level is, and the
 * queue that lets one ceremony play at a time.
 */

export interface PedidoDeNivel {
  readonly id: string;
  readonly de: number;
  readonly para: number;
  readonly titulo: string;
  /**
   * How far through the level just beaten the mage was before the gain that
   * made them rise (0..1). The ring of the ceremony starts filling from here.
   * Absent: `FRACAO_ANTES_PADRAO`.
   */
  readonly fracaoAntes?: number;
}

export interface ProgressoDoNivel {
  readonly nivel: number;
  /** 0..1 of the way to the next level. */
  readonly fracao: number;
  readonly faltam: number;
  readonly proximo: number;
}

/**
 * Same arithmetic as the HUD: XP inside this level against the size of the
 * level, and what is left of it.
 */
export function progressoDoNivel(xpTotal: number): ProgressoDoNivel {
  const nivel = LevelingCalculatorService.calculate(xpTotal);
  const noNivel = nivel.xpTotal - nivel.xpAtLevelStart;
  return {
    nivel: nivel.level,
    fracao: Math.min(1, Math.max(0, noNivel / nivel.xpToNextLevel)),
    faltam: Math.max(0, nivel.xpToNextLevel - noNivel),
    proximo: nivel.level + 1,
  };
}

/** The least total XP that reaches a level. Levels only rise with XP, so it bisects. */
export function xpParaNivel(nivel: number): number {
  let baixo = 0;
  let alto = 1024;
  while (LevelingCalculatorService.calculate(alto).level < nivel && alto < 1e12) alto *= 2;
  while (baixo < alto) {
    const meio = Math.floor((baixo + alto) / 2);
    if (LevelingCalculatorService.calculate(meio).level >= nivel) alto = meio;
    else baixo = meio + 1;
  }
  return baixo;
}

/** Where the ring starts when the request does not say how far the mage was. */
export const FRACAO_ANTES_PADRAO = 0.35;
/** The ring never starts so full that there is no fill left to watch. */
const FRACAO_ANTES_MAXIMA = 0.92;

/** Any number a request may carry, made safe for the ring: finite, 0..0.92, default when absent. */
export function fracaoAntesValida(valor: number | null | undefined): number {
  if (typeof valor !== 'number' || !Number.isFinite(valor)) return FRACAO_ANTES_PADRAO;
  return Math.min(FRACAO_ANTES_MAXIMA, Math.max(0, valor));
}

/**
 * The fraction of level `de` the mage had at `xpAntes`, the total XP before the
 * gain. When the gain skipped over more than one level, `xpAntes` is not inside
 * `de` any more, and the default stands in for it.
 */
export function fracaoAntesDoGanho(xpAntes: number, de: number): number {
  const antes = progressoDoNivel(Number.isFinite(xpAntes) ? Math.max(0, xpAntes) : 0);
  return antes.nivel === de ? fracaoAntesValida(antes.fracao) : FRACAO_ANTES_PADRAO;
}

/** The shape `proximoBeat` walks: arrival, the counting number, the bar, the end. */
export const PREMIO_DE_NIVEL: Premio = {
  titulo: 'Novo nível',
  numero: { rotulo: 'Nível', de: 0, para: 0 },
  destrave: { titulo: 'Progresso', detalhe: 'Até o próximo nível' },
};

/** How long a ceremony of the mage waits when an element ascended in the same burst. */
export const ADIAMENTO_POR_ASCENSAO = 4500;

export const atrasoDaCerimonia = (haAscensao: boolean): number =>
  haAscensao ? ADIAMENTO_POR_ASCENSAO : 0;

/** One at a time: the head plays, the rest wait in the order they arrived. */
export const adicionarPedido = (fila: readonly PedidoDeNivel[], pedido: PedidoDeNivel): PedidoDeNivel[] =>
  [...fila, pedido];

export const concluirPedido = (fila: readonly PedidoDeNivel[]): PedidoDeNivel[] => fila.slice(1);

export const pedidoAtual = (fila: readonly PedidoDeNivel[]): PedidoDeNivel | null => fila[0] ?? null;

/**
 * The script of the ceremony, in milliseconds since it mounted. Every instant
 * is a multiple of one stagger step, so the whole piece keeps the app's beat.
 * Each value is where its phase ENDS:
 *   fundo     the dark navy comes in
 *   faixa     the diagonal band cuts across with the mage and the title
 *   explosao  the burst of light: rays, flash, sparks
 *   circulo   the circular wipe back to the dark; the mage rises to the top
 *   resultado the XP ring closes, the number flips, the ring restarts
 *   cartoes   the three stat cards pop in; then it waits for "Continuar"
 */
const PASSO = STAGGER;
export const ROTEIRO = {
  fundo: 4 * PASSO,
  faixa: 23 * PASSO,
  explosao: 33 * PASSO,
  circulo: 40 * PASSO,
  resultado: 75 * PASSO,
  cartoes: 100 * PASSO,
} as const;

/** Inside the result scene: when the ring closes (and the number flips), and when it starts again from zero. */
export const ANEL = { fecha: 58 * PASSO, recomeca: 60 * PASSO } as const;

/** The first stat card pops when the result scene ends; the others follow one step apart. */
export const CARTAO_INICIO = ROTEIRO.resultado;
export const CARTAO_PASSO = 6 * PASSO;
export const CARTOES = 3;

/** Where the mage sits on the screen during the intro, as a fraction of its height. */
export const CENTRO_DO_MAGO = 0.42;

/** The instants a tick sounds: the band, the burst, the ring closing (the number flips with it), each card. */
export const TOQUES: readonly number[] = [
  ROTEIRO.fundo,
  ROTEIRO.faixa,
  ANEL.fecha,
  ...Array.from({ length: CARTOES }, (_, i) => CARTAO_INICIO + i * CARTAO_PASSO),
];

const limitar = (n: number) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0);
const entraESai = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const saiDevagar = (t: number) => 1 - (1 - t) ** 3;

/**
 * How full the XP ring is at `ms`: it closes from `antes` to 1, waits a beat
 * full, then starts again from zero up to `fracao`.
 */
export function fracaoDoAnelEm(ms: number, antes: number, fracao: number): number {
  if (!Number.isFinite(ms)) return antes;
  if (ms < ANEL.fecha) return antes + (1 - antes) * entraESai(limitar((ms - ROTEIRO.circulo) / (ANEL.fecha - ROTEIRO.circulo)));
  if (ms < ANEL.recomeca) return 1;
  return limitar(fracao) * saiDevagar(limitar((ms - ANEL.recomeca) / (ROTEIRO.resultado - ANEL.recomeca)));
}

/** The big number: the level just left until the ring closes, the new one after. */
export const nivelEm = (ms: number, de: number, para: number): number => (ms >= ANEL.fecha ? para : de);

/** How many stat cards are on screen at `ms`. */
export const cartoesEm = (ms: number): number =>
  ms < CARTAO_INICIO ? 0 : Math.min(CARTOES, 1 + Math.floor((ms - CARTAO_INICIO) / CARTAO_PASSO));

/**
 * The unit-ring table the particles read: `n + 1` points `(x, y)` on the ring
 * of `AnelXp` (the same ellipse, 98 x 14), spaced by arc length from six
 * o'clock (the front) clockwise, so index `i / n` is "i / n of the way round" exactly as the
 * path's dash offset reads it. Coordinates are in -1..1 on each axis (y down).
 */
export function tabelaDoAnel(n = 64): Float32Array {
  const A = 98;
  const B = 14;
  const passos = 2048;
  const acumulado = new Float64Array(passos + 1);
  let anterior = 0;
  for (let i = 1; i <= passos; i += 1) {
    const t = (i / passos) * Math.PI * 2;
    const meio = t - Math.PI / passos;
    const velocidade = Math.hypot(A * Math.cos(meio), B * Math.sin(meio));
    anterior += velocidade * ((Math.PI * 2) / passos);
    acumulado[i] = anterior;
  }
  const total = acumulado[passos];
  const saida = new Float32Array((n + 1) * 2);
  let j = 0;
  for (let i = 0; i <= n; i += 1) {
    const alvo = (i / n) * total;
    while (j < passos && acumulado[j + 1] < alvo) j += 1;
    const trecho = acumulado[j + 1] - acumulado[j] || 1;
    const t = ((j + (alvo - acumulado[j]) / trecho) / passos) * Math.PI * 2;
    saida[i * 2] = -Math.sin(t);
    saida[i * 2 + 1] = Math.cos(t);
  }
  return saida;
}

/** A point of the ring at `fracao` (0..1), read off a `tabelaDoAnel`, written into `saida`. */
export function pontoDoAnel(tabela: Float32Array, fracao: number, saida: { x: number; y: number }): void {
  const n = tabela.length / 2 - 1;
  const f = Math.min(1, Math.max(0, fracao)) * n;
  const i = Math.min(n - 1, Math.floor(f));
  const k = f - i;
  saida.x = tabela[i * 2] + (tabela[i * 2 + 2] - tabela[i * 2]) * k;
  saida.y = tabela[i * 2 + 1] + (tabela[i * 2 + 3] - tabela[i * 2 + 1]) * k;
}

/** Particles by screen width: a phone below 390 px gets half. */
export const quantidadeDeParticulas = (largura: number): number => (largura >= 390 ? 600 : 300);

/** The sharpest the canvas may draw: 2x, and 1.5x on a narrow screen. */
export const pixelRatioMaximo = (largura: number): number => (largura <= 480 ? 1.5 : 2);

export type ElementoDoNivel = 'fogo' | 'agua' | 'ar' | 'terra';
export const ELEMENTOS_DO_NIVEL: readonly ElementoDoNivel[] = ['fogo', 'agua', 'ar', 'terra'];

interface XpPorElemento {
  readonly xp_fire?: number;
  readonly xp_water?: number;
  readonly xp_air?: number;
  readonly xp_earth?: number;
}

/**
 * The element that lights the ring: the one the mage has raised the highest.
 * On a tie earth wins, and if earth is not in the tie, the first in the order
 * fire, water, air.
 */
export function elementoDominante(niveis: Record<ElementoDoNivel, number>): ElementoDoNivel {
  const maior = Math.max(niveis.fogo, niveis.agua, niveis.ar, niveis.terra);
  if (niveis.terra === maior) return 'terra';
  return ELEMENTOS_DO_NIVEL.find((el) => niveis[el] === maior) ?? 'terra';
}

/** Mastery level of each element, from the same calculator the sanctuary and the HUD read. */
export function niveisDosElementos(user: XpPorElemento | null | undefined): Record<ElementoDoNivel, number> {
  const nivelDe = (xp: number | undefined) => LevelingCalculatorService.calculate(xp ?? 0).level;
  return {
    fogo: nivelDe(user?.xp_fire),
    agua: nivelDe(user?.xp_water),
    ar: nivelDe(user?.xp_air),
    terra: nivelDe(user?.xp_earth),
  };
}
