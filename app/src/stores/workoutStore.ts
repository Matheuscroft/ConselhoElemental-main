/**
 * Treinos: one system (Matheus, 02/12/2026). The exercise catalog and the modalities come from the
 * code, for everyone; the account keeps what the person made: their own exercises, the workouts
 * (templates), what was executed, body measurements and ratings. Sequences live in the main store
 * (`cycleSequences`), where they become ciclos. One account, one character: nothing here is per profile.
 */
import { ultimoValor } from '@/lib/alimentacao/corpo';
import { LIMITES as LIMITES_DA_AGUA } from '@/lib/hidratacao/meta';
import { completionDay } from '@/lib/cycles/completion-day';
import { create } from 'zustand';
import { sessionClockSeconds } from '@/lib/workout/session-clock';
import { createJSONStorage, persist } from 'zustand/middleware';
import { progressStorage } from '@/lib/storage/progress-storage';
import { useAppStore } from '@/stores/appStore';
import { LIMITE_DA_INTENCAO, LIMITE_DA_NOTA, type PraticaDaLuta } from '@/lib/altar/lutas';
import { pranaDeAgora } from '@/lib/prana/loja';
import { completeFitnessSession, scheduleWorkoutAsHabit, scheduleSequenceAsRotation, workoutHabitData } from '@/lib/workout/fitness-core-adapter';
import { projectTemplateReward } from '@/lib/workout/native-reward-preview';
import { calculateEstimatedDuration } from '@/lib/workout/workout-duration';
import { WORKOUT_ER_BASE_VALUE } from '@/lib/workout/workout-balance';
import { projectWorkoutProgress } from '@/lib/workout/native-progress-reward';
import { saveSharedWorkoutSequence } from '@/lib/workout/shared-sequences';
import { catalogDefinition, fullCatalog } from '@/lib/workout/exercise-catalog';
import { CAMINHADA_ID } from '@/lib/workout/caminhada';
import type {
  BodyMeasurement,
  BodyMeasurementInput,
  Exercise,
  ExecutedExercise,
  NativeWorkoutSession,
  PlannedExercise,
  UUIDv4,
  WorkoutTemplate,
  WorkoutSequence,
  WorkoutSet,
  WorkoutExercise,
  WorkoutExerciseCategory,
  WorkoutRating,
  WorkoutResourceSnapshot,
} from '@/types/workout';

const WORKOUT_STORAGE_KEY = 'dominio-do-mago-workout-storage-v1';
/** The saved shape. Anything saved before this version is discarded (fresh start, 02/12/2026). */
const WORKOUT_STORE_VERSION = 2;

type SaveTemplateInput = Omit<WorkoutTemplate, 'id' | 'createdAt' | 'updatedAt'> &
  Partial<Pick<WorkoutTemplate, 'id' | 'createdAt' | 'updatedAt'>>;
type SaveSequenceInput = Omit<WorkoutSequence, 'id' | 'createdAt' | 'updatedAt'> &
  Partial<Pick<WorkoutSequence, 'id' | 'createdAt' | 'updatedAt'>>;
interface NativeSetUpdate {
  distanceMeters?: number;
  activityNotes?: string;
  reps?: number;
  durationSeconds?: number;
  loadKg?: number;
  loadFactor?: 0.8 | 1 | 1.5;
  perceivedExertion?: number;
  completed?: boolean;
  skipped?: boolean;
}

const validEffort = (value: number | undefined) => value === undefined || (Number.isInteger(value) && value >= 1 && value <= 5);
const isUuidV4 = (id: string): id is UUIDv4 =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
const nativeId = (): UUIDv4 => {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}` as UUIDv4;
};
const validNativeNumber = (value: number | undefined, integer = false): boolean =>
  value === undefined || (Number.isFinite(value) && value >= 0 && (!integer || Number.isInteger(value)));
const validNativeSet = (series: WorkoutSet): boolean =>
  isUuidV4(series.id) && Number.isInteger(series.setNumber) && series.setNumber > 0 &&
  validNativeNumber(series.loadKg) && validNativeNumber(series.targetLoadKg) &&
  validNativeNumber(series.restSeconds, true) && validNativeNumber(series.distanceMeters) &&
  (series.activityNotes === undefined || (typeof series.activityNotes === 'string' && series.activityNotes.length <= 2000)) &&
  (series.loadFactor === undefined || [0.8, 1, 1.5].includes(series.loadFactor)) &&
  (series.perceivedExertion === undefined || (Number.isInteger(series.perceivedExertion) && series.perceivedExertion >= 1 && series.perceivedExertion <= 10)) &&
  (series.measureMode === 'reps'
    ? validNativeNumber(series.reps, true) && validNativeNumber(series.targetReps, true) && series.durationSeconds === undefined && series.targetDurationSeconds === undefined
    : series.measureMode === 'duration' && validNativeNumber(series.durationSeconds, true) && validNativeNumber(series.targetDurationSeconds, true) && series.reps === undefined && series.targetReps === undefined);
const validNativeExercise = (exercise: PlannedExercise): boolean =>
  isUuidV4(exercise.id) && isUuidV4(exercise.exerciseId) &&
  Number.isInteger(exercise.order) && exercise.order >= 0 &&
  exercise.sets.every(validNativeSet) &&
  new Set(exercise.sets.map((series) => series.id)).size === exercise.sets.length;
const executedClone = (exercise: PlannedExercise, order: number): ExecutedExercise => ({
  ...structuredClone(exercise), id: nativeId(), order, instanceMode: 'executed',
  sets: exercise.sets.map((series, index): WorkoutSet => {
    const common = {
      id: nativeId(), setNumber: index + 1,
      loadKg: series.targetLoadKg ?? series.loadKg ?? 0,
      loadFactor: series.loadFactor ?? 1,
      completed: false, skipped: false, completedAt: undefined,
    };
    return series.measureMode === 'reps'
      ? { ...series, ...common, reps: series.targetReps ?? series.reps ?? 0 }
      : { ...series, ...common, durationSeconds: series.targetDurationSeconds ?? series.durationSeconds ?? 0 };
  }),
});

const measurementValue = (value: number | undefined): number | undefined =>
  value == null || !Number.isFinite(value) ? undefined : Math.max(0, value);
const isoOf = (value: string | Date | undefined): string => {
  const date = value instanceof Date ? value : new Date(value ?? Date.now());
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
};
const byMeasuredAt = (left: BodyMeasurement, right: BodyMeasurement) => Date.parse(left.measuredAt) - Date.parse(right.measuredAt);
const MEASUREMENT_FIELDS = ['heightCm', 'weightKg', 'bodyFatPercent', 'waterPercent', 'muscleMassKg', 'waistCm', 'chestCm', 'armCm', 'thighCm'] as const;

/** What the account keeps of Treinos. */
type SavedWorkouts = {
  /** Only what the person created; the catalog itself comes from the code. */
  customExercises: Exercise[];
  templates: WorkoutTemplate[];
  activeNativeSession: NativeWorkoutSession | null;
  nativeHistory: NativeWorkoutSession[];
  /** Check-ins in progress of a workout ciclo, by ciclo id. */
  nativeCheckins: Record<string, NativeWorkoutSession>;
  bodyMeasurements: BodyMeasurement[];
  ratings: WorkoutRating[];
};
const emptySaved = (): SavedWorkouts => ({
  customExercises: [], templates: [], activeNativeSession: null, nativeHistory: [], nativeCheckins: {}, bodyMeasurements: [], ratings: [],
});

interface WorkoutState extends SavedWorkouts {
  /** What the screens read: the catalog, then the person's own exercises. */
  nativeCatalog: Exercise[];
  saveCustomExercise: (input: { name: string; modality: WorkoutExerciseCategory; measureMode: 'reps' | 'duration' }) => Exercise | undefined;
  saveTemplate: (input: SaveTemplateInput) => WorkoutTemplate | undefined;
  deleteTemplate: (templateId: string) => void;
  saveSequence: (input: SaveSequenceInput) => WorkoutSequence | undefined;
  deleteSequence: (sequenceId: string) => void;
  updateHabitCheckin: (habitId: string, exerciseIndex: number, setIndex: number, updates: NativeSetUpdate) => NativeWorkoutSession;
  finishHabitCheckin: (habitId: string) => NativeWorkoutSession;
  undoHabitWorkout: (habitId: string, date: Date) => void;
  beginHabitWorkout: (habitId: string) => NativeWorkoutSession;
  startSession: (templateId?: string | null, effortLevel?: number) => NativeWorkoutSession | undefined;
  addExerciseToSession: (exercise: PlannedExercise | Exercise) => ExecutedExercise | undefined;
  toggleSessionPause: () => void;
  logSet: (exerciseInstanceId: string, setId: string, updates: NativeSetUpdate) => NativeWorkoutSession | undefined;
  finishSession: (habitId?: string) => NativeWorkoutSession | undefined;
  attachSessionToHabit: (habitId: string) => NativeWorkoutSession;
  /** Uma caminhada que já aconteceu, com os minutos ditos pela pessoa. Não mexe na sessão em andamento. */
  registrarCaminhada: (entrada: { nome: string; minutos: number }) => NativeWorkoutSession;
  /** Desfaz uma sessão avulsa registrada por outro módulo: saem a sessão e os pontos dela. */
  desfazerSessaoAvulsa: (sessionId: string) => void;
  scheduleWorkoutAsHabit: (templateId: string, daysOfWeek: number[]) => string;
  scheduleSequenceAsRotation: (sequenceId: string, daysOfWeek: number[]) => string;
  discardNativeSession: (sessionId: string) => boolean;
  /** Luta praticada com o elemento (ADR-031): marca (ou desmarca) a sessão aberta ou, com `habitId`, o registro de hoje do ciclo. */
  praticarComElemento: (pratica: PraticaDaLuta | undefined, habitId?: string) => void;
  /** A nota curta de depois do treino. Não muda pontos. */
  anotarPratica: (sessionId: string, nota: string) => void;
  previewTemplateReward: (templateId: string) => ReturnType<typeof projectTemplateReward> | undefined;

  /** The catalog's own description of an exercise, by its readable id (`legacyId`). */
  getExerciseById: (readableId: string) => WorkoutExercise | undefined;
  getResourceSnapshot: () => WorkoutResourceSnapshot;

  rateWorkout: (sessionId: string, stars: number) => WorkoutRating | undefined;
  getAverageRating: () => number;
  getSessionRating: (sessionId: string) => WorkoutRating | undefined;

  addBodyMeasurement: (input: BodyMeasurementInput) => BodyMeasurement | undefined;
  /** A Hidratação usa o último peso medido aqui (ADR-011). */
  alinharPesoDaAgua: (mesmoSemUso?: boolean) => void;
  updateBodyMeasurement: (measurementId: string, updates: BodyMeasurementInput) => BodyMeasurement | undefined;
  deleteBodyMeasurement: (measurementId: string) => void;
  getLatestBodyMeasurement: () => BodyMeasurement | undefined;
  getBodyMeasurementHistory: () => BodyMeasurement[];
}

/** A change to the custom exercises also refreshes the catalog the screens read. */
const withCustomExercises = (customExercises: Exercise[]) => ({ customExercises, nativeCatalog: fullCatalog(customExercises) });

export const useWorkoutStore = create<WorkoutState>()(
  persist(
    (set, get) => ({
      ...emptySaved(),
      nativeCatalog: fullCatalog([]),

      saveCustomExercise: (input) => {
        const name = input.name.trim();
        if (!name || name.length > 100 || !['reps', 'duration'].includes(input.measureMode)) return undefined;
        const id = nativeId();
        const exercise: Exercise = { id, legacyId: id, name, modality: input.modality, source: 'custom', level: 'custom',
          instructions: [], benefits: [], contraindications: [], variations: [], muscleDistribution: [],
          measureMode: input.measureMode, defaultSets: 1, defaultReps: 10, defaultDurationSeconds: 60,
          defaultLoadKg: 0, loadMode: input.measureMode === 'reps' ? 'weighted' : 'none' };
        set((state) => withCustomExercises([...state.customExercises, exercise]));
        return exercise;
      },

      saveTemplate: (input) => {
        if (!input.name.trim() || !validEffort(input.effortLevel) || (input.id !== undefined && !isUuidV4(input.id)) ||
          !input.exercises.every(validNativeExercise) ||
          new Set(input.exercises.map((exercise) => exercise.id)).size !== input.exercises.length ||
          !validNativeNumber(input.estimatedDurationMinutes)) return undefined;
        const now = new Date().toISOString();
        const existing = input.id ? get().templates.find((template) => template.id === input.id) : undefined;
        const durationEstimateMode = input.durationEstimateMode ?? (input.estimatedDurationMinutes > 0 ? 'manual' : 'auto');
        const template: WorkoutTemplate = {
          ...structuredClone(input), id: input.id ?? nativeId(), name: input.name.trim(),
          durationEstimateMode,
          estimatedDurationMinutes: durationEstimateMode === 'auto' ? calculateEstimatedDuration(input.exercises) : input.estimatedDurationMinutes,
          createdAt: existing?.createdAt ?? now, updatedAt: now,
          exercises: structuredClone(input.exercises).sort((a, b) => a.order - b.order).map((exercise, order) => ({
            ...exercise, order, instanceMode: 'planned',
            sets: exercise.sets.map((series) => ({ ...series, completed: false, skipped: false, completedAt: undefined })),
          })),
        };
        set((state) => ({ templates: [...state.templates.filter((item) => item.id !== template.id), template] }));
        return structuredClone(template);
      },

      deleteTemplate: (templateId) => {
        set((state) => ({ templates: state.templates.filter((template) => template.id !== templateId) }));
      },

      saveSequence: (input) => {
        if (!input.name.trim() || (input.id !== undefined && !isUuidV4(input.id)) ||
          input.templateIds.length < 2 || new Set(input.templateIds).size !== input.templateIds.length ||
          !input.templateIds.every((id) => isUuidV4(id) && get().templates.some((template) => template.id === id))) return undefined;
        const core = useAppStore.getState();
        const now = new Date().toISOString();
        const shared = input.id ? core.cycleSequences.find((item) => item.id === input.id) : undefined;
        const sequence: WorkoutSequence = {
          ...structuredClone(input), id: input.id ?? nativeId(), name: input.name.trim(),
          createdAt: shared ? new Date(shared.createdAt).toISOString() : now, updatedAt: now,
        };
        const linked = core.sequenceMemberships.some((member) => member.sequenceId === sequence.id);
        const active = get().activeNativeSession;
        if (active?.coreHabitId && core.sequenceMemberships.some((member) => member.sequenceId === sequence.id && member.habitId === active.coreHabitId) &&
          !sequence.templateIds.includes(active.templateId!)) throw new Error('Conclua ou cancele o treino em andamento antes de removê-lo da sequência.');
        const days = shared?.recurrenceConfig.daysOfWeek ?? [0, 1, 2, 3, 4, 5, 6];
        return saveSharedWorkoutSequence(sequence, linked ? sequence.templateIds.map((id) => workoutHabitData(get().templates.find((item) => item.id === id)!, days)) : undefined);
      },

      deleteSequence: (sequenceId) => {
        useAppStore.getState().deleteCycleSequence(sequenceId);
      },

      undoHabitWorkout: (habitId, date) => {
        const core = useAppStore.getState();
        if (date.toDateString() !== new Date().toDateString()) throw new Error('Desmarque o treino no dia de execução.');
        const session = get().nativeHistory.find((item) => item.coreHabitId === habitId && new Date(item.completedAt ?? item.startedAt).toDateString() === date.toDateString());
        if (!session?.coreExecutionLogId) throw new Error('O registro deste treino não está disponível.');
        if (get().activeNativeSession?.coreHabitId === habitId) throw new Error('Existe uma sessão ativa para este treino.');
        core.undoNativeHabitCompletion(habitId, session.coreExecutionLogId);
        const draft: NativeWorkoutSession = { ...structuredClone(session), id: nativeId(), status: 'in_progress',
          executionMode: 'CHECKIN', durationSource: 'DECLARED_PLANNED', completedAt: undefined,
          coreExecutionLogId: undefined, coreEntityId: undefined, durationSeconds: 0, totalER: 0, baseValue: undefined };
        set((state) => ({
          nativeHistory: state.nativeHistory.filter((item) => item.id !== session.id),
          nativeCheckins: { ...state.nativeCheckins, [habitId]: draft },
        }));
      },

      updateHabitCheckin: (habitId, exerciseIndex, setIndex, updates) => {
        const core = useAppStore.getState();
        const habit = core.habits.find((item) => item.id === habitId && item.sourceModule === 'modulo_treino');
        const template = get().templates.find((item) => item.id === habit?.sourceRefId);
        if (!habit || !template) throw new Error('Treino indisponível.');
        if (habit.completions.some((item) => completionDay(item).toDateString() === new Date().toDateString())) throw new Error('Este treino já foi registrado hoje.');
        const previous = get().nativeCheckins[habitId];
        const draft: NativeWorkoutSession = previous && new Date(previous.startedAt).toDateString() === new Date().toDateString()
          ? structuredClone(previous) : { id: nativeId(), templateId: template.id, coreHabitId: habitId as UUIDv4,
            nameSnapshot: template.name, effortLevel: habit.effortLevel ?? 3, executionMode: 'CHECKIN', durationSource: 'DECLARED_PLANNED',
            status: 'in_progress', startedAt: new Date().toISOString(), durationSeconds: 0, totalER: 0,
            exerciseResults: [...template.exercises].sort((a, b) => a.order - b.order).map(executedClone) };
        const series = draft.exerciseResults[exerciseIndex]?.sets[setIndex];
        if (!series) throw new Error('Série não encontrada.');
        const next = { ...series, ...updates } as WorkoutSet;
        if (!validNativeSet(next)) throw new Error('Confira os valores da série.');
        if (next.skipped) next.completed = false;
        const amount = next.measureMode === 'reps' ? next.reps : next.durationSeconds;
        if (next.completed && !(typeof amount === 'number' && amount > 0)) throw new Error('Informe reps ou tempo para concluir a série.');
        next.completedAt = next.completed ? new Date().toISOString() : undefined;
        draft.exerciseResults[exerciseIndex].sets[setIndex] = next;
        set((state) => ({ nativeCheckins: { ...state.nativeCheckins, [habitId]: draft } }));
        return structuredClone(draft);
      },

      praticarComElemento: (pratica, habitId) => {
        const limpa = pratica && { elementId: pratica.elementId, ...(pratica.espiritual ? { espiritual: true as const } : {}), ...(pratica.intencao ? { intencao: pratica.intencao.slice(0, LIMITE_DA_INTENCAO) } : {}) };
        const marcar = (session: NativeWorkoutSession): NativeWorkoutSession => { const { pratica: _antes, ...resto } = session; void _antes; return limpa ? { ...resto, pratica: limpa } : resto; };
        if (!habitId) { set((state) => (state.activeNativeSession ? { activeNativeSession: marcar(state.activeNativeSession) } : {})); return; }
        const draft = get().updateHabitCheckin(habitId, 0, 0, {});
        set((state) => ({ nativeCheckins: { ...state.nativeCheckins, [habitId]: marcar(draft) } }));
      },
      anotarPratica: (sessionId, nota) => set((state) => ({ nativeHistory: state.nativeHistory.map((item) => item.id === sessionId && item.pratica
        ? { ...item, pratica: { ...item.pratica, nota: nota.trim().slice(0, LIMITE_DA_NOTA) || undefined } } : item) })),

      finishHabitCheckin: (habitId) => {
        const core = useAppStore.getState();
        const habit = core.habits.find((item) => item.id === habitId && item.sourceModule === 'modulo_treino');
        const template = get().templates.find((item) => item.id === habit?.sourceRefId);
        if (!habit || !template) throw new Error('Treino indisponível.');
        if (get().activeNativeSession?.coreHabitId === habitId) throw new Error('Conclua a sessão com cronômetro pelo fluxo de execução.');
        if (!template.exercises.some((exercise) => exercise.sets.length)) throw new Error('Este treino não tem séries.');
        let draft = get().nativeCheckins[habitId];
        if (!draft || new Date(draft.startedAt).toDateString() !== new Date().toDateString()) draft = get().updateHabitCheckin(habitId, 0, 0, {});
        const exercises = structuredClone(draft.exerciseResults);
        const hasMarked = exercises.some((exercise) => exercise.sets.some((series) => series.completed || series.skipped));
        for (const exercise of exercises) for (const series of exercise.sets) {
          if (!hasMarked) { series.completed = true; series.skipped = false; }
          else if (!series.completed) series.skipped = true;
          series.completedAt = series.completed ? series.completedAt ?? new Date().toISOString() : undefined;
        }
        const metrics = projectWorkoutProgress(exercises, habit.plannedTimeMinutes ?? template.estimatedDurationMinutes, draft.effortLevel ?? 3);
        if (metrics.totalER <= 0) throw new Error('Nenhuma série realizada. O treino não foi registrado e não consumiu Prana.');
        const completedAt = new Date().toISOString();
        const registered = completeFitnessSession({ ...draft, exerciseResults: exercises, status: 'completed', completedAt,
          executionMode: 'CHECKIN', durationSource: 'DECLARED_PLANNED', durationSeconds: metrics.durationSeconds,
          totalER: metrics.totalER, baseValue: metrics.baseValue }, habitId);
        set((state) => {
          const checkins = { ...state.nativeCheckins }; delete checkins[habitId];
          return { nativeCheckins: checkins, nativeHistory: [...state.nativeHistory, registered] };
        });
        return structuredClone(registered);
      },

      beginHabitWorkout: (habitId) => {
        const core = useAppStore.getState();
        const habit = core.habits.find((item) => item.id === habitId);
        if (!habit || habit.sourceModule !== 'modulo_treino') throw new Error('Ciclo de treino não encontrado.');
        if (get().activeNativeSession) {
          if (get().activeNativeSession?.coreHabitId !== habitId) throw new Error('Existe outro treino em andamento.');
          return structuredClone(get().activeNativeSession!);
        }
        const started = get().startSession(habit.sourceRefId, habit.effortLevel ?? 3);
        if (!started) throw new Error('Não foi possível iniciar o treino.');
        const previous = get().nativeCheckins[habitId];
        const session = { ...started, executionMode: 'LIVE' as const, durationSource: 'MEASURED' as const,
          coreHabitId: habitId as UUIDv4, ...(previous && new Date(previous.startedAt).toDateString() === new Date().toDateString()
            ? { exerciseResults: structuredClone(previous.exerciseResults), ...(previous.pratica ? { pratica: previous.pratica } : {}) } : {}) };
        set((state) => {
          const checkins = { ...state.nativeCheckins }; delete checkins[habitId];
          return { nativeCheckins: checkins, activeNativeSession: session };
        });
        return structuredClone(session);
      },

      startSession: (templateId, effortLevel) => {
        // Never replaces a session in progress; an unknown id does not become an ad-hoc session.
        if (get().activeNativeSession) return undefined;
        const requestedId = templateId?.trim();
        const template = requestedId ? get().templates.find((item) => item.id === requestedId) : undefined;
        if (requestedId && !template) return undefined;
        if (!validEffort(effortLevel ?? template?.effortLevel)) return undefined;
        const session: NativeWorkoutSession = {
          effortLevel: effortLevel ?? template?.effortLevel ?? 1,
          id: nativeId(), templateId: template?.id, scheduledAt: template?.scheduledAt, nameSnapshot: template?.name ?? 'Treino avulso',
          status: 'in_progress', startedAt: new Date().toISOString(), durationSeconds: 0,
          executionMode: 'LIVE', durationSource: 'MEASURED',
          exerciseResults: template ? [...template.exercises].sort((a, b) => a.order - b.order).map(executedClone) : [],
          totalER: 0,
        };
        set({ activeNativeSession: session });
        return structuredClone(session);
      },

      addExerciseToSession: (input) => {
        const session = get().activeNativeSession;
        if (!session || session.status !== 'in_progress') return undefined;
        let plan: PlannedExercise;
        if ('sets' in input) {
          if (!validNativeExercise(input)) return undefined;
          plan = input;
        } else {
          if (!isUuidV4(input.id) || !Number.isInteger(input.defaultSets) || input.defaultSets < 1) return undefined;
          plan = {
            id: nativeId(), exerciseId: input.id, exerciseNameSnapshot: input.name,
            modality: input.modality, order: session.exerciseResults.length,
            muscleDistribution: structuredClone(input.muscleDistribution),
            sets: Array.from({ length: input.defaultSets }, (_, index): WorkoutSet => ({
              id: nativeId(), setNumber: index + 1, targetLoadKg: input.defaultLoadKg,
              completed: false, loadFactor: 1,
              ...(input.measureMode === 'reps'
                ? { measureMode: 'reps', targetReps: input.defaultReps }
                : { measureMode: 'duration', targetDurationSeconds: input.defaultDurationSeconds }),
            })),
          };
          if (!validNativeExercise(plan)) return undefined;
        }
        const exercise = executedClone(plan, session.exerciseResults.length);
        set({ activeNativeSession: { ...session, exerciseResults: [...session.exerciseResults, exercise] } });
        return structuredClone(exercise);
      },

      toggleSessionPause: () => {
        const session = get().activeNativeSession;
        if (!session || session.status !== 'in_progress') return;
        const now = Date.now();
        const next = session.pausedAt
          ? { ...session, pausedAt: undefined, pausedSeconds: (session.pausedSeconds ?? 0) + Math.max(0, (now - Date.parse(session.pausedAt)) / 1000) }
          : { ...session, pausedAt: new Date(now).toISOString() };
        set({ activeNativeSession: next });
      },

      logSet: (exerciseInstanceId, setId, updates) => {
        const session = get().activeNativeSession;
        if (!session || session.status !== 'in_progress') return undefined;
        const exercise = session.exerciseResults.find((item) => item.id === exerciseInstanceId);
        const series = exercise?.sets.find((item) => item.id === setId);
        if (!series || (series.measureMode === 'reps' && updates.durationSeconds !== undefined) ||
          (series.measureMode === 'duration' && updates.reps !== undefined)) return undefined;
        const nextSet = { ...series, ...updates } as WorkoutSet;
        if (!validNativeSet(nextSet)) return undefined;
        if (nextSet.skipped) nextSet.completed = false;
        const amount = nextSet.measureMode === 'reps' ? nextSet.reps : nextSet.durationSeconds;
        if (nextSet.completed && !(typeof amount === 'number' && amount > 0)) return undefined;
        nextSet.completedAt = nextSet.completed ? series.completedAt ?? new Date().toISOString() : undefined;
        const nextSession: NativeWorkoutSession = {
          ...session, exerciseResults: session.exerciseResults.map((item) => item.id !== exerciseInstanceId ? item : {
            ...item, sets: item.sets.map((itemSet) => itemSet.id === setId ? nextSet : itemSet),
          }),
        };
        set({ activeNativeSession: nextSession });
        return structuredClone(nextSession);
      },

      previewTemplateReward: (templateId) => {
        const template = get().templates.find((item) => item.id === templateId);
        return template ? projectTemplateReward(template) : undefined;
      },

      scheduleSequenceAsRotation: (sequenceId, daysOfWeek) => scheduleSequenceAsRotation(sequenceId, daysOfWeek).id,

      scheduleWorkoutAsHabit: (templateId, daysOfWeek) => {
        const template = get().templates.find((item) => item.id === templateId);
        if (!template) throw new Error('Treino não encontrado na biblioteca.');
        return scheduleWorkoutAsHabit(template, daysOfWeek).id;
      },

      discardNativeSession: (sessionId) => {
        const session = get().activeNativeSession;
        if (!session || session.id !== sessionId || session.status !== 'in_progress') return false;
        // Discarding does not complete the session, keeps no history and sends nothing to the main store.
        set({ activeNativeSession: null });
        return true;
      },

      attachSessionToHabit: (habitId) => {
        const session = get().activeNativeSession;
        const core = useAppStore.getState();
        const habit = core.habits.find((item) => item.id === habitId && item.sourceModule === 'modulo_treino' && item.sourceRefId === session?.templateId);
        if (!session || !habit || (session.coreHabitId && session.coreHabitId !== habitId)) throw new Error('A sessão pertence a outro ciclo.');
        const linked = { ...session, coreHabitId: habit.id as UUIDv4 };
        set({ activeNativeSession: linked });
        return structuredClone(linked);
      },

      registrarCaminhada: ({ nome, minutos }) => {
        const exercicio = get().nativeCatalog.find((item) => item.id === CAMINHADA_ID);
        if (!exercicio || !nome.trim()) throw new Error('A caminhada não está disponível.');
        if (!Number.isInteger(minutos) || minutos < 5 || minutos > 600) throw new Error('Informe de 5 a 600 minutos.');
        const agora = new Date(), completedAt = agora.toISOString(), durationSeconds = minutos * 60, totalER = durationSeconds / 2;
        // Esforço 1, pela conta comum do Treinos: 10 pontos (Matheus, 23/12/2026).
        const registered = completeFitnessSession({
          id: nativeId(), nameSnapshot: nome.trim(), status: 'completed', effortLevel: 1, executionMode: 'CHECKIN', durationSource: 'DECLARED_PLANNED',
          startedAt: new Date(agora.getTime() - durationSeconds * 1000).toISOString(), completedAt, durationSeconds, activeDurationSeconds: durationSeconds,
          totalER, baseValue: Number((totalER * WORKOUT_ER_BASE_VALUE).toFixed(10)),
          exerciseResults: [{ id: nativeId(), exerciseId: exercicio.id, exerciseNameSnapshot: exercicio.name, modality: exercicio.modality, order: 0, instanceMode: 'executed',
            muscleDistribution: structuredClone(exercicio.muscleDistribution),
            sets: [{ id: nativeId(), setNumber: 1, measureMode: 'duration', durationSeconds, targetDurationSeconds: durationSeconds, loadKg: 0, loadFactor: 1, completed: true, completedAt }] }],
        });
        set((state) => ({ nativeHistory: [...state.nativeHistory, registered] }));
        return structuredClone(registered);
      },

      desfazerSessaoAvulsa: (sessionId) => {
        const session = get().nativeHistory.find((item) => item.id === sessionId);
        if (!session || session.coreHabitId) return;
        const core = useAppStore.getState();
        if (session.coreEntityId) { core.uncompleteTask(session.coreEntityId); core.deleteTask(session.coreEntityId); }
        set((state) => ({ nativeHistory: state.nativeHistory.filter((item) => item.id !== sessionId), ratings: state.ratings.filter((item) => item.sessionId !== sessionId) }));
      },

      finishSession: (requestedHabitId) => {
        const session = get().activeNativeSession;
        if (!session || session.status !== 'in_progress') return undefined;
        if (requestedHabitId && session.coreHabitId && requestedHabitId !== session.coreHabitId) throw new Error('A sessão está vinculada a outro ciclo.');
        const habitId = session.coreHabitId ?? requestedHabitId;
        if (habitId && !useAppStore.getState().habits.some((habit) => habit.id === habitId && habit.sourceModule === 'modulo_treino' && habit.sourceRefId === session.templateId)) throw new Error('O ciclo não corresponde a esta sessão.');
        const completedAt = new Date().toISOString();
        const totalER = session.exerciseResults.reduce((sum, exercise) => sum + exercise.sets.reduce((volume, series) =>
          volume + (series.completed && !series.skipped ? (series.measureMode === 'reps' ? series.reps ?? 0 : (series.durationSeconds ?? 0) / 2) * (series.loadFactor ?? 1) : 0), 0), 0);
        if (totalER <= 0) {
          get().discardNativeSession(session.id);
          return undefined;
        }
        const activeDurationSeconds = session.exerciseResults.reduce((sum, exercise) => sum + exercise.sets.reduce((seconds, series) =>
          seconds + (series.completed && !series.skipped ? (series.measureMode === 'reps' ? (series.reps ?? 0) * 4 : series.durationSeconds ?? 0) : 0), 0), 0);
        const finished: NativeWorkoutSession = {
          ...structuredClone(session), status: 'completed', completedAt,
          durationSeconds: sessionClockSeconds(session, Date.parse(completedAt)),
          totalER: Number(totalER.toFixed(10)), baseValue: Number((totalER * WORKOUT_ER_BASE_VALUE).toFixed(10)),
          activeDurationSeconds,
        };
        // The main store confirms first; on failure the session stays active for another try.
        const registered = completeFitnessSession(finished, habitId);
        set((state) => ({
          activeNativeSession: null,
          nativeHistory: [...state.nativeHistory.filter((item) => item.id !== registered.id), registered],
        }));
        return structuredClone(registered);
      },

      getExerciseById: (readableId) => catalogDefinition(readableId),

      getResourceSnapshot: () => {
        // Prana is worked out from what the modules keep (ADR-040), never stored; Stamina is calculated later.
        const appState = useAppStore.getState();
        const basePrana = pranaDeAgora(appState, new Date());
        const baseStamina = Math.min(100, 60 + Math.max(0, appState.getCompletedTasksToday()) * 8);
        return { basePrana, pranaSpentByWorkoutsToday: 0, currentPrana: basePrana, baseStamina, staminaSpentByWorkoutsToday: 0, currentStamina: baseStamina };
      },

      rateWorkout: (sessionId, stars) => {
        if (!get().nativeHistory.some((session) => session.id === sessionId && session.status === 'completed')) return undefined;
        const value = Math.min(5, Math.max(1, Math.round(Number.isFinite(stars) ? stars : 1))) as WorkoutRating['stars'];
        const now = new Date().toISOString();
        const existing = get().ratings.find((rating) => rating.sessionId === sessionId);
        const rating: WorkoutRating = existing ? { ...existing, stars: value, updatedAt: now } : { sessionId, stars: value, createdAt: now, updatedAt: now };
        set((state) => ({ ratings: [...state.ratings.filter((item) => item.sessionId !== sessionId), rating] }));
        return rating;
      },

      getAverageRating: () => {
        const ratings = get().ratings;
        return ratings.length ? Math.round((ratings.reduce((sum, rating) => sum + rating.stars, 0) / ratings.length) * 100) / 100 : 0;
      },

      getSessionRating: (sessionId) => get().ratings.find((rating) => rating.sessionId === sessionId),

      addBodyMeasurement: (input) => {
        const measurement: BodyMeasurement = {
          id: nativeId(), measuredAt: isoOf(input.measuredAt),
          ...Object.fromEntries(MEASUREMENT_FIELDS.map((key) => [key, measurementValue(input[key])])),
          notes: input.notes?.trim() || undefined,
        };
        set((state) => ({ bodyMeasurements: [...state.bodyMeasurements, measurement].sort(byMeasuredAt) }));
        if (measurement.weightKg !== undefined) get().alinharPesoDaAgua();
        return measurement;
      },

      updateBodyMeasurement: (measurementId, updates) => {
        const current = get().bodyMeasurements.find((measurement) => measurement.id === measurementId);
        if (!current) return undefined;
        const updated: BodyMeasurement = {
          ...current,
          measuredAt: updates.measuredAt ? isoOf(updates.measuredAt) : current.measuredAt,
          ...Object.fromEntries(MEASUREMENT_FIELDS.map((key) => [key, updates[key] === undefined ? current[key] : measurementValue(updates[key])])),
          notes: updates.notes === undefined ? current.notes : updates.notes.trim() || undefined,
        };
        set((state) => ({ bodyMeasurements: state.bodyMeasurements.map((measurement) => measurement.id === measurementId ? updated : measurement).sort(byMeasuredAt) }));
        get().alinharPesoDaAgua();
        return updated;
      },

      alinharPesoDaAgua: (mesmoSemUso) => {
        const medido = ultimoValor(get().bodyMeasurements, 'weightKg');
        if (medido === undefined || medido < LIMITES_DA_AGUA.pesoMinKg || medido > LIMITES_DA_AGUA.pesoMaxKg) return;
        const core = useAppStore.getState(), perfil = core.hydrationSettings().perfil, pesoKg = Math.round(medido * 10) / 10;
        // Quem não usa a Hidratação não ganha ajustes dela só por se pesar: a tela de lá alinha ao abrir.
        if (!mesmoSemUso && !core.user.hydration && !core.habits.some(habit => habit.sourceModule === 'modulo_hidratacao')) return;
        if (perfil.pesoKg !== pesoKg) core.saveHydrationProfile({ ...perfil, pesoKg });
      },

      deleteBodyMeasurement: (measurementId) => {
        set((state) => ({ bodyMeasurements: state.bodyMeasurements.filter((measurement) => measurement.id !== measurementId) }));
        get().alinharPesoDaAgua();
      },

      getLatestBodyMeasurement: () => get().bodyMeasurements.at(-1),

      getBodyMeasurementHistory: () => [...get().bodyMeasurements],
    }),
    {
      name: WORKOUT_STORAGE_KEY,
      // IndexedDB through a copy in memory (src/lib/storage/progress-storage.ts).
      storage: createJSONStorage(() => progressStorage()),
      version: WORKOUT_STORE_VERSION,
      // A shape saved before the fresh start is not carried over (Matheus, 02/12/2026).
      migrate: () => emptySaved() as unknown as WorkoutState,
      partialize: (state): SavedWorkouts => ({
        customExercises: state.customExercises,
        templates: state.templates,
        activeNativeSession: state.activeNativeSession,
        nativeHistory: state.nativeHistory,
        nativeCheckins: state.nativeCheckins,
        bodyMeasurements: state.bodyMeasurements,
        ratings: state.ratings,
      }),
      merge: (saved, current) => {
        const data = { ...emptySaved(), ...(saved as Partial<SavedWorkouts> | undefined) };
        return { ...current, ...data, ...withCustomExercises(data.customExercises) };
      },
    }
  )
);

// Save the loaded state once, so the account always has both parts of the progress (a new device
// included, and a shape from before the fresh start replaced by the empty one).
useWorkoutStore.setState({});
