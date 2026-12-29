import type { ElementoId } from '@/lib/design/palette';
import type { ZodiacModality } from '@/lib/sanctuary/zodiac';
import type { Circulo, Elipse, Retangulo } from './santuario-enquadramento.ts';

/**
 * The contract between the Sanctuary's constellation (which decides where each
 * orb is and which one has the focus) and the WebGL scene that draws the orbs,
 * the aura and the floor around the avatar. The scene owns pixels only: it
 * never routes, never reads the store, and the links people touch stay in the DOM.
 *
 * Every position here is in CSS pixels of the effects canvas, top-left origin.
 */

export interface OrbeEstado {
  readonly elemento: ElementoId;
  readonly x: number;
  readonly y: number;
  /** Diameter of the orb's body, focus included. */
  readonly diametro: number;
  /** -1 at the back of the orbit (behind the body, hidden by it), +1 at the front. */
  readonly profundidade: number;
  /** 0..1: how much this orb is the one in focus (the one at the front). */
  readonly foco: number;
  /** 0..1: a finger or a pointer on it. */
  readonly toque: number;
  /** 0..1: how much it asks for attention (pending work today). Drives a slow pulse of light. */
  readonly carga: number;
}

/** Where the avatar is drawn, so the scene can find its body: the silhouette and how it maps to the canvas. */
export interface PalcoDosEfeitos {
  /** The images the avatar is made of (back to front) and their size: the silhouette is built from them once. */
  readonly camadas: readonly string[];
  readonly imagem: { readonly w: number; readonly h: number };
  /** Canvas px of the image's (0,0), and canvas px per image px. */
  readonly origem: { readonly x: number; readonly y: number };
  readonly escala: number;
  /** The rectangle where the avatar's element draws (nothing of the body outside it). */
  readonly janela: Retangulo;
  /** Where the bust fades out at the bottom (y, from start to end). */
  readonly fade: readonly [number, number];
  readonly rosto: Elipse;
  /** The pendant: like the face, never covered by the orb in front. */
  readonly pingente: Circulo;
  /** A whole figure with open arms: its axis, the height of the shoulders and half their width. The aura takes its proportions from them. */
  readonly ombros?: { readonly x: number; readonly y: number; readonly meia: number };
  /** The box the aura is fitted to (the avatar's stage). */
  readonly palco: Retangulo;
  /** The ring engraved on the floor. */
  readonly anel: Elipse;
  readonly orbita: { readonly cx: number; readonly cy: number; readonly rx: number; readonly ry: number; readonly inclinacao: number };
  /** Whether the figure breathes and sways (its motion arrives in each frame). */
  readonly vivo: boolean;
}

export interface QuadroDosEfeitos {
  readonly estados: readonly OrbeEstado[];
  /** A monotonic clock, in seconds. */
  readonly segundos: number;
  /** How far the avatar stands from where the canvas is drawn this frame (the two layers move apart with the tilt), and the floor. */
  readonly paralaxeAvatar: { readonly x: number; readonly y: number };
  readonly paralaxeChao: { readonly x: number; readonly y: number };
  /** The living figure's clock and turn, when it lives. */
  readonly vida: { readonly t: number; readonly giroY: number } | null;
}

export interface AuraDosEfeitos {
  readonly cor: string;
  readonly escala: number;
  readonly modalidade: ZodiacModality;
}

export type MotivoDoRecuo = 'lento' | 'falha';

export interface CenaEfeitosOpcoes {
  readonly elementos: readonly ElementoId[];
  /** Someone asked for less motion: a still frame, drawn again only when something changes. */
  readonly reduzido: boolean;
  /** Called once if the device cannot hold the frame rate even at the lowest quality, or the context is lost. */
  readonly aoDegradar?: (motivo: MotivoDoRecuo) => void;
}

export interface CenaEfeitos {
  /** Draws one frame. Cheap: no allocation. */
  atualizar(quadro: QuadroDosEfeitos): void;
  /** Where the avatar, its stage, the ring and the orbit are. Call on resize. */
  definirPalco(palco: PalcoDosEfeitos): void;
  definirAura(aura: AuraDosEfeitos): void;
  /** The body's outline as it is now, for a figure that really turns: same framing as the stage's image. */
  definirContorno(alfa: Uint8Array, w: number, h: number): void;
  /** The mage's progress in the level (0..1), drawn as the bar on the ring's edge. */
  definirXp(fracao: number): void;
  /** The canvas changed size. */
  redimensionar(): void;
  /** The quality step it runs at (3 best, 1 lowest), for measuring. */
  readonly qualidade: () => number;
  /** Frees every GPU resource and stops. Safe to call twice. */
  parar(): void;
}

/** Returns null when WebGL2 is unavailable or the context cannot be created. */
export type CriarCenaEfeitos = (canvas: HTMLCanvasElement, opcoes: CenaEfeitosOpcoes) => CenaEfeitos | null;
