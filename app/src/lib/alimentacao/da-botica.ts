/**
 * Botica → Caldeirão (ADR-011): um suplemento pode dizer o que uma dose significa na mesa. Nada é lançado sozinho:
 * ao marcar a dose o app pergunta. O alvo é um alimento ou receita da despensa, ou uma refeição salva. Puro.
 */
import type { Alimento } from './alimentos';
import { porQuantidade } from './alimentos';
import { DIAS_PARA_TRAS, LIMITES_DO_LANCAMENTO, type RefeicaoSalva } from './dia';
import { chaveDoDia, diasAntes } from '@/lib/repouso/noites';

export interface LigacaoComAMesa {
  tipo: 'alimento' | 'salva';
  id: string;
  /** Só para alimento ou receita: quanto vai de cada vez, em g ou ml. */
  gramas?: number;
  refeicaoId: string;
}

export function validarLigacao(ligacao: LigacaoComAMesa): LigacaoComAMesa {
  const { tipo, id, refeicaoId, gramas } = ligacao;
  if ((tipo !== 'alimento' && tipo !== 'salva') || !id) throw new Error('Escolha o que lançar no Caldeirão.');
  if (!refeicaoId) throw new Error('Escolha a refeição.');
  if (tipo === 'salva') return { tipo, id, refeicaoId };
  if (!Number.isFinite(gramas) || gramas! <= 0 || gramas! > LIMITES_DO_LANCAMENTO.gramas) throw new Error('Informe quanto vai de cada vez, em g ou ml.');
  return { tipo, id, refeicaoId, gramas };
}

/** O que seria lançado, ou `null` quando o alimento foi arquivado ou a refeição salva apagada. */
export function previaDaMesa(ligacao: LigacaoComAMesa, despensa: readonly Alimento[], salvas: readonly RefeicaoSalva[]): { nome: string; kcal: number } | null {
  if (ligacao.tipo === 'salva') {
    const salva = salvas.find(item => item.id === ligacao.id);
    return salva ? { nome: salva.nome, kcal: Math.round(salva.itens.reduce((soma, item) => soma + item.kcal, 0)) } : null;
  }
  const alimento = despensa.find(item => item.id === ligacao.id && !item.arquivado);
  return alimento ? { nome: alimento.nome, kcal: Math.round(porQuantidade(alimento, ligacao.gramas ?? 0).kcal) } : null;
}

/** A marca que o lançamento guarda, para desmarcar a dose apagar o que ela lançou. */
export const chaveDaDose = (itemId: string, doseId: string, dia: string) => `botica:${itemId}:${doseId}:${dia}`;
export const chaveDoUso = (usoId: string) => `botica:uso:${usoId}`;

/** O Caldeirão só aceita lançamentos de hoje e dos últimos dias. */
export const diaAceitaLancamento = (dia: string, agora = new Date()) => dia <= chaveDoDia(agora) && dia >= chaveDoDia(diasAntes(agora, DIAS_PARA_TRAS));
