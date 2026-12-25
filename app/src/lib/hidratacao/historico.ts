/**
 * Histórico da Hidratação: a faixa dos últimos 7 ou 30 dias e até onde se pode lançar a água esquecida.
 * Puro. Lê os mesmos registros do ciclo do módulo; não guarda nada novo nem cria regra de pontos: um dia
 * passado que alcança a meta conclui o ciclo daquele dia, como já acontece em Ciclos.
 */
import type { HabitDailyEntry } from '@/types';
import { dailyDateKey, dailyQuantity } from '@/lib/cycles/daily-tracking';
import { UNIDADE_AGUA, metaDoDia } from './meta';

/** Lança-se a água de hoje e a dos 7 dias anteriores; antes disso, só se lê. */
export const DIAS_PARA_LANCAR = 7;
export const FAIXAS = [7, 30] as const;
export type Faixa = (typeof FAIXAS)[number];

/** Meio-dia, para o dia não mudar com o fuso nem com o horário de verão. */
export const dataDoDia = (dia: string) => { const [a, m, d] = dia.split('-').map(Number); return new Date(a, m - 1, d, 12); };
export const diasAntes = (dia: string, quantos: number) => { const data = dataDoDia(dia); data.setDate(data.getDate() - quantos); return dailyDateKey(data); };

export interface DiaDeAgua { dia: string; total: number; /** A que valeu no dia; sem registro com meta, a atual. */ meta: number; registros: HabitDailyEntry[]; bateu: boolean }

/** Os últimos `quantos` dias, do mais antigo até hoje. */
export function diasDoHistorico(registros: readonly HabitDailyEntry[], hoje: string, quantos: number, metaAtual: number): DiaDeAgua[] {
  return Array.from({ length: quantos }, (_, i) => {
    const dia = diasAntes(hoje, quantos - 1 - i);
    const { items, total } = dailyQuantity(registros, dataDoDia(dia), UNIDADE_AGUA);
    const meta = metaDoDia(items, dia) ?? metaAtual;
    return { dia, total, meta, registros: items, bateu: meta > 0 && total >= meta };
  });
}

/** Dias com registro, dias com a meta batida e a média dos dias com registro (dia em branco não é dia sem água). */
export function resumoDoHistorico(dias: readonly DiaDeAgua[]): { comRegistro: number; batidos: number; media: number } {
  const anotados = dias.filter(item => item.registros.length > 0);
  return {
    comRegistro: anotados.length,
    batidos: dias.filter(item => item.bateu).length,
    media: anotados.length ? Math.round(anotados.reduce((soma, item) => soma + item.total, 0) / anotados.length) : 0,
  };
}

/** Hoje sempre; um dia passado, até 7 dias atrás e desde que o ciclo da Hidratação já existia. */
export function podeLancar(dia: string, hoje: string, inicio?: Date | string | null): boolean {
  if (dia === hoje) return true;
  if (dia > hoje || dia < diasAntes(hoje, DIAS_PARA_LANCAR) || !inicio) return false;
  return dia >= dailyDateKey(new Date(inicio));
}

/** O registro foi feito num dia diferente do que ele conta: a hora dele não diz quando a pessoa bebeu. */
export const lancadoDepois = (registro: Pick<HabitDailyEntry, 'dateKey' | 'recordedAt'>) => {
  const feito = new Date(registro.recordedAt);
  return !Number.isNaN(feito.getTime()) && dailyDateKey(feito) !== registro.dateKey;
};
