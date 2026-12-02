import { Navigate, useParams } from 'react-router-dom';
import { useWorkoutStore } from '@/stores/workoutStore';
import { NativeWorkoutPreview } from './NativeWorkoutPreview';

/** A workout of the library before it starts; an unknown id goes back to Treinos. */
export function WorkoutPreview() {
  const { workoutId } = useParams();
  const template = useWorkoutStore(state => state.templates.find(item => item.id === workoutId));
  return template ? <NativeWorkoutPreview template={template} /> : <Navigate to="/treinos" replace />;
}
