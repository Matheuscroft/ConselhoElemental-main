/**
 * Where the Sanctuary's orbs and names stand, measured on the avatar rather
 * than in loose pixels. Pure (no DOM, no three): the page measures the boxes,
 * this decides the orbit, and the tests walk every phase of it.
 *
 * The unit is H, the visible height of the avatar: from the tip of the hat
 * (worn or not, so the orbs keep their size either way) down to the middle of
 * the fade where the bust ends.
 * The orb in focus never covers the face, the hat or the pendant; the ones that
 * pass behind the body are smaller and the body hides them.
 */
import { angulo, focoDaProfundidade, limitar } from './constelacao-fisica.ts';
import type { OrbeEstado } from './orbes-tipos.ts';

export interface Retangulo { readonly x: number; readonly y: number; readonly w: number; readonly h: number }
export interface Circulo { readonly x: number; readonly y: number; readonly r: number }
export interface Elipse { readonly x: number; readonly y: number; readonly rx: number; readonly ry: number }

/** Landmarks of a figure, in pixels of its image. */
export interface Marcos {
  /** Top of the unit H: where the tip of the hat is, worn or not (the figure is the same size either way). */
  readonly topo: number;
  /** The vertical axis of the figure. */
  readonly centroX: number;
  readonly rosto: Elipse;
  readonly chapeu: Retangulo | null;
  readonly pingente: Circulo;
}

export interface FonteDoAvatar {
  readonly imagem: { readonly w: number; readonly h: number };
  /** The part of the image the element shows (the bust's viewBox, or the whole image). */
  readonly janela: Retangulo;
  readonly marcos: Marcos;
}

/** The element that draws the avatar, in pixels of the orbit box (top-left origin), after its CSS scale. */
export interface CaixaDoAvatar extends Retangulo {
  /** Drawn size over layout size (the bust is scaled up in CSS). */
  readonly escalaCss: number;
  /** Where the fade at the bottom of the bust starts and ends, as fractions of the element's height. */
  readonly fade: readonly [number, number];
}

/** All the proportions, as fractions of H. Tuned by eye; the tests hold the rules, not these numbers. */
export const PROPORCAO = {
  /** Diameter of an orb at the side of the orbit (depth 0): as large as the orbs were before, the effect spreads beyond it. */
  ladoDiametro: 0.29,
  /** How much the diameter grows from the side to the front (and shrinks to the back). */
  profundidadeDiametro: 0.05,
  /** The orb in focus wakes up: this much larger. */
  focoGanho: 0.1,
  /** Free space under the pendant before the front orb begins. */
  folgaPingente: 0.03,
  /** Half the height of the orbit ellipse: open, so front and back stay apart. */
  raioVertical: 0.26,
  /** Half its width, when the screen allows. */
  raioHorizontal: 0.4,
  /** How far an orb at the side may reach past the orbit box, into the page margin (px). */
  sangria: 14,
  /** The orbit leans like a ring around the body: the right side rises, the back passes behind the shoulders (radians). */
  inclinacao: -0.28,
} as const;

/** Landmarks of the created mage: every render is 864×1152 with the figure in the same place (measured on the Fire images). */
export function marcosDoMago(forma: 'masculino' | 'feminino', chapeu: boolean): Marcos {
  const masculino = forma === 'masculino';
  const olhosY = masculino ? 195 : 212.5;
  return {
    // The hat's tip even without the hat: choosing it must not shrink the orbs.
    topo: masculino ? 41 : 63,
    centroX: 432,
    rosto: { x: 432, y: olhosY + 18, rx: 62, ry: 92 },
    chapeu: chapeu ? { x: 300, y: masculino ? 36 : 58, w: 262, h: (masculino ? 215 : 222) - (masculino ? 36 : 58) } : null,
    pingente: masculino ? { x: 431, y: 357, r: 26 } : { x: 433, y: 341, r: 24 },
  };
}

/** The bust's window on the 864×1152 render (same numbers as the Mago component). */
export const JANELA_DO_BUSTO: Retangulo = { x: 257, y: 40, w: 350, h: 467 };

/** The elemental body (913×1723), shown whole when no mage was created: measured on its alpha and its chest crystal. */
export const FONTE_DO_CORPO_ELEMENTAL: FonteDoAvatar = {
  imagem: { w: 913, h: 1723 },
  janela: { x: 0, y: 0, w: 913, h: 1723 },
  marcos: {
    topo: 14,
    centroX: 456,
    rosto: { x: 456, y: 137, rx: 70, ry: 100 },
    chapeu: null,
    pingente: { x: 456, y: 380, r: 30 },
  },
};

export interface Enquadramento {
  /** Size of the orbit box. */
  readonly largura: number;
  readonly altura: number;
  /** The visible height of the avatar, in px: the unit of everything below. */
  readonly H: number;
  /** Image pixel → orbit pixel: origin and scale. */
  readonly origem: { readonly x: number; readonly y: number };
  readonly escala: number;
  /** What the orb in focus must never cover, in orbit px. */
  readonly rosto: Elipse;
  readonly chapeu: Retangulo | null;
  readonly pingente: Circulo;
  /** The visible window of the avatar (where its element draws), in orbit px. */
  readonly avatar: Retangulo;
  /** Where the bust's fade starts and ends, in orbit px (y). */
  readonly fade: readonly [number, number];
  readonly orbita: { readonly cx: number; readonly cy: number; readonly rx: number; readonly ry: number; readonly inclinacao: number };
}

/** Image pixel → orbit pixel for a figure fitted like an SVG viewBox (xMidYMid meet) into its element. */
export function mapeamento(fonte: FonteDoAvatar, caixa: CaixaDoAvatar) {
  const w0 = caixa.w / caixa.escalaCss;
  const h0 = caixa.h / caixa.escalaCss;
  const s0 = Math.min(w0 / fonte.janela.w, h0 / fonte.janela.h);
  const esquerda = fonte.janela.x + fonte.janela.w / 2 - w0 / (2 * s0);
  const topo = fonte.janela.y + fonte.janela.h / 2 - h0 / (2 * s0);
  const escala = s0 * caixa.escalaCss;
  return { escala, origem: { x: caixa.x - esquerda * escala, y: caixa.y - topo * escala } };
}

export function enquadrar(fonte: FonteDoAvatar, caixa: CaixaDoAvatar, largura: number, altura: number): Enquadramento {
  const { escala, origem } = mapeamento(fonte, caixa);
  const px = (x: number) => origem.x + x * escala;
  const py = (y: number) => origem.y + y * escala;
  const m = fonte.marcos;
  const fade: [number, number] = [caixa.y + caixa.h * caixa.fade[0], caixa.y + caixa.h * caixa.fade[1]];
  const topo = Math.max(caixa.y, py(m.topo));
  const H = Math.max(1, (fade[0] + fade[1]) / 2 - topo);
  const P = PROPORCAO;

  const pingente = { x: px(m.pingente.x), y: py(m.pingente.y), r: m.pingente.r * escala };
  const rosto = { x: px(m.rosto.x), y: py(m.rosto.y), rx: m.rosto.rx * escala, ry: m.rosto.ry * escala };
  const chapeu = m.chapeu ? { x: px(m.chapeu.x), y: py(m.chapeu.y), w: m.chapeu.w * escala, h: m.chapeu.h * escala } : null;

  // The front of the orbit: the orb in focus hangs just under the pendant, over the torso.
  const raioFoco = (H * (P.ladoDiametro + P.profundidadeDiametro) * (1 + P.focoGanho)) / 2;
  const frenteY = pingente.y + pingente.r + H * P.folgaPingente + raioFoco;
  const ry = H * P.raioVertical;
  const raioLado = (H * P.ladoDiametro) / 2;
  const rx = Math.max(raioLado * 2, Math.min(H * P.raioHorizontal, largura / 2 + P.sangria - raioLado));
  // With the lean, the front point moves up by rx·sin(lean)·cos(90°) = 0 and down by ry·cos(lean): keep it under the pendant.
  const cy = frenteY - ry * Math.cos(P.inclinacao);
  const cx = px(m.centroX);

  return {
    largura, altura, H, origem, escala, rosto, chapeu, pingente,
    avatar: { x: caixa.x, y: caixa.y, w: caixa.w, h: caixa.h },
    fade,
    orbita: { cx, cy, rx, ry, inclinacao: P.inclinacao },
  };
}

export interface LugarNaOrbita {
  /** Centre of the orb, in orbit px. */
  readonly x: number;
  readonly y: number;
  readonly diametro: number;
  /** -1 at the back (behind the body), +1 at the front. */
  readonly profundidade: number;
}

/** The orb `indice` at phase `fase`, before the focus grows it. */
export function lugarNaOrbita(indice: number, fase: number, enq: Enquadramento): LugarNaOrbita {
  const a = angulo(indice, fase);
  const profundidade = Math.sin(a);
  const { cx, cy, rx, ry, inclinacao } = enq.orbita;
  const ex = Math.cos(a) * rx;
  const ey = profundidade * ry;
  const c = Math.cos(inclinacao);
  const s = Math.sin(inclinacao);
  return {
    x: cx + ex * c - ey * s,
    y: cy + ex * s + ey * c,
    diametro: enq.H * (PROPORCAO.ladoDiametro + PROPORCAO.profundidadeDiametro * profundidade),
    profundidade,
  };
}

/** Diameter once the focus is counted (0..1). */
export const diametroComFoco = (diametro: number, foco: number) => diametro * (1 + PROPORCAO.focoGanho * Math.min(1, Math.max(0, foco)));

/** The frame the scene draws, in orbit pixels. `tocado` is the index of an orb under a finger or a pointer, or -1. */
export function estadosDasOrbes<T extends OrbeEstado['elemento']>(
  elementos: readonly T[],
  fase: number,
  enq: Enquadramento,
  cargas: readonly number[],
  tocado = -1,
): (OrbeEstado & { elemento: T })[] {
  return elementos.map((elemento, indice) => {
    const lugar = lugarNaOrbita(indice, fase, enq);
    const foco = focoDaProfundidade(lugar.profundidade);
    return {
      elemento,
      x: lugar.x,
      y: lugar.y,
      diametro: diametroComFoco(lugar.diametro, foco),
      profundidade: lugar.profundidade,
      foco,
      toque: indice === tocado ? 1 : 0,
      carga: limitar(cargas[indice] ?? 0),
    };
  });
}

/** Opacity of the orb's name and its 2D art: quieter behind, full in front. */
export const opacidadeDaProfundidade = (profundidade: number) => 0.55 + (limitar(profundidade, -1, 1) + 1) * 0.225;

// ——— Collisions ———

export function circuloCruzaRetangulo(c: Circulo, r: Retangulo): boolean {
  const qx = Math.max(r.x, Math.min(c.x, r.x + r.w));
  const qy = Math.max(r.y, Math.min(c.y, r.y + r.h));
  return (c.x - qx) ** 2 + (c.y - qy) ** 2 < c.r * c.r;
}

/** Whether a circle touches an ellipse (sampled on the circle's edge: exact enough at these sizes). */
export function circuloCruzaElipse(c: Circulo, e: Elipse): boolean {
  for (let i = 0; i < 32; i += 1) {
    const t = (i / 32) * Math.PI * 2;
    const x = (c.x + Math.cos(t) * c.r - e.x) / e.rx;
    const y = (c.y + Math.sin(t) * c.r - e.y) / e.ry;
    if (x * x + y * y < 1) return true;
  }
  const x = (c.x - e.x) / e.rx;
  const y = (c.y - e.y) / e.ry;
  return x * x + y * y < 1;
}

export const circulosSeCruzam = (a: Circulo, b: Circulo) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < (a.r + b.r) ** 2;

export const retangulosSeCruzam = (a: Retangulo, b: Retangulo) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Whether an orb drawn in front of the body covers the face, the hat or the pendant. */
export function cobreOProtegido(orbe: Circulo, enq: Enquadramento): boolean {
  return circuloCruzaElipse(orbe, enq.rosto)
    || (enq.chapeu !== null && circuloCruzaRetangulo(orbe, enq.chapeu))
    || circulosSeCruzam(orbe, enq.pingente);
}

// ——— Names ———

export interface OrbeParaRotulo {
  readonly indice: number;
  readonly x: number;
  readonly y: number;
  readonly raio: number;
  readonly profundidade: number;
}

export interface RotuloPosto {
  readonly indice: number;
  /** Centre x and top y of the name, in orbit px; null when it is hidden (behind the body). */
  readonly caixa: Retangulo | null;
}

/** Names of orbs at least this far forward are shown; the ones behind the body stay quiet. */
export const PROFUNDIDADE_DO_ROTULO = -0.05;
const VAO = 6;

function sobreposicao(a: Retangulo, b: Retangulo): number {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}

/**
 * Places the names: under each orb by default, above it or beside it when
 * that collides with a name already placed (nearer orbs first), with an
 * obstacle (the hint, the face) or with an orb in front. Always inside `limites`.
 */
export function posicionarRotulos(
  orbes: readonly OrbeParaRotulo[],
  tamanhos: readonly { readonly w: number; readonly h: number }[],
  obstaculos: readonly Retangulo[],
  limites: Retangulo,
): RotuloPosto[] {
  const ordem = orbes.map((_, i) => i).sort((a, b) => orbes[b].profundidade - orbes[a].profundidade);
  const postos: Retangulo[] = [];
  const saida: RotuloPosto[] = orbes.map((o) => ({ indice: o.indice, caixa: null }));
  const naFrente = orbes.filter((o) => o.profundidade >= 0).map((o) => ({ x: o.x - o.raio, y: o.y - o.raio, w: o.raio * 2, h: o.raio * 2, indice: o.indice }));
  const dentro = (r: Retangulo): Retangulo => ({
    ...r,
    x: Math.min(Math.max(r.x, limites.x), limites.x + limites.w - r.w),
    y: Math.min(Math.max(r.y, limites.y), limites.y + limites.h - r.h),
  });
  for (const i of ordem) {
    const o = orbes[i];
    if (o.profundidade < PROFUNDIDADE_DO_ROTULO) continue;
    const { w, h } = tamanhos[i] ?? { w: 0, h: 0 };
    const lado = o.x < limites.x + limites.w / 2 ? -1 : 1;
    const candidatos = [
      { x: o.x - w / 2, y: o.y + o.raio + VAO, w, h },
      { x: o.x - w / 2, y: o.y - o.raio - VAO - h, w, h },
      { x: o.x + lado * (o.raio + VAO) - (lado < 0 ? w : 0), y: o.y - h / 2, w, h },
      { x: o.x - lado * (o.raio + VAO) - (lado > 0 ? w : 0), y: o.y - h / 2, w, h },
    ].map(dentro);
    let melhor = candidatos[0];
    let menor = Infinity;
    for (const c of candidatos) {
      let custo = 0;
      for (const p of postos) custo += sobreposicao(c, p);
      for (const ob of obstaculos) custo += sobreposicao(c, ob);
      for (const f of naFrente) if (f.indice !== o.indice) custo += sobreposicao(c, f) * 0.5;
      if (custo < menor - 1e-6) { menor = custo; melhor = c; }
      if (custo === 0) break;
    }
    postos.push(melhor);
    saida[i] = { indice: o.indice, caixa: melhor };
  }
  return saida;
}
