/**
 * Format 2 of the saved progress (items 11c + 12d; decisions of Matheus, 01/12/2026).
 *
 * Format 1 saves the main store exactly as the app holds it in memory, so the same facts
 * live in several places and derived values are saved as if they were data. Format 2
 * saves each thing once:
 *
 * - **Entities** (encargos, ciclos, jornadas, obras, rascunhos…) without what they executed
 *   (a ciclo keeps its `completions`/`dailyEntries` lists empty, so their presence is kept).
 * - **`events`**: everything that was executed, in one list. Cycle completions, daily
 *   counter entries, the completion record of an encargo or step, execution logs of
 *   native workouts, journey/obra bonuses, the Clareza do Ar and each closed day (what was
 *   due on it; the Harmonia and the milestones are read from these).
 * - **Nothing derived**: no streaks or points (item 13), no `actions` (rebuilt from encargos and ciclos), no copies of
 *   encargos and ciclos inside journeys and obras (only their ids, in order; a copy whose
 *   original is gone stays whole), no XP balances (the sum of the events), and no stale
 *   copy of the active profile inside `accountDataById`.
 *
 * Only the saved archive changes (account and backup files); the app keeps its memory
 * shape, so `decodeCore` rebuilds it. The workout store is not part of this format yet
 * (item 15). Pure: no stores, storage or network.
 */
import { deriveActions } from './derive-actions';
import { collectLedger, xpByElement } from './ledger';
import { userProgress, withHabitStreaks } from './derived-progress';
import type { Habit, Project, Quest, SequenceMembership, Task } from '@/types';

type Data = Record<string, unknown>;
const record = (value: unknown): value is Data => !!value && typeof value === 'object' && !Array.isArray(value);
const list = (value: unknown): Data[] => Array.isArray(value) ? value.filter(record) : [];
const text = (value: unknown): string | null => typeof value === 'string' && value ? value : null;

export const FORMAT2_SCHEMA_VERSION = 2;
/** The lists of the main store in format 2 (`actions` and `executionLogs` give way to `events`). */
export const FORMAT2_CORE_LISTS = ['events', 'accounts', 'customAreas', 'tasks', 'habits', 'cycleSequences', 'sequenceMemberships', 'commitments', 'projects', 'quests', 'drafts'] as const;
export const FORMAT2_CORE_OBJECTS = ['accountDataById', 'user', 'onboarding', 'customSubareas', 'linkedSubareasByAreaId'] as const;

export type StoredEventKind = 'cycle_completion' | 'daily_entry' | 'task_completion' | 'execution' | 'goal_bonus' | 'clarity' | 'day_close';
export interface StoredEvent {
  /** `<kind>:<id of the record>`. */
  id: string;
  kind: StoredEventKind;
  /** The ciclo, encargo, step or goal it belongs to. */
  subjectId: string | null;
  /** The record itself, as the app holds it. */
  data: Data;
}

/** What a completed encargo or step executed; the encargo keeps its plan and its `isCompleted` state. */
const TASK_COMPLETION_FIELDS = ['completedAt', 'completedScore', 'completionXp', 'actualTimeMinutes'] as const;
const GOAL_BONUS_FIELDS = ['completionBonus', 'resonanceBonus'] as const;
const XP_FIELDS = { fogo: 'xp_fire', agua: 'xp_water', ar: 'xp_air', terra: 'xp_earth' } as const;
/** Computed from the records (item 13, `derived-progress.ts`), never saved: the character's... */
const USER_DERIVED = ['totalScore', 'streak', 'longestStreak', 'level', 'experience', 'experienceToNextLevel'] as const;
/** ...and each ciclo's. */
const HABIT_DERIVED = ['streak', 'longestStreak', 'lastCompletedAt'] as const;
/** What the active profile's entry in `accountDataById` holds (as `captureAccountData` writes it). */
const PROFILE_KEYS = ['executionLogs', 'user', 'onboarding', 'customAreas', 'customSubareas', 'linkedSubareasByAreaId', 'actions', 'tasks', 'habits',
  'cycleSequences', 'sequenceMemberships', 'commitments', 'projects', 'quests', 'drafts'] as const;

/**
 * The order in which the app writes its store (`partialize` in the app store). The device compares
 * the bytes it holds with what it received, so a decoded state follows that order: otherwise each
 * device would send the same content back after every download.
 */
const STORE_ORDER = ['executionLogs', 'accounts', 'currentAccountId', 'accountDataById', 'user', 'onboarding', 'customAreas', 'customSubareas',
  'linkedSubareasByAreaId', 'actions', 'tasks', 'habits', 'cycleSequences', 'sequenceMemberships', 'commitments', 'projects', 'quests', 'drafts'] as const;
const ordered = (item: Data, order: readonly string[]): Data => {
  const out: Data = {};
  for (const key of order) if (Object.hasOwn(item, key)) out[key] = item[key];
  for (const [key, value] of Object.entries(item)) if (!Object.hasOwn(out, key)) out[key] = value;
  return out;
};

const without = (item: Data, keys: readonly string[]): Data => {
  const out: Data = {};
  for (const [key, value] of Object.entries(item)) if (!keys.includes(key)) out[key] = value;
  return out;
};
const pick = (item: Data, keys: readonly string[]): Data => {
  const out: Data = {};
  for (const key of keys) if (Object.hasOwn(item, key)) out[key] = item[key];
  return out;
};

// ---------- encode ----------

function encodeProfile(profile: Data): Data {
  const events: StoredEvent[] = [];
  const add = (kind: StoredEventKind, id: unknown, subjectId: unknown, data: Data) =>
    events.push({ id: `${kind}:${text(id) ?? events.length}`, kind, subjectId: text(subjectId), data });
  const clarity = (item: Data) => { if (record(item.clarityBonus)) add('clarity', item.id, item.id, { clarityBonus: item.clarityBonus }); };

  for (const log of list(profile.executionLogs)) add('execution', log.id, log.subjectId, log);

  const habits = (items: unknown, root: boolean): unknown => Array.isArray(items) ? items.map(item => {
    if (!record(item)) return item;
    for (const completion of list(item.completions)) add('cycle_completion', completion.id, item.id, completion);
    for (const entry of list(item.dailyEntries)) add('daily_entry', entry.id, item.id, entry);
    if (root) clarity(item);
    // The lists stay, empty: what they held is in `events` (an absent list stays absent).
    const out = without(item, [...HABIT_DERIVED, ...(root ? ['clarityBonus'] : [])]);
    for (const key of ['completions', 'dailyEntries']) if (Array.isArray(item[key])) out[key] = [];
    if (Object.hasOwn(item, 'childHabits')) out.childHabits = habits(item.childHabits, false);
    return out;
  }) : items;

  const tasks = (items: unknown, root: boolean): unknown => Array.isArray(items) ? items.map(item => {
    if (!record(item)) return item;
    const completed = item.isCompleted === true;
    if (completed) { const done = pick(item, TASK_COMPLETION_FIELDS); if (Object.keys(done).length) add('task_completion', item.id, item.id, done); }
    if (root) clarity(item);
    const out = without(item, [...(completed ? TASK_COMPLETION_FIELDS : []), ...(root ? ['clarityBonus'] : [])]);
    if (Object.hasOwn(item, 'childItems')) out.childItems = tasks(item.childItems, false);
    return out;
  }) : items;

  const encodedHabits = habits(profile.habits, true), encodedTasks = tasks(profile.tasks, true);
  const ids = (items: unknown) => new Set(list(items).map(item => text(item.id)).filter((id): id is string => !!id));
  const taskIds = ids(profile.tasks), habitIds = ids(profile.habits), questIds = ids(profile.quests);
  /** A copy becomes its id when the original exists; otherwise it stays whole (what the screens showed). */
  const refs = (items: unknown, known: ReadonlySet<string>) => Array.isArray(items)
    ? items.map(item => record(item) && typeof item.id === 'string' && known.has(item.id) ? item.id : item) : items;
  const goal = (item: Data, extra: (out: Data) => void) => {
    const bonus = pick(item, GOAL_BONUS_FIELDS);
    if (Object.keys(bonus).length) add('goal_bonus', item.id, item.id, bonus);
    clarity(item);
    const out = without(item, [...GOAL_BONUS_FIELDS, 'clarityBonus']);
    if (Object.hasOwn(item, 'tasks')) out.tasks = refs(item.tasks, taskIds);
    if (Object.hasOwn(item, 'habits')) out.habits = refs(item.habits, habitIds);
    extra(out);
    return out;
  };
  const quests = Array.isArray(profile.quests) ? profile.quests.map(item => record(item) ? goal(item, () => {}) : item) : profile.quests;
  const projects = Array.isArray(profile.projects) ? profile.projects.map(item => record(item) ? goal(item, out => {
    if (Array.isArray(item.missions)) out.missions = item.missions.map(mission => record(mission) ? {
      ...mission, ...(Object.hasOwn(mission, 'tasks') ? { tasks: refs(mission.tasks, taskIds) } : {}), ...(Object.hasOwn(mission, 'habits') ? { habits: refs(mission.habits, habitIds) } : {}),
    } : mission);
    if (Object.hasOwn(item, 'quests')) out.quests = refs(item.quests, questIds);
  }) : item) : profile.projects;

  const out = without(profile, ['actions', 'executionLogs']);
  if (Object.hasOwn(profile, 'habits')) out.habits = encodedHabits;
  if (Object.hasOwn(profile, 'tasks')) out.tasks = encodedTasks;
  if (Object.hasOwn(profile, 'quests')) out.quests = quests;
  if (Object.hasOwn(profile, 'projects')) out.projects = projects;
  if (record(profile.user)) {
    for (const close of list(profile.user.dayCloses)) add('day_close', close.id, null, close);
    out.user = without(profile.user, [...Object.values(XP_FIELDS), ...USER_DERIVED, 'dayCloses']);
  }
  out.events = events;
  return out;
}

/** The main store's state in format 2. The active profile lives only at the top level. */
export function encodeCore(core: Data): Data {
  const current = text(core.currentAccountId);
  const out = encodeProfile(core);
  if (record(core.accountDataById)) {
    out.accountDataById = Object.fromEntries(Object.entries(core.accountDataById)
      .filter(([id]) => id !== current)
      .map(([id, data]) => [id, record(data) ? encodeProfile(data) : data]));
  }
  return out;
}

// ---------- decode ----------

function decodeProfile(profile: Data, workout: Data | null): Data {
  const groups = new Map<string, Data[]>();
  for (const event of list(profile.events)) {
    const key = `${event.kind}|${text(event.subjectId) ?? ''}`;
    if (!record(event.data)) continue;
    groups.set(key, [...(groups.get(key) ?? []), event.data]);
  }
  const of = (kind: StoredEventKind, subjectId: unknown) => groups.get(`${kind}|${text(subjectId) ?? ''}`) ?? [];
  const merged = (kind: StoredEventKind, subjectId: unknown) => Object.assign({}, ...of(kind, subjectId)) as Data;

  const habits = (items: unknown, root: boolean): unknown => Array.isArray(items) ? items.map(item => {
    if (!record(item)) return item;
    const out: Data = { ...item };
    const completions = of('cycle_completion', item.id), entries = of('daily_entry', item.id);
    if (Object.hasOwn(item, 'completions') || completions.length) out.completions = completions;
    if (Object.hasOwn(item, 'dailyEntries') || entries.length) out.dailyEntries = entries;
    if (root) Object.assign(out, merged('clarity', item.id));
    if (Object.hasOwn(item, 'childHabits')) out.childHabits = habits(item.childHabits, false);
    return out;
  }) : items;
  const tasks = (items: unknown, root: boolean): unknown => Array.isArray(items) ? items.map(item => {
    if (!record(item)) return item;
    const out: Data = { ...item, ...(item.isCompleted === true ? merged('task_completion', item.id) : {}) };
    if (root) Object.assign(out, merged('clarity', item.id));
    if (Object.hasOwn(item, 'childItems')) out.childItems = tasks(item.childItems, false);
    return out;
  }) : items;

  const rawHabits = habits(profile.habits, true);
  // Each ciclo's streak comes from its completions, before any copy of it is made (item 13).
  const decodedHabits = Array.isArray(rawHabits) ? withHabitStreaks(rawHabits as Habit[], list(profile.sequenceMemberships) as unknown as SequenceMembership[]) : rawHabits;
  const decodedTasks = tasks(profile.tasks, true);
  const byId = (items: unknown) => new Map(list(items).filter(item => typeof item.id === 'string').map(item => [item.id as string, item]));
  const taskById = byId(decodedTasks), habitById = byId(decodedHabits);
  const copies = (items: unknown, originals: ReadonlyMap<string, Data>) => Array.isArray(items)
    ? items.flatMap(item => typeof item === 'string' ? (originals.has(item) ? [originals.get(item)] : []) : [item]) : items;
  const goal = (item: Data, extra: (out: Data) => void) => {
    const out: Data = { ...item, ...merged('goal_bonus', item.id), ...merged('clarity', item.id) };
    if (Object.hasOwn(item, 'tasks')) out.tasks = copies(item.tasks, taskById);
    if (Object.hasOwn(item, 'habits')) out.habits = copies(item.habits, habitById);
    extra(out);
    return out;
  };
  const decodedQuests = Array.isArray(profile.quests) ? profile.quests.map(item => record(item) ? goal(item, () => {}) : item) : profile.quests;
  const questById = byId(decodedQuests);
  const decodedProjects = Array.isArray(profile.projects) ? profile.projects.map(item => record(item) ? goal(item, out => {
    if (Array.isArray(item.missions)) out.missions = item.missions.map(mission => record(mission) ? {
      ...mission, ...(Object.hasOwn(mission, 'tasks') ? { tasks: copies(mission.tasks, taskById) } : {}), ...(Object.hasOwn(mission, 'habits') ? { habits: copies(mission.habits, habitById) } : {}),
    } : mission);
    if (Object.hasOwn(item, 'quests')) out.quests = copies(item.quests, questById);
  }) : item) : profile.projects;

  const out = without(profile, ['events']);
  out.executionLogs = list(profile.events).filter(event => event.kind === 'execution' && record(event.data)).map(event => event.data);
  if (Object.hasOwn(profile, 'tasks')) out.tasks = decodedTasks;
  if (Object.hasOwn(profile, 'habits')) out.habits = decodedHabits;
  if (Object.hasOwn(profile, 'quests')) out.quests = decodedQuests;
  if (Object.hasOwn(profile, 'projects')) out.projects = decodedProjects;
  out.actions = deriveActions((Array.isArray(decodedTasks) ? decodedTasks : []) as Task[], (Array.isArray(decodedHabits) ? decodedHabits : []) as Habit[]);
  if (record(profile.user)) {
    // The closed days first: the Harmonia and the milestones are part of the XP.
    const closes = list(profile.events).filter(event => event.kind === 'day_close' && record(event.data)).map(event => event.data as Data);
    const user: Data = { ...profile.user, ...(closes.length ? { dayCloses: closes } : {}) };
    out.user = user;
    const totals = xpByElement(collectLedger({ core: out, workout }));
    const progress = userProgress({ tasks: list(out.tasks) as unknown as Task[], habits: list(out.habits) as unknown as Habit[], projects: list(out.projects) as unknown as Project[], quests: list(out.quests) as unknown as Quest[] });
    out.user = { ...user, ...Object.fromEntries(Object.entries(XP_FIELDS).map(([element, key]) => [key, totals[element as keyof typeof XP_FIELDS]])), ...progress };
  }
  return out;
}

/**
 * The main store's state as the app holds it, from format 2. `fitness` is the workout store's state
 * (its legacy sessions also pay Terra). The active profile's entry in `accountDataById` is rebuilt
 * from the top level, current rather than stale.
 */
export function decodeCore(core: Data, fitness: Data | null): Data {
  const current = text(core.currentAccountId);
  const workoutOf = (profileId: string | null) => {
    const byProfile = record(fitness?.accountDataById) ? fitness.accountDataById : {};
    const data = byProfile[profileId ?? 'local'];
    return record(data) ? data : null;
  };
  const out = decodeProfile(core, workoutOf(current));
  if (record(core.accountDataById)) {
    const profiles: Data = Object.fromEntries(Object.entries(core.accountDataById).map(([id, data]) => [id, record(data) ? ordered(decodeProfile(data, workoutOf(id)), PROFILE_KEYS) : data]));
    if (current && list(core.accounts).some(account => account.id === current)) profiles[current] = pick(out, PROFILE_KEYS);
    out.accountDataById = profiles;
  }
  return ordered(out, STORE_ORDER);
}

// ---------- the guard ----------

/** JSON with sorted keys: the same content always gives the same text. */
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(item => canonicalJson(item === undefined ? null : item)).join(',')}]`;
  if (record(value)) return `{${Object.keys(value).filter(key => value[key] !== undefined).sort().map(key => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(',')}}`;
  return JSON.stringify(value) ?? 'null';
}

/** How many executed records a state holds, outside the stale copy of the active profile. */
function factCount(core: Data): number {
  const current = text(core.currentAccountId);
  const ofProfile = (profile: Data) => {
    let total = list(profile.executionLogs).length;
    const habits = (items: unknown) => list(items).forEach(item => { total += list(item.completions).length + list(item.dailyEntries).length; habits(item.childHabits); });
    const tasks = (items: unknown) => list(items).forEach(item => { if (item.isCompleted === true) total += 1; tasks(item.childItems); });
    habits(profile.habits); tasks(profile.tasks);
    if (record(profile.user)) total += list(profile.user.dayCloses).length;
    return total;
  };
  let total = ofProfile(core);
  if (record(core.accountDataById)) for (const [id, data] of Object.entries(core.accountDataById)) if (id !== current && record(data)) total += ofProfile(data);
  return total;
}

/**
 * Format 2 of `core` only when the way back reproduces it: encoding what decoding gives is the
 * same text, and every executed record is still there. Otherwise `null` (save in format 1).
 */
export function encodeCoreFaithfully(core: Data, fitness: Data | null): Data | null {
  try {
    const encoded = encodeCore(core);
    const decoded = decodeCore(encoded, fitness);
    if (canonicalJson(encodeCore(decoded)) !== canonicalJson(encoded)) return null;
    if (factCount(decoded) !== factCount(core)) return null;
    return encoded;
  } catch {
    return null;
  }
}
