/** Meta do livro da vez (ADR-006, fase 1): páginas por dia, escolhidas ou calculadas até uma data. Puro. */
import { dateFromInput, recurrenceMatchesDate, type RecurrenceSchedule } from '../temporal/recurrence';
import { completionDay } from '../cycles/completion-day';
import type { HabitCompletion } from '@/types';
import type { FocoDaLeitura, Livro, MetaDeLeitura } from './livros';

/** As sessões da leitura atual deste livro, da mais antiga para a mais nova. */
const daLeitura = (completions: readonly HabitCompletion[], livro: Pick<Livro, 'id' | 'volta'>) =>
  completions.filter(item => item.leitura?.bookId === livro.id && (item.leitura.volta ?? 0) === (livro.volta ?? 0))
    .sort((a, b) => completionDay(a).getTime() - completionDay(b).getTime());

export interface SessaoDeRitmo { dia: Date; paginas: number; /** `null` sem cronômetro: o tempo previsto não é medida. */ segundos: number | null; foco?: FocoDaLeitura }

/**
 * Quantas páginas cada sessão andou. Só entra a sessão cuja conta fecha: ela e a anterior têm a página.
 * Uma sessão sem página quebra a conta até a próxima.
 */
export function sessoesDoRitmo(completions: readonly HabitCompletion[], livro: Pick<Livro, 'id' | 'volta' | 'paginaInicial'>): SessaoDeRitmo[] {
  let anterior: number | null = livro.paginaInicial;
  const sessoes: SessaoDeRitmo[] = [];
  for (const item of daLeitura(completions, livro)) {
    const pagina: number | undefined = item.leitura?.pagina;
    if (pagina !== undefined && anterior !== null && pagina > anterior) {
      sessoes.push({ dia: completionDay(item), paginas: pagina - anterior, segundos: item.timedSeconds || null, foco: item.leitura?.foco });
    }
    anterior = pagina ?? null;
  }
  return sessoes;
}

/** Páginas por minuto deste livro, só das sessões cronometradas; `null` sem nenhuma. */
export function ritmoDoLivro(completions: readonly HabitCompletion[], livro: Pick<Livro, 'id' | 'volta' | 'paginaInicial'>): number | null {
  let paginas = 0, segundos = 0;
  for (const sessao of sessoesDoRitmo(completions, livro)) if (sessao.segundos) { paginas += sessao.paginas; segundos += sessao.segundos; }
  return segundos ? paginas * 60 / segundos : null;
}

/**
 * Em que dia o livro acaba lendo, nos dias da agenda, o mesmo tanto por sessão que até aqui. Precisa de
 * duas sessões, a última com página; `null` sem isso ou com o livro no fim.
 */
export function previsaoDeTermino(completions: readonly HabitCompletion[], livro: Pick<Livro, 'id' | 'volta' | 'paginas' | 'paginaInicial' | 'paginaAtual'>, agenda: RecurrenceSchedule, hoje: Date): Date | null {
  const feitas = daLeitura(completions, livro);
  const sessoes = feitas.reduce((total, item, i) => item.leitura?.pagina !== undefined ? i + 1 : total, 0);
  const lidas = livro.paginaAtual - livro.paginaInicial, faltam = livro.paginas - livro.paginaAtual;
  if (sessoes < 2 || lidas <= 0 || faltam <= 0) return null;
  let restam = Math.ceil(faltam * sessoes / lidas);
  const dia = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate(), 12);
  if (feitas.some(item => completionDay(item).toDateString() === hoje.toDateString())) dia.setDate(dia.getDate() + 1);
  for (let i = 0; i < 3660; i++, dia.setDate(dia.getDate() + 1)) if (recurrenceMatchesDate(agenda, dia) && --restam === 0) return new Date(dia);
  return null;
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
