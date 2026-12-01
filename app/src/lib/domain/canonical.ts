/**
 * Canonical read of the progress (item 11b; model in docs/01-Domain-Core/00-Entidades.md).
 *
 * The stored state still has the old shape: encargos in `tasks` (steps in
 * `childItems`), ciclos in `habits` (steps in `childHabits`), copies of both
 * embedded in quests, projects and missions, and a parallel `actions` list.
 * Measured on 01/12/2026, `actions` is an incomplete copy (it misses reorders,
 * duplicates, cycle completions and keeps removed steps), so this adapter reads
 * from `tasks`/`habits` and turns the embedded copies into links.
 *
 * Read-only and pure: it never writes, and works on the raw archive state too.
 * New code (dashboards, the future storage format) reads through it, with one
 * name per concept; old names are translated only here.
 */

type Data = Record<string, unknown>;
const record = (value: unknown): value is Data => !!value && typeof value === 'object' && !Array.isArray(value);
const list = (value: unknown): Data[] => Array.isArray(value) ? value.filter(record) : [];
const text = (value: unknown): string | null => typeof value === 'string' && value.trim() ? value : null;
const num = (value: unknown): number | null => typeof value === 'number' && Number.isFinite(value) ? value : null;

export type ActionKind = 'task' | 'habit';
export type StepType = 'valuable' | 'valueless' | 'note';
export type GoalKind = 'journey' | 'work' | 'mission';

export interface CanonicalAction {
  id: string;
  /** Only on roots: `task` (Encargo) or `habit` (Ciclo). Steps inherit the root's. */
  kind: ActionKind | null;
  parentId: string | null;
  /** Only on steps. */
  stepType: StepType | null;
  title: string;
  notes: string | null;
  elementId: string | null;
  areaId: string | null;
  subareaId: string | null;
  status: 'active' | 'done' | 'paused';
  sortOrder: number;
  /** Encargo: do by (YYYY-MM-DD). */
  dueOn: string | null;
  /** Ciclo: how it repeats, and until when (optional). */
  recurrence: { type: string; config: Data } | null;
  endsOn: string | null;
  planned: { minutes: number | null; effort: number | null; baseValue: number | null };
  sourceModule: string | null;
  sourceRef: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface CanonicalGoal {
  id: string;
  kind: GoalKind;
  /** A mission's grande obra. */
  parentId: string | null;
  title: string;
  notes: string | null;
  elementId: string | null;
  areaId: string | null;
  status: 'active' | 'done' | 'paused';
  dueOn: string | null;
  /** What only this kind uses (reward, bonus, progress…), kept as it is. */
  details: Data;
}

export interface GoalItem { goalId: string; itemId: string; itemType: 'action' | 'goal'; position: number }

export interface CanonicalProgress {
  actions: CanonicalAction[];
  goals: CanonicalGoal[];
  goalItems: GoalItem[];
  /** Inconsistencies found while reading (stale embedded copies, items only inside a goal…). */
  issues: string[];
}

const STEP: Record<string, StepType> = { VALUABLE: 'valuable', valuable: 'valuable', VALUELESS: 'valueless', structural: 'valueless', NOTE: 'note', text: 'note' };
const day = (value: unknown): string | null => {
  const raw = text(value);
  if (!raw) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const time = Date.parse(raw);
  if (!Number.isFinite(time)) return null;
  const date = new Date(time);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};
const stamp = (value: unknown): string | null => {
  if (value instanceof Date) return Number.isFinite(value.getTime()) ? value.toISOString() : null;
  return text(value);
};
const statusOf = (item: Data): CanonicalAction['status'] =>
  item.isCompleted === true || item.status === 'completed' ? 'done' : item.isActive === false || item.status === 'paused' ? 'paused' : 'active';

function toAction(item: Data, kind: ActionKind | null, parentId: string | null, fallbackOrder: number): CanonicalAction {
  const config = record(item.recurrenceConfig) ? item.recurrenceConfig : {};
  return {
    id: String(item.id),
    kind: parentId ? null : kind,
    parentId,
    stepType: parentId ? STEP[String(item.semanticType)] ?? 'valuable' : null,
    title: text(item.title) ?? text(item.name) ?? '',
    notes: text(item.description),
    elementId: text(item.elementId),
    areaId: text(item.areaPrimaryId) ?? text(item.areaId),
    subareaId: text(item.subareaPrimaryId) ?? text(item.subareaId),
    status: statusOf(item),
    sortOrder: num(item.displayOrder) ?? num(item.sortOrder) ?? fallbackOrder,
    dueOn: day(item.dueDate),
    recurrence: kind === 'habit' && !parentId && text(item.recurrenceType) ? { type: String(item.recurrenceType), config } : null,
    endsOn: kind === 'habit' && !parentId ? day(config.until) : null,
    planned: { minutes: num(item.plannedTimeMinutes), effort: num(item.effortLevel), baseValue: num(item.baseValue) },
    sourceModule: text(item.sourceModule),
    sourceRef: text(item.sourceRefId),
    createdAt: stamp(item.createdAt),
    updatedAt: stamp(item.updatedAt),
  };
}

/** One profile's state (the active one, or an entry of `accountDataById`). */
export function readCanonical(state: Data): CanonicalProgress {
  const actions = new Map<string, CanonicalAction>();
  const goals: CanonicalGoal[] = [];
  const goalItems: GoalItem[] = [];
  const issues: string[] = [];

  const addTree = (item: Data, kind: ActionKind, parentId: string | null, order: number, kids: 'childItems' | 'childHabits') => {
    if (typeof item.id !== 'string') { issues.push(`${kind} sem id ignorado`); return; }
    if (actions.has(item.id)) return;
    actions.set(item.id, toAction(item, kind, parentId, order));
    list(item[kids]).forEach((child, index) => addTree(child, kind, item.id as string, index, kids));
  };
  list(state.tasks).forEach((task, index) => addTree(task, 'task', null, index, 'childItems'));
  list(state.habits).forEach((habit, index) => addTree(habit, 'habit', null, index, 'childHabits'));

  // Embedded copies become links; an item that exists only inside a goal is kept as its own action.
  const link = (goalId: string, goalTitle: string, items: Data[], kind: ActionKind, order: string[]) => {
    items.forEach((item, index) => {
      if (typeof item.id !== 'string') return;
      const top = actions.get(item.id);
      if (!top) {
        issues.push(`"${text(item.title) ?? text(item.name) ?? item.id}" existe só dentro de "${goalTitle}"`);
        addTree(item, kind, null, index, kind === 'task' ? 'childItems' : 'childHabits');
      } else if ((text(item.title) ?? text(item.name)) !== top.title || statusOf(item) !== top.status) {
        issues.push(`a cópia de "${top.title}" dentro de "${goalTitle}" está desatualizada`);
      }
      const position = order.indexOf(item.id);
      goalItems.push({ goalId, itemId: item.id, itemType: 'action', position: position >= 0 ? position : order.length + index });
    });
  };
  const COMMON = new Set(['id', 'title', 'description', 'elementId', 'areaId', 'isCompleted', 'status', 'dueDate', 'tasks', 'habits', 'missions', 'quests', 'itemOrder']);
  const goalOf = (item: Data, kind: GoalKind, parentId: string | null): CanonicalGoal => ({
    id: String(item.id), kind, parentId, title: text(item.title) ?? '', notes: text(item.description), elementId: text(item.elementId), areaId: text(item.areaId),
    status: statusOf(item), dueOn: day(item.dueDate), details: Object.fromEntries(Object.entries(item).filter(([key]) => !COMMON.has(key))),
  });
  const addGoal = (item: Data, kind: GoalKind, parentId: string | null) => {
    if (typeof item.id !== 'string' || goals.some(goal => goal.id === item.id)) return;
    const goal = goalOf(item, kind, parentId);
    goals.push(goal);
    const order = Array.isArray(item.itemOrder) ? item.itemOrder.filter((id): id is string => typeof id === 'string') : [];
    link(goal.id, goal.title, list(item.tasks), 'task', order);
    link(goal.id, goal.title, list(item.habits), 'habit', order);
    list(item.missions).forEach(mission => addGoal(mission, 'mission', goal.id));
    list(item.quests).forEach((quest, index) => {
      addGoal(quest, 'journey', null);
      if (typeof quest.id === 'string') goalItems.push({ goalId: goal.id, itemId: quest.id, itemType: 'goal', position: index });
    });
  };
  list(state.quests).forEach(quest => addGoal(quest, 'journey', null));
  list(state.projects).forEach(project => addGoal(project, 'work', null));

  return { actions: [...actions.values()], goals, goalItems, issues };
}
