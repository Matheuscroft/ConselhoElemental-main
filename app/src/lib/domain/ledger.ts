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

type Data = Record<string, unknown>;
const record = (value: unknown): value is Data => !!value && typeof value === 'object' && !Array.isArray(value);
const list = (value: unknown): Data[] => Array.isArray(value) ? value.filter(record) : [];
const positive = (value: unknown): number | null => typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
const textOf = (value: unknown): string | null => typeof value === 'string' && value ? value : value instanceof Date ? value.toISOString() : null;

export type Element = 'fogo' | 'agua' | 'ar' | 'terra';
const ELEMENTS: readonly Element[] = ['fogo', 'agua', 'ar', 'terra'];
const element = (value: unknown): Element | null => ELEMENTS.includes(value as Element) ? value as Element : null;
export const XP_KEY: Record<Element, 'xp_fire' | 'xp_water' | 'xp_air' | 'xp_earth'> = { fogo: 'xp_fire', agua: 'xp_water', ar: 'xp_air', terra: 'xp_earth' };

export type LedgerSource = 'cycle' | 'task' | 'step' | 'native' | 'workout' | 'bonus';
export interface LedgerEvent {
  /** Stable: `<source>:<record id>`. */
  id: string;
  source: LedgerSource;
  /** The encargo, ciclo, goal or workout session it belongs to. */
  subjectId: string | null;
  occurredAt: string | null;
  /** Calendar day it counts for, when the record has one. */
  day: string | null;
  element: Element | null;
  xp: number;
  minutes: number | null;
  ruleset: string | null;
}

export interface LedgerInput {
  /** One profile's core state (the active one or an `accountDataById` entry). */
  core: Data;
  /** The same profile's legacy workout data (`workoutStore.accountDataById[profile]`), if any. */
  workout?: Data | null;
}

export function collectLedger({ core, workout }: LedgerInput): LedgerEvent[] {
  const events: LedgerEvent[] = [];
  const nativeLogIds = new Set<string>();

  // Native workouts (and native encargos): the execution log is the receipt; it pays Terra.
  for (const log of list(core.executionLogs)) {
    if (typeof log.id !== 'string') continue;
    nativeLogIds.add(log.id);
    const xp = positive(log.executedValue);
    if (xp === null) continue;
    events.push({ id: `native:${log.id}`, source: 'native', subjectId: textOf(log.subjectId), occurredAt: textOf(log.timestamp), day: null,
      element: 'terra', xp, minutes: typeof log.actualTimeMinutes === 'number' ? log.actualTimeMinutes : null, ruleset: textOf(log.ruleVersion) });
  }

  // Cycle completions with an explicit receipt (the twin completion of a native workout has none).
  const seen = new Set<string>();
  const cycles = (habits: Data[]) => habits.forEach(habit => {
    for (const completion of list(habit.completions)) {
      if (typeof completion.id !== 'string' || seen.has(completion.id) || nativeLogIds.has(completion.id)) continue;
      seen.add(completion.id);
      const xp = positive(completion.xpAwarded), where = element(completion.xpElementId);
      if (xp === null || !where) continue;
      events.push({ id: `cycle:${completion.id}`, source: 'cycle', subjectId: textOf(habit.id), occurredAt: textOf(completion.completionDate),
        day: textOf(completion.dateKey), element: where, xp, minutes: typeof completion.timeSpentMinutes === 'number' ? completion.timeSpentMinutes : null,
        ruleset: textOf(completion.xpRuleset) });
    }
    cycles(list(habit.childHabits));
  });
  cycles(list(core.habits));

  // Encargos and their steps: the receipt each completed one paid.
  const tasks = (items: Data[], root: boolean) => items.forEach(item => {
    const receipt = record(item.completionXp) ? item.completionXp : null;
    const xp = receipt ? positive(receipt.amount) : null, where = receipt ? element(receipt.elementId) : null;
    if (item.isCompleted === true && item.sourceModule !== 'modulo_treino' && xp !== null && where && typeof item.id === 'string') {
      events.push({ id: `${root ? 'task' : 'step'}:${item.id}`, source: root ? 'task' : 'step', subjectId: item.id, occurredAt: textOf(item.completedAt),
        day: null, element: where, xp, minutes: typeof item.actualTimeMinutes === 'number' ? item.actualTimeMinutes : null, ruleset: textOf(receipt?.ruleset) });
    }
    tasks(list(item.childItems), false);
  });
  tasks(list(core.tasks), true);

  // Journey and grande obra bonuses.
  for (const goal of [...list(core.quests), ...list(core.projects)]) {
    const bonus = record(goal.completionBonus) ? goal.completionBonus : null;
    const xp = bonus ? positive(bonus.amount) : null, where = bonus ? element(bonus.elementId) : null;
    if (!bonus || xp === null || !where) continue;
    events.push({ id: `bonus:${textOf(bonus.id) ?? goal.id}`, source: 'bonus', subjectId: textOf(goal.id), occurredAt: textOf(bonus.completedAt),
      day: null, element: where, xp, minutes: null, ruleset: textOf(bonus.ruleset) });
  }

  // Legacy workout sessions: their ledger entry paid Terra.
  for (const entry of list(workout?.gamificationLedger)) {
    const xp = positive(entry.xpAwarded);
    if (xp === null || typeof entry.id !== 'string') continue;
    events.push({ id: `workout:${entry.id}`, source: 'workout', subjectId: textOf(entry.sessionId), occurredAt: textOf(entry.appliedAt),
      day: null, element: 'terra', xp, minutes: null, ruleset: textOf(entry.formulaVersion) });
  }
  return events;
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
