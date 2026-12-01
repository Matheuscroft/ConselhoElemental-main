/**
 * The ledger of what was executed (item 12; model in docs/01-Domain-Core/00-Entidades.md §4).
 *
 * Today "something was done" lives in five places, each with part of the fact:
 * cycle completions (`xpAwarded`), encargo and step receipts (`completionXp`),
 * execution logs of native workouts (`executedValue`, paid to Terra), journey and
 * grande obra bonuses (`completionBonus`) and the legacy workout ledger
 * (`gamificationLedger`). This reads all of them into one list of events, each
 * with the XP it actually credited and its element, without changing anything.
 *
 * `reconcileXp` compares the sum of the events with the stored balances
 * (`user.xp_*`). That difference is what keeps XP from being the plain sum of
 * the executed events today (decided by Matheus, 01/12/2026): it is measured
 * here before any switch.
 */

import { localDateKey } from './day-close';

type Data = Record<string, unknown>;
const record = (value: unknown): value is Data => !!value && typeof value === 'object' && !Array.isArray(value);
const list = (value: unknown): Data[] => Array.isArray(value) ? value.filter(record) : [];
const positive = (value: unknown): number | null => typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
const textOf = (value: unknown): string | null => typeof value === 'string' && value ? value : value instanceof Date ? value.toISOString() : null;

export type Element = 'fogo' | 'agua' | 'ar' | 'terra';
const ELEMENTS: readonly Element[] = ['fogo', 'agua', 'ar', 'terra'];
const element = (value: unknown): Element | null => ELEMENTS.includes(value as Element) ? value as Element : null;
export const XP_KEY: Record<Element, 'xp_fire' | 'xp_water' | 'xp_air' | 'xp_earth'> = { fogo: 'xp_fire', agua: 'xp_water', ar: 'xp_air', terra: 'xp_earth' };

export type LedgerSource = 'cycle' | 'task' | 'step' | 'native' | 'workout' | 'bonus' | 'spark' | 'clarity' | 'resonance' | 'harmony' | 'milestone';
/** Executions: what was done. Bonuses (`bonus`, `spark`, `clarity`, `resonance`) are paid on top of them. */
export const EXECUTION_SOURCES: readonly LedgerSource[] = ['cycle', 'task', 'step', 'native', 'workout'];
export interface LedgerEvent {
  /** Stable: `<source>:<record id>`. */
  id: string;
  source: LedgerSource;
  /** The encargo, ciclo, step, goal or workout session it belongs to. */
  subjectId: string | null;
  /** The top encargo or ciclo it hangs from (a step's encargo): what a journey or obra links to. */
  rootId: string | null;
  /** The person's area it counts for, when it has one (the elemental bonuses have none). */
  areaId: string | null;
  /** The subarea, when the item has one. */
  subareaId: string | null;
  occurredAt: string | null;
  /** Calendar day it counts for, when the record has one. */
  day: string | null;
  element: Element | null;
  xp: number;
  minutes: number | null;
  ruleset: string | null;
}

/**
 * Rules of the elemental bonuses (docs/01-Domain-Core/02-Motor §8, decided by Matheus on 01/12/2026). Each is
 * stamped on its record when it is paid, from that day on; the ledger only reads what was stamped.
 */
export const RESONANCE = {
  /** Faísca de Fogo: on every completion, in Fogo. */
  fireSpark: 0.1,
  /** Clareza do Ar: classifying a Forja draft for the first time. */
  clarity: 1,
  /** Fundação da Terra (obra) and Conquista da Água (jornada): a share of what was done inside it. */
  goal: 0.1,
  /** A step's points use the fixed light effort (EFFORT_MULTIPLIERS[2]). */
  stepEffort: 1.2,
  /** Harmonia do dia: a day whose every due item was completed pays this in each element (§9.3). */
  harmonyPerElement: 25,
  /** Marcos (§9.4): a ciclo that completed all its occurrences (at least two) of a week / a month, in its element. */
  weekMilestone: 20,
  monthMilestone: 80,
} as const;
/** Bonus values keep three decimals: enough for a tenth of a fractional workout, no float noise. */
export const roundXp = (value: number) => Math.round(value * 1000) / 1000;
export const fireSparkOf = (xp: number) => roundXp(Math.max(0, xp) * RESONANCE.fireSpark);

export interface LedgerInput {
  /** One profile's core state (the active one or an `accountDataById` entry). */
  core: Data;
  /** The same profile's legacy workout data (`workoutStore.accountDataById[profile]`), if any. */
  workout?: Data | null;
}

export function collectLedger({ core, workout }: LedgerInput): LedgerEvent[] {
  const events: LedgerEvent[] = [];
  const nativeLogIds = new Set<string>();
  const minutesOf = (value: unknown) => typeof value === 'number' ? value : null;
  /** A Faísca stamped on an execution: its own event in Fogo, same moment and subject. */
  const spark = (base: LedgerEvent, value: unknown) => {
    const xp = positive(value);
    if (xp !== null) events.push({ ...base, id: `spark:${base.id}`, source: 'spark', areaId: null, subareaId: null, element: 'fogo', xp, minutes: null, ruleset: 'fire-spark-v1' });
  };

  // Native workouts (and native encargos): the execution log is the receipt; it pays Terra.
  for (const log of list(core.executionLogs)) {
    if (typeof log.id !== 'string') continue;
    nativeLogIds.add(log.id);
    const xp = positive(log.executedValue);
    if (xp === null) continue;
    const event: LedgerEvent = { id: `native:${log.id}`, source: 'native', subjectId: textOf(log.subjectId), rootId: textOf(log.subjectId), areaId: null, subareaId: null,
      occurredAt: textOf(log.timestamp), day: null, element: 'terra', xp, minutes: minutesOf(log.actualTimeMinutes), ruleset: textOf(log.ruleVersion) };
    events.push(event);
    spark(event, log.fireSpark);
  }

  // Cycle completions with an explicit receipt (the twin completion of a native workout has none).
  const seen = new Set<string>();
  const cycles = (habits: Data[], rootId: string | null) => habits.forEach(habit => {
    const root = rootId ?? textOf(habit.id);
    for (const completion of list(habit.completions)) {
      if (typeof completion.id !== 'string' || seen.has(completion.id) || nativeLogIds.has(completion.id)) continue;
      seen.add(completion.id);
      const xp = positive(completion.xpAwarded), where = element(completion.xpElementId);
      if (xp === null || !where) continue;
      const event: LedgerEvent = { id: `cycle:${completion.id}`, source: 'cycle', subjectId: textOf(habit.id), rootId: root, areaId: textOf(habit.areaId), subareaId: textOf(habit.subareaId),
        occurredAt: textOf(completion.completionDate), day: textOf(completion.dateKey), element: where, xp, minutes: minutesOf(completion.timeSpentMinutes),
        ruleset: textOf(completion.xpRuleset) };
      events.push(event);
      spark(event, completion.fireSpark);
    }
    cycles(list(habit.childHabits), root);
  });
  cycles(list(core.habits), null);

  // Encargos and their steps: a receipt with an amount means a valuable leaf paid. They pay their points 1:1
  // (Matheus, 01/12/2026). Receipts from before carried half and no `points`, so those are read from the item.
  const tasks = (items: Data[], root: Data | null) => items.forEach(item => {
    const top = root ?? item;
    const receipt = record(item.completionXp) ? item.completionXp : null;
    const paid = receipt ? positive(receipt.amount) : null, where = receipt ? element(receipt.elementId) : null;
    if (item.isCompleted === true && item.sourceModule !== 'modulo_treino' && paid !== null && where && typeof item.id === 'string') {
      const base = typeof item.baseValue === 'number' && item.baseValue > 0 ? item.baseValue : 1;
      const xp = positive(receipt?.points) ?? (root ? positive(Math.round(base * RESONANCE.stepEffort)) : positive(item.completedScore)) ?? paid * 2;
      const event: LedgerEvent = { id: `${root ? 'step' : 'task'}:${item.id}`, source: root ? 'step' : 'task', subjectId: item.id, rootId: textOf(top.id),
        areaId: textOf(top.areaPrimaryId), subareaId: textOf(top.subareaPrimaryId), occurredAt: textOf(item.completedAt), day: null, element: where, xp, minutes: minutesOf(item.actualTimeMinutes),
        ruleset: textOf(receipt?.ruleset) };
      events.push(event);
      spark(event, receipt?.fireSpark);
    }
    tasks(list(item.childItems), top);
  });
  tasks(list(core.tasks), null);

  // Journey and grande obra: the bonus the person set, and the Ressonância of Terra (obra) or Água (jornada).
  for (const goal of [...list(core.quests), ...list(core.projects)]) {
    for (const [field, source] of [['completionBonus', 'bonus'], ['resonanceBonus', 'resonance']] as const) {
      const bonus = record(goal[field]) ? goal[field] as Data : null;
      const xp = bonus ? positive(bonus.amount) : null, where = bonus ? element(bonus.elementId) : null;
      if (!bonus || xp === null || !where) continue;
      events.push({ id: `${source}:${textOf(bonus.id) ?? goal.id}`, source, subjectId: textOf(goal.id), rootId: textOf(goal.id),
        areaId: source === 'bonus' ? textOf(goal.areaId) : null, subareaId: null, occurredAt: textOf(bonus.completedAt), day: null, element: where, xp, minutes: null,
        ruleset: textOf(bonus.ruleset) });
    }
  }

  // Clareza do Ar: stamped on what a Forja draft became.
  for (const item of [...list(core.tasks), ...list(core.habits), ...list(core.quests), ...list(core.projects)]) {
    const bonus = record(item.clarityBonus) ? item.clarityBonus : null;
    const xp = bonus ? positive(bonus.amount) : null;
    if (!bonus || xp === null || typeof item.id !== 'string') continue;
    events.push({ id: `clarity:${textOf(bonus.draftId) ?? item.id}`, source: 'clarity', subjectId: item.id, rootId: item.id, areaId: null, subareaId: null,
      occurredAt: textOf(bonus.at), day: null, element: 'ar', xp, minutes: null, ruleset: 'air-clarity-v1' });
  }

  // Days closed (`day-close.ts`): Harmonia and the weekly and monthly milestones of each ciclo.
  events.push(...dayEvents(core));

  // Legacy workout sessions: their ledger entry paid Terra.
  for (const entry of list(workout?.gamificationLedger)) {
    const xp = positive(entry.xpAwarded);
    if (xp === null || typeof entry.id !== 'string') continue;
    events.push({ id: `workout:${entry.id}`, source: 'workout', subjectId: textOf(entry.sessionId), rootId: null, areaId: null, subareaId: null,
      occurredAt: textOf(entry.appliedAt), day: null, element: 'terra', xp, minutes: null, ruleset: textOf(entry.formulaVersion) });
  }
  return events;
}

/**
 * What a journey or obra pays as Ressonância when it is concluded: a share of what was executed inside it
 * (its encargos and ciclos, with their Faíscas), never of other bonuses (02-Motor §8.3–8.5).
 */
export function goalResonanceBasis(events: readonly LedgerEvent[], memberIds: ReadonlySet<string>): number {
  return roundXp(events.filter(event => (EXECUTION_SOURCES.includes(event.source) || event.source === 'spark')
    && event.rootId !== null && memberIds.has(event.rootId)).reduce((sum, event) => sum + event.xp, 0));
}

export function xpByElement(events: readonly LedgerEvent[]): Record<Element, number> {
  const totals: Record<Element, number> = { fogo: 0, agua: 0, ar: 0, terra: 0 };
  for (const event of events) if (event.element) totals[event.element] += event.xp;
  return totals;
}

export interface XpReconciliation {
  stored: Record<Element, number>;
  fromEvents: Record<Element, number>;
  /** Stored minus events, per element: XP with no record behind it (or records that did not pay). */
  unexplained: Record<Element, number>;
}

/** How far the stored balances are from the sum of the executed events, per element. */
export function reconcileXp(input: LedgerInput): XpReconciliation {
  const user = record(input.core.user) ? input.core.user : {};
  const fromEvents = xpByElement(collectLedger(input));
  const stored = Object.fromEntries(ELEMENTS.map(el => [el, typeof user[XP_KEY[el]] === 'number' ? user[XP_KEY[el]] as number : 0])) as Record<Element, number>;
  const unexplained = Object.fromEntries(ELEMENTS.map(el => [el, Math.round((stored[el] - fromEvents[el]) * 1000) / 1000])) as Record<Element, number>;
  return { stored, fromEvents, unexplained };
}

/** Monday of the week of a day (fixed: a preference of one device must not change XP). */
function weekOf(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  const date = new Date(y, m - 1, d, 12);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return localDateKey(date);
}
const daysInMonth = (month: string) => { const [y, m] = month.split('-').map(Number); return new Date(y, m, 0).getDate(); };

/**
 * Harmonia do dia and milestones, read from the closed days and the completions. A due item
 * counts as done when its ciclo (or a member of its sequence) has a completion on that day, or
 * when the encargo is completed. Nothing here is stored: completing later what was due pays,
 * undoing takes it back (Matheus, 01/12/2026).
 */
function dayEvents(core: Data): LedgerEvent[] {
  const user = record(core.user) ? core.user : {};
  const closes = list(user.dayCloses).filter(close => typeof close.id === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(close.id as string));
  if (!closes.length) return [];
  const habitDays = new Map<string, Set<string>>();
  for (const habit of list(core.habits)) {
    if (typeof habit.id !== 'string') continue;
    const days = new Set<string>();
    for (const completion of list(habit.completions)) {
      const key = typeof completion.dateKey === 'string' ? completion.dateKey : (() => {
        const moment = new Date(completion.completionDate as string);
        return Number.isFinite(moment.getTime()) ? localDateKey(moment) : null;
      })();
      if (key) days.add(key);
    }
    habitDays.set(habit.id, days);
  }
  const members = new Map<string, string[]>();
  for (const membership of list(core.sequenceMemberships)) {
    if (typeof membership.sequenceId !== 'string' || typeof membership.habitId !== 'string') continue;
    members.set(membership.sequenceId, [...(members.get(membership.sequenceId) ?? []), membership.habitId]);
  }
  const completedTasks = new Set(list(core.tasks).filter(task => task.isCompleted === true).map(task => task.id as string));
  const done = (ref: string, day: string) => {
    const [kind, id] = [ref.slice(0, ref.indexOf(':')), ref.slice(ref.indexOf(':') + 1)];
    if (kind === 'habit') return habitDays.get(id)?.has(day) ?? false;
    if (kind === 'sequence') return (members.get(id) ?? []).some(habitId => habitDays.get(habitId)?.has(day));
    if (kind === 'task') return completedTasks.has(id);
    return false;
  };
  const dueOf = (close: Data) => list(close.due).filter(item => typeof item.ref === 'string') as { ref: string; element?: unknown }[];

  const events: LedgerEvent[] = [];
  const base = { rootId: null, areaId: null, subareaId: null, occurredAt: null, minutes: null } as const;
  for (const close of closes) {
    const day = close.id as string, due = dueOf(close);
    if (!due.length || !due.every(item => done(item.ref, day))) continue;
    for (const where of ELEMENTS) events.push({ ...base, id: `harmony:${day}:${where}`, source: 'harmony', subjectId: null, day, element: where, xp: RESONANCE.harmonyPerElement, ruleset: 'day-harmony-v1' });
  }

  const periods = (name: 'week' | 'month', keyOf: (day: string) => string, length: (key: string) => number, xp: number) => {
    const groups = new Map<string, Data[]>();
    for (const close of closes) groups.set(keyOf(close.id as string), [...(groups.get(keyOf(close.id as string)) ?? []), close]);
    for (const [period, days] of groups) {
      if (days.length !== length(period)) continue; // not over yet, or not all of it under the rules
      const occurrences = new Map<string, { days: string[]; element: Element | null }>();
      for (const close of days) for (const item of dueOf(close)) {
        if (!item.ref.startsWith('habit:')) continue;
        const entry = occurrences.get(item.ref) ?? { days: [], element: element(item.element) };
        entry.days.push(close.id as string);
        occurrences.set(item.ref, entry);
      }
      for (const [ref, { days: dueDays, element: where }] of occurrences) {
        if (dueDays.length < 2 || !where || !dueDays.every(day => done(ref, day))) continue;
        const habitId = ref.slice('habit:'.length), last = dueDays.sort().at(-1)!;
        events.push({ ...base, id: `milestone:${name}:${period}:${habitId}`, source: 'milestone', subjectId: habitId, rootId: habitId, day: last, element: where, xp, ruleset: 'cycle-milestone-v1' });
      }
    }
  };
  periods('week', weekOf, () => 7, RESONANCE.weekMilestone);
  periods('month', day => day.slice(0, 7), daysInMonth, RESONANCE.monthMilestone);
  return events;
}
