/**
 * O desenho das arcadas (ADR-027): os 32 dentes vistos por cima, como o dentista vê com a boca aberta. Puro.
 *
 * Cada dente é calculado, e não desenhado à mão: largura e profundidade reais (em milímetros), a forma do tipo dele e o lugar na
 * curva da arcada. A direita da pessoa fica à esquerda da tela. Os pontos saem já no lugar, sem `transform`, para a luz cair do
 * mesmo lado em todos.
 */
import { DENTES, filaDaArcada, type Arcada, type FormaDoDente } from './dentes';

type Ponto = readonly [number, number];
export interface DenteDesenhado {
  numero: number;
  /** O centro. */
  x: number; y: number;
  /** Para fora da arcada, com tamanho 1: é para onde vão o número e a face da frente. */
  fora: Ponto;
  /** Metade da largura (ao longo da arcada) e da profundidade. */
  meiaLargura: number; meiaProfundidade: number;
  d: string;
  /** Os sulcos, ou o fio de corte nos dentes da frente. */
  sulcos: string[];
  /** As pontas que pegam luz. */
  cuspides: Array<{ x: number; y: number; r: number }>;
  /** A face da frente, onde fica a faceta. */
  frente: string;
}

export const LARGURA_DA_BOCA = 360, ALTURA_DA_BOCA = 560;
const ESCALA = 4.3, MEIO = LARGURA_DA_BOCA / 2;
/** A curva pelo centro dos dentes, em milímetros: meia largura e altura do arco. */
const CURVA: Record<Arcada, { a: number; b: number }> = { superior: { a: 31, b: 43 }, inferior: { a: 29.5, b: 41 } };
/** Onde fica a linha dos últimos dentes de cada arcada. */
const BASE: Record<Arcada, number> = { superior: 246, inferior: 330 };

/** Do centro do dente ao número, para todos ficarem fora da gengiva, na mesma linha. */
export const ATE_O_NUMERO = 39;

/** Largura e profundidade médias, do incisivo central ao siso. */
const MEDIDAS: Record<Arcada, ReadonlyArray<Ponto>> = {
  superior: [[8.5, 6.8], [6.6, 6], [7.6, 8], [7, 9], [6.9, 9], [10.2, 11], [9.4, 10.8], [8.6, 10]],
  inferior: [[5.3, 5.8], [5.8, 6.2], [6.9, 7.6], [7, 7.8], [7.2, 8.3], [11.2, 10.4], [10.6, 10.1], [10, 9.5]],
};

/** Contornos de -1 a 1: o primeiro número vai do meio da boca (−1) para trás (1); o segundo, de dentro (−1) para fora (1). */
interface Forma { contorno: Ponto[]; sulcos: Ponto[][]; cuspides: Array<readonly [number, number, number]> }
const FORMAS: Record<Exclude<FormaDoDente, 'molar'> | 'molar-superior' | 'molar-inferior', Forma> = {
  incisivo: {
    contorno: [[-.98, .28], [-.86, .74], [-.35, .98], [.35, .98], [.86, .7], [.96, .24], [.66, -.38], [.3, -.88], [-.3, -.9], [-.68, -.4]],
    sulcos: [[[-.78, .34], [0, .46], [.76, .3]]], cuspides: [[-.1, -.42, .3]],
  },
  canino: {
    contorno: [[-.98, .12], [-.66, .72], [0, 1.02], [.68, .68], [.98, .06], [.62, -.66], [0, -.98], [-.62, -.68]],
    sulcos: [[[-.7, .16], [-.05, .34], [.7, .1]], [[-.02, .34], [.02, -.6]]], cuspides: [[-.02, .36, .26]],
  },
  'pre-molar': {
    contorno: [[-.96, .16], [-.78, .74], [-.05, 1], [.76, .76], [.97, .14], [.78, -.64], [.04, -1], [-.76, -.66]],
    sulcos: [[[-.52, .02], [0, -.08], [.52, .02]], [[-.52, .02], [-.7, .26]], [[-.52, .02], [-.68, -.24]], [[.52, .02], [.7, .26]], [[.52, .02], [.68, -.24]]],
    cuspides: [[0, .5, .34], [0, -.54, .28]],
  },
  'molar-superior': {
    contorno: [[-1, .34], [-.86, .86], [-.42, .98], [-.02, .86], [.42, .98], [.84, .82], [.97, .3], [.94, -.42], [.62, -.92], [.12, -.84], [-.36, -1], [-.82, -.82], [-1, -.3]],
    sulcos: [[[-.62, .12], [-.2, .02], [.06, .1], [.5, .04]], [[.02, .82], [.06, .1]], [[-.2, .02], [-.06, -.44], [.14, -.8]], [[-.62, .12], [-.76, .34]], [[.5, .04], [.7, .24]], [[.5, .04], [.68, -.22]]],
    cuspides: [[-.46, .52, .32], [.44, .5, .29], [-.46, -.48, .36], [.48, -.46, .25]],
  },
  'molar-inferior': {
    contorno: [[-1, .2], [-.88, .78], [-.5, .96], [-.22, .86], [.14, .97], [.46, .86], [.78, .84], [.98, .3], [.94, -.5], [.56, -.96], [.02, -.86], [-.52, -.98], [-.92, -.62]],
    sulcos: [[[-.66, .02], [-.24, -.06], [.16, .04], [.6, -.02]], [[-.22, .82], [-.24, -.06]], [[.46, .82], [.16, .04]], [[0, -.82], [-.04, -.02]], [[-.66, .02], [-.8, .24]], [[-.66, .02], [-.78, -.22]], [[.6, -.02], [.76, -.24]]],
    cuspides: [[-.56, .5, .28], [.1, .54, .26], [.68, .42, .2], [-.5, -.5, .32], [.48, -.5, .3]],
  },
};

const n = (valor: number) => Number(valor.toFixed(2));
/** Uma curva suave por todos os pontos (Catmull-Rom em Bézier). */
function suave(pontos: readonly Ponto[], fechada: boolean): string {
  const total = pontos.length, em = (i: number) => fechada ? pontos[(i + total) % total] : pontos[Math.max(0, Math.min(total - 1, i))];
  let d = `M${n(pontos[0][0])} ${n(pontos[0][1])}`;
  for (let i = 0; i < (fechada ? total : total - 1); i++) {
    const [p0, p1, p2, p3] = [em(i - 1), em(i), em(i + 1), em(i + 2)];
    d += `C${n(p1[0] + (p2[0] - p0[0]) / 6)} ${n(p1[1] + (p2[1] - p0[1]) / 6)} ${n(p2[0] - (p3[0] - p1[0]) / 6)} ${n(p2[1] - (p3[1] - p1[1]) / 6)} ${n(p2[0])} ${n(p2[1])}`;
  }
  return fechada ? `${d}Z` : d;
}

/** Metade da curva, do meio para trás, em passos curtos, com o comprimento acumulado. */
function meiaCurva(arcada: Arcada) {
  const { a, b } = CURVA[arcada], pontos: Array<{ x: number; y: number; s: number }> = [];
  for (let i = 0; i <= 600; i++) {
    const t = (i / 600) * (Math.PI / 2), x = a * Math.sin(t) ** .9, y = -b * Math.cos(t) ** .92, antes = pontos.at(-1);
    pontos.push({ x, y, s: antes ? antes.s + Math.hypot(x - antes.x, y - antes.y) : 0 });
  }
  return pontos;
}

/** Do desenho em milímetros (arco para cima) para a tela. `sinal` é −1 no lado direito da pessoa. */
const naTela = (arcada: Arcada, sinal: number, x: number, y: number): Ponto => [MEIO + sinal * x * ESCALA, BASE[arcada] + (arcada === 'superior' ? 1 : -1) * y * ESCALA];

function desenharArcada(arcada: Arcada): DenteDesenhado[] {
  const curva = meiaCurva(arcada), medidas = MEDIDAS[arcada], cabe = curva.at(-1)!.s / medidas.reduce((soma, [largura]) => soma + largura, 0);
  let andado = 0;
  return medidas.flatMap(([largura, profundidade], i) => {
    const l = largura * cabe, meio = andado + l / 2;
    andado += l;
    const k = curva.findIndex(p => p.s >= meio), p = curva[k], antes = curva[Math.max(0, k - 6)], depois = curva[Math.min(curva.length - 1, k + 6)];
    const tam = Math.hypot(depois.x - antes.x, depois.y - antes.y), tx = (depois.x - antes.x) / tam, ty = (depois.y - antes.y) / tam;
    // Fora da curva: a tangente girada para longe do meio.
    const fx = -ty * -1, fy = -tx, ml = (l / 2) * (i < 5 ? 1.05 : .985), mp = profundidade / 2;
    return ([-1, 1] as const).map(sinal => {
      const { numero, forma } = DENTES.find(d => d.arcada === arcada && d.posicao === i + 1 && d.lado === (sinal < 0 ? 'direito' : 'esquerdo'))!;
      const modelo: Forma = FORMAS[forma === 'molar' ? (`molar-${arcada}` as const) : forma];
      const ponto = ([u, v]: Ponto): Ponto => naTela(arcada, sinal, p.x + tx * u * ml + fx * v * mp, p.y + ty * u * ml + fy * v * mp);
      const [x, y] = ponto([0, 0]), [ex, ey] = ponto([0, 1]), passo = Math.hypot(ex - x, ey - y);
      return {
        numero, x: n(x), y: n(y), fora: [n((ex - x) / passo), n((ey - y) / passo)] as Ponto, meiaLargura: n(ml * ESCALA), meiaProfundidade: n(mp * ESCALA),
        d: suave(modelo.contorno.map(ponto), true), sulcos: modelo.sulcos.map(s => suave(s.map(ponto), false)),
        cuspides: modelo.cuspides.map(([u, v, r]) => { const [cx, cy] = ponto([u, v]); return { x: n(cx), y: n(cy), r: n(r * Math.min(ml, mp) * ESCALA) }; }),
        frente: suave(([[-.7, .56], [-.36, .76], [0, .82], [.36, .76], [.7, .54]] as Ponto[]).map(ponto), false),
      };
    });
  });
}

/** A gengiva: uma faixa atrás dos dentes, de siso a siso. */
function gengiva(arcada: Arcada): string {
  const curva = meiaCurva(arcada).filter((_, i) => i % 30 === 0).map(p => [p.x, p.y] as Ponto);
  return suave([...curva.slice(1).reverse().map(([x, y]) => naTela(arcada, -1, x, y)), ...curva.map(([x, y]) => naTela(arcada, 1, x, y))], false);
}

export const DENTES_DESENHADOS: readonly DenteDesenhado[] = [...desenharArcada('superior'), ...desenharArcada('inferior')];
export const GENGIVAS: Record<Arcada, string> = { superior: gengiva('superior'), inferior: gengiva('inferior') };

/** Por onde passa um aparelho: pela face da frente, por dentro ou pelo meio dos dentes; de canino a canino ou na arcada toda. */
function traco(arcada: Arcada, onde: number, soDaFrente: boolean): string {
  const fila = filaDaArcada(arcada).map(numero => DENTES_DESENHADOS.find(d => d.numero === numero)!);
  return suave(fila.slice(soDaFrente ? 5 : 1, soDaFrente ? 11 : 15).map((d): Ponto => [n(d.x + d.fora[0] * d.meiaProfundidade * onde), n(d.y + d.fora[1] * d.meiaProfundidade * onde)]), false);
}
const nasDuas = (onde: number, soDaFrente = false): Record<Arcada, string> => ({ superior: traco('superior', onde, soDaFrente), inferior: traco('inferior', onde, soDaFrente) });
export const TRACOS = { frente: nasDuas(.62), frenteCurta: nasDuas(.7, true), dentro: nasDuas(-.72, true), meio: nasDuas(0) };

/** O dente mais perto do toque. Longe de todos, nenhum. */
export function denteEm(x: number, y: number): number | null {
  let melhor: number | null = null, menor = 20;
  for (const d of DENTES_DESENHADOS) {
    const dx = x - d.x, dy = y - d.y, v = dx * d.fora[0] + dy * d.fora[1], u = dx * -d.fora[1] + dy * d.fora[0];
    const distancia = Math.hypot(Math.max(0, Math.abs(u) - d.meiaLargura), Math.max(0, Math.abs(v) - d.meiaProfundidade));
    if (distancia < menor) { menor = distancia; melhor = d.numero; }
  }
  return melhor;
}
