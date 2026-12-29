import type { Escolhas, Forma, Linhagem } from './personagem';
import type { Retrato } from './retrato';

/** Where each living figure blinks, turns its neck and glows, in pixels of the 864×1152 image. */
export interface Pontos {
  olhos: readonly [readonly [number, number], readonly [number, number]];
  /** Pivot of the head, and the line under which nothing of the head moves. */
  pescoco: number;
  /** Light points: x, y, size. */
  brilhos: readonly (readonly [number, number, number])[];
  /** The flame on the hat (x0, y0, x1, y1), when the hat is on. */
  chama: readonly [number, number, number, number] | null;
  /** Colour of the light points (hex). */
  cor: string;
}

const mulher = (y: number): Pontos['olhos'] => [[412, y], [450.5, y]];
type Figura = Omit<Pontos, 'chama' | 'cor'> & { chama?: Pontos['chama'] };

/** One entry per figure in the relaxed standing pose; hat and no hat share it (the images line up). */
const FIGURAS: Partial<Record<`${Linhagem}-${Forma}`, Figura>> = {
  'fogo-masculino': { olhos: [[411.5, 195], [450.7, 195]], pescoco: 280, brilhos: [[431, 357, 40], [539, 618, 80]], chama: [468, 70, 540, 180] },
  'fogo-feminino': { olhos: [[412, 212.5], [452.7, 212.5]], pescoco: 300, brilhos: [[433, 341, 36], [470, 585, 54]], chama: [462, 85, 522, 155] },
  'agua-masculino': { olhos: [[411.5, 220], [452, 220]], pescoco: 305, brilhos: [[431, 447, 46]] },
  'ar-masculino': { olhos: [[413.8, 211.6], [450.5, 211.6]], pescoco: 297, brilhos: [[431, 375, 30], [431, 535, 32], [535, 622, 56]] },
  'terra-masculino': { olhos: [[412, 199], [450.5, 199]], pescoco: 280, brilhos: [[431, 388, 36]] },
  'agua-feminino': { olhos: mulher(213), pescoco: 300, brilhos: [[432.5, 347, 32], [467, 595, 48]] },
  'terra-feminino': { olhos: mulher(213), pescoco: 300, brilhos: [[433, 345, 32]] },
  'tempo-masculino': { olhos: [[414, 190], [454, 190]], pescoco: 272, brilhos: [[431, 382, 36], [432, 531, 44]] },
  'tempo-feminino': { olhos: [[413, 211], [452.5, 211]], pescoco: 300, brilhos: [[431, 495, 30], [420, 722, 44]] },
  'ar-feminino': { olhos: mulher(212.7), pescoco: 300, brilhos: [[433.5, 345, 32], [483, 531, 46]] },
};

const CORES: Record<Linhagem, string> = { fogo: '#ffb45a', agua: '#6cc8ff', terra: '#a6e27c', ar: '#cfe4ff', tempo: '#b9a4ff' };

/** The photo of a 3D character: the eyes were measured when it was taken; the light points belong to the drawn outfits only. */
export const vidaDaFoto = ({ olhos }: Pick<Retrato, 'olhos'>, { elemento }: Pick<Escolhas, 'elemento'>): Pontos =>
  ({ olhos, pescoco: (olhos[0][1] + olhos[1][1]) / 2 + 84, brilhos: [], chama: null, cor: CORES[elemento] });

export function vidaDoMago({ forma, elemento, chapeu }: Escolhas): Pontos | null {
  const figura = FIGURAS[`${elemento}-${forma}`];
  return figura ? { ...figura, chama: chapeu ? figura.chama ?? null : null, cor: CORES[elemento] } : null;
}
