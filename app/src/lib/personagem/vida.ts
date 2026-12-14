import type { Escolhas } from './personagem';

/**
 * Where each living figure blinks, turns its neck and glows, in pixels of the 864×1152 image. Only the Fire figures have
 * the standing pose these points were measured on; the other elements stay still until their images are redone.
 */
export interface Pontos {
  olhos: readonly [readonly [number, number], readonly [number, number]];
  /** Pivot of the head, and the line under which nothing of the head moves. */
  pescoco: number;
  /** Light points: x, y, size. */
  brilhos: readonly (readonly [number, number, number])[];
  /** The flame on the hat (x0, y0, x1, y1), when the hat is on. */
  chama: readonly [number, number, number, number] | null;
}

export function vidaDoMago({ forma, elemento, chapeu }: Escolhas): Pontos | null {
  if (elemento !== 'fogo') return null;
  return forma === 'masculino'
    ? { olhos: [[411.5, 195], [450.7, 195]], pescoco: 280, brilhos: [[431, 357, 40], [539, 618, 80]], chama: chapeu ? [468, 70, 540, 180] : null }
    : { olhos: [[412, 212.5], [452.7, 212.5]], pescoco: 300, brilhos: [[433, 341, 36], [470, 585, 54]], chama: chapeu ? [462, 85, 522, 155] : null };
}
