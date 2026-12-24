export type ISODateString = string;

/** UUID v4 como string com marca de tipo; a fronteira de I/O valida o formato. */
declare const uuidV4Brand: unique symbol;
export type UUIDv4 = string & { readonly [uuidV4Brand]: 'UUIDv4' };

export type MuscleGroupId =
  | 'chest'
  | 'upper_back'
  | 'lats'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'core'
  | 'obliques'
  | 'glutes'
  | 'quadriceps'
  | 'hamstrings'
  | 'calves'
  | 'tibialis'
  | 'serratus'
  | 'adductors'
  | 'lower_back'
  // ADR-021: partes do peito e do ombro e os flexores do quadril. `chest` e `shoulders` continuam valendo
  // (ajustes guardados os usam) e se repartem nas partes na conta do corpo trabalhado.
  | 'upper_chest'
  | 'sternal_chest'
  | 'front_delts'
  | 'side_delts'
  | 'rear_delts'
  | 'hip_flexors';

export interface MuscleContribution {
  muscleId: MuscleGroupId;
  percentage: number;
}

export type WorkoutExerciseSource = 'native' | 'calistenia' | 'musculacao' | 'yoga' | 'custom';

export type WorkoutExerciseCategory =
  | 'running'
  | 'swimming'
  | 'martial_arts'
  | 'cycling'
  | 'strength'
  | 'hypertrophy'
  | 'calisthenics'
  | 'yoga'
  | 'mobility'
  | 'conditioning'
  | 'mixed'
  | 'custom';

export type ExerciseMeasureMode = 'reps' | 'duration';
export type WorkoutExerciseLevel = 'beginner' | 'intermediate' | 'advanced' | 'custom';
export type ExerciseLoadMode = 'weighted' | 'bodyweight' | 'none';

export type YogaPoseCategory = 'standing' | 'seated' | 'supine' | 'prone' | 'kneeling' | 'balance' | 'inversion' | 'restorative' | 'flow';
export type YogaEnergyFocus = 'RESTORATIVE' | 'STRENGTH' | 'FLEXIBILITY' | 'MOBILITY';

/** Anotação anatômica informativa; estimativas não são validadas nem usadas na pontuação. */
export interface YogaMuscleActivationEstimate {
  muscleGroup: string;
  percentage: number;
}

export interface YogaSourceReference {
  label: string;
  url?: string;
}

export type ExerciseSourceReference = YogaSourceReference;

/** Metadados ricos e específicos de Yoga, preservados ao importar o catálogo no WorkoutStore. */
export interface YogaExerciseProfile {
  poseCategory?: YogaPoseCategory;
  pillars?: string[];
  muscleActivation?: YogaMuscleActivationEstimate[];
  jointsInvolved?: string[];
  energyFocus?: YogaEnergyFocus;
  translation?: string;
  commonMisalignments?: string[];
  props?: string[];
  safetyNotes?: string[];
  sourceReferences?: ExerciseSourceReference[];
  dataConfidence?: 'curated' | 'provisional';
  muscleActivationNote?: string;
}

export type StrengthEquipmentId = 'barbell' | 'ez_bar' | 'dumbbell' | 'kettlebell' | 'cable' | 'selectorized_machine' | 'plate_loaded_machine' | 'smith_machine' | 'bench' | 'preacher_bench' | 'rack' | 'resistance_band' | 'weight_plate' | 'wrist_roller';
export type StrengthMovementPattern = 'horizontal_push' | 'vertical_push' | 'horizontal_pull' | 'vertical_pull' | 'elbow_flexion' | 'elbow_extension' | 'squat' | 'hinge' | 'hip_extension' | 'hip_abduction' | 'hip_adduction' | 'knee_extension' | 'knee_flexion' | 'calf_raise' | 'trunk_flexion' | 'anti_rotation' | 'carry' | 'shrug' | 'wrist_flexion' | 'wrist_extension' | 'isometric_hold';
export interface StrengthExerciseProfile {
  equipmentIds: StrengthEquipmentId[];
  movementPattern: StrengthMovementPattern;
  contraction: 'dynamic' | 'isometric';
  exerciseType: 'compound' | 'isolation';
  laterality: 'bilateral' | 'unilateral' | 'alternating';
  grip?: 'supinated' | 'pronated' | 'neutral' | 'mixed' | 'varied';
  setupNotes: string[];
  executionCues: string[];
  commonMistakes: string[];
  safetyNotes: string[];
  variations: string[];
  sourceReferences?: ExerciseSourceReference[];
  dataConfidence: 'curated' | 'provisional';
}

/** An exercise as the catalog constants describe it (with `category`); screens use `Exercise`. */
export interface ExerciseDefinition {
  imageUrl?: string;
  videoUrl?: string;
  id: string;
  name: string;
  source: WorkoutExerciseSource;
  category: WorkoutExerciseCategory;
  level: WorkoutExerciseLevel;
  description?: string;
  family?: string;
  nameAlternate?: string;
  durationLabel?: string;
  focus?: string;
  equipment?: string[];
  instructions: string[];
  breathing?: string;
  benefits: string[];
  contraindications: string[];
  variations: string[];
  measureMode: ExerciseMeasureMode;
  defaultSets: number;
  defaultReps: number;
  defaultDurationSeconds: number;
  defaultLoadKg: number;
  loadMode: ExerciseLoadMode;
  muscleDistribution: MuscleContribution[];
  /** Search/display tags, independent of contribution percentages. */
  primaryMuscles?: MuscleGroupId[];
  secondaryMuscles?: MuscleGroupId[];
  yogaProfile?: YogaExerciseProfile;
  strengthProfile?: StrengthExerciseProfile;
  legacyId?: string;
}

export type WorkoutExerciseMode = 'catalog' | 'planned' | 'executed';

/** Exercício de referência do catálogo; a modalidade não é uma Core Area. */
export type Exercise = Omit<ExerciseDefinition, 'category' | 'id'> & {
  id: UUIDv4;
  modality: WorkoutExerciseCategory;
};

interface WorkoutSetBase {
  /** Optional manual observations; do not alter the reward formula. */
  distanceMeters?: number;
  activityNotes?: string;
  id: UUIDv4;
  setNumber: number;
  targetLoadKg?: number;
  loadKg?: number;
  restSeconds?: number;
  loadFactor?: 0.8 | 1 | 1.5;
  /** RPE individual (1–10) informado na execução; ausente em sessões antigas. */
  perceivedExertion?: number;
  completed: boolean;
  skipped?: boolean;
  completedAt?: ISODateString;
}

/** Série dinâmica ou isométrica, sem permitir as duas métricas ao mesmo tempo. */
export type WorkoutSet = WorkoutSetBase & (
  | { measureMode: 'reps'; reps?: number; targetReps?: number; durationSeconds?: never; targetDurationSeconds?: never }
  | { measureMode: 'duration'; durationSeconds?: number; targetDurationSeconds?: number; reps?: never; targetReps?: never }
);

/** Instância que agrega séries, planejada ou registrada numa sessão. */
export interface WorkoutExerciseInstance<Mode extends 'planned' | 'executed' = 'planned'> {
  imageUrl?: string;
  videoUrl?: string;
  id: UUIDv4;
  exerciseId: UUIDv4;
  order: number;
  exerciseNameSnapshot: string;
  modality?: WorkoutExerciseCategory;
  sets: WorkoutSet[];
  notes?: string;
  muscleDistribution?: MuscleContribution[];
  muscleDistributionOverride?: MuscleContribution[];
  instanceMode?: Mode;
}

export type PlannedExercise = WorkoutExerciseInstance<'planned'>;
export type ExecutedExercise = WorkoutExerciseInstance<'executed'>;

/**
 * Sem parâmetro preserva o tipo de catálogo legado. Novas instâncias declaram
 * WorkoutExercise<'planned'> ou WorkoutExercise<'executed'> explicitamente;
 * novos catálogos usam Exercise, com `modality`.
 */
export type WorkoutExercise<Mode extends WorkoutExerciseMode = 'catalog'> =
  Mode extends 'catalog' ? ExerciseDefinition : WorkoutExerciseInstance<Mode & ('planned' | 'executed')>;

/** Blueprint inerte na biblioteca; existir aqui não cria item no Core. */
export interface WorkoutTemplate {
  /** Data de planejamento local; não cria agendamento no Core. */
  scheduledAt?: ISODateString;
  /** Inteiro 1–5; formulários novos sugerem 3, ausência mantém padrão Core 1. */
  effortLevel?: number;
  durationEstimateMode?: 'auto' | 'manual';
  id: UUIDv4;
  name: string;
  modality: WorkoutExerciseCategory;
  source: WorkoutExerciseSource;
  createdAt: ISODateString;
  updatedAt: ISODateString;
  estimatedDurationMinutes: number;
  exercises: WorkoutExercise<'planned'>[];
  description?: string;
}

/** Sequência ordenada de blueprints, sem HabitRotation até ativação explícita. */
/** Compatibility view of the shared Core sequence; not a separate persisted blueprint. */
export interface WorkoutSequence {
  id: UUIDv4;
  name: string;
  /** A ordem do array é a ordem da sequência; IDs são UUID v4. */
  templateIds: UUIDv4[];
  createdAt: ISODateString;
  updatedAt: ISODateString;
  description?: string;
}

export type WorkoutSessionStatus = 'in_progress' | 'completed' | 'cancelled';

/** Sessão nativa real; templateId ausente representa uma sessão ad-hoc. */
export interface NativeWorkoutSession {
  pausedAt?: ISODateString;
  pausedSeconds?: number;
  executionMode?: 'LIVE' | 'CHECKIN';
  durationSource?: 'MEASURED' | 'DECLARED_PLANNED';
  /** Snapshot do esforço global escolhido no planejamento. */
  effortLevel?: number;
  id: UUIDv4;
  templateId?: UUIDv4;
  sequenceId?: UUIDv4;
  /** Vínculo Core ativo (Action/Habit/ocorrência), quando aplicável. */
  coreEntityId?: UUIDv4;
  /** Hábito a concluir com esta sessão nativa, inclusive na execução fullscreen. */
  coreHabitId?: UUIDv4;
  nameSnapshot: string;
  status: WorkoutSessionStatus;
  startedAt: ISODateString;
  completedAt?: ISODateString;
  scheduledAt?: ISODateString;
  durationSeconds: number;
  exerciseResults: WorkoutExercise<'executed'>[];
  totalER: number;
  baseValue?: number;
  /** Tempo ativo derivado dos blocos concluídos, separado do relógio total. */
  activeDurationSeconds?: number;
  /** The execution record this session wrote in the main store (its XP lives there). */
  coreExecutionLogId?: UUIDv4;
  /** Luta praticada com um elemento, marcada pela pessoa neste treino (ADR-031). */
  pratica?: import('@/lib/altar/lutas').PraticaDaLuta;
}

export interface WorkoutRating {
  sessionId: string;
  stars: 1 | 2 | 3 | 4 | 5;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface BodyMeasurement {
  id: string;
  measuredAt: ISODateString;
  heightCm?: number;
  weightKg?: number;
  bodyFatPercent?: number;
  waterPercent?: number;
  muscleMassKg?: number;
  waistCm?: number;
  chestCm?: number;
  armCm?: number;
  thighCm?: number;
  notes?: string;
}

export interface WorkoutResourceSnapshot {
  basePrana: number;
  pranaSpentByWorkoutsToday: number;
  currentPrana: number;
  baseStamina: number;
  staminaSpentByWorkoutsToday: number;
  currentStamina: number;
}

export interface BodyMeasurementInput {
  measuredAt?: ISODateString;
  heightCm?: number;
  weightKg?: number;
  bodyFatPercent?: number;
  waterPercent?: number;
  muscleMassKg?: number;
  waistCm?: number;
  chestCm?: number;
  armCm?: number;
  thighCm?: number;
  notes?: string;
}
