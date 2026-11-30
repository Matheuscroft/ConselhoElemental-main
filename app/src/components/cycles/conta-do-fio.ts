import type { ElementId } from '@/types';
/** Same rule as `completionDay` in `@/lib/cycles/completion-day` (kept here: this module has no runtime imports).
 * A completion counts for its stored calendar day (`dateKey`); older ones are read by their instant. */
const completionDay = (c: { completionDate: Date | string | number; dateKey?: string | null }): Date => {
  const m = typeof c.dateKey === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(c.dateKey) : null;
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(c.completionDate);
};

/** A ordem dos cordões na tela, a mesma dos seletores de elemento do resto do app. */
export const ORDEM_DOS_CORDOES: readonly ElementId[] = ['fogo', 'terra', 'agua', 'ar'];
export const NOME_DO_CORDAO: Record<ElementId, string> = { fogo: 'Fogo', terra: 'Terra', agua: 'Água', ar: 'Ar' };

export interface CordaoDoElemento<T> {
  element: ElementId;
  itens: T[];
}

/**
 * Agrupa os cartões visíveis em até quatro cordões, um por elemento. Só apresentação: a ordem de cada item
 * dentro do cordão é a que já vinha (nada é reordenado nem gravado) e cordões sem itens não existem.
 */
export function agruparPorElemento<T>(itens: readonly T[], elementoDe: (item: T) => ElementId): CordaoDoElemento<T>[] {
  const mapa = new Map<ElementId, T[]>();
  for (const item of itens) {
    const el = elementoDe(item);
    const lista = mapa.get(el);
    if (lista) lista.push(item); else mapa.set(el, [item]);
  }
  return ORDEM_DOS_CORDOES.filter((el) => mapa.has(el)).map((element) => ({ element, itens: mapa.get(element) ?? [] }));
}

export type PontoDaSemana = 'feito' | 'hoje' | 'falta';

/**
 * Sete pontos: os seis dias antes da data aberta e a própria data (o último). Um dia é "feito" se há conclusão
 * nele; a data aberta sem conclusão é "hoje"; o resto é "falta". Só leitura das conclusões que o ciclo já tem.
 */
export function semanaDoCiclo(completions: readonly { completionDate: Date | string; dateKey?: string | null }[], dataAberta: Date): PontoDaSemana[] {
  const feitos = new Set(completions.map((c) => completionDay(c).toDateString()));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(dataAberta);
    d.setDate(d.getDate() - (6 - i));
    if (feitos.has(d.toDateString())) return 'feito';
    return i === 6 ? 'hoje' : 'falta';
  });
}

/** Texto para leitor de tela do anel de pontos. */
export function textoDaSemana(semana: readonly PontoDaSemana[]): string {
  const feitos = semana.filter((p) => p === 'feito').length;
  return `${feitos} de 7 dias feitos nesta semana`;
}
