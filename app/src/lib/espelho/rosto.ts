/** Os retratos do espelho: onde ficam os olhos, o nariz, a boca e o queixo em cada imagem de 864 × 1152, e como cada assunto se enquadra. Puro. */
import type { Forma } from '@/lib/personagem/personagem';

/** Um olho: o meio, meia largura, quanto a pálpebra sobe e quanto o canto direito cai. */
interface Olho { x: number; y: number; meio: number; alto: number; cai: number }
export interface MedidasDoRosto { meio: number; olhos: readonly [Olho, Olho]; nariz: number; boca: number; queixo: number; /** Meia largura da face. */ face: number; cabeca: { x: number; y: number; rx: number; ry: number } }
export const RETRATOS: Record<Forma, MedidasDoRosto> = {
  masculino: { meio: 431, olhos: [{ x: 347, y: 458, meio: 39, alto: 18, cai: 3 }, { x: 517, y: 459, meio: 39, alto: 19, cai: -3 }], nariz: 566, boca: 652, queixo: 770, face: 196, cabeca: { x: 434, y: 395, rx: 305, ry: 335 } },
  feminino: { meio: 431, olhos: [{ x: 354, y: 449, meio: 36, alto: 17, cai: 4 }, { x: 511, y: 449, meio: 36, alto: 17, cai: -4 }], nariz: 545, boca: 618, queixo: 718, face: 182, cabeca: { x: 432, y: 430, rx: 300, ry: 330 } },
};
/** O mesmo, na foto de perto da pessoa criada em 3D: os olhos caem nos mesmos lugares, o resto é do rosto dela. */
export const RETRATOS_3D: Record<Forma, MedidasDoRosto> = {
  masculino: { ...RETRATOS.masculino, meio: 432, nariz: 572, boca: 646, queixo: 752, face: 188, cabeca: { x: 432, y: 405, rx: 298, ry: 308 } },
  feminino: { ...RETRATOS.feminino, meio: 432, nariz: 541, boca: 612, queixo: 704, face: 176, cabeca: { x: 432, y: 440, rx: 290, ry: 294 } },
};
export const enderecoDoRosto = (qual: Forma | 'barba') => `/espelho/rosto-${qual}.webp`;
/** O pedaço do retrato (do meio dele, 3 × 4) que preenche a moldura para o assunto se encaixar no oval. */
export function enquadrar(medidas: MedidasDoRosto, assunto: string): { x: number; y: number; /** Meia altura vista. */ meia: number } {
  const { cabeca, olhos, queixo, boca, meio } = medidas, yo = (olhos[0].y + olhos[1].y) / 2, ate = (alto: number, baixo: number, { cy, ry }: { cy: number; ry: number }) => { const escala = (baixo - alto) / (2 * ry); return { x: (meio - 432) / 288, y: (576 - ((alto + baixo) / 2 + (200 - cy) * escala)) / 288, meia: 200 * escala / 288 }; };
  const topo = cabeca.y - cabeca.ry * .93;
  if (assunto === 'cabelo') return ate(topo, queixo, { cy: 170, ry: 140 });
  if (assunto === 'barba') return ate(yo - 30, queixo + 14, { cy: 225, ry: 115 });
  if (assunto === 'pele') return ate(yo - 175, boca + 84, { cy: 200, ry: 115 });
  return ate(topo + 105, queixo + 12, { cy: 190, ry: 130 });
}
