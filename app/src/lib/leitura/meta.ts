/** Meta do livro da vez (ADR-006, fase 1): páginas por dia, escolhidas ou calculadas até uma data. Puro. */
import { dateFromInput, recurrenceMatchesDate, type RecurrenceSchedule } from '../temporal/recurrence';
import type { Livro, MetaDeLeitura } from './livros';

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
