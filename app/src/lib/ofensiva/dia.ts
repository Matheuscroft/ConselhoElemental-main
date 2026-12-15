/**
 * The day's moments (14/12/2026): the ofensiva lighting up with the first completion of the day,
 * and the day closed when everything due today is done.
 *
 * Read only. The days with activity follow exactly the rule of the character's `streak`
 * (`userProgress` in derived-progress.ts, item 13): a day counts when a ciclo (or sub-ciclo) has a
 * completion on it or an encargo was completed on it. Nothing here is saved in the account; the
 * only memory is a per-device mark (see `momentos-vistos.ts`) so a moment plays once a day.
 *
 * Pure: no stores, storage or network.
 */
import { completionDay } from '../cycles/completion-day';
import { dueOnDate, localDateKey, readClosedDays, dateOfKey } from '../domain/day-close';

type Data = Record<string, unknown>;
const record = (value: unknown): value is Data => !!value && typeof value === 'object' && !Array.isArray(value);
const list = (value: unknown): Data[] => Array.isArray(value) ? value.filter(record) : [];

const dayKeyOf = (value: unknown): string | null => {
  if (value == null) return null;
  const moment = value instanceof Date ? value : new Date(value as string | number);
  return Number.isNaN(moment.getTime()) ? null : localDateKey(moment);
};
const completionKey = (completion: Data): string | null => {
  try { return dayKeyOf(completionDay(completion as never)); } catch { return null; }
};

/** The local days (`YYYY-MM-DD`) with activity, by the rule of the character's streak. */
export function diasAtivos(state: { habits?: unknown; tasks?: unknown }): Set<string> {
  const days = new Set<string>();
  const walk = (habits: Data[]) => {
    for (const habit of habits) {
      for (const completion of list(habit.completions)) {
        const key = completionKey(completion);
        if (key) days.add(key);
      }
      walk(list(habit.childHabits));
    }
  };
  walk(list(state.habits));
  for (const task of list(state.tasks)) {
    if (task.isCompleted !== true) continue;
    const key = dayKeyOf(task.updatedAt);
    if (key) days.add(key);
  }
  return days;
}

/** How many completions there are (ciclos, sub-ciclos and completed encargos): a cheap gate before `momentoDoDia`. */
export function quantasConclusoes(state: { habits?: unknown; tasks?: unknown }): number {
  let total = 0;
  const walk = (habits: Data[]) => { for (const habit of habits) { total += list(habit.completions).length; walk(list(habit.childHabits)); } };
  walk(list(state.habits));
  for (const task of list(state.tasks)) if (task.isCompleted === true) total += 1;
  return total;
}

const shift = (key: string, days: number) => {
  const day = dateOfKey(key);
  return localDateKey(new Date(day.getFullYear(), day.getMonth(), day.getDate() + days, 12));
};

/** Days in a row up to `today` (0 when today has nothing yet), as the character's `streak`. */
export function ofensivaAte(days: ReadonlySet<string>, today: string): number {
  if (!days.has(today)) return 0;
  let run = 1;
  for (let cursor = shift(today, -1); days.has(cursor); cursor = shift(cursor, -1)) run += 1;
  return run;
}

export interface DiaDaSemana {
  readonly chave: string;
  /** Short label, as the Temporal week: Dom, Seg, Ter... */
  readonly rotulo: string;
  readonly feito: boolean;
  readonly hoje: boolean;
  readonly futuro: boolean;
}
const ROTULOS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const;

/** The seven days of the week of `today`, from the person's first day of the week (0 Sunday, 1 Monday). */
export function semanaDaOfensiva(days: ReadonlySet<string>, today: string, inicio: 0 | 1 = 0): DiaDaSemana[] {
  const date = dateOfKey(today);
  const back = (date.getDay() - inicio + 7) % 7;
  const first = shift(today, -back);
  return Array.from({ length: 7 }, (_, i) => {
    const chave = shift(first, i);
    return { chave, rotulo: ROTULOS[dateOfKey(chave).getDay()], feito: days.has(chave), hoje: chave === today, futuro: chave > today };
  });
}

export interface ResumoDoDia {
  /** XP the ciclos paid today (each completion's own receipt). */
  readonly xp: number;
  /** Completions today: ciclos, sub-ciclos and encargos. */
  readonly conclusoes: number;
  /** Minutes recorded on today's completions. */
  readonly minutos: number;
  /** What was due today and how much of it is done. */
  readonly previstos: number;
  readonly feitos: number;
}

const finite = (value: unknown) => typeof value === 'number' && Number.isFinite(value) ? value : null;

/** Today's numbers for the card of the closed day. Reads the receipts; never recomputes XP. */
export function resumoDoDia(state: Data, today: string): ResumoDoDia {
  let xp = 0, conclusoes = 0, minutos = 0;
  const walk = (habits: Data[]) => {
    for (const habit of habits) {
      for (const completion of list(habit.completions)) {
        if (completionKey(completion) !== today) continue;
        conclusoes += 1;
        // A workout cycle records its score instead of a paid snapshot (as the notices read it).
        const treino = habit.sourceModule === 'modulo_treino' && finite(completion.xpAwarded) == null;
        xp += finite(completion.xpAwarded) ?? (treino ? Math.round((finite(completion.executedScore) ?? 0) * 10) / 10 : 0);
        minutos += Math.max(0, finite(completion.timeSpentMinutes) ?? 0);
      }
      walk(list(habit.childHabits));
    }
  };
  walk(list(state.habits));
  for (const task of list(state.tasks)) {
    if (task.isCompleted === true && dayKeyOf(task.updatedAt) === today) conclusoes += 1;
  }
  const { previstos, feitos } = progressoDoDia(state, today);
  return { xp: Math.round(xp * 10) / 10, conclusoes, minutos: Math.round(minutos), previstos, feitos };
}

/** Of what is due today (the same list the day close freezes), how much is done. */
export function progressoDoDia(state: Data, today: string): { previstos: number; feitos: number } {
  const due = dueOnDate(state, today);
  if (!due.length) return { previstos: 0, feitos: 0 };
  const { done } = readClosedDays(state);
  return { previstos: due.length, feitos: due.filter(item => done(item.ref, today, item.since, item.times)).length };
}

/** Everything due today is done (a day with nothing due never closes). */
export const diaFechado = (state: Data, today: string) => {
  const { previstos, feitos } = progressoDoDia(state, today);
  return previstos > 0 && feitos === previstos;
};

export type MomentoDoDia =
  /** The first completion of the day lit the ofensiva: `de` → `para` days. */
  | { readonly tipo: 'acesa'; readonly de: number; readonly para: number }
  /** The last thing due today was done; `acendeu` when it was also the first completion. */
  | { readonly tipo: 'fechado'; readonly resumo: ResumoDoDia; readonly ofensiva: number; readonly acendeu: boolean };

/**
 * What a change of the store earns today, before the per-device mark is checked: the day closed
 * wins over the ofensiva lit (it shows both). Null when nothing happened.
 */
export function momentoDoDia(antes: Data, depois: Data, now = new Date()): MomentoDoDia | null {
  const today = localDateKey(now);
  const diasAntes = diasAtivos(antes), diasDepois = diasAtivos(depois);
  const acendeu = !diasAntes.has(today) && diasDepois.has(today);
  const ofensiva = ofensivaAte(diasDepois, today);
  if (!diaFechado(antes, today) && diaFechado(depois, today)) {
    return { tipo: 'fechado', resumo: resumoDoDia(depois, today), ofensiva, acendeu };
  }
  if (acendeu) return { tipo: 'acesa', de: ofensiva - 1, para: ofensiva };
  return null;
}
