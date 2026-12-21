/**
 * Os cuidados dos bens (ADR-026): o relógio "da última vez" e o histórico. As conclusões ficam no ciclo "a cada N dias, da última
 * vez" (a única fonte de quando foi feito, mesmo quando a pessoa marca nos Ciclos); o histórico acrescenta quem fez, onde, quanto
 * custou e a nota, quando a pessoa contou. Puro.
 */
import { relogioDaUltimaVez, somarDias, type RelogioDaUltimaVez } from '../temporal/ultima-vez';
import type { Habit } from '@/types';
import { bikesDe, pedaladasDaBike, type Pedalada, type PedaladaDaBike } from './pedaladas';
import { vencimentoPorUso, type VencimentoPorUso } from './uso';
import { idDoCicloDoCuidado, type Bem, type Cuidado, type QuemFez, type RegistroDaMorada, type RegistroDeCuidado } from './tipos';

export interface LinhaDoHistorico { dia: string; quem: QuemFez; onde?: string; valor?: number; nota?: string; /** A pessoa contou os detalhes. */ detalhado: boolean; /** O registro do detalhe e, se o valor foi ao Cofre, o lançamento. */ registroId?: string; noCofre?: string }

/** Os dias em que o cuidado foi concluído no ciclo dele (`habit.completions`); a "última vez" informada entra no relógio, não aqui. */
export const diasDoCiclo = (habits: readonly Pick<Habit, 'id' | 'completions'>[], cuidadoId: string): string[] =>
  (habits.find(habit => habit.id === idDoCicloDoCuidado(cuidadoId))?.completions ?? []).flatMap(feita => feita.dateKey ? [feita.dateKey] : []);

/** Os dias em que o cuidado foi feito: as conclusões do ciclo e, antes do app, a data que a pessoa informou. */
export const diasDoCuidado = (cuidado: Pick<Cuidado, 'ultimaVez'>, doCiclo: readonly string[]): string[] =>
  [...new Set([...doCiclo, ...(cuidado.ultimaVez ? [cuidado.ultimaVez] : [])])].sort();

/** Quando vence a primeira vez, sem nenhuma conclusão: a última vez informada + N, ou o dia do cadastro. */
export const primeiraDoCuidado = (cuidado: Pick<Cuidado, 'ultimaVez' | 'cadaDias' | 'cadastro'>): string =>
  cuidado.ultimaVez ? somarDias(cuidado.ultimaVez, cuidado.cadaDias) : cuidado.cadastro;

/** O relógio do cuidado: o do tempo e, se o cuidado tem prazo por uso, o do uso; vale o que vier primeiro. */
export interface RelogioDoCuidado extends RelogioDaUltimaVez {
  uso: VencimentoPorUso | null;
  /** O que está mandando agora: o prazo do tempo ou o do uso. */
  vencePor: 'tempo' | 'uso';
  /** Identifica a ocorrência (a data que vence, ou a leitura em que vence): para o id do recado. */
  chave: string | null;
}
export interface ContextoDeUso { bem: Pick<Bem, 'id' | 'unidade'>; registros: readonly RegistroDaMorada[]; /** Os km da bike vindos do Treinos. */ pedaladas?: readonly PedaladaDaBike[] }

/** O contexto de uso de um bem: as leituras e, na bike, os km do Treinos que valem para ela. */
export function contextoDeUso(bem: Bem, itens: readonly { kind: string }[], registros: readonly RegistroDaMorada[], pedaladas: readonly Pedalada[] = []): ContextoDeUso {
  return { bem, registros, pedaladas: bem.tipo === 'bike' ? pedaladasDaBike(pedaladas, registros, bikesDe(itens), bem) : [] };
}

/**
 * Sem o `contexto` (ou sem prazo por uso) é o relógio de sempre. Com ele, o uso entra: vence o que vier primeiro, e o texto traz
 * as duas frases ("Último há 84 dias · próximo por volta do dia 26 · Faltam 1.200 km").
 */
export function relogioDoCuidado(cuidado: Cuidado, doCiclo: readonly string[], hoje: string, contexto?: ContextoDeUso): RelogioDoCuidado {
  const base = relogioDaUltimaVez(diasDoCuidado(cuidado, doCiclo), cuidado.cadaDias, hoje, primeiraDoCuidado(cuidado));
  const uso = cuidado.cadaUso && contexto ? vencimentoPorUso(cuidado, contexto.bem, contexto.registros, hoje, contexto.pedaladas) : null;
  if (!uso || uso.estado === 'sem-leitura') return { ...base, uso, vencePor: 'tempo', chave: base.proximo, texto: uso?.texto ? `${base.texto} · ${uso.texto}` : base.texto };
  const usoManda = (uso.emDias !== null && (base.emDias === null || uso.emDias < base.emDias)) || (uso.estado === 'perto' && uso.emDias === null && (base.emDias === null || base.emDias > 7));
  const texto = `${base.texto} · ${uso.texto}`;
  if (!usoManda) return { ...base, uso, vencePor: 'tempo', chave: base.proximo, texto };
  const emDias = uso.emDias, estado = uso.estado === 'atrasado' ? 'atrasado' as const : emDias === 0 ? 'hoje' as const : 'em-dia' as const;
  return { ...base, estado, emDias, atraso: emDias !== null && emDias < 0 ? -emDias : 0, uso, vencePor: 'uso', chave: `uso:${uso.limite}`, texto };
}

/** O histórico do cuidado, do mais novo para o mais antigo. A conclusão sem detalhes entra como "eu". */
export function historicoDoCuidado(cuidado: Pick<Cuidado, 'id'>, doCiclo: readonly string[], registros: readonly RegistroDaMorada[]): LinhaDoHistorico[] {
  const detalhes = new Map(registros.filter((item): item is RegistroDeCuidado => item.kind === 'historico' && item.paiId === cuidado.id).map(item => [item.dia, item]));
  const linhas: LinhaDoHistorico[] = [...new Set([...doCiclo, ...detalhes.keys()])].map(dia => {
    const detalhe = detalhes.get(dia);
    return detalhe ? { dia, quem: detalhe.quem, onde: detalhe.onde, valor: detalhe.valor, nota: detalhe.nota, detalhado: true, registroId: detalhe.id, noCofre: detalhe.noCofre } : { dia, quem: 'eu' as const, detalhado: false };
  });
  return linhas.sort((a, b) => a.dia < b.dia ? 1 : -1);
}

export interface CuidadoComRelogio { cuidado: Cuidado; bem: Bem; relogio: RelogioDaUltimaVez | RelogioDoCuidado }

/** O cuidado que vence primeiro (o mais atrasado, depois o mais perto), entre os não arquivados. */
export function proximoCuidado(lista: readonly CuidadoComRelogio[]): CuidadoComRelogio | null {
  const abertos = lista.filter(item => !item.cuidado.arquivado && !item.bem.arquivado && item.relogio.emDias !== null);
  return abertos.sort((a, b) => (a.relogio.emDias as number) - (b.relogio.emDias as number) || a.cuidado.titulo.localeCompare(b.cuidado.titulo))[0] ?? null;
}
