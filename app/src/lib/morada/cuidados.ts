/**
 * Os cuidados dos bens (ADR-026): o relógio "da última vez" e o histórico. As conclusões ficam no ciclo "a cada N dias, da última
 * vez" (a única fonte de quando foi feito, mesmo quando a pessoa marca nos Ciclos); o histórico acrescenta quem fez, onde, quanto
 * custou e a nota, quando a pessoa contou. Puro.
 */
import { relogioDaUltimaVez, somarDias, type RelogioDaUltimaVez } from '../temporal/ultima-vez';
import type { Habit } from '@/types';
import { idDoCicloDoCuidado, type Bem, type Cuidado, type QuemFez, type RegistroDaMorada, type RegistroDeCuidado } from './tipos';

export interface LinhaDoHistorico { dia: string; quem: QuemFez; onde?: string; valor?: number; nota?: string; /** A pessoa contou os detalhes. */ detalhado: boolean }

/** Os dias em que o cuidado foi concluído no ciclo dele (`habit.completions`); a "última vez" informada entra no relógio, não aqui. */
export const diasDoCiclo = (habits: readonly Pick<Habit, 'id' | 'completions'>[], cuidadoId: string): string[] =>
  (habits.find(habit => habit.id === idDoCicloDoCuidado(cuidadoId))?.completions ?? []).flatMap(feita => feita.dateKey ? [feita.dateKey] : []);

/** Os dias em que o cuidado foi feito: as conclusões do ciclo e, antes do app, a data que a pessoa informou. */
export const diasDoCuidado = (cuidado: Pick<Cuidado, 'ultimaVez'>, doCiclo: readonly string[]): string[] =>
  [...new Set([...doCiclo, ...(cuidado.ultimaVez ? [cuidado.ultimaVez] : [])])].sort();

/** Quando vence a primeira vez, sem nenhuma conclusão: a última vez informada + N, ou o dia do cadastro. */
export const primeiraDoCuidado = (cuidado: Pick<Cuidado, 'ultimaVez' | 'cadaDias' | 'cadastro'>): string =>
  cuidado.ultimaVez ? somarDias(cuidado.ultimaVez, cuidado.cadaDias) : cuidado.cadastro;

export function relogioDoCuidado(cuidado: Cuidado, doCiclo: readonly string[], hoje: string): RelogioDaUltimaVez {
  return relogioDaUltimaVez(diasDoCuidado(cuidado, doCiclo), cuidado.cadaDias, hoje, primeiraDoCuidado(cuidado));
}

/** O histórico do cuidado, do mais novo para o mais antigo. A conclusão sem detalhes entra como "eu". */
export function historicoDoCuidado(cuidado: Pick<Cuidado, 'id'>, doCiclo: readonly string[], registros: readonly RegistroDaMorada[]): LinhaDoHistorico[] {
  const detalhes = new Map(registros.filter((item): item is RegistroDeCuidado => item.kind === 'historico' && item.paiId === cuidado.id).map(item => [item.dia, item]));
  const linhas: LinhaDoHistorico[] = [...new Set([...doCiclo, ...detalhes.keys()])].map(dia => {
    const detalhe = detalhes.get(dia);
    return detalhe ? { dia, quem: detalhe.quem, onde: detalhe.onde, valor: detalhe.valor, nota: detalhe.nota, detalhado: true } : { dia, quem: 'eu' as const, detalhado: false };
  });
  return linhas.sort((a, b) => a.dia < b.dia ? 1 : -1);
}

export interface CuidadoComRelogio { cuidado: Cuidado; bem: Bem; relogio: RelogioDaUltimaVez }

/** O cuidado que vence primeiro (o mais atrasado, depois o mais perto), entre os não arquivados. */
export function proximoCuidado(lista: readonly CuidadoComRelogio[]): CuidadoComRelogio | null {
  const abertos = lista.filter(item => !item.cuidado.arquivado && !item.bem.arquivado && item.relogio.emDias !== null);
  return abertos.sort((a, b) => (a.relogio.emDias as number) - (b.relogio.emDias as number) || a.cuidado.titulo.localeCompare(b.cuidado.titulo))[0] ?? null;
}
