/**
 * Elementos e modalidades do mapa (ADR-013): os astros e os pontos, cada um com um peso. Os pesos foram pedidos por
 * Matheus para a divisão ficar próxima da que ele conhece de outros mapas. Leitura do mapa, sem ligação com os
 * pontos do app.
 */
import type { AstroId } from './astros';
import type { Angulos } from './casas';
import type { PontoExtraId } from './pontos';
import { elementoDoSigno, indiceDoSigno, modalidadeDoSigno, type ElementoDoSigno, type Modalidade } from './zodiaco';

export type CorpoDoEquilibrio = AstroId | PontoExtraId | 'ascendente' | 'meioDoCeu' | 'vertex';

export const PESO_NO_MAPA: Record<CorpoDoEquilibrio, number> = {
  sol: 7, lua: 7,
  ascendente: 5, meioDoCeu: 5, nodoNorte: 5, nodoSul: 5,
  mercurio: 4, venus: 4, marte: 4, jupiter: 4, saturno: 4, urano: 4, netuno: 4, plutao: 4,
  fortuna: 3, vertex: 3,
  quiron: 1, lilith: 1,
};

/** Sem a hora não há ângulos, e a Parte da Fortuna já não vem nos pontos. */
export function equilibrioDe(corpos: readonly { id: AstroId | PontoExtraId; longitude: number }[], angulos: Angulos | null) {
  const elementos: Record<ElementoDoSigno, number> = { fogo: 0, terra: 0, ar: 0, agua: 0 };
  const modalidades: Record<Modalidade, number> = { cardinal: 0, fixo: 0, mutavel: 0 };
  const todos: { id: CorpoDoEquilibrio; longitude: number }[] = [...corpos, ...(angulos
    ? (['ascendente', 'meioDoCeu', 'vertex'] as const).map(id => ({ id, longitude: angulos[id] }))
    : [])];
  for (const { id, longitude } of todos) {
    const signo = indiceDoSigno(longitude);
    elementos[elementoDoSigno(signo)] += PESO_NO_MAPA[id];
    modalidades[modalidadeDoSigno(signo)] += PESO_NO_MAPA[id];
  }
  return { elementos, modalidades };
}
