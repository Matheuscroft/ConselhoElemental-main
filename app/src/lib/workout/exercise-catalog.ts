/**
 * The exercise catalog: it comes from the code and is the same for everyone (item 15; Matheus,
 * 01/12/2026). An account keeps only the exercises the person created (`customExercises` in the
 * workout store). Built once from the constants of each modality; pure.
 */
import { CALISTENIA_EXERCISES } from '@/constants/calistenia-exercises';
import { SPORT_ACTIVITIES } from '@/constants/sport-activities';
import { YOGA_POSES } from '@/constants/yoga-poses';
import { STRENGTH_TRAINING_EXERCISES } from '@/constants/strength-training-exercises';
import { stableExerciseId } from '@/lib/workout/global-catalog';
import { pesosDoCatalogo } from '@/lib/workout/pesos-musculares';
import { distribuicaoDosPesos } from '@/lib/workout/exercise-muscles';
import type { Exercise, ExerciseMeasureMode, MuscleContribution, MuscleGroupId, UUIDv4, WorkoutExercise, WorkoutExerciseCategory, WorkoutExerciseSource } from '@/types/workout';

const MUSCLE_PERCENTAGE_UNITS = 10000;

const MUSCLE_GROUP_ORDER: MuscleGroupId[] = [
  'chest',
  'upper_back',
  'lats',
  'shoulders',
  'biceps',
  'triceps',
  'forearms',
  'core',
  'glutes',
  'quadriceps',
  'hamstrings',
  'calves',
  'adductors',
  'lower_back',
  // Antes ficavam de fora e a distribuição caía em "core 100%" (ADR-021).
  'obliques',
  'tibialis',
  'serratus',
  'upper_chest',
  'sternal_chest',
  'front_delts',
  'side_delts',
  'rear_delts',
  'hip_flexors',
];

const sanitizeNonNegative = (value: number | undefined | null, fallback = 0): number => {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(0, value);
};

const sanitizePositiveInteger = (value: number | undefined | null, fallback: number): number => {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(1, Math.round(value));
};

const normalizeMuscleDistribution = (distribution: MuscleContribution[]): MuscleContribution[] => {
  const aggregated = new Map<MuscleGroupId, number>();
  distribution.forEach((entry) => {
    if (!MUSCLE_GROUP_ORDER.includes(entry.muscleId)) return;
    const percentage = sanitizeNonNegative(entry.percentage);
    if (percentage <= 0) return;
    aggregated.set(entry.muscleId, (aggregated.get(entry.muscleId) ?? 0) + percentage);
  });

  const total = Array.from(aggregated.values()).reduce((sum, value) => sum + value, 0);
  if (total <= 0) return [{ muscleId: 'core', percentage: 100 }];

  const rows = Array.from(aggregated.entries()).map(([muscleId, percentage]) => {
    const exactUnits = (percentage / total) * MUSCLE_PERCENTAGE_UNITS;
    const floorUnits = Math.floor(exactUnits);
    return {
      muscleId,
      exactUnits,
      floorUnits,
      fractionalUnits: exactUnits - floorUnits,
    };
  });

  let remainingUnits = MUSCLE_PERCENTAGE_UNITS - rows.reduce((sum, row) => sum + row.floorUnits, 0);
  rows.sort((left, right) => {
    if (right.fractionalUnits !== left.fractionalUnits) {
      return right.fractionalUnits - left.fractionalUnits;
    }
    return MUSCLE_GROUP_ORDER.indexOf(left.muscleId) - MUSCLE_GROUP_ORDER.indexOf(right.muscleId);
  });

  for (let index = 0; index < rows.length && remainingUnits > 0; index += 1) {
    rows[index].floorUnits += 1;
    remainingUnits -= 1;
    if (index === rows.length - 1 && remainingUnits > 0) index = -1;
  }

  return rows
    .map((row) => ({
      muscleId: row.muscleId,
      percentage: row.floorUnits / 100,
    }))
    .filter((entry) => entry.percentage > 0)
    .sort((left, right) => MUSCLE_GROUP_ORDER.indexOf(left.muscleId) - MUSCLE_GROUP_ORDER.indexOf(right.muscleId));
};

const averageNumbers = (values: number[], fallback: number): number => {
  if (values.length === 0) return fallback;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
};

const parseNumberRange = (text: string): number[] => {
  const matches = text.match(/\d+(?:[.,]\d+)?/g) ?? [];
  return matches
    .map((match) => Number(match.replace(',', '.')))
    .filter((value) => Number.isFinite(value) && value >= 0);
};

const parseDurationSeconds = (duration?: string): number => {
  if (!duration) return 0;
  const values = parseNumberRange(duration);
  if (values.length === 0) return 0;
  const average = averageNumbers(values, 0);
  const lower = duration.toLocaleLowerCase('pt-BR');
  if (lower.includes('minuto')) return Math.round(average * 60);
  if (lower.includes('segundo')) return Math.round(average);
  return 0;
};

const parseSetCount = (duration?: string): number => {
  if (!duration) return 1;
  const match = duration.match(/(\d+)\s*(?:-|a|–|—)\s*(\d+)?\s*s[eé]ries/i);
  if (!match) return 1;
  const first = Number(match[1]);
  const second = match[2] ? Number(match[2]) : first;
  return sanitizePositiveInteger(averageNumbers([first, second], 1), 1);
};

const parseRepCount = (duration?: string): number => {
  if (!duration) return 10;
  const match = duration.match(/(\d+)\s*(?:-|a|–|—)\s*(\d+)?\s*repeti(?:ç|c)[õo]es?/i);
  if (!match) return 10;
  const first = Number(match[1]);
  const second = match[2] ? Number(match[2]) : first;
  return sanitizePositiveInteger(averageNumbers([first, second], 10), 10);
};

const yogaFallbackDistribution = (family: string, focus: string): MuscleContribution[] => {
  const familyLower = family.toLocaleLowerCase('pt-BR');
  const focusLower = focus.toLocaleLowerCase('pt-BR');

  if (familyLower.includes('flexões') || focusLower.includes('alongamento posterior')) {
    return [
      { muscleId: 'hamstrings', percentage: 35 },
      { muscleId: 'lower_back', percentage: 20 },
      { muscleId: 'calves', percentage: 15 },
      { muscleId: 'glutes', percentage: 15 },
      { muscleId: 'core', percentage: 15 },
    ];
  }

  if (familyLower.includes('extensões')) {
    return [
      { muscleId: 'lower_back', percentage: 25 },
      { muscleId: 'chest', percentage: 20 },
      { muscleId: 'shoulders', percentage: 20 },
      { muscleId: 'glutes', percentage: 20 },
      { muscleId: 'core', percentage: 15 },
    ];
  }

  if (familyLower.includes('transição') || familyLower.includes('força')) {
    return [
      { muscleId: 'shoulders', percentage: 25 },
      { muscleId: 'core', percentage: 25 },
      { muscleId: 'hamstrings', percentage: 15 },
      { muscleId: 'lats', percentage: 15 },
      { muscleId: 'triceps', percentage: 10 },
      { muscleId: 'calves', percentage: 10 },
    ];
  }

  return [
    { muscleId: 'quadriceps', percentage: 30 },
    { muscleId: 'glutes', percentage: 25 },
    { muscleId: 'calves', percentage: 15 },
    { muscleId: 'core', percentage: 20 },
    { muscleId: 'adductors', percentage: 10 },
  ];
};

const calisteniaFallbackDistribution = (category: string): MuscleContribution[] => {
  switch (category) {
    case 'Empurrar':
      return [
        { muscleId: 'chest', percentage: 45 },
        { muscleId: 'shoulders', percentage: 25 },
        { muscleId: 'triceps', percentage: 20 },
        { muscleId: 'core', percentage: 10 },
      ];
    case 'Puxar':
      return [
        { muscleId: 'lats', percentage: 40 },
        { muscleId: 'upper_back', percentage: 25 },
        { muscleId: 'biceps', percentage: 20 },
        { muscleId: 'forearms', percentage: 10 },
        { muscleId: 'core', percentage: 5 },
      ];
    case 'Pernas':
      return [
        { muscleId: 'quadriceps', percentage: 40 },
        { muscleId: 'glutes', percentage: 30 },
        { muscleId: 'hamstrings', percentage: 15 },
        { muscleId: 'adductors', percentage: 5 },
        { muscleId: 'calves', percentage: 10 },
      ];
    case 'Core':
      return [
        { muscleId: 'core', percentage: 65 },
        { muscleId: 'glutes', percentage: 15 },
        { muscleId: 'shoulders', percentage: 10 },
        { muscleId: 'forearms', percentage: 10 },
      ];
    case 'Isometrias e Skills':
      return [
        { muscleId: 'core', percentage: 40 },
        { muscleId: 'shoulders', percentage: 25 },
        { muscleId: 'triceps', percentage: 15 },
        { muscleId: 'glutes', percentage: 10 },
        { muscleId: 'forearms', percentage: 10 },
      ];
    case 'Condicionamento':
      return [
        { muscleId: 'quadriceps', percentage: 25 },
        { muscleId: 'glutes', percentage: 25 },
        { muscleId: 'chest', percentage: 15 },
        { muscleId: 'shoulders', percentage: 10 },
        { muscleId: 'core', percentage: 15 },
        { muscleId: 'calves', percentage: 10 },
      ];
    default:
      return [{ muscleId: 'core', percentage: 100 }];
  }
};

const mapLevel = (level: 'Iniciante' | 'Intermediário' | 'Avançado'): WorkoutExercise['level'] =>
  level === 'Iniciante' ? 'beginner' : level === 'Avançado' ? 'advanced' : 'intermediate';

const normalizeLegacyExercise = (
  exercise: {
    id: string;
    namePt: string;
    level: 'Iniciante' | 'Intermediário' | 'Avançado';
    measureMode?: 'reps' | 'duration';
    defaultSets?: number;
    defaultReps?: number;
    defaultDurationSeconds?: number;
    primaryMuscles?: MuscleGroupId[];
    secondaryMuscles?: MuscleGroupId[];
    focus: string;
    benefits: string[];
    breathing: string;
    contraindications?: string[];
    variations?: string[];
    duration?: string;
  },
  options: {
    source: WorkoutExerciseSource;
    category: WorkoutExerciseCategory;
    instructions: string[];
    familyOrCategory: string;
    muscleFallback: MuscleContribution[];
  }
): WorkoutExercise => {
  const durationSeconds = exercise.defaultDurationSeconds ?? parseDurationSeconds(exercise.duration);
  const hasReps = /repeti(?:ç|c)[õo]es?/i.test(exercise.duration ?? '');
  const hasDuration = durationSeconds > 0;
  const measureMode: ExerciseMeasureMode = exercise.measureMode ?? (hasReps ? 'reps' : hasDuration ? 'duration' : 'reps');
  const defaultSets = exercise.defaultSets ?? parseSetCount(exercise.duration);
  const defaultReps = exercise.defaultReps ?? parseRepCount(exercise.duration);

  return {
    id: `${options.source}-${exercise.id}`,
    legacyId: exercise.id,
    name: exercise.namePt,
    source: options.source,
    category: options.category,
    level: mapLevel(exercise.level),
    description: options.familyOrCategory,
    family: options.familyOrCategory,
    durationLabel: exercise.duration,
    focus: exercise.focus,
    instructions: [...options.instructions],
    breathing: exercise.breathing,
    benefits: [...exercise.benefits],
    contraindications: [...(exercise.contraindications ?? [])],
    variations: [...(exercise.variations ?? [])],
    measureMode,
    defaultSets,
    defaultReps,
    defaultDurationSeconds: hasDuration ? durationSeconds : 0,
    defaultLoadKg: 0,
    loadMode: 'bodyweight',
    muscleDistribution: normalizeMuscleDistribution(options.muscleFallback),
    primaryMuscles: exercise.primaryMuscles ? [...exercise.primaryMuscles] : undefined,
    secondaryMuscles: exercise.secondaryMuscles ? [...exercise.secondaryMuscles] : undefined,
  };
};

const buildLegacyCatalog = (): WorkoutExercise[] => {
  const yogaCatalog = YOGA_POSES.map((pose) => ({
    ...normalizeLegacyExercise(pose, {
      source: 'yoga',
      category: 'yoga',
      instructions: [...pose.alignment],
      familyOrCategory: pose.family,
      muscleFallback: yogaFallbackDistribution(pose.family, pose.focus),
    }),
    nameAlternate: pose.nameSanskrit,
    description: pose.description ?? pose.focus,
    yogaProfile: {
      poseCategory: pose.category,
      pillars: pose.pillars ? [...pose.pillars] : undefined,
      muscleActivation: pose.muscleActivation
        ? Object.entries(pose.muscleActivation).map(([muscleGroup, percentage]) => ({ muscleGroup, percentage }))
        : undefined,
      jointsInvolved: pose.jointsInvolved ? [...pose.jointsInvolved] : undefined,
      energyFocus: pose.energyFocus,
      translation: pose.translation,
      commonMisalignments: pose.commonMisalignments ? [...pose.commonMisalignments] : undefined,
      props: pose.props ? [...pose.props] : undefined,
      safetyNotes: pose.safetyNotes ? [...pose.safetyNotes] : undefined,
      sourceReferences: pose.sources ? pose.sources.map((source) => ({ ...source })) : undefined,
      dataConfidence: pose.dataConfidence,
      muscleActivationNote: 'Estimativa descritiva não validada; não representa medição e não altera XP, ER ou distribuição de pontuação.',
    },
  }));

  const calisteniaCatalog = CALISTENIA_EXERCISES.map((exercise) =>
    normalizeLegacyExercise(exercise, {
      source: 'calistenia',
      category: 'calisthenics',
      instructions: [...exercise.technique],
      familyOrCategory: exercise.category,
      muscleFallback: calisteniaFallbackDistribution(exercise.category),
    })
  );

  return [...yogaCatalog, ...calisteniaCatalog, ...STRENGTH_TRAINING_EXERCISES];
};

const DEFAULT_WORKOUT_CATALOG = buildLegacyCatalog();

/** Each exercise as the modality constants describe it (with `category`), by its readable id. */
const DEFINITIONS: ReadonlyMap<string, WorkoutExercise> = new Map([...DEFAULT_WORKOUT_CATALOG, ...SPORT_ACTIVITIES].map((exercise) => [exercise.id, exercise]));
export const catalogDefinition = (readableId: string): WorkoutExercise | undefined => DEFINITIONS.get(readableId);

/** The catalog the screens use: one stable id per exercise, `legacyId` keeps the readable id. */
/**
 * A distribuição de cada exercício do catálogo sai dos pesos do ADR-021 (série fracionada), no lugar dos moldes
 * antigos; é o que as barras mostram e o que um treino novo copia.
 */
const distribuicaoDoCatalogo = (exercise: { id: string; family?: string; muscleDistribution: MuscleContribution[] }): MuscleContribution[] => {
  const pesos = pesosDoCatalogo(exercise.id, exercise.family);
  const distribuicao = pesos ? distribuicaoDosPesos(pesos) : [];
  return distribuicao.length ? distribuicao : structuredClone(exercise.muscleDistribution);
};

export const GLOBAL_CATALOG: readonly Exercise[] = [...DEFINITIONS.values()].map(({ category, ...exercise }) => ({
  ...structuredClone(exercise), id: stableExerciseId(exercise.id) as UUIDv4, legacyId: exercise.id, modality: category,
  muscleDistribution: distribuicaoDoCatalogo(exercise),
}) as Exercise);

/** The catalog, then what the person created. */
export const fullCatalog = (own: readonly Exercise[]): Exercise[] => [...GLOBAL_CATALOG, ...own];
