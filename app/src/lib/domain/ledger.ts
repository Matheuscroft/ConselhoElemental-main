/**
 * The ledger of what was executed (item 12; model in docs/01-Domain-Core/00-Entidades.md §4).
 *
 * Today "something was done" lives in four places, each with part of the fact:
 * cycle completions (`xpAwarded`), encargo and step receipts (`completionXp`),
 * execution logs of workouts (`executedValue`, paid to Terra) and journey and
 * grande obra bonuses (`completionBonus`). This reads all of them into one list of events, each
 * with the XP it actually credited and its element, without changing anything.
 *
 * `reconcileXp` compares the sum of the events with the stored balances
 * (`user.xp_*`). That difference is what keeps XP from being the plain sum of
 * the executed events today (decided by Matheus, 01/12/2026): it is measured
 * here before any switch.
 */

import { localDateKey, readClosedDays, type DueItem } from './day-close';
import { recordedShares } from '../cycles/area-split';
import { diaSemAula } from '../liceu/grade';
import { MODULO_DA_ENFERMARIA, diaCancelado } from '../enfermaria/regras';
import type { ItemDoLiceu, RegistroDoLiceu } from '../liceu/tipos';
import { semArea } from '../areas/sem-area';
import { partesDoTreino } from '../altar/lutas';
import { AREAS_WITH_SUBAREAS } from '../../constants/areas-with-subareas';

type Data = Record<string, unknown>;
const record = (value: unknown): value is Data => !!value && typeof value === 'object' && !Array.isArray(value);
const list = (value: unknown): Data[] => Array.isArray(value) ? value.filter(record) : [];
const positive = (value: unknown): number | null => typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
const textOf = (value: unknown): string | null => typeof value === 'string' && value ? value : value instanceof Date ? value.toISOString() : null;

export type Element = 'fogo' | 'agua' | 'ar' | 'terra';
const ELEMENTS: readonly Element[] = ['fogo', 'agua', 'ar', 'terra'];
const element = (value: unknown): Element | null => ELEMENTS.includes(value as Element) ? value as Element : null;
/**
 * Where kept points go (Matheus, 10/12/2026): what was done with no area waits in no element and goes to the element of the
 * area the item has now, once it has one. The area's element comes from the catalogue and the person's own areas; an
 * area that is no longer known falls back to the item's own element.
 */
function liberadoPara(core: Data) {
  const daArea = new Map<string, Element>();
  for (const area of [...AREAS_WITH_SUBAREAS, ...list(core.customAreas)] as Data[]) {
    const where = element(area.elementId);
    if (typeof area.id === 'string' && where) daArea.set(area.id, where);
  }
  return (item: Data): Element | null => semArea(item.areaId) ? null : daArea.get(item.areaId as string) ?? element(item.elementId);
}

export const XP_KEY: Record<Element, 'xp_fire' | 'xp_water' | 'xp_air' | 'xp_earth'> = { fogo: 'xp_fire', agua: 'xp_water', ar: 'xp_air', terra: 'xp_earth' };

export type LedgerSource = 'cycle' | 'task' | 'step' | 'native' | 'bonus' | 'spark' | 'clarity' | 'planning' | 'resonance' | 'harmony' | 'milestone' | 'book';
/** Executions: what was done. Bonuses (`bonus`, `spark`, `clarity`, `planning`, `resonance`) are paid on top of them. */
export const EXECUTION_SOURCES: readonly LedgerSource[] = ['cycle', 'task', 'step', 'native'];
/** What an area holds: what was executed in it, and the book marks, which are split between the book's areas. */
export const AREA_SOURCES: readonly LedgerSource[] = [...EXECUTION_SOURCES, 'book'];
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
  /** The second or third area's part of one completion: it adds XP, never another conclusion or its minutes. */
  extraShare?: boolean;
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
  /** Clareza do Planejamento (ADR-009): an encargo that first gets a future day or a period, in Ar... */
  planning: 1,
  /** ...at most this many per week (Monday to Sunday of when it was planned)... */
  planningWeeklyCap: 10,
  /** ...and, when a planned encargo is done, this share of what it paid, in Ar. */
  planningDone: 0.1,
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
export const airPlanOf = (xp: number) => roundXp(Math.max(0, xp) * RESONANCE.planningDone);

export interface LedgerInput {
  /** The main store's state. */
  core: Data;
}

export function collectLedger({ core }: LedgerInput): LedgerEvent[] {
  const events: LedgerEvent[] = [];
  const nativeLogIds = new Set<string>();
  const liberado = liberadoPara(core);
  const minutesOf = (value: unknown) => typeof value === 'number' ? value : null;
  /** A Faísca stamped on an execution: its own event in Fogo, same moment and subject. */
  const spark = (base: LedgerEvent, value: unknown) => {
    const xp = positive(value);
    if (xp !== null) events.push({ ...base, id: `spark:${base.id}`, source: 'spark', areaId: null, subareaId: null, element: 'fogo', xp, minutes: null, ruleset: 'fire-spark-v1' });
  };
  /** The Clareza do Planejamento stamped on a planned encargo's paid step: its own event in Ar (ADR-009). */
  const airPlan = (base: LedgerEvent, value: unknown) => {
    const xp = positive(value);
    if (xp !== null) events.push({ ...base, id: `planning:${base.id}`, source: 'planning', areaId: null, subareaId: null, element: 'ar', xp, minutes: null, ruleset: 'air-planning-v1' });
  };

  // Native workouts (and native encargos): the execution log is the receipt; it pays Terra. A fight practised with an
  // element (ADR-031) carries its parts, Terra first; the total is the same.
  for (const log of list(core.executionLogs)) {
    if (typeof log.id !== 'string') continue;
    nativeLogIds.add(log.id);
    const xp = positive(log.executedValue);
    if (xp === null) continue;
    const partes = partesDoTreino(log);
    const event: LedgerEvent = { id: `native:${log.id}`, source: 'native', subjectId: textOf(log.subjectId), rootId: textOf(log.subjectId), areaId: null, subareaId: null,
      occurredAt: textOf(log.timestamp), day: null, element: 'terra', xp: partes?.[0].xp ?? xp, minutes: minutesOf(log.actualTimeMinutes), ruleset: textOf(log.ruleVersion) };
    events.push(event);
    for (const parte of partes?.slice(1) ?? []) events.push({ ...event, id: `${event.id}:${parte.elementId}`, element: parte.elementId, xp: parte.xp, minutes: null, extraShare: true });
    spark(event, log.fireSpark);
  }

  // Cycle completions with an explicit receipt (the twin completion of a native workout has none).
  const seen = new Set<string>();
  const cycles = (habits: Data[], rootId: string | null) => habits.forEach(habit => {
    const root = rootId ?? textOf(habit.id);
    for (const completion of list(habit.completions)) {
      if (typeof completion.id !== 'string' || seen.has(completion.id) || nativeLogIds.has(completion.id)) continue;
      seen.add(completion.id);
      // Kept points (done with no area) are in no element until the ciclo has an area, then in that area's element.
      const kept = completion.xpGuardado === true;
      const xp = positive(completion.xpAwarded), where = kept ? liberado(habit) : element(completion.xpElementId);
      if (xp === null || (!where && !kept)) continue;
      const event: LedgerEvent = { id: `cycle:${completion.id}`, source: 'cycle', subjectId: textOf(habit.id), rootId: root, areaId: textOf(habit.areaId), subareaId: textOf(habit.subareaId),
        occurredAt: textOf(completion.completionDate), day: textOf(completion.dateKey), element: where, xp, minutes: minutesOf(completion.timeSpentMinutes),
        ruleset: textOf(completion.xpRuleset) };
      const shares = recordedShares(completion);
      if (shares) {
        shares.forEach((share, index) => events.push({ ...event, areaId: share.areaId, subareaId: share.subareaId, element: share.elementId, xp: share.xp,
          ...(index ? { id: `${event.id}:${index + 1}`, minutes: null, extraShare: true } : {}) }));
      } else events.push(event);
      // One Faísca per completion, on its whole value (kept with the points while there is no area).
      if (where) spark(event, completion.fireSpark);
    }
    cycles(list(habit.childHabits), root);
  });
  cycles(list(core.habits), null);

  // Encargos and their steps: a receipt with an amount means a valuable leaf paid. They pay their points 1:1
  // (Matheus, 01/12/2026). Receipts from before carried half and no `points`, so those are read from the item.
  const tasks = (items: Data[], root: Data | null) => items.forEach(item => {
    const top = root ?? item;
    const receipt = record(item.completionXp) ? item.completionXp : null;
    // Kept points (done with no area): in no element until the encargo has an area, then in that area's element.
    const kept = receipt?.guardado === true;
    const paid = receipt ? positive(receipt.amount) : null, where = receipt ? (kept ? liberado(top) : element(receipt.elementId)) : null;
    if (item.isCompleted === true && item.sourceModule !== 'modulo_treino' && paid !== null && (where || kept) && typeof item.id === 'string') {
      const base = typeof item.baseValue === 'number' && item.baseValue > 0 ? item.baseValue : 1;
      const xp = positive(receipt?.points) ?? (root ? positive(Math.round(base * RESONANCE.stepEffort)) : positive(item.completedScore)) ?? paid * 2;
      const event: LedgerEvent = { id: `${root ? 'step' : 'task'}:${item.id}`, source: root ? 'step' : 'task', subjectId: item.id, rootId: textOf(top.id),
        areaId: textOf(top.areaId), subareaId: textOf(top.subareaId), occurredAt: textOf(item.completedAt), day: null, element: where, xp, minutes: minutesOf(item.actualTimeMinutes),
        ruleset: textOf(receipt?.ruleset) };
      // Liceu encargos record the 70/30 split of the subject (ADR-018).
      const shares = kept ? null : recordedShares({ xpAwarded: xp, xpShares: receipt?.xpShares });
      if (shares) shares.forEach((share, index) => events.push({ ...event, areaId: share.areaId, subareaId: share.subareaId, element: share.elementId, xp: share.xp,
        ...(index ? { id: `${event.id}:${index + 1}`, minutes: null, extraShare: true } : {}) }));
      else events.push(event);
      if (where) {
        spark(event, receipt?.fireSpark);
        airPlan(event, receipt?.airPlan);
      }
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

  // Fundação da Terra of a concluded course (ADR-018): 10% of what was done in the app inside it, once.
  for (const course of list(core.liceuItens)) {
    const bonus = record(course.bonus) ? course.bonus as Data : null;
    const xp = bonus ? positive(bonus.amount) : null, where = bonus ? element(bonus.elementId) : null;
    if (!bonus || xp === null || !where || typeof course.id !== 'string') continue;
    events.push({ id: `resonance:${textOf(bonus.id) ?? course.id}`, source: 'resonance', subjectId: course.id, rootId: course.id, areaId: null, subareaId: null,
      occurredAt: textOf(bonus.completedAt), day: null, element: where, xp, minutes: null, ruleset: textOf(bonus.ruleset) });
  }

  // Bônus do livro (ADR-006): the marks stamped on each book, split between its areas like a session. No Faísca.
  for (const book of list(core.books)) for (const mark of list(book.marcos)) {
    const xp = positive(mark.pontos);
    if (xp === null || typeof mark.id !== 'string' || typeof book.id !== 'string') continue;
    const event: LedgerEvent = { id: `book:${mark.id}`, source: 'book', subjectId: book.id, rootId: null, areaId: 'area-leitura', subareaId: 'sub-leitura-livros',
      occurredAt: textOf(mark.data), day: textOf(mark.dia), element: 'ar', xp, minutes: null, ruleset: 'book-milestone-v1' };
    const shares = recordedShares({ xpAwarded: xp, xpShares: mark.xpShares });
    if (shares) shares.forEach((share, index) => events.push({ ...event, areaId: share.areaId, subareaId: share.subareaId, element: share.elementId, xp: share.xp,
      ...(index ? { id: `${event.id}:${index + 1}`, extraShare: true } : {}) }));
    else events.push(event);
  }

  // Clareza do Ar: stamped on what a Forja draft became.
  for (const item of [...list(core.tasks), ...list(core.habits), ...list(core.quests), ...list(core.projects)]) {
    const bonus = record(item.clarityBonus) ? item.clarityBonus : null;
    const xp = bonus ? positive(bonus.amount) : null;
    if (!bonus || xp === null || typeof item.id !== 'string') continue;
    events.push({ id: `clarity:${textOf(bonus.draftId) ?? item.id}`, source: 'clarity', subjectId: item.id, rootId: item.id, areaId: null, subareaId: null,
      occurredAt: textOf(bonus.at), day: null, element: 'ar', xp, minutes: null, ruleset: 'air-clarity-v1' });
  }

  // Clareza do Planejamento (ADR-009): stamped on the encargo when it first got a future day or a period.
  for (const item of list(core.tasks)) {
    const bonus = record(item.planningBonus) ? item.planningBonus : null;
    const xp = bonus ? positive(bonus.amount) : null;
    if (!bonus || xp === null || typeof item.id !== 'string') continue;
    events.push({ id: `planning:${item.id}`, source: 'planning', subjectId: item.id, rootId: item.id, areaId: null, subareaId: null,
      occurredAt: textOf(bonus.at), day: null, element: 'ar', xp, minutes: null, ruleset: 'air-planning-v1' });
  }

  // Days closed (`day-close.ts`): Harmonia and the weekly and monthly milestones of each ciclo.
  events.push(...dayEvents(core));

  // O que foi apagado continua valendo (preservados.ts); um evento que ainda existe não repete.
  const guardados = list(record(core.user) ? core.user.pontosPreservados : undefined).filter(item => record(item.evento));
  if (guardados.length) {
    const vivos = new Set(events.map(event => event.id));
    for (const item of guardados) {
      const event = item.evento as unknown as LedgerEvent;
      if (!vivos.has(event.id)) { vivos.add(event.id); events.push(event); }
    }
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

/** The points done with no area (Matheus, 10/12/2026): kept in no element until each item gets an area. */
export function xpGuardado(events: readonly LedgerEvent[]): number {
  let total = 0;
  for (const event of events) if (!event.element && (EXECUTION_SOURCES.includes(event.source) || event.source === 'milestone')) total += event.xp;
  return roundXp(total);
}

export function xpByElement(events: readonly LedgerEvent[]): Record<Element, number> {
  const totals: Record<Element, number> = { fogo: 0, agua: 0, ar: 0, terra: 0 };
  for (const event of events) if (event.element) totals[event.element] += event.xp;
  return totals;
}

/** An event the areas hold: what was executed in an area (or the book marks). Everything else is outside the areas. */
export const countsInArea = (event: LedgerEvent): event is LedgerEvent & { areaId: string } => !!event.areaId && AREA_SOURCES.includes(event.source);

/**
 * The part of each element's points that came from the Ofício (ADR-008, decisão 14): its day completions and the Faíscas
 * stamped on them. Only for display (the stripes in the Placar and the balance); it never changes a point.
 */
export function xpDoOficio(events: readonly LedgerEvent[]): Record<Element, number> {
  const totals: Record<Element, number> = { fogo: 0, agua: 0, ar: 0, terra: 0 };
  const dele = new Set(events.filter(event => event.source === 'cycle' && event.ruleset === 'oficio-v1').map(event => event.id.split(':').slice(0, 2).join(':')));
  for (const event of events) {
    if (!event.element) continue;
    const base = event.source === 'spark' ? event.id.slice('spark:'.length).split(':').slice(0, 2).join(':') : event.id.split(':').slice(0, 2).join(':');
    if ((event.source === 'cycle' || event.source === 'spark') && dele.has(base)) totals[event.element] += event.xp;
  }
  for (const where of ELEMENTS) totals[where] = roundXp(totals[where]);
  return totals;
}

export interface OutsideAreasEntry {
  element: Element;
  source: LedgerSource;
  xp: number;
  /** How many events paid it. */
  count: number;
}

/**
 * The points that enter an element without an area (Faísca, Harmonia, marcos, Clareza, Ressonâncias, bônus, treino
 * nativo, and any execution with no area), grouped by element and source. Areas + this = `xpByElement` (ADR-008, fase 0).
 */
export function xpOutsideAreas(events: readonly LedgerEvent[]): OutsideAreasEntry[] {
  const groups = new Map<string, OutsideAreasEntry>();
  for (const event of events) {
    if (!event.element || countsInArea(event)) continue;
    const key = `${event.element}:${event.source}`;
    const entry = groups.get(key) ?? { element: event.element, source: event.source, xp: 0, count: 0 };
    entry.xp += event.xp;
    if (!event.extraShare) entry.count += 1;
    groups.set(key, entry);
  }
  return [...groups.values()].map(entry => ({ ...entry, xp: roundXp(entry.xp) }));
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
  const { closes, done } = readClosedDays(core);
  if (!closes.length) return [];
  // A ciclo closed with no area has no element on its day: its milestone waits for the area the ciclo has now.
  const liberado = liberadoPara(core), ciclos = new Map<string, Data>();
  const indexar = (habits: Data[]) => habits.forEach(habit => { if (typeof habit.id === 'string') ciclos.set(habit.id, habit); indexar(list(habit.childHabits)); });
  indexar(list(core.habits));
  const dueOf = (close: { due: readonly DueItem[] }) => close.due;
  // Hydration stays out of the Harmonia (rule B, Matheus, 04/12/2026): drinking less than the goal never
  // keeps a day from being impecável. Its cycle still pays its completion and its milestones. The Ofício is the second
  // (ADR-008, decisão 13): not having worked never prevents an impecável day, and a day with only the Ofício due is not one.
  // Ciclos of a period (ADR-009, the items with `since`) are the third, on every day of their window. Sleep (ADR-010)
  // is the fourth: a short night never keeps a day from being impecável. The Caldeirão (ADR-011) is the fifth.
  const outsideHarmony = new Set(list(core.habits).filter(habit => (habit.sourceModule === 'modulo_hidratacao' || habit.sourceModule === 'modulo_oficio' || habit.sourceModule === 'modulo_sono' || habit.sourceModule === 'modulo_sonhos' || habit.sourceModule === 'modulo_alimentacao'
    // Liceu (ADR-018): classes stay out, by the Ofício rule; the study session counts, like Idiomas.
    || (habit.sourceModule === 'modulo_liceu' && habit.sourceRefId === 'aulas')
    // Bestiário (ADR-030): the pets' daily routine, like Hydration.
    || (habit.sourceModule === 'modulo_bestiario' && habit.sourceRefId === 'rotina')) && typeof habit.id === 'string').map(habit => `habit:${habit.id}`));

  const events: LedgerEvent[] = [];
  const base = { rootId: null, areaId: null, subareaId: null, occurredAt: null, minutes: null } as const;
  for (const close of closes) {
    const day = close.id as string, due = dueOf(close).filter(item => !outsideHarmony.has(item.ref) && !item.since);
    if (!due.length || !due.every(item => done(item.ref, day))) continue;
    for (const where of ELEMENTS) events.push({ ...base, id: `harmony:${day}:${where}`, source: 'harmony', subjectId: null, day, element: where, xp: RESONANCE.harmonyPerElement, ruleset: 'day-harmony-v1' });
  }

  const periods = (name: 'week' | 'month', keyOf: (day: string) => string, length: (key: string) => number, xp: number) => {
    const groups = new Map<string, (typeof closes)[number][]>();
    for (const close of closes) groups.set(keyOf(close.id as string), [...(groups.get(keyOf(close.id as string)) ?? []), close]);
    for (const [period, days] of groups) {
      if (days.length !== length(period)) continue; // not over yet, or not all of it under the rules
      const occurrences = new Map<string, { days: string[]; since: (string | undefined)[]; times: (number | undefined)[]; element: Element | null }>();
      for (const close of days) for (const item of dueOf(close)) {
        if (!item.ref.startsWith('habit:')) continue;
        // Liceu: a day whose classes were all "não teve" leaves the count (ADR-018).
        const aulas = ciclos.get(item.ref.slice('habit:'.length));
        if (aulas?.sourceModule === 'modulo_liceu' && aulas.sourceRefId === 'aulas'
          && diaSemAula(list(core.liceuItens) as unknown as ItemDoLiceu[], list(core.liceuRegistros) as unknown as RegistroDoLiceu[], close.id as string)) continue;
        // Enfermaria: a day the clinic cancelled leaves the count, unless it was done anyway (Matheus, 17/12/2026, ADR-020).
        if (aulas?.sourceModule === MODULO_DA_ENFERMARIA && typeof aulas.sourceRefId === 'string' && !done(item.ref, close.id as string)
          && diaCancelado(list(core.saudeRegistros), aulas.sourceRefId, close.id as string)) continue;
        const entry = occurrences.get(item.ref) ?? { days: [], since: [], times: [], element: element(item.element) };
        entry.days.push(close.id as string);
        entry.since.push(item.since);
        entry.times.push(item.times);
        occurrences.set(item.ref, entry);
      }
      for (const [ref, { days: dueDays, since, times, element: closedIn }] of occurrences) {
        const habitId = ref.slice('habit:'.length), ciclo = ciclos.get(habitId);
        // The Caldeirão pays no milestones (Matheus, 10/12/2026, ADR-011).
        if (ciclo?.sourceModule === 'modulo_alimentacao') continue;
        const where = closedIn ?? (ciclo ? liberado(ciclo) : null);
        // A ciclo with no area earns its milestone too, but it waits in no element until the ciclo gets an area.
        const kept = !closedIn && !!ciclo && semArea(ciclo.areaId);
        if (dueDays.length < 2 || (!where && !kept) || !dueDays.every((day, index) => done(ref, day, since[index], times[index]))) continue;
        const last = dueDays.sort().at(-1)!;
        events.push({ ...base, id: `milestone:${name}:${period}:${habitId}`, source: 'milestone', subjectId: habitId, rootId: habitId, day: last, element: where, xp, ruleset: 'cycle-milestone-v1' });
      }
    }
  };
  periods('week', weekOf, () => 7, RESONANCE.weekMilestone);
  periods('month', day => day.slice(0, 7), daysInMonth, RESONANCE.monthMilestone);
  return events;
}
