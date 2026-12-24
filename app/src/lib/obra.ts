/**
 * Ajustar uma Grande Obra depois de criada (24/12/2026): nome, para que serve, prazo e recompensa. O elemento, a área e o bônus ficam
 * de fora: deles sai o ponto de quem conclui. Puro.
 */
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import type { QuestTrail } from '@/lib/quest-trails';
import type { Project } from '@/types';

export interface AjusteDaObra { titulo: string; descricao: string; /** AAAA-MM-DD, ou vazio. */ prazo: string; recompensa: string }
export const OBRA_TITULO_MAX = 120, OBRA_TEXTO_MAX = 1000, OBRA_RECOMPENSA_MAX = 200;

/** O prazo como dia do calendário da pessoa. */
export function diaDoPrazo(prazo: Date | string | null | undefined): string {
  if (!prazo) return '';
  const data = new Date(prazo);
  return Number.isNaN(data.getTime()) ? '' : dailyDateKey(data);
}
export function conferirObra({ titulo, descricao, prazo, recompensa }: AjusteDaObra): Pick<Project, 'title' | 'description' | 'dueDate' | 'reward'> {
  const title = titulo.replace(/\s+/g, ' ').trim().slice(0, OBRA_TITULO_MAX);
  if (!title) throw new Error('Dê um nome à obra.');
  if (prazo && !/^\d{4}-\d{2}-\d{2}$/.test(prazo)) throw new Error('Escolha um dia para o prazo.');
  // Meio-dia: o dia não muda se o fuso do aparelho mudar.
  const [ano, mes, dia] = prazo.split('-').map(Number);
  return { title, description: descricao.trim().slice(0, OBRA_TEXTO_MAX), dueDate: prazo ? new Date(ano, mes - 1, dia, 12) : null, reward: recompensa.trim().slice(0, OBRA_RECOMPENSA_MAX) || undefined };
}
/** A concluída não se arquiva: ela já tem o lugar dela, e o bônus depende do estado. */
export const podeArquivar = (trilha: Pick<QuestTrail, 'archived' | 'completed'>) => !trilha.archived && !trilha.completed;
/** Só a que não tem etapa nem bônus se apaga: assim nenhum encargo fica sem a obra dele. */
export const podeApagar = (obra: Pick<Project, 'quests' | 'completionBonus' | 'resonanceClaimedAt'>, trilha: Pick<QuestTrail, 'steps' | 'completed'>) =>
  !trilha.completed && !trilha.steps.length && !obra.quests.length && !obra.completionBonus && !obra.resonanceClaimedAt;
