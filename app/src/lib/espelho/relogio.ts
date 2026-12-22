/**
 * O relógio das manutenções (ADR-024): "último corte há 24 dias · próximo por volta do dia 26". É o relógio compartilhado com a
 * Morada (`lib/temporal/ultima-vez.ts`); aqui só se escolhe de onde vêm os dias. As conclusões ficam no ciclo "a cada N dias, da
 * última vez" (a única fonte de quando foi feito, mesmo quando a pessoa marca nos Ciclos). Puro.
 */
import type { Habit } from '@/types';
import { relogioDaUltimaVez, somarDias, type RelogioDaUltimaVez } from '../temporal/ultima-vez';
import { idDoCicloDaManutencao, MAX_DIAS, MIN_DIAS, type Manutencao } from './tipos';

/** Os dias em que a manutenção foi concluída no ciclo dela. */
export const diasDoCiclo = (habits: readonly Pick<Habit, 'id' | 'completions'>[], manutencaoId: string): string[] =>
  (habits.find(habit => habit.id === idDoCicloDaManutencao(manutencaoId))?.completions ?? []).flatMap(feita => feita.dateKey ? [feita.dateKey] : []);

/** Os dias em que foi feita: as conclusões do ciclo e, antes do app, a data que a pessoa informou. */
export const diasDaManutencao = (manutencao: Pick<Manutencao, 'ultimaVez'>, doCiclo: readonly string[]): string[] =>
  [...new Set([...doCiclo, ...(manutencao.ultimaVez ? [manutencao.ultimaVez] : [])])].sort();

/** Quando vence a primeira vez, sem nenhuma conclusão: a última vez informada + N, ou o dia do cadastro. */
export const primeiraDaManutencao = (manutencao: Pick<Manutencao, 'ultimaVez' | 'cadaDias' | 'cadastro'>): string =>
  manutencao.ultimaVez ? somarDias(manutencao.ultimaVez, manutencao.cadaDias) : manutencao.cadastro;

export const relogioDaManutencao = (manutencao: Manutencao, doCiclo: readonly string[], hoje: string): RelogioDaUltimaVez =>
  relogioDaUltimaVez(diasDaManutencao(manutencao, doCiclo), manutencao.cadaDias, hoje, primeiraDaManutencao(manutencao));

/**
 * A oferta de ajustar o N: só com a média real (três registros ou mais) diferente do N atual. Nunca ajusta sozinha; devolve o
 * valor que a pessoa pode aceitar, dentro dos limites do motor dos Ciclos.
 */
export function ofertaDeAjuste(manutencao: Pick<Manutencao, 'cadaDias'>, relogio: Pick<RelogioDaUltimaVez, 'mediaReal'>): number | null {
  if (relogio.mediaReal === null) return null;
  const sugerido = Math.min(MAX_DIAS, Math.max(MIN_DIAS, relogio.mediaReal));
  return sugerido === manutencao.cadaDias ? null : sugerido;
}

export interface ManutencaoComRelogio { manutencao: Manutencao; relogio: RelogioDaUltimaVez }
/** A que vence primeiro (a mais atrasada, depois a mais perto), entre as não arquivadas. */
export function proximaManutencao(lista: readonly ManutencaoComRelogio[]): ManutencaoComRelogio | null {
  const abertas = lista.filter(item => !item.manutencao.arquivado && item.relogio.emDias !== null);
  return [...abertas].sort((a, b) => (a.relogio.emDias as number) - (b.relogio.emDias as number) || a.manutencao.titulo.localeCompare(b.manutencao.titulo))[0] ?? null;
}
