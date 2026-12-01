import type { Habit, Project, Quest, Task } from '@/types';

/**
 * Journeys, grandes obras and missions keep copies of their encargos and ciclos
 * (`tasks`/`habits` inside them, and journeys inside grandes obras). Measured on
 * 01/12/2026: those copies go stale when the original is edited (a renamed
 * encargo kept its old name inside the journey).
 *
 * Item 11d-2: every copy is replaced by the original, looked up by id, on every
 * change. A copy whose original no longer exists stays as it is (what the
 * screens showed before). Returns the same arrays when nothing changed. The
 * copies leave the saved archive with the new format (item 11c), as links.
 */
function fresh<T extends { id: string }>(copies: readonly T[] | undefined, originals: ReadonlyMap<string, T>): readonly T[] | undefined {
  if (!copies?.length) return copies;
  let changed = false;
  const out = copies.map(copy => {
    const original = originals.get(copy.id);
    if (!original || original === copy) return copy;
    changed = true;
    return original;
  });
  return changed ? out : copies;
}

export function refreshGoalCopies(tasks: readonly Task[], habits: readonly Habit[], quests: readonly Quest[], projects: readonly Project[]) {
  const taskById = new Map(tasks.map(task => [task.id, task]));
  const habitById = new Map(habits.map(habit => [habit.id, habit]));
  const withItems = <G extends { tasks?: Task[]; habits?: Habit[] }>(goal: G): G => {
    const nextTasks = fresh(goal.tasks, taskById), nextHabits = fresh(goal.habits, habitById);
    return nextTasks === goal.tasks && nextHabits === goal.habits ? goal : { ...goal, tasks: nextTasks as Task[], habits: nextHabits as Habit[] };
  };

  let questsChanged = false;
  const nextQuests = quests.map(quest => { const next = withItems(quest); if (next !== quest) questsChanged = true; return next; });
  const questList = questsChanged ? nextQuests : quests;
  const questById = new Map(questList.map(quest => [quest.id, quest]));

  let projectsChanged = false;
  const nextProjects = projects.map(project => {
    let next = withItems(project);
    const missions = project.missions?.length ? project.missions.map(withItems) : project.missions;
    if (missions && missions.some((mission, index) => mission !== project.missions[index])) next = { ...next, missions };
    const embedded = fresh(project.quests, questById);
    if (embedded !== project.quests) next = { ...next, quests: embedded as Quest[] };
    if (next !== project) projectsChanged = true;
    return next;
  });
  return { quests: questList as Quest[], projects: (projectsChanged ? nextProjects : projects) as Project[] };
}
