/** Geometry shared by the stage, the ruler and the carousel thumbnails. */
import type { Liquido } from '@/lib/hidratacao/bebidas';
import { alturaDoNivel, type Forma } from '@/lib/hidratacao/brim';
import { alturaNaCena, alturaNaTela, cenaDe, criarVidro } from './vidro-gl';

/** Water surface, in scene units, for a fraction of the vessel's volume. */
export const superficieDe = (forma: Forma, fracao: number) => alturaNaCena(cenaDe(forma), alturaDoNivel(forma.perfil, fracao));

/** Where that surface falls on screen (0 = top of the stage, 1 = bottom). */
export const telaDe = (forma: Forma, fracao: number, aspecto: number) => alturaNaTela(superficieDe(forma, fracao), aspecto);

/** The fraction of the volume whose surface is closest to a point on screen. */
export function fracaoNaTela(forma: Forma, y: number, aspecto: number): number {
  let baixo = 0;
  let cima = 1;
  for (let i = 0; i < 18; i++) {
    const meio = (baixo + cima) / 2;
    if (telaDe(forma, meio, aspecto) > y) baixo = meio;
    else cima = meio;
  }
  if (y >= telaDe(forma, 0, aspecto)) return 0;
  return y <= telaDe(forma, 1, aspecto) ? 1 : (baixo + cima) / 2;
}

const prontas = new Map<string, string>();

/** One small render of each drink, for the carousel; null when the device has no WebGL. */
export function miniaturas(itens: { chave: string; forma: Forma; liquido: Liquido }[]): Record<string, string> | null {
  const faltam = itens.filter(({ chave }) => !prontas.has(chave));
  if (faltam.length) {
    const tela = document.createElement('canvas');
    tela.width = 132;
    tela.height = 156;
    const vidro = criarVidro(tela);
    if (!vidro) return null;
    for (const { chave, forma, liquido } of faltam) {
      vidro.desenhar(cenaDe(forma), { nivel: superficieDe(forma, .74), onda: 0, jato: 0, tempo: 0, cheio: .74, liquido, gelo: false });
      prontas.set(chave, tela.toDataURL());
    }
    vidro.soltar();
  }
  return Object.fromEntries(itens.map(({ chave }) => [chave, prontas.get(chave)!]));
}
