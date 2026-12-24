/**
 * Stage 1 of the per-record sync (ADR-005, docs/04-ADRs/ADR-005-Sincronizacao-Por-Registro.md):
 * the saved progress (format 2, `src/lib/domain/format2.ts`) as one row per record, and back.
 *
 * - The tables carry the names of the canonical model (docs/01-Domain-Core/00-Entidades.md):
 *   encargos, ciclos and their steps are `actions` (`kind`, `parent_id`); journeys, obras and
 *   missions are `goals`; what a goal contains is a `goal_items` link; everything executed is
 *   one `events` row; the Treinos have their own tables.
 * - A row's `data` is the record as the app saves it, without what became rows of its own (the
 *   missions of an obra, the items of a goal). `$lists` names the lists that were taken out, so an
 *   empty list and an absent one come back as they were. Encargos and ciclos come flat (D.3
 *   part 2), each step naming its parent, and their rows carry no lists.
 * - Both ways are pure, and the way back reproduces the same format 2 content (`recordsFaithfully`):
 *   a progress that does not come back exactly is not turned into rows.
 */
import { canonicalJson } from '@/lib/domain/format2';

type Data = Record<string, unknown>;
const record = (value: unknown): value is Data => !!value && typeof value === 'object' && !Array.isArray(value);

export const SYNC_TABLES = ['profile', 'actions', 'goals', 'goal_items', 'sequences', 'sequence_items', 'events', 'drafts',
  'custom_areas', 'workout_exercises', 'workout_templates', 'workout_sessions', 'body_measurements', 'workout_ratings', 'books', 'mood_entries',
  'work_jobs', 'work_exceptions', 'work_shifts', 'sleep_entries', 'food_entries', 'pantry_foods', 'languages', 'oracle_entries', 'period_goals', 'astro_entries',
  'finance_items', 'finance_entries', 'chakra_entries', 'study_items', 'study_records', 'bond_items', 'bond_records', 'health_items', 'health_records', 'art_items', 'art_records', 'home_items', 'home_records', 'self_care_items', 'leisure_items', 'leisure_records', 'list_items', 'pantry_stock', 'plant_items', 'plant_records', 'pet_items', 'pet_records', 'practice_items', 'practice_records'] as const;
export type SyncTable = typeof SYNC_TABLES[number];

export interface SyncRow {
  table: SyncTable;
  /** Unique within its table; the id the app already gives the record. */
  id: string;
  /** What it is inside its table (`task`/`habit`, `journey`/`work`/`mission`, an event kind…). */
  kind: string | null;
  /** The record it belongs to: a step's encargo or ciclo, a mission's obra, a link's goal, an event's subject. */
  parentId: string | null;
  /** Order among the rows with the same table, kind and parent. */
  position: number;
  data: Data;
}
export interface SavedStates { core: Data; fitness: Data }

export class RecordShapeError extends Error {
  constructor(message: string) { super(message); this.name = 'RecordShapeError'; }
}
const fail = (message: string): never => { throw new RecordShapeError(message); };
const LISTS = '$lists';
const SUBAREA_KEYS = '$subareaKeys';
const PROFILE_ID = 'profile';
const ACTIVE_SESSION_ID = 'active';
const checkinId = (habitId: string) => `checkin:${habitId}`;

const items = (value: unknown, where: string): Data[] => {
  if (!Array.isArray(value)) fail(`${where} não é uma lista`);
  return (value as unknown[]).map((item, index) => record(item) ? item : fail(`${where}[${index}] não é um registro`));
};
const idOf = (item: Data, where: string, key = 'id'): string =>
  typeof item[key] === 'string' && (item[key] as string).length ? item[key] as string : fail(`${where} sem ${key}`);
const own = (data: Data, where: string) => {
  for (const key of Object.keys(data)) if (key.startsWith('$')) fail(`${where} tem um campo reservado (${key})`);
};
/** The record without the given lists, noting which of them it had. */
const strip = (item: Data, lists: readonly string[]): Data => {
  const out: Data = {}, taken: string[] = [];
  for (const [key, value] of Object.entries(item)) {
    if (lists.includes(key)) taken.push(key); else out[key] = value;
  }
  if (taken.length) out[LISTS] = taken;
  return out;
};
const listsOf = (data: Data): string[] => Array.isArray(data[LISTS]) ? data[LISTS] as string[] : [];
const unmark = (data: Data): Data => {
  const out: Data = {};
  for (const [key, value] of Object.entries(data)) if (key !== LISTS && key !== SUBAREA_KEYS) out[key] = value;
  return out;
};

// ---------- format 2 → rows ----------

/** The saved progress as rows. Throws `RecordShapeError` when a record has no id or an id repeats. */
export function toRecords(states: SavedStates): SyncRow[] {
  const { core, fitness } = states;
  const rows: SyncRow[] = [];
  const seen = new Set<string>();
  const add = (table: SyncTable, id: string, kind: string | null, parentId: string | null, position: number, data: Data) => {
    const key = `${table}|${id}`;
    if (seen.has(key)) fail(`${table}: o id ${id} aparece duas vezes`);
    seen.add(key);
    rows.push({ table, id, kind, parentId, position, data });
  };

  // Encargos and ciclos, flat: a step is an item whose `parentId` is an item before it.
  const tree = (list: unknown, kind: 'task' | 'habit', where: string) => {
    const children = kind === 'task' ? 'childItems' : 'childHabits';
    const seen = new Set<string>(), count = new Map<string | null, number>();
    items(list, where).forEach(item => {
      const id = idOf(item, where); own(item, where);
      const parentId = typeof item.parentId === 'string' && seen.has(item.parentId) ? item.parentId : null;
      const position = count.get(parentId) ?? 0;
      count.set(parentId, position + 1);
      add('actions', id, kind, parentId, position, strip(item, [children]));
      seen.add(id);
    });
  };
  // One `actions` list, each entry saying what it is (D.3 part 3); the row's kind, not in its data.
  const actions = items(core.actions, 'actions');
  for (const item of actions) if (item.kind !== 'task' && item.kind !== 'habit') fail(`actions: ${String(item.id)} sem kind conhecido`);
  const ofKind = (kind: string) => actions.filter(item => item.kind === kind).map(item => { const rest = { ...item }; delete rest.kind; return rest; });
  tree(ofKind('task'), 'task', 'actions');
  tree(ofKind('habit'), 'habit', 'actions');

  // Journeys, obras and missions; what each holds becomes a link (or a whole copy whose original is gone).
  const links = (goalId: string, goal: Data, lists: readonly string[]) => {
    for (const list of lists) {
      if (!Object.hasOwn(goal, list)) continue;
      if (!Array.isArray(goal[list])) fail(`${goalId}.${list} não é uma lista`);
      (goal[list] as unknown[]).forEach((entry, index) => {
        if (typeof entry === 'string') add('goal_items', `${goalId}|${list}|${entry}`, list, goalId, index, { itemId: entry });
        else if (record(entry)) add('goal_items', `${goalId}|${list}|copy:${idOf(entry, `${goalId}.${list}`)}`, list, goalId, index, { copy: entry });
        else fail(`${goalId}.${list}[${index}] não é um item`);
      });
    }
  };
  items(core.quests, 'quests').forEach((quest, index) => {
    const id = idOf(quest, 'quests'); own(quest, 'quests');
    add('goals', id, 'journey', null, index, strip(quest, ['tasks', 'habits']));
    links(id, quest, ['tasks', 'habits']);
  });
  items(core.projects, 'projects').forEach((project, index) => {
    const id = idOf(project, 'projects'); own(project, 'projects');
    add('goals', id, 'work', null, index, strip(project, ['tasks', 'habits', 'missions', 'quests']));
    links(id, project, ['tasks', 'habits', 'quests']);
    if (Object.hasOwn(project, 'missions')) items(project.missions, `${id}.missions`).forEach((mission, position) => {
      const missionId = idOf(mission, `${id}.missions`); own(mission, `${id}.missions`);
      add('goals', missionId, 'mission', id, position, strip(mission, ['tasks', 'habits']));
      links(missionId, mission, ['tasks', 'habits']);
    });
  });

  items(core.cycleSequences, 'cycleSequences').forEach((item, index) => add('sequences', idOf(item, 'cycleSequences'), 'rotation', null, index, item));
  items(core.commitments, 'commitments').forEach((item, index) => add('sequences', idOf(item, 'commitments'), 'commitment', null, index, item));
  items(core.sequenceMemberships, 'sequenceMemberships').forEach((item, index) =>
    add('sequence_items', idOf(item, 'sequenceMemberships'), null, typeof item.sequenceId === 'string' ? item.sequenceId : null, index, item));
  items(core.events, 'events').forEach((event, index) => {
    if (typeof event.kind !== 'string' || !record(event.data)) fail(`events[${index}] incompleto`);
    add('events', idOf(event, 'events'), event.kind as string, typeof event.subjectId === 'string' ? event.subjectId : null, index, event.data as Data);
  });
  items(core.drafts, 'drafts').forEach((item, index) => add('drafts', idOf(item, 'drafts'), null, null, index, item));
  // Leitura (ADR-006): the list is only there once there is a book.
  items(core.books ?? [], 'books').forEach((item, index) => add('books', idOf(item, 'books'), null, null, index, item));
  // Maré (ADR-007): a record of mood, one row each; the list is only there once there is one.
  items(core.mares ?? [], 'mares').forEach((item, index) => add('mood_entries', idOf(item, 'mares'), null, null, index, item));
  // Ofício (ADR-008): jobs, exceptions and recorded shifts, one row each; the lists are only there once there is one.
  items(core.workJobs ?? [], 'workJobs').forEach((item, index) => add('work_jobs', idOf(item, 'workJobs'), null, null, index, item));
  items(core.workExceptions ?? [], 'workExceptions').forEach((item, index) => add('work_exceptions', idOf(item, 'workExceptions'), null, null, index, item));
  items(core.workShifts ?? [], 'workShifts').forEach((item, index) => add('work_shifts', idOf(item, 'workShifts'), null, null, index, item));
  // Repouso (ADR-010): nights and naps, one row each; the list is only there once there is one.
  items(core.sleepEntries ?? [], 'sleepEntries').forEach((item, index) => add('sleep_entries', idOf(item, 'sleepEntries'), null, null, index, item));
  // Caldeirão (ADR-011): one row per food entry and per pantry food.
  items(core.foodEntries ?? [], 'foodEntries').forEach((item, index) => add('food_entries', idOf(item, 'foodEntries'), null, null, index, item));
  items(core.pantryFoods ?? [], 'pantryFoods').forEach((item, index) => add('pantry_foods', idOf(item, 'pantryFoods'), null, null, index, item));
  // Idiomas (ADR-012): one row per language, with its topic marks and own topics.
  items(core.idiomas ?? [], 'idiomas').forEach((item, index) => add('languages', idOf(item, 'idiomas'), null, null, index, item));
  // Oráculo (ADR-014): one row per tarot reading, per card note, per own spread and per deck care entry.
  items(core.leiturasDoOraculo ?? [], 'leiturasDoOraculo').forEach((item, index) => add('oracle_entries', idOf(item, 'leiturasDoOraculo'), 'leitura', null, index, item));
  items(core.notasDoOraculo ?? [], 'notasDoOraculo').forEach((item, index) => add('oracle_entries', idOf(item, 'notasDoOraculo'), 'nota', null, index, item));
  items(core.tiragensDoOraculo ?? [], 'tiragensDoOraculo').forEach((item, index) => add('oracle_entries', idOf(item, 'tiragensDoOraculo'), 'tiragem', null, index, item));
  items(core.cuidadosDoBaralho ?? [], 'cuidadosDoBaralho').forEach((item, index) => add('oracle_entries', idOf(item, 'cuidadosDoBaralho'), 'baralho', null, index, item));
  items(core.estudoDoOraculo ?? [], 'estudoDoOraculo').forEach((item, index) => add('oracle_entries', idOf(item, 'estudoDoOraculo'), 'estudo', null, index, item));
  // Outras artes (ADR-031, fase 9): runas, I Ching, números e as que a pessoa só registra.
  items(core.consultasDoOraculo ?? [], 'consultasDoOraculo').forEach((item, index) => add('oracle_entries', idOf(item, 'consultasDoOraculo'), 'consulta', null, index, item));
  // Meus baralhos: o mesmo tipo `baralho` do cuidado, separado pelo prefixo do id (sem migração).
  items(core.baralhosDoOraculo ?? [], 'baralhosDoOraculo').forEach((item, index) => add('oracle_entries', idOf(item, 'baralhosDoOraculo'), 'baralho', null, index, item));
  // Metas da estação, do signo e da Lua (ADR-015): one row per goal; the id is the period's, the same in every device.
  items(core.metasDoCeu ?? [], 'metasDoCeu').forEach((item, index) => add('period_goals', idOf(item, 'metasDoCeu'), idOf(item, 'metasDoCeu', 'tipo'), null, index, item));
  // Astrolábio (ADR-013): one row per person whose chart is compared with the owner's.
  items(core.pessoasDoAstrolabio ?? [], 'pessoasDoAstrolabio').forEach((item, index) => add('astro_entries', idOf(item, 'pessoasDoAstrolabio'), 'pessoa', null, index, item));
  // Diário do céu (ADR-013, fase 4b): one row per day; the id is the day, the same in every device.
  items(core.diarioDoCeu ?? [], 'diarioDoCeu').forEach((item, index) => add('astro_entries', idOf(item, 'diarioDoCeu'), 'diario', null, index, item));
  // Cofre (ADR-016): one row per income, bill, subscription or debt, and one per money movement or typed balance.
  items(core.cofreItens ?? [], 'cofreItens').forEach((item, index) => add('finance_items', idOf(item, 'cofreItens'), idOf(item, 'cofreItens', 'kind'), null, index, item));
  items(core.cofreLancamentos ?? [], 'cofreLancamentos').forEach((item, index) => add('finance_entries', idOf(item, 'cofreLancamentos'), idOf(item, 'cofreLancamentos', 'kind'), null, index, item));
  // Chakras (ADR-017): one row per reading. What the next phases keep in the same list says so in `tipo`.
  items(core.leiturasDosChakras ?? [], 'leiturasDosChakras').forEach((item, index) => add('chakra_entries', idOf(item, 'leiturasDosChakras'), item.tipo === 'pratica' || item.tipo === 'nota' ? item.tipo : 'leitura', null, index, item));
  // Liceu (ADR-018): what is registered in one table, what happens (classes, study minutes) in another.
  items(core.liceuItens ?? [], 'liceuItens').forEach((item, index) => add('study_items', idOf(item, 'liceuItens'), idOf(item, 'liceuItens', 'kind'), typeof item.paiId === 'string' ? item.paiId : null, index, item));
  items(core.liceuRegistros ?? [], 'liceuRegistros').forEach((item, index) => add('study_records', idOf(item, 'liceuRegistros'), idOf(item, 'liceuRegistros', 'kind'), typeof item.paiId === 'string' ? item.paiId : null, index, item));
  // Ateliê (ADR-022): arts, works, events and the rest in one table; practice sessions in another.
  items(core.atelieItens ?? [], 'atelieItens').forEach((item, index) => add('art_items', idOf(item, 'atelieItens'), idOf(item, 'atelieItens', 'kind'), typeof item.paiId === 'string' ? item.paiId : null, index, item));
  items(core.atelieRegistros ?? [], 'atelieRegistros').forEach((item, index) => add('art_records', idOf(item, 'atelieRegistros'), idOf(item, 'atelieRegistros', 'kind'), typeof item.paiId === 'string' ? item.paiId : null, index, item));
  // Morada (ADR-026): goods, cares and cleaning lists in one table; care history and cleanings in another.
  items(core.moradaItens ?? [], 'moradaItens').forEach((item, index) => add('home_items', idOf(item, 'moradaItens'), idOf(item, 'moradaItens', 'kind'), typeof item.paiId === 'string' ? item.paiId : null, index, item));
  items(core.moradaRegistros ?? [], 'moradaRegistros').forEach((item, index) => add('home_records', idOf(item, 'moradaRegistros'), idOf(item, 'moradaRegistros', 'kind'), typeof item.paiId === 'string' ? item.paiId : null, index, item));
  // Espelho (ADR-024): settings, maintenances and routines in one table (phase 1 has no records of its own).
  items(core.espelhoItens ?? [], 'espelhoItens').forEach((item, index) => add('self_care_items', idOf(item, 'espelhoItens'), idOf(item, 'espelhoItens', 'kind'), null, index, item));
  // Arcádia (ADR-025): the wish list (and, later, the person's own limits) in one table; leisure moments in the other.
  items(core.arcadiaItens ?? [], 'arcadiaItens').forEach((item, index) => add('leisure_items', idOf(item, 'arcadiaItens'), idOf(item, 'arcadiaItens', 'kind'), null, index, item));
  items(core.arcadiaRegistros ?? [], 'arcadiaRegistros').forEach((item, index) => add('leisure_records', idOf(item, 'arcadiaRegistros'), idOf(item, 'arcadiaRegistros', 'kind'), null, index, item));
  // Listas (ADR-028): lists, items, usual purchases and wishes in one table; an item names its list.
  items(core.jardimItens ?? [], 'jardimItens').forEach((item, index) => add('plant_items', idOf(item, 'jardimItens'), idOf(item, 'jardimItens', 'kind'), typeof item.paiId === 'string' ? item.paiId : null, index, item));
  items(core.jardimRegistros ?? [], 'jardimRegistros').forEach((item, index) => add('plant_records', idOf(item, 'jardimRegistros'), idOf(item, 'jardimRegistros', 'kind'), typeof item.paiId === 'string' ? item.paiId : null, index, item));
  items(core.bestiarioItens ?? [], 'bestiarioItens').forEach((item, index) => add('pet_items', idOf(item, 'bestiarioItens'), idOf(item, 'bestiarioItens', 'kind'), typeof item.paiId === 'string' ? item.paiId : null, index, item));
  items(core.bestiarioRegistros ?? [], 'bestiarioRegistros').forEach((item, index) => add('pet_records', idOf(item, 'bestiarioRegistros'), idOf(item, 'bestiarioRegistros', 'kind'), typeof item.paiId === 'string' ? item.paiId : null, index, item));
  // Altar (ADR-031): paths and rituals in one table; what was done and the hunches in another. Neutral table names on purpose.
  items(core.altarItens ?? [], 'altarItens').forEach((item, index) => add('practice_items', idOf(item, 'altarItens'), idOf(item, 'altarItens', 'kind'), null, index, item));
  items(core.altarRegistros ?? [], 'altarRegistros').forEach((item, index) => add('practice_records', idOf(item, 'altarRegistros'), idOf(item, 'altarRegistros', 'kind'), typeof item.paiId === 'string' ? item.paiId : null, index, item));
  items(core.listasItens ?? [], 'listasItens').forEach((item, index) => add('list_items', idOf(item, 'listasItens'), idOf(item, 'listasItens', 'kind'), typeof item.paiId === 'string' ? item.paiId : null, index, item));
  items(core.alimentosEmCasa ?? [], 'alimentosEmCasa').forEach((item, index) => add('pantry_stock', idOf(item, 'alimentosEmCasa'), null, null, index, item));
  // Laços (ADR-019): people and groups in one table, moments in another.
  items(core.lacosItens ?? [], 'lacosItens').forEach((item, index) => add('bond_items', idOf(item, 'lacosItens'), idOf(item, 'lacosItens', 'kind'), null, index, item));
  items(core.lacosMomentos ?? [], 'lacosMomentos').forEach((item, index) => add('bond_records', idOf(item, 'lacosMomentos'), idOf(item, 'lacosMomentos', 'kind'), null, index, item));
  // Enfermaria (ADR-020): problems and professionals in one table; appointments, cycle days and notes in another.
  items(core.saudeItens ?? [], 'saudeItens').forEach((item, index) => add('health_items', idOf(item, 'saudeItens'), idOf(item, 'saudeItens', 'kind'), null, index, item));
  items(core.saudeRegistros ?? [], 'saudeRegistros').forEach((item, index) => add('health_records', idOf(item, 'saudeRegistros'), idOf(item, 'saudeRegistros', 'kind'), null, index, item));
  items(core.customAreas, 'customAreas').forEach((item, index) => add('custom_areas', idOf(item, 'customAreas'), 'area', null, index, item));
  if (!record(core.customSubareas)) fail('customSubareas não é um objeto');
  const subareas = core.customSubareas as Data;
  for (const [areaId, list] of Object.entries(subareas)) {
    items(list, `customSubareas.${areaId}`).forEach((item, index) => add('custom_areas', idOf(item, `customSubareas.${areaId}`), 'subarea', areaId, index, item));
  }
  if (!record(core.user) || !record(core.onboarding)) fail('personagem ou apresentação ausente');
  add('profile', PROFILE_ID, null, null, 0, { user: core.user, onboarding: core.onboarding, [SUBAREA_KEYS]: Object.keys(subareas) });

  // Treinos.
  items(fitness.customExercises, 'customExercises').forEach((item, index) => add('workout_exercises', idOf(item, 'customExercises'), null, null, index, item));
  items(fitness.templates, 'templates').forEach((item, index) => add('workout_templates', idOf(item, 'templates'), null, null, index, item));
  items(fitness.nativeHistory, 'nativeHistory').forEach((item, index) => add('workout_sessions', idOf(item, 'nativeHistory'), 'done', null, index, item));
  if (!record(fitness.nativeCheckins)) fail('nativeCheckins não é um objeto');
  Object.entries(fitness.nativeCheckins as Data).forEach(([habitId, session], index) => {
    if (!record(session)) fail(`nativeCheckins.${habitId} não é um registro`);
    add('workout_sessions', checkinId(habitId), 'checkin', habitId, index, session as Data);
  });
  if (fitness.activeNativeSession !== null) {
    if (!record(fitness.activeNativeSession)) fail('activeNativeSession não é um registro');
    add('workout_sessions', ACTIVE_SESSION_ID, 'active', null, 0, fitness.activeNativeSession as Data);
  }
  items(fitness.bodyMeasurements, 'bodyMeasurements').forEach((item, index) => add('body_measurements', idOf(item, 'bodyMeasurements'), null, null, index, item));
  items(fitness.ratings, 'ratings').forEach((item, index) => add('workout_ratings', idOf(item, 'ratings', 'sessionId'), null, null, index, item));
  return rows;
}

// ---------- rows → format 2 ----------

/** The saved progress (format 2 states) from its rows. Rows of a deleted record are not passed in. */
export function fromRecords(rows: readonly SyncRow[]): SavedStates {
  const order = (a: SyncRow, b: SyncRow) => a.position - b.position || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const of = (table: SyncTable, kind?: string | null, parentId?: string | null) => rows
    .filter(row => row.table === table && (kind === undefined || row.kind === kind) && (parentId === undefined || row.parentId === parentId))
    .sort(order);
  const datas = (table: SyncTable, kind?: string | null) => of(table, kind).map(row => row.data);
  const doBaralho = datas('oracle_entries', 'baralho'), ehMeuBaralho = (data: Data) => String(data.id ?? '').startsWith('meu-baralho-');
  const baralhosDoOraculo = doBaralho.filter(ehMeuBaralho), cuidadosDoBaralho = doBaralho.filter(data => !ehMeuBaralho(data));

  /** Flat: each encargo or ciclo, then its steps, each naming its parent (the row's parent). */
  const tree = (kind: 'task' | 'habit'): Data[] => {
    const out: Data[] = [];
    const walk = (parentId: string | null) => of('actions', kind, parentId).forEach(row => {
      const item = unmark(row.data);
      if (row.parentId !== null) item.parentId = row.parentId;
      out.push(item);
      walk(row.id);
    });
    walk(null);
    return out;
  };
  const withLinks = (row: SyncRow, extra: (out: Data, lists: string[]) => void): Data => {
    const lists = listsOf(row.data), out = unmark(row.data);
    for (const list of ['tasks', 'habits', 'quests']) {
      if (lists.includes(list)) out[list] = of('goal_items', list, row.id).map(link => typeof link.data.itemId === 'string' ? link.data.itemId : link.data.copy);
    }
    extra(out, lists);
    return out;
  };
  const profile = rows.find(row => row.table === 'profile' && row.id === PROFILE_ID)?.data ?? fail('personagem ausente');
  const subareaKeys = Array.isArray(profile[SUBAREA_KEYS]) ? profile[SUBAREA_KEYS] as string[] : [];
  const subareas: Data = {};
  for (const areaId of subareaKeys) subareas[areaId] = of('custom_areas', 'subarea', areaId).map(row => row.data);

  const core: Data = {
    events: of('events').map(row => ({ id: row.id, kind: row.kind, subjectId: row.parentId, data: row.data })),
    customAreas: datas('custom_areas', 'area'),
    actions: [...tree('task').map(item => ({ kind: 'task', ...item })), ...tree('habit').map(item => ({ kind: 'habit', ...item }))],
    cycleSequences: datas('sequences', 'rotation'),
    sequenceMemberships: datas('sequence_items'),
    commitments: datas('sequences', 'commitment'),
    projects: of('goals', 'work').map(row => withLinks(row, (out, lists) => {
      if (lists.includes('missions')) out.missions = of('goals', 'mission', row.id).map(mission => withLinks(mission, () => {}));
    })),
    quests: of('goals', 'journey').map(row => withLinks(row, () => {})),
    drafts: datas('drafts'),
    ...(of('books').length ? { books: datas('books') } : {}),
    ...(of('mood_entries').length ? { mares: datas('mood_entries') } : {}),
    ...(of('work_jobs').length ? { workJobs: datas('work_jobs') } : {}),
    ...(of('work_exceptions').length ? { workExceptions: datas('work_exceptions') } : {}),
    ...(of('work_shifts').length ? { workShifts: datas('work_shifts') } : {}),
    ...(of('sleep_entries').length ? { sleepEntries: datas('sleep_entries') } : {}),
    ...(of('food_entries').length ? { foodEntries: datas('food_entries') } : {}),
    ...(of('pantry_foods').length ? { pantryFoods: datas('pantry_foods') } : {}),
    ...(of('languages').length ? { idiomas: datas('languages') } : {}),
    ...(of('oracle_entries', 'leitura').length ? { leiturasDoOraculo: datas('oracle_entries', 'leitura') } : {}),
    ...(of('oracle_entries', 'nota').length ? { notasDoOraculo: datas('oracle_entries', 'nota') } : {}),
    ...(of('oracle_entries', 'tiragem').length ? { tiragensDoOraculo: datas('oracle_entries', 'tiragem') } : {}),
    ...(cuidadosDoBaralho.length ? { cuidadosDoBaralho } : {}),
    ...(baralhosDoOraculo.length ? { baralhosDoOraculo } : {}),
    ...(of('oracle_entries', 'consulta').length ? { consultasDoOraculo: datas('oracle_entries', 'consulta') } : {}),
    ...(of('oracle_entries', 'estudo').length ? { estudoDoOraculo: datas('oracle_entries', 'estudo') } : {}),
    ...(of('period_goals').length ? { metasDoCeu: datas('period_goals') } : {}),
    ...(of('astro_entries', 'pessoa').length ? { pessoasDoAstrolabio: datas('astro_entries', 'pessoa') } : {}),
    ...(of('astro_entries', 'diario').length ? { diarioDoCeu: datas('astro_entries', 'diario') } : {}),
    ...(of('finance_items').length ? { cofreItens: datas('finance_items') } : {}),
    ...(of('finance_entries').length ? { cofreLancamentos: datas('finance_entries') } : {}),
    ...(of('chakra_entries').length ? { leiturasDosChakras: datas('chakra_entries') } : {}),
    ...(of('study_items').length ? { liceuItens: datas('study_items') } : {}),
    ...(of('study_records').length ? { liceuRegistros: datas('study_records') } : {}),
    ...(of('bond_items').length ? { lacosItens: datas('bond_items') } : {}),
    ...(of('bond_records').length ? { lacosMomentos: datas('bond_records') } : {}),
    ...(of('health_items').length ? { saudeItens: datas('health_items') } : {}),
    ...(of('health_records').length ? { saudeRegistros: datas('health_records') } : {}),
    ...(of('art_items').length ? { atelieItens: datas('art_items') } : {}),
    ...(of('art_records').length ? { atelieRegistros: datas('art_records') } : {}),
    ...(of('home_items').length ? { moradaItens: datas('home_items') } : {}),
    ...(of('home_records').length ? { moradaRegistros: datas('home_records') } : {}),
    ...(of('self_care_items').length ? { espelhoItens: datas('self_care_items') } : {}),
    ...(of('leisure_items').length ? { arcadiaItens: datas('leisure_items') } : {}),
    ...(of('leisure_records').length ? { arcadiaRegistros: datas('leisure_records') } : {}),
    ...(of('plant_items').length ? { jardimItens: datas('plant_items') } : {}),
    ...(of('plant_records').length ? { jardimRegistros: datas('plant_records') } : {}),
    ...(of('pet_items').length ? { bestiarioItens: datas('pet_items') } : {}),
    ...(of('pet_records').length ? { bestiarioRegistros: datas('pet_records') } : {}),
    ...(of('practice_items').length ? { altarItens: datas('practice_items') } : {}),
    ...(of('practice_records').length ? { altarRegistros: datas('practice_records') } : {}),
    ...(of('list_items').length ? { listasItens: datas('list_items') } : {}),
    ...(of('pantry_stock').length ? { alimentosEmCasa: datas('pantry_stock') } : {}),
    user: profile.user,
    onboarding: profile.onboarding,
    customSubareas: subareas,
  };
  const checkins: Data = {};
  for (const row of of('workout_sessions', 'checkin')) checkins[row.parentId ?? row.id] = row.data;
  const fitness: Data = {
    customExercises: datas('workout_exercises'),
    templates: datas('workout_templates'),
    activeNativeSession: of('workout_sessions', 'active')[0]?.data ?? null,
    nativeHistory: datas('workout_sessions', 'done'),
    nativeCheckins: checkins,
    bodyMeasurements: datas('body_measurements'),
    ratings: datas('workout_ratings'),
  };
  return { core, fitness };
}

/** The rows of a saved progress only when the way back gives the same content; otherwise `null`. */
export function recordsFaithfully(states: SavedStates): SyncRow[] | null {
  try {
    const rows = toRecords(states);
    const back = fromRecords(rows);
    if (canonicalJson(back.core) !== canonicalJson(states.core) || canonicalJson(back.fitness) !== canonicalJson(states.fitness)) return null;
    return rows;
  } catch (error) {
    if (error instanceof RecordShapeError) return null;
    throw error;
  }
}
