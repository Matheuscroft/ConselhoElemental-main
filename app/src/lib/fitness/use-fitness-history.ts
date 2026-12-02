import { useMemo } from 'react';
import { useWorkoutStore } from '@/stores/workoutStore';
import { completedHistory } from './activity-history';

export function useFitnessHistory() {
  const sessions = useWorkoutStore(state => state.nativeHistory);
  return useMemo(() => completedHistory(sessions), [sessions]);
}
