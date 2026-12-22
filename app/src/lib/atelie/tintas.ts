/** As cores do relógio de tinta do Ateliê. Só desenho: nada aqui paga nem muda a sessão. */
import type { ElementId } from '@/types';
import { totalDosBlocos, type Bloco } from './ferramentas';

/** Uma camada de tinta no vidro: a cor e até que fração do tempo ela vai. */
export interface Tinta { cor: string; ate: number }

export const TINTA_DO_ELEMENTO: Record<ElementId, string> = { fogo: '#e4512a', agua: '#2a8fd8', ar: '#9b6ff0', terra: '#3fa860' };
/** Um pigmento por bloco ou por pose, na ordem; vizinhos nunca se parecem. */
export const PIGMENTOS = ['#d8432b', '#e0992a', '#2f9e6a', '#2f74d0', '#8d5be0', '#cf3f7c', '#1fa7a6', '#c8662c', '#5560d8', '#8aa63a'] as const;
export const pigmento = (indice: number): string => PIGMENTOS[((indice % PIGMENTOS.length) + PIGMENTOS.length) % PIGMENTOS.length];

/** Cada bloco vira uma camada, com a altura do tempo dele. */
export function camadasDosBlocos(blocos: readonly Bloco[]): Tinta[] {
  const total = totalDosBlocos(blocos);
  if (!(total > 0)) return [{ cor: pigmento(0), ate: 1 }];
  let soma = 0;
  return blocos.slice(0, PIGMENTOS.length).map((bloco, i, lista) => { soma += bloco.minutos; return { cor: pigmento(i), ate: i === lista.length - 1 ? 1 : soma / total }; });
}
