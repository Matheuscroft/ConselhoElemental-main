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

/** Os astros e, à parte, os dois pontos que também fazem aspectos. */
export type CorpoComAspecto = AstroId | 'quiron' | 'lilith';

export interface Aspecto<Corpo extends CorpoComAspecto = AstroId> {
  a: Corpo;
  b: Corpo;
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

/** Mais justa que entre os astros: Quíron e Lilith só contam quando o ângulo é bem próximo. */
/** As duas listas numa só, para mostrar. */
export const juntarAspectos = <T extends Aspecto<CorpoComAspecto>>(a: readonly T[], b: readonly T[]): T[] => [...a, ...b].sort((x, y) => x.orbe - y.orbe);

export const toleranciaDoPonto = (tipo: TipoDeAspecto): number => tipo === 'sextil' ? 3 : 5;

type Corpo = { id: CorpoComAspecto; longitude: number };

export function aspectoComPonto(a: Corpo, b: Corpo): Aspecto<CorpoComAspecto> | null {
  const separacao = Math.abs(diferenca(a.longitude, b.longitude));
  for (const tipo of TIPOS) {
    const orbe = Math.abs(separacao - ASPECTOS[tipo].angulo);
    if (orbe <= toleranciaDoPonto(tipo)) return { a: a.id, b: b.id, tipo, orbe };
  }
  return null;
}

/** Os aspectos de Quíron e de Lilith com os astros e entre si, do mais exato para o mais folgado. */
export function aspectosDosPontos(astros: readonly Corpo[], pontos: readonly { id: string; longitude: number }[]): Aspecto<CorpoComAspecto>[] {
  const extras = pontos.filter(ponto => ponto.id === 'quiron' || ponto.id === 'lilith') as Corpo[];
  const lista: Aspecto<CorpoComAspecto>[] = [];
  extras.forEach((ponto, i) => [...astros, ...extras.slice(i + 1)].forEach(outro => {
    const aspecto = aspectoComPonto(outro, ponto);
    if (aspecto) lista.push(aspecto);
  }));
  return lista.sort((x, y) => x.orbe - y.orbe);
}
