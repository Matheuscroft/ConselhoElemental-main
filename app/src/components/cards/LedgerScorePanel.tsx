import { useAppStore } from '@/stores/appStore';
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
  const books = useAppStore(state => state.books);
  const pontosPreservados = useAppStore(state => state.user.pontosPreservados);
  const customAreas = useAppStore(state => state.customAreas);
  const customSubareas = useAppStore(state => state.customSubareas);
  return <ScoreHierarchyPanel presentation={presentation} tasks={tasks} habits={habits} quests={quests} projects={projects} executionLogs={executionLogs} books={books} pontosPreservados={pontosPreservados}
    customAreas={customAreas} customSubareas={customSubareas} />;
}
