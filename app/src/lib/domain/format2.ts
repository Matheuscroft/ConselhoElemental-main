/**
 * The saved format of the progress (items 11c + 12d; decisions of Matheus, 01/12/2026; the only
 * format since the fresh start of 02/12/2026). The app holds its main store with the same facts in
 * several places and derived values next to the data; what is saved keeps each thing once:
 *
 * - **Entities** (encargos, ciclos, jornadas, obras, rascunhos…) without what they executed
 *   (a ciclo keeps its `completions`/`dailyEntries` lists empty, so their presence is kept).
 * - **`events`**: everything that was executed, in one list. Cycle completions, daily
 *   counter entries, the completion record of an encargo or step, execution logs of
 *   native workouts, journey/obra bonuses, the Clareza do Ar and each closed day (what was
 *   due on it; the Harmonia and the milestones are read from these).
 * - **One `actions` list** (D.3 parts 2 and 3, 03/12/2026): encargos and ciclos with their steps,
 *   each saying what it is in `kind` (`task` or `habit`), each step right after its parent and
 *   naming it in `parentId`, as the account's rows. (Copies saved before 04/12/2026, with `tasks`
 *   and `habits` apart, are no longer read; every device had opened this version.)
 * - **Nothing derived**: no streaks or points (item 13), no `actions` (rebuilt from encargos and ciclos), no copies of
 *   encargos and ciclos inside journeys and obras (only their ids, in order; a copy whose
 *   original is gone stays whole), no XP balances (the sum of the events), and no stale
 *   copy of anything.
 *
 * Only the saved archive has this shape (account, exported and safety copies); the app keeps its
 * memory shape, so `decodeCore` rebuilds it. The workout store is saved as it is held (it already
 * keeps each thing once). Pure: no stores, storage or network.
 */
import { deriveActions } from './derive-actions';
import { collectLedger, xpByElement } from './ledger';
import { userProgress, withHabitStreaks } from './derived-progress';
import type { Habit, Project, Quest, SequenceMembership, Task } from '@/types';
import { canonicalJson } from '@/lib/core/canonical-json';

type Data = Record<string, unknown>;
const record = (value: unknown): value is Data => !!value && typeof value === 'object' && !Array.isArray(value);
const list = (value: unknown): Data[] => Array.isArray(value) ? value.filter(record) : [];
const text = (value: unknown): string | null => typeof value === 'string' && value ? value : null;

export const FORMAT2_SCHEMA_VERSION = 2;
/** The lists of the main store in format 2 (`actions` and `executionLogs` give way to `events`). */
export const FORMAT2_CORE_LISTS = ['events', 'customAreas', 'actions', 'cycleSequences', 'sequenceMemberships', 'commitments', 'projects', 'quests', 'drafts'] as const;
/** What an entry of `actions` is. */
export const ACTION_KINDS = { task: 'tasks', habit: 'habits' } as const;
export const FORMAT2_CORE_OBJECTS = ['user', 'onboarding', 'customSubareas'] as const;

export type StoredEventKind = 'cycle_completion' | 'daily_entry' | 'task_completion' | 'execution' | 'goal_bonus' | 'clarity' | 'day_close' | 'kept_points';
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
const CLARITY_FIELDS = ['clarityBonus', 'planningBonus'] as const;
const XP_FIELDS = { fogo: 'xp_fire', agua: 'xp_water', ar: 'xp_air', terra: 'xp_earth' } as const;
/** Computed from the records (item 13, `derived-progress.ts`), never saved: the character's... */
const USER_DERIVED = ['totalScore', 'streak', 'longestStreak', 'level', 'experience', 'experienceToNextLevel'] as const;
/** ...and each ciclo's. */
const HABIT_DERIVED = ['streak', 'longestStreak', 'lastCompletedAt'] as const;
/**
 * The order in which the app writes its store (`partialize` in the app store). The device compares
 * the bytes it holds with what it received, so a decoded state follows that order: otherwise each
 * device would send the same content back after every download.
 */
const STORE_ORDER = ['executionLogs', 'user', 'onboarding', 'customAreas', 'customSubareas',
  'actions', 'tasks', 'habits', 'cycleSequences', 'sequenceMemberships', 'commitments', 'projects', 'quests', 'drafts', 'books', 'mares', 'workJobs', 'workExceptions', 'workShifts', 'sleepEntries', 'foodEntries', 'pantryFoods', 'idiomas', 'leiturasDoOraculo', 'notasDoOraculo', 'tiragensDoOraculo', 'cuidadosDoBaralho', 'estudoDoOraculo', 'baralhosDoOraculo', 'consultasDoOraculo', 'metasDoCeu', 'pessoasDoAstrolabio', 'diarioDoCeu', 'cofreItens', 'cofreLancamentos', 'leiturasDosChakras', 'liceuItens', 'liceuRegistros', 'lacosItens', 'lacosMomentos', 'saudeItens', 'saudeRegistros', 'atelieItens', 'atelieRegistros', 'moradaItens', 'moradaRegistros', 'espelhoItens', 'arcadiaItens', 'arcadiaRegistros', 'listasItens', 'alimentosEmCasa', 'jardimItens', 'jardimRegistros', 'bestiarioItens', 'bestiarioRegistros', 'altarItens', 'altarRegistros'] as const;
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

// ---------- steps ----------

type StepList = 'childItems' | 'childHabits';
/**
 * Encargos or ciclos with their steps, flat: each item, then its steps, without the step list; a
 * step names its parent in `parentId`. A list already flat comes back the same. `steps` holds
 * the ids of the steps (an item whose `parentId` is an item before it).
 */
function flatSteps(items: unknown, key: StepList): { flat: unknown; steps: Set<string> } {
  const steps = new Set<string>();
  if (!Array.isArray(items)) return { flat: items, steps };
  const flat: unknown[] = [], seen = new Set<string>();
  const walk = (list: unknown[], parentId: string | null) => list.forEach(item => {
    if (!record(item)) { flat.push(item); return; }
    const out = without(item, [key]);
    if (parentId !== null) out.parentId = parentId;
    const id = text(item.id), parent = text(out.parentId);
    if (id && parent && seen.has(parent)) steps.add(id);
    if (id) seen.add(id);
    flat.push(out);
    if (Array.isArray(item[key])) walk(item[key] as unknown[], id);
  });
  walk(items, null);
  return { flat, steps };
}

/** The other way: each step back inside its parent; every item gets its step list. */
function nestSteps(flat: unknown, key: StepList, steps: ReadonlySet<string>): unknown {
  if (!Array.isArray(flat)) return flat;
  const byId = new Map<string, Data>(), roots: unknown[] = [];
  for (const item of flat) {
    if (!record(item)) { roots.push(item); continue; }
    const out: Data = { ...item, [key]: [] };
    const id = text(item.id), parent = text(item.parentId);
    if (id && steps.has(id) && parent && byId.has(parent)) (byId.get(parent)![key] as unknown[]).push(out);
    else roots.push(out);
    if (id) byId.set(id, out);
  }
  return roots;
}

// ---------- encode ----------

function encodeProfile(profile: Data): Data {
  const events: StoredEvent[] = [];
  const add = (kind: StoredEventKind, id: unknown, subjectId: unknown, data: Data) =>
    events.push({ id: `${kind}:${text(id) ?? events.length}`, kind, subjectId: text(subjectId), data });
  // The Clareza do Planejamento of an encargo (ADR-009) travels in the same event as the Clareza do Ar: no new kind on the server.
  const clarity = (item: Data) => { if (record(item.clarityBonus) || record(item.planningBonus)) add('clarity', item.id, item.id, pick(item, CLARITY_FIELDS)); };

  for (const log of list(profile.executionLogs)) add('execution', log.id, log.subjectId, log);

  const habits = (items: unknown): unknown => {
    const { flat, steps } = flatSteps(items, 'childHabits');
    return Array.isArray(flat) ? flat.map(item => {
      if (!record(item)) return item;
      const root = !steps.has(text(item.id) ?? '');
      for (const completion of list(item.completions)) add('cycle_completion', completion.id, item.id, completion);
      for (const entry of list(item.dailyEntries)) add('daily_entry', entry.id, item.id, entry);
      if (root) clarity(item);
      // The lists stay, empty: what they held is in `events` (an absent list stays absent).
      const out = without(item, [...HABIT_DERIVED, ...(root ? CLARITY_FIELDS : [])]);
      for (const key of ['completions', 'dailyEntries']) if (Array.isArray(item[key])) out[key] = [];
      return out;
    }) : flat;
  };

  const tasks = (items: unknown): unknown => {
    const { flat, steps } = flatSteps(items, 'childItems');
    return Array.isArray(flat) ? flat.map(item => {
      if (!record(item)) return item;
      const root = !steps.has(text(item.id) ?? '');
      const completed = item.isCompleted === true;
      if (completed) { const done = pick(item, TASK_COMPLETION_FIELDS); if (Object.keys(done).length) add('task_completion', item.id, item.id, done); }
      if (root) clarity(item);
      return without(item, [...(completed ? TASK_COMPLETION_FIELDS : []), ...(root ? CLARITY_FIELDS : [])]);
    }) : flat;
  };

  const encodedHabits = habits(profile.habits), encodedTasks = tasks(profile.tasks);
  const ids = (items: unknown) => new Set(list(items).map(item => text(item.id)).filter((id): id is string => !!id));
  const taskIds = ids(profile.tasks), habitIds = ids(profile.habits), questIds = ids(profile.quests);
  /** A copy becomes its id when the original exists; otherwise it stays whole (what the screens showed). */
  const refs = (items: unknown, known: ReadonlySet<string>) => Array.isArray(items)
    ? items.map(item => record(item) && typeof item.id === 'string' && known.has(item.id) ? item.id : item) : items;
  const goal = (item: Data, extra: (out: Data) => void) => {
    const bonus = pick(item, GOAL_BONUS_FIELDS);
    if (Object.keys(bonus).length) add('goal_bonus', item.id, item.id, bonus);
    clarity(item);
    const out = without(item, [...GOAL_BONUS_FIELDS, ...CLARITY_FIELDS]);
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

  const out = without(profile, ['actions', 'executionLogs', 'tasks', 'habits']);
  const kinded = (items: unknown, kind: keyof typeof ACTION_KINDS) => Array.isArray(items) ? items.map(item => record(item) ? { kind, ...item } : item) : [];
  out.actions = [...kinded(encodedTasks, 'task'), ...kinded(encodedHabits, 'habit')];
  if (Object.hasOwn(profile, 'quests')) out.quests = quests;
  if (Object.hasOwn(profile, 'projects')) out.projects = projects;
  if (record(profile.user)) {
    for (const close of list(profile.user.dayCloses)) add('day_close', close.id, null, close);
    for (const item of list(profile.user.pontosPreservados)) add('kept_points', item.id, null, item);
    out.user = without(profile.user, [...Object.values(XP_FIELDS), ...USER_DERIVED, 'dayCloses', 'pontosPreservados']);
  }
  out.events = events;
  // Leitura (ADR-006): an empty shelf is not saved, so what was saved before stays as it was.
  if (Array.isArray(out.books) && !out.books.length) delete out.books;
  // Maré (ADR-007): same, an empty list of records is not saved.
  if (Array.isArray(out.mares) && !out.mares.length) delete out.mares;
  // Ofício (ADR-008), Repouso (ADR-010) and Caldeirão (ADR-011): same, empty lists are not saved.
  for (const name of ['workJobs', 'workExceptions', 'workShifts', 'sleepEntries', 'foodEntries', 'pantryFoods', 'idiomas', 'leiturasDoOraculo', 'notasDoOraculo', 'tiragensDoOraculo', 'cuidadosDoBaralho', 'estudoDoOraculo', 'baralhosDoOraculo', 'consultasDoOraculo', 'metasDoCeu', 'pessoasDoAstrolabio', 'diarioDoCeu', 'cofreItens', 'cofreLancamentos', 'leiturasDosChakras', 'liceuItens', 'liceuRegistros', 'lacosItens', 'lacosMomentos', 'saudeItens', 'saudeRegistros', 'atelieItens', 'atelieRegistros', 'moradaItens', 'moradaRegistros', 'espelhoItens', 'arcadiaItens', 'arcadiaRegistros', 'listasItens', 'alimentosEmCasa', 'jardimItens', 'jardimRegistros', 'bestiarioItens', 'bestiarioRegistros', 'altarItens', 'altarRegistros']) if (Array.isArray(out[name]) && !(out[name] as unknown[]).length) delete out[name];
  return out;
}

/** The main store's state in format 2. */
export function encodeCore(core: Data): Data {
  return encodeProfile(core);
}

// ---------- decode ----------

function decodeProfile(saved: Data): Data {
  const ofKind = (kind: string) => list(saved.actions).filter(item => item.kind === kind).map(item => without(item, ['kind']));
  const profile: Data = { ...without(saved, ['actions']), tasks: ofKind('task'), habits: ofKind('habit') };
  const groups = new Map<string, Data[]>();
  for (const event of list(profile.events)) {
    const key = `${event.kind}|${text(event.subjectId) ?? ''}`;
    if (!record(event.data)) continue;
    groups.set(key, [...(groups.get(key) ?? []), event.data]);
  }
  const of = (kind: StoredEventKind, subjectId: unknown) => groups.get(`${kind}|${text(subjectId) ?? ''}`) ?? [];
  const merged = (kind: StoredEventKind, subjectId: unknown) => Object.assign({}, ...of(kind, subjectId)) as Data;

  // Flat (D.3 part 2): each step back inside its parent.
  const habits = (items: unknown): unknown => {
    const { flat, steps } = flatSteps(items, 'childHabits');
    return nestSteps(Array.isArray(flat) ? flat.map(item => {
      if (!record(item)) return item;
      const out: Data = { ...item };
      const completions = of('cycle_completion', item.id), entries = of('daily_entry', item.id);
      if (Object.hasOwn(item, 'completions') || completions.length) out.completions = completions;
      if (Object.hasOwn(item, 'dailyEntries') || entries.length) out.dailyEntries = entries;
      if (!steps.has(text(item.id) ?? '')) Object.assign(out, merged('clarity', item.id));
      return out;
    }) : flat, 'childHabits', steps);
  };
  const tasks = (items: unknown): unknown => {
    const { flat, steps } = flatSteps(items, 'childItems');
    return nestSteps(Array.isArray(flat) ? flat.map(item => {
      if (!record(item)) return item;
      const out: Data = { ...item, ...(item.isCompleted === true ? merged('task_completion', item.id) : {}) };
      if (!steps.has(text(item.id) ?? '')) Object.assign(out, merged('clarity', item.id));
      return out;
    }) : flat, 'childItems', steps);
  };

  const rawHabits = habits(profile.habits);
  // Each ciclo's streak comes from its completions, before any copy of it is made (item 13).
  const decodedHabits = Array.isArray(rawHabits) ? withHabitStreaks(rawHabits as Habit[], list(profile.sequenceMemberships) as unknown as SequenceMembership[]) : rawHabits;
  const decodedTasks = tasks(profile.tasks);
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
  // Always there for the app, so a progress without books never keeps the ones held before it.
  out.books = Array.isArray(profile.books) ? profile.books : [];
  out.mares = Array.isArray(profile.mares) ? profile.mares : [];
  for (const name of ['workJobs', 'workExceptions', 'workShifts', 'sleepEntries', 'foodEntries', 'pantryFoods', 'idiomas', 'leiturasDoOraculo', 'notasDoOraculo', 'tiragensDoOraculo', 'cuidadosDoBaralho', 'estudoDoOraculo', 'baralhosDoOraculo', 'consultasDoOraculo', 'metasDoCeu', 'pessoasDoAstrolabio', 'diarioDoCeu', 'cofreItens', 'cofreLancamentos', 'leiturasDosChakras', 'liceuItens', 'liceuRegistros', 'lacosItens', 'lacosMomentos', 'saudeItens', 'saudeRegistros', 'atelieItens', 'atelieRegistros', 'moradaItens', 'moradaRegistros', 'espelhoItens', 'arcadiaItens', 'arcadiaRegistros', 'listasItens', 'alimentosEmCasa', 'jardimItens', 'jardimRegistros', 'bestiarioItens', 'bestiarioRegistros', 'altarItens', 'altarRegistros']) out[name] = Array.isArray(profile[name]) ? profile[name] : [];
  out.tasks = decodedTasks;
  out.habits = decodedHabits;
  if (Object.hasOwn(profile, 'quests')) out.quests = decodedQuests;
  if (Object.hasOwn(profile, 'projects')) out.projects = decodedProjects;
  out.actions = deriveActions((Array.isArray(decodedTasks) ? decodedTasks : []) as Task[], (Array.isArray(decodedHabits) ? decodedHabits : []) as Habit[]);
  if (record(profile.user)) {
    // The closed days first: the Harmonia and the milestones are part of the XP.
    const closes = list(profile.events).filter(event => event.kind === 'day_close' && record(event.data)).map(event => event.data as Data);
    const guardados = list(profile.events).filter(event => event.kind === 'kept_points' && record(event.data)).map(event => event.data as Data);
    const user: Data = { ...profile.user, ...(closes.length ? { dayCloses: closes } : {}), ...(guardados.length ? { pontosPreservados: guardados } : {}) };
    out.user = user;
    const totals = xpByElement(collectLedger({ core: out }));
    const progress = userProgress({ tasks: list(out.tasks) as unknown as Task[], habits: list(out.habits) as unknown as Habit[], projects: list(out.projects) as unknown as Project[], quests: list(out.quests) as unknown as Quest[], user });
    out.user = { ...user, ...Object.fromEntries(Object.entries(XP_FIELDS).map(([element, key]) => [key, totals[element as keyof typeof XP_FIELDS]])), ...progress };
  }
  return out;
}

/** The main store's state as the app holds it, from format 2. */
export function decodeCore(core: Data): Data {
  return ordered(decodeProfile(core), STORE_ORDER);
}

// ---------- the guard ----------

export { canonicalJson } from '@/lib/core/canonical-json';

/** How many executed records a state holds. */
function factCount(core: Data): number {
  const ofProfile = (profile: Data) => {
    let total = list(profile.executionLogs).length;
    const habits = (items: unknown) => list(items).forEach(item => { total += list(item.completions).length + list(item.dailyEntries).length; habits(item.childHabits); });
    const tasks = (items: unknown) => list(items).forEach(item => { if (item.isCompleted === true) total += 1; tasks(item.childItems); });
    habits(profile.habits); tasks(profile.tasks);
    if (record(profile.user)) total += list(profile.user.dayCloses).length;
    return total;
  };
  return ofProfile(core);
}

/**
 * Format 2 of `core` only when the way back reproduces it: encoding what decoding gives is the
 * same text, and every executed record is still there. Otherwise `null`: the progress is not saved.
 */
export function encodeCoreFaithfully(core: Data): Data | null {
  try {
    const encoded = encodeCore(core);
    const decoded = decodeCore(encoded);
    if (canonicalJson(encodeCore(decoded)) !== canonicalJson(encoded)) return null;
    if (factCount(decoded) !== factCount(core)) return null;
    return encoded;
  } catch {
    return null;
  }
}
