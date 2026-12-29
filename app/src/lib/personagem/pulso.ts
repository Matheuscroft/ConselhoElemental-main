/**
 * The living figure's motion, readable from outside its WebGL scene. The
 * Sanctuary's effects (aura, rim light, orbs that pass behind the body) are
 * drawn in another context: they read this to breathe with the figure and to
 * follow its sway, instead of guessing.
 *
 * The curves here mirror the vertex shader in `cena-do-mago.ts`; a test keeps
 * the two in step.
 */
export interface PulsoDoMago {
  /** The figure's own clock, in seconds (it stops while the scene is paused). */
  t: number;
  /** Turn of the whole figure toward the finger, in radians (around the vertical axis). */
  giroY: number;
  /** The live 3D figure's outline as it is now (alpha, in the pixels of its framing): one object per angle, kept. */
  contorno?: { alfa: Uint8Array; w: number; h: number };
  /** Turns the live 3D figure along with a gesture made around it, in radians; it comes back by itself. */
  empurra?: (rad: number) => void;
}

const pulsos = new WeakMap<Element, PulsoDoMago>();

export function registrarPulso(alvo: Element, pulso: PulsoDoMago) {
  pulsos.set(alvo, pulso);
}

export function esquecerPulso(alvo: Element) {
  pulsos.delete(alvo);
}

/** The motion of the figure mounted on `alvo`, or null when it is a still image. */
export function pulsoDe(alvo: Element | null | undefined): PulsoDoMago | null {
  return alvo ? pulsos.get(alvo) ?? null : null;
}

/** The breath, -1..1: chest out at +1. */
export const folego = (t: number) => Math.sin(t * 1.45 + 0.35 * Math.sin(t * 0.31));

/** How far the upper body rises with the breath, in pixels of the 864×1152 image (0..4.5). */
export const subidaDoPeito = (t: number) => ((folego(t) + 0.18 * Math.sin(t * 2.9)) * 0.5 + 0.5) * 4.5;

/** The slow shift of weight, in image pixels at the top of the figure (it fades to 0 at the feet). */
export const balanco = (t: number) => (Math.sin(t * 0.37) + 0.35 * Math.sin(t * 0.83)) * 4.5;
