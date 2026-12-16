/** A ligação do Cofre com os Ciclos (ADR-016): que ciclo cada conta ganha e qual vencimento ele paga. Puro. */
import { chaveDe, dataDe, inicioDoMes, periodoDe, segundaDe, somarDias } from './datas';
import type { ItemDoCofre } from './tipos';
import type { RecurrenceConfig } from '@/types';

export const MODULO_DO_COFRE = 'modulo_cofre';
/** Os pontos de um ciclo comum, sem tempo previsto (Matheus, 16/12/2026). */
export const BASE_DA_CONTA = 5;
export const REVISAO = 'revisao';
export const BASE_DA_REVISAO = 5;
export const MINUTOS_DA_REVISAO = 10;
/** Revisão: 70% Terra (Finanças › Orçamento) e 30% Ar (Planejamento & Estratégia), pela divisão de áreas que já existe. */
export const AREAS_DA_REVISAO = {
  areaId: 'area-financas', subareaId: 'sub-financas-orcamento', elementId: 'terra' as const,
  areaSecondaryId1: 'area-planejamento', subareaSecondaryId1: null,
};
export const AREAS_DA_CONTA = { areaId: 'area-financas', subareaId: 'sub-financas-controle-gastos', elementId: 'terra' as const };

/** Só semanal, mensal e anual podem ir para os Ciclos: o ciclo de período não tem trimestre nem semestre. */
export function agendaDaConta(conta: ItemDoCofre): RecurrenceConfig | null {
  const mes = Number(conta.primeira.slice(5, 7)), diaDoMes = Number(conta.primeira.slice(8, 10));
  if (conta.repeticao === 'semanal') return { per: 'week' };
  if (conta.repeticao === 'mensal') return { per: 'month', windowFrom: 1, windowTo: diaDoMes };
  if (conta.repeticao === 'anual') return { per: 'year', windowFrom: mes, windowTo: mes };
  return null;
}

/** O primeiro dia do período do primeiro vencimento: antes dele o ciclo não aparece. */
export function inicioDoCiclo(conta: ItemDoCofre): Date {
  return dataDe(conta.repeticao === 'semanal' ? segundaDe(conta.primeira) : conta.repeticao === 'anual' ? `${conta.primeira.slice(0, 4)}-01-01` : inicioDoMes(conta.primeira));
}

/** O período que o ciclo de um dia paga: o mês, o ano ou, na semanal, o vencimento daquela semana. */
export function periodoDoCiclo(conta: ItemDoCofre, quando: Date): string {
  const dia = chaveDe(quando);
  if (conta.repeticao !== 'semanal') return periodoDe(conta.repeticao, dia);
  return somarDias(segundaDe(dia), (dataDe(conta.primeira).getDay() + 6) % 7);
}
