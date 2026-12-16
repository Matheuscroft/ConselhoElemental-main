/**
 * Reserva de emergência e metas de economia (ADR-016, fase 2). O guardado não é um número gravado: é o que já havia
 * mais o que foi guardado, menos o que foi retirado. Assim dois aparelhos não se sobrescrevem. Puro.
 */
import { dataDe } from './datas';
import type { ItemDoCofre, Lancamento, Repeticao } from './tipos';

export const guardadoDe = (meta: ItemDoCofre, lancamentos: readonly Lancamento[]) => lancamentos
  .filter(item => item.itemId === meta.id && !item.naoAconteceu && item.kind !== 'balance')
  .reduce((total, item) => total + (item.kind === 'out' ? item.valor : -item.valor), meta.inicial ?? 0);

export interface SituacaoDaMeta {
  guardado: number;
  falta: number;
  /** De 0 a 1. */
  fracao: number;
  /** Com prazo: quanto guardar por mês para chegar lá, contando o mês de hoje. */
  porMes: number | null;
  prazoPassou: boolean;
}

export function situacaoDaMeta(meta: ItemDoCofre, lancamentos: readonly Lancamento[], hoje: string): SituacaoDaMeta {
  const guardado = guardadoDe(meta, lancamentos), falta = Math.max(0, meta.valor - guardado);
  let porMes: number | null = null;
  const prazoPassou = !!meta.prazo && meta.prazo < hoje && falta > 0;
  if (meta.prazo && falta > 0 && !prazoPassou) {
    const de = dataDe(hoje), ate = dataDe(meta.prazo);
    porMes = Math.ceil(falta / Math.max(1, (ate.getFullYear() - de.getFullYear()) * 12 + ate.getMonth() - de.getMonth() + 1));
  }
  return { guardado, falta, fracao: Math.max(0, Math.min(1, guardado / meta.valor)), porMes, prazoPassou };
}

const POR_ANO: Record<Repeticao, number> = { semanal: 52, mensal: 12, trimestral: 4, semestral: 2, anual: 1 };
/** Contas, assinaturas e parcelas num mês médio. O que está numa fatura já está nela. */
export function gastoFixoPorMes(itens: readonly ItemDoCofre[]): number {
  const ano = itens.filter(item => !item.cobradaEm && !item.estado && (item.kind === 'bill' || item.kind === 'subscription' || item.kind === 'debt'))
    .reduce((soma, item) => soma + item.valor * POR_ANO[item.repeticao], 0);
  return Math.round(ano / 12);
}
