import type { Action, Habit, SemanticType, Task, TaskItem } from '@/types';

/**
 * The `actions` list, derived from the source of truth (item 11d, 01/12/2026).
 *
 * Measured on 01/12/2026: `tasks`/`habits` hold the truth and `actions` was a
 * copy kept by hand that went stale (reorders, duplicates, cycle completions and
 * streaks never reached it; removed cycle steps stayed). It is now rebuilt from
 * `tasks`/`habits` on every change, with the same entry shapes the store used to
 * write, so its readers keep working and are simply up to date.
 *
 * - Encargo: the task with `parentId: null`, `lifecycleType: 'ACTION'`, `semanticType: null`.
 * - Ciclo: the habit with `parentId: null`, `lifecycleType: 'HABIT'`, `semanticType: null`.
 * - Passo: the item with its parent in the tree, `lifecycleType: null` and the step type
 *   in the canonical spelling (`VALUABLE`, `VALUELESS`, `NOTE`).
 * Nested lists are not repeated inside entries (`childItems`/`childHabits` empty), as before.
 */
const STEP: Record<string, SemanticType> = { valuable: 'VALUABLE', structural: 'VALUELESS', text: 'NOTE', VALUABLE: 'VALUABLE', VALUELESS: 'VALUELESS', NOTE: 'NOTE' };
const stepType = (value: unknown): SemanticType => STEP[String(value)] ?? STEP[String(value).toLowerCase()] ?? 'VALUABLE';

export function deriveActions(tasks: readonly Task[], habits: readonly Habit[]): Action[] {
  const out: Action[] = [];
  const seen = new Set<string>();
  const push = (entry: Action) => { if (seen.has(entry.id)) return; seen.add(entry.id); out.push(entry); };

  const taskSteps = (items: readonly TaskItem[] | undefined, parentId: string) => {
    for (const item of items ?? []) {
      push({ ...item, type: 'TASK', lifecycleType: null, semanticType: stepType(item.semanticType), parentId, children: [], childItems: [] } as Action);
      taskSteps(item.childItems, item.id);
    }
  };
  for (const task of tasks) {
    push({ ...task, parentId: null, lifecycleType: 'ACTION', semanticType: null, children: [], childItems: [] } as Action);
    taskSteps(task.childItems, task.id);
  }

  const habitSteps = (items: readonly Habit[] | undefined, parentId: string) => {
    for (const child of items ?? []) {
      push({ ...child, parentId, lifecycleType: null, semanticType: stepType(child.semanticType), children: [], childHabits: [] } as Action);
      habitSteps(child.childHabits, child.id);
    }
  };
  for (const habit of habits) {
    push({ ...habit, parentId: null, lifecycleType: 'HABIT', semanticType: null, children: [], childHabits: [] } as Action);
    habitSteps(habit.childHabits, habit.id);
  }
  return out;
}

/**
 * Before 11d, a step's completion date (and, for safety, its XP receipt and
 * score) was stamped only on its `actions` copy. Rebuilding `actions` would lose
 * it, so it is carried into the step itself first. Returns the same array when
 * there is nothing to carry, so callers can tell nothing changed.
 */
export function carryStepCompletions(tasks: readonly Task[], actions: readonly Action[] | undefined): Task[] {
  if (!actions?.length) return tasks as Task[];
  const byId = new Map(actions.map(action => [action.id, action]));
  // Returns the very same array when nothing in it changed.
  const walk = <N extends Task | TaskItem>(items: readonly N[]): readonly N[] => {
    let changed = false;
    const out = items.map(item => {
      const copy = byId.get(item.id);
      const childItems = item.childItems ? walk(item.childItems as readonly TaskItem[]) : item.childItems;
      let next: N = childItems === item.childItems ? item : { ...item, childItems: childItems as TaskItem[] };
      if (copy && item.isCompleted && copy.isCompleted) {
        const carry: Partial<Action> = {};
        if (!item.completedAt && copy.completedAt) carry.completedAt = copy.completedAt;
        if (!item.completionXp && copy.completionXp) carry.completionXp = copy.completionXp;
        if ((item.completedScore === undefined || item.completedScore === null) && typeof copy.completedScore === 'number') carry.completedScore = copy.completedScore;
        if (Object.keys(carry).length) next = { ...next, ...carry };
      }
      if (next !== item) changed = true;
      return next;
    });
    return changed ? out : items;
  };
  return walk(tasks) as Task[];
}
