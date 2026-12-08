/** Meta do livro da vez (ADR-006, fase 1): páginas por dia, escolhidas ou calculadas até uma data. Puro. */
import { dateFromInput, recurrenceMatchesDate, type RecurrenceSchedule } from '../temporal/recurrence';
import { completionDay } from '../cycles/completion-day';
import type { HabitCompletion } from '@/types';
import type { Livro, MetaDeLeitura } from './livros';

/**
 * Páginas por minuto deste livro, só das sessões cronometradas que têm a página: o tempo previsto não é
 * medida. Uma sessão sem página quebra a conta até a próxima. `null` sem nenhuma.
 */
export function ritmoDoLivro(completions: readonly HabitCompletion[], livro: Pick<Livro, 'id' | 'volta' | 'paginaInicial'>): number | null {
  const sessoes = completions.filter(item => item.leitura?.bookId === livro.id && (item.leitura.volta ?? 0) === (livro.volta ?? 0))
    .sort((a, b) => completionDay(a).getTime() - completionDay(b).getTime());
  let anterior: number | null = livro.paginaInicial, paginas = 0, segundos = 0;
  for (const item of sessoes) {
    const pagina: number | undefined = item.leitura?.pagina;
    if (pagina !== undefined && anterior !== null && item.timedSeconds && pagina > anterior) {
      paginas += pagina - anterior;
      segundos += item.timedSeconds;
    }
    anterior = pagina ?? null;
  }
  return segundos ? paginas * 60 / segundos : null;
}

/** Quanto levam essas páginas no ritmo, dentro do que o plano aceita (1 a 600 min). */
export const minutosNoRitmo = (paginas: number, ritmo: number) => Math.min(600, Math.max(1, Math.round(paginas / ritmo)));

/** Quantos dias de leitura a agenda tem de hoje até a data, as duas incluídas (no máximo 10 anos). */
export function diasDeLeitura(agenda: RecurrenceSchedule, hoje: Date, ate: Date): number {
  const dia = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate(), 12);
  let total = 0;
  for (let i = 0; i < 3660 && dia <= ate; i++, dia.setDate(dia.getDate() + 1)) if (recurrenceMatchesDate(agenda, dia)) total++;
  return total;
}

/** `null` quando não há dia de leitura até a data (ou ela já passou). */
export function paginasPorDia(livro: Pick<Livro, 'paginas' | 'paginaAtual'>, meta: MetaDeLeitura, agenda: RecurrenceSchedule, hoje: Date): number | null {
  if ('porDia' in meta) return meta.porDia;
  let ate: Date | null = null;
  try { ate = dateFromInput(meta.ate); } catch { return null; }
  const dias = ate ? diasDeLeitura(agenda, hoje, ate) : 0;
  return dias ? Math.ceil(Math.max(0, livro.paginas - livro.paginaAtual) / dias) : null;
}
