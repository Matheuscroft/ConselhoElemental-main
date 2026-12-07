/**
 * O que o cartão de treinos do Santuário mostra. Puro e só de leitura: o dia vem de `getHabitsForDate`
 * (a mesma regra de Ciclos, rotações incluídas), a sessão e o histórico vêm do módulo de treinos.
 */
import { completionDay } from '@/lib/cycles/completion-day';
import { addDays, startOfWeek, type WeekStartsOn } from '@/lib/temporal/date';
import type { Habit } from '@/types';
import type { NativeWorkoutSession } from '@/types/workout';

export type SituacaoTreino = 'andamento' | 'pendente' | 'feito' | 'livre';

export interface TreinoDoDia {
  situacao: SituacaoTreino;
  habit?: Habit;
  templateId?: string;
  /** Quantos outros treinos de hoje ainda faltam, além deste. */
  outros: number;
}

/** Uma sessão aberta vem primeiro; depois o que falta hoje; depois o que já foi feito. */
export function treinoDoDia(doDia: readonly Habit[], ativa: NativeWorkoutSession | null, hoje: Date): TreinoDoDia {
  const treinos = doDia.filter(habit => habit.sourceModule === 'modulo_treino');
  const faltam = treinos.filter(habit => !habit.completions.some(item => completionDay(item).toDateString() === hoje.toDateString()));
  if (ativa) return { situacao: 'andamento', habit: treinos.find(habit => habit.id === ativa.coreHabitId), templateId: ativa.templateId, outros: faltam.filter(habit => habit.id !== ativa.coreHabitId).length };
  if (faltam.length) return { situacao: 'pendente', habit: faltam[0], templateId: faltam[0].sourceRefId, outros: faltam.length - 1 };
  if (treinos.length) return { situacao: 'feito', habit: treinos[0], templateId: treinos[0].sourceRefId, outros: 0 };
  return { situacao: 'livre', outros: 0 };
}

const diaDaSessao = (sessao: NativeWorkoutSession) => new Date(sessao.completedAt ?? sessao.startedAt);

/** Os sete dias da semana de `hoje`, marcando em quais houve treino registrado. */
export function semanaTreinada(historico: readonly NativeWorkoutSession[], hoje: Date, inicio: WeekStartsOn): { dia: Date; treinou: boolean; hoje: boolean }[] {
  const treinados = new Set(historico.map(sessao => diaDaSessao(sessao).toDateString()));
  const primeiro = startOfWeek(hoje, inicio);
  return Array.from({ length: 7 }, (_, i) => {
    const dia = addDays(primeiro, i);
    return { dia, treinou: treinados.has(dia.toDateString()), hoje: dia.toDateString() === hoje.toDateString() };
  });
}

/** O treino registrado mais recente, com quando foi em palavras. */
export function ultimoTreino(historico: readonly NativeWorkoutSession[], hoje: Date): { nome: string; quando: string } | null {
  const ultimo = historico.reduce<NativeWorkoutSession | null>((atual, sessao) => !atual || diaDaSessao(sessao) > diaDaSessao(atual) ? sessao : atual, null);
  if (!ultimo) return null;
  const meiaNoite = (data: Date) => new Date(data.getFullYear(), data.getMonth(), data.getDate()).getTime();
  const dias = Math.max(0, Math.round((meiaNoite(hoje) - meiaNoite(diaDaSessao(ultimo))) / 86_400_000));
  return { nome: ultimo.nameSnapshot, quando: dias === 0 ? 'hoje' : dias === 1 ? 'ontem' : `há ${dias} dias` };
}
