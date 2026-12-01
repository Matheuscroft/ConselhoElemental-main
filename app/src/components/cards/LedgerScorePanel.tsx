import { useAppStore } from '@/stores/appStore';
import { useWorkoutStore } from '@/stores/workoutStore';
import { ScoreHierarchyPanel } from './ScoreHierarchyPanel';

/**
 * "Sua evolução" with everything the ledger reads, so its points are the XP every other screen shows
 * (Matheus, 01/12/2026). The panel itself stays a pure view of what it is given.
 */
export function LedgerScorePanel({ presentation }: { presentation?: 'default' | 'showcase' | 'explorer' }) {
  const tasks = useAppStore(state => state.tasks);
  const habits = useAppStore(state => state.habits);
  const quests = useAppStore(state => state.quests);
  const projects = useAppStore(state => state.projects);
  const executionLogs = useAppStore(state => state.executionLogs);
  const customAreas = useAppStore(state => state.customAreas);
  const customSubareas = useAppStore(state => state.customSubareas);
  const gamificationLedger = useWorkoutStore(state => state.accountDataById[state.currentAccountId ?? 'local']?.gamificationLedger);
  return <ScoreHierarchyPanel presentation={presentation} tasks={tasks} habits={habits} quests={quests} projects={projects} executionLogs={executionLogs}
    workout={gamificationLedger ? { gamificationLedger } : null} customAreas={customAreas} customSubareas={customSubareas} />;
}
