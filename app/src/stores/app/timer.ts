/** Cronômetro. */
import { elapsedTimerSeconds } from '@/lib/timer/clock';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { initialTimer } from './helpers';
import type { AppState, StoreGet, StoreSet } from './types';

export const createTimerSlice = (set: StoreSet, get: StoreGet) => ({
      // ========== TIMER ==========
      timer: initialTimer,
      
      startTimer: (entityId, entityType, activityDate = new Date()) => {
        if (get().timer.entityId !== null) return;
        set(() => ({
          timer: {
            entityId,
            entityType,
            isRunning: true,
            elapsedSeconds: 0,
            startedAt: new Date(),
            activityDate: dailyDateKey(activityDate),
          },
        }));
        
        // Marcar como em progresso
        if (entityType === 'TASK') {
          set((state) => ({
            tasks: state.tasks.map((task) =>
              task.id === entityId 
                ? { ...task, isInProgress: true, lastStartedAt: new Date() } 
                : task
            ),
          }));
        } else if (entityType === 'HABIT') {
          set((state) => ({
            habits: state.habits.map((habit) =>
              habit.id === entityId 
                ? { ...habit, isInProgress: true } 
                : habit
            ),
          }));
        }
      },
      
      pauseTimer: () => {
        set((state) => ({
          timer: { ...state.timer, elapsedSeconds: elapsedTimerSeconds(state.timer), isRunning: false },
        }));
      },
      
      resumeTimer: () => {
        set((state) => ({
          timer: state.timer.entityId && !state.timer.isRunning ? { ...state.timer, isRunning: true, startedAt: new Date(Date.now() - state.timer.elapsedSeconds * 1000) } : state.timer,
        }));
      },
      
      stopTimer: () => {
        const { timer } = get();
        const elapsedSeconds = elapsedTimerSeconds(timer);
        
        set((state) => ({
          timer: initialTimer,
          tasks: state.tasks.map((task) =>
            task.id === timer.entityId && timer.entityType === 'TASK'
              ? { ...task, isInProgress: false, elapsedSeconds }
              : task
          ),
          habits: state.habits.map((habit) =>
            habit.id === timer.entityId && timer.entityType === 'HABIT'
              ? { ...habit, isInProgress: false, elapsedSeconds }
              : habit
          ),
        }));
        
        return elapsedSeconds;
      },
      
      tickTimer: () => {
        set((state) => ({
          timer: state.timer.isRunning
            ? { ...state.timer, elapsedSeconds: elapsedTimerSeconds(state.timer) }
            : state.timer,
        }));
      },
      
}) satisfies Partial<AppState>;
