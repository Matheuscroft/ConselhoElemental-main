/**
 * Os cinco aspectos maiores e suas tolerâncias (ADR-013): 8° com Sol ou Lua, 6° entre os demais, 4° no sextil.
 */
import type { AstroId, Posicao } from './astros';
import { diferenca } from './zodiaco';

export type TipoDeAspecto = 'conjuncao' | 'sextil' | 'quadratura' | 'trigono' | 'oposicao';
export const ASPECTOS: Record<TipoDeAspecto, { nome: string; angulo: number }> = {
  conjuncao: { nome: 'Conjunção', angulo: 0 },
  sextil: { nome: 'Sextil', angulo: 60 },
  quadratura: { nome: 'Quadratura', angulo: 90 },
  trigono: { nome: 'Trígono', angulo: 120 },
  oposicao: { nome: 'Oposição', angulo: 180 },
};
const TIPOS = Object.keys(ASPECTOS) as TipoDeAspecto[];

export const toleranciaDe = (tipo: TipoDeAspecto, a: AstroId, b: AstroId): number => {
  if (tipo === 'sextil') return 4;
  return [a, b].some(id => id === 'sol' || id === 'lua') ? 8 : 6;
};

export interface Aspecto {
  a: AstroId;
  b: AstroId;
  tipo: TipoDeAspecto;
  /** Quanto falta ou passou do ângulo exato, em graus. */
  orbe: number;
}

export function aspectoEntre(a: Pick<Posicao, 'id' | 'longitude'>, b: Pick<Posicao, 'id' | 'longitude'>): Aspecto | null {
  const separacao = Math.abs(diferenca(a.longitude, b.longitude));
  for (const tipo of TIPOS) {
    const orbe = Math.abs(separacao - ASPECTOS[tipo].angulo);
    if (orbe <= toleranciaDe(tipo, a.id, b.id)) return { a: a.id, b: b.id, tipo, orbe };
  }
  return null;
}

/** Todos os pares, do mais exato para o mais folgado. */
export function aspectosDe(posicoes: readonly Pick<Posicao, 'id' | 'longitude'>[]): Aspecto[] {
  const lista: Aspecto[] = [];
  posicoes.forEach((a, i) => posicoes.slice(i + 1).forEach(b => {
    const aspecto = aspectoEntre(a, b);
    if (aspecto) lista.push(aspecto);
  }));
  return lista.sort((x, y) => x.orbe - y.orbe);
}
