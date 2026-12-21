/**
 * Os documentos do veículo (ADR-026, fase 3b): IPVA, licenciamento, seguro, financiamento. Cada um é um encargo com data; aqui só
 * se lê o estado dele. Puro.
 */
import { diaPorExtenso, diasEntre, somarDias } from '../temporal/ultima-vez';
import type { Documento, ItemDaMorada } from './tipos';

export interface TarefaLida { id: string; isCompleted?: boolean; dueDate?: string | null; completedAt?: Date | string | null }
export type EstadoDoDocumento = 'aberto' | 'pago' | 'sem-encargo';
export interface SituacaoDoDocumento {
  documento: Documento;
  estado: EstadoDoDocumento;
  vence: string | null;
  /** Dias até vencer; negativo se passou; `null` fora do estado aberto. */
  emDias: number | null;
  texto: string;
  /** Sugestão para renovar: um ano depois do vencimento. */
  proximoVencimento: string | null;
}

export const documentosDoBem = (itens: readonly ItemDaMorada[], bemId: string): Documento[] =>
  itens.filter((item): item is Documento => item.kind === 'documento' && item.paiId === bemId && !item.arquivado);

export function situacaoDoDocumento(documento: Documento, tarefas: readonly TarefaLida[], hoje: string): SituacaoDoDocumento {
  const tarefa = tarefas.find(item => item.id === documento.tarefaId);
  if (!tarefa) return { documento, estado: 'sem-encargo', vence: null, emDias: null, texto: 'O encargo foi apagado: renove para criar outro', proximoVencimento: null };
  const vence = tarefa.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(tarefa.dueDate) ? tarefa.dueDate : null;
  const proximoVencimento = vence ? somarDias(vence, 365) : null;
  if (tarefa.isCompleted) return { documento, estado: 'pago', vence, emDias: null, texto: vence ? `Pago · venceu em ${diaPorExtenso(vence, hoje)}` : 'Pago', proximoVencimento };
  if (!vence) return { documento, estado: 'aberto', vence: null, emDias: null, texto: 'Sem data', proximoVencimento: null };
  const emDias = diasEntre(hoje, vence);
  const quando = emDias === 0 ? 'hoje' : emDias > 0 ? `em ${emDias} ${emDias === 1 ? 'dia' : 'dias'}` : `há ${-emDias} ${-emDias === 1 ? 'dia' : 'dias'}`;
  return { documento, estado: 'aberto', vence, emDias, texto: `Vence ${diaPorExtenso(vence, hoje)} (${quando})`, proximoVencimento };
}
