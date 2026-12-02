import type { NativeWorkoutSession } from '@/types/workout';

/** Read-only presentation; never converts records or recalculates rewards. */
export function sessionActivity(session: NativeWorkoutSession) {
  const sets = session.exerciseResults.flatMap(exercise => exercise.sets).filter(set => set.completed && !set.skipped);
  const seconds = (set: typeof sets[number]) => set.measureMode === 'reps' ? (set.reps ?? 0) * 4 : set.durationSeconds ?? 0;
  // Missing RPE is not a measurement. Only explicitly recorded effort enters load.
  const observed = sets.filter(set => set.perceivedExertion != null && seconds(set) > 0);
  const series = observed.map(set => seconds(set) / 60 * set.perceivedExertion!);
  return { seconds: sets.reduce((sum, set) => sum + seconds(set), 0),
    load: series.reduce((sum, value) => sum + value, 0), observed: observed.length > 0, series };
}

/** The completed sessions, newest first. */
export function completedHistory(sessions: NativeWorkoutSession[]): NativeWorkoutSession[] {
  return sessions.filter(session => session.status === 'completed')
    .sort((a, b) => (b.completedAt ?? b.startedAt).localeCompare(a.completedAt ?? a.startedAt));
}
