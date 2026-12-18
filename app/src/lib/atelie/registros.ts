/**
 * Do registro do dia à conclusão do ciclo de uma arte (ADR-022). Cada dia tem no máximo uma conclusão por arte,
 * calculada só a partir das sessões: assim dois aparelhos chegam ao mesmo resultado. Puro.
 */
import type { XpShare } from '../cycles/area-split';
import { repartirPorMinutos, somaDasParcelas } from '../liceu/pontos';
import { dividirSessao, juntarParcelas } from './pontos';
import type { RegistroDeSessao, RegistroDoAtelie, TipoDeSessao } from './tipos';

export interface ParteDaConclusao { registroId: string; tipo: TipoDeSessao; obraId?: string; topicoId?: string; minutos: number; pontos: number }
export interface ConclusaoDoAtelie { arteId: string; partes: ParteDaConclusao[] }
export interface DiaDoAtelie { minutos: number; pontos: number; parcelas: XpShare[]; conclusao: ConclusaoDoAtelie }

export const sessoesDoDia = (registros: readonly RegistroDoAtelie[], arteId: string, dia: string) =>
  registros.filter((item): item is RegistroDeSessao => item.kind === 'sessao' && item.paiId === arteId && item.dia === dia && item.minutos > 0)
    .sort((a, b) => a.id < b.id ? -1 : 1);

/**
 * O dia de uma arte: a régua dos Ciclos vale uma vez sobre a soma dos minutos (`pontosDoDia`) e o total se reparte pelos
 * minutos de cada sessão. `null` sem minutos registrados.
 */
export function diaDeArte(registros: readonly RegistroDoAtelie[], arteId: string, dia: string, pontosDoDia: (minutos: number) => number): DiaDoAtelie | null {
  const sessoes = sessoesDoDia(registros, arteId, dia);
  if (!sessoes.length) return null;
  const minutos = sessoes.reduce((soma, item) => soma + item.minutos, 0);
  const pontos = repartirPorMinutos(pontosDoDia(minutos), sessoes.map(item => item.minutos));
  const parcelas = juntarParcelas(sessoes.flatMap((item, i) => dividirSessao(pontos[i], item)));
  if (!parcelas.length) return null;
  return {
    minutos, pontos: somaDasParcelas(parcelas), parcelas,
    conclusao: { arteId, partes: sessoes.map((item, i) => ({ registroId: item.id, tipo: item.tipo, ...(item.obraId ? { obraId: item.obraId } : {}), ...(item.topicoId ? { topicoId: item.topicoId } : {}), minutos: item.minutos, pontos: pontos[i] })) },
  };
}
