import type { Task } from '@/types';
import type { useAppStore } from '@/stores/appStore';

type State = ReturnType<typeof useAppStore.getState>;
type TimerOwner = Pick<State, 'tasks' | 'timer' | 'startTimer' | 'pauseTimer' | 'resumeTimer' | 'stopTimer' | 'completeTask'>;

export function canUseSimpleRitualTimer(task: Pick<Task, 'sourceModule' | 'childItems'> | undefined) {
  return !!task && task.sourceModule !== 'modulo_treino' && !task.childItems?.length;
}

export const ritualListHref = '/rituais?view=lista';

// UI guards only. Time, persistence and rewards remain in the existing store.
function taskFor(state: TimerOwner, taskId: string) {
  return state.tasks.find((task) => task.id === taskId && !task.isCompleted && canUseSimpleRitualTimer(task));
}

export function ownsRitualTimer(state: TimerOwner, taskId: string) {
  return !!taskFor(state, taskId) && state.timer.entityId === taskId && state.timer.entityType === 'TASK';
}

export function openRitualTimer(getState: () => TimerOwner, taskId: string) {
  const state = getState();
  if (!taskFor(state, taskId)) return 'unavailable';
  if (ownsRitualTimer(state, taskId)) return 'existing';
  if (state.timer.entityId !== null || state.timer.isRunning) return 'busy';
  state.startTimer(taskId, 'TASK');
  return 'started';
}

export function toggleRitualTimer(getState: () => TimerOwner, taskId: string) {
  const state = getState();
  if (!ownsRitualTimer(state, taskId)) return false;
  if (state.timer.isRunning) state.pauseTimer();
  else state.resumeTimer();
  return true;
}

export function completeRitualTimer(getState: () => TimerOwner, taskId: string) {
  const state = getState();
  if (!ownsRitualTimer(state, taskId)) return false;
  const elapsedSeconds = state.stopTimer();
  // Same TASK conversion used in Rituais; no rounding or new scoring rule.
  state.completeTask(taskId, elapsedSeconds / 60);
  return getState().tasks.some((task) => task.id === taskId && task.isCompleted);
}
