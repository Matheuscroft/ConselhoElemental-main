import { sessionActivity } from '@/lib/fitness/activity-history';
import type { NativeWorkoutSession } from '@/types/workout';
/**
 * Adapters de APRESENTAÇÃO do módulo Fitness.
 *
 * Transformam dados que JÁ existem no workoutStore em view-models para os
 * componentes visuais. Não concedem XP, não calculam Terra/Força/Prana/Stamina,
 * não alteram sessões. Métricas inexistentes (frequência cardíaca, calorias,
 * sono, distância, GPS) simplesmente não aparecem nos view-models.
 */
import { addDays, format, isSameDay, startOfWeek } from 'date-fns';
import type { BodyMeasurement } from '@/types/workout';
import {
  formatDayInitial,
  formatDayLabel,
  formatMetric,
  formatShortDayLabel,
  type FormattedMetric,
} from './format';

export interface MetricItem extends FormattedMetric {
  id: string;
  label: string;
}

const isCompleted = (session: NativeWorkoutSession): boolean => session.status === 'completed';

/* -------------------------------------------------------------------------- */
/* Semana                                                                      */
/* -------------------------------------------------------------------------- */

export interface DayBucket {
  key: string;
  date: Date;
  initial: string;
  shortLabel: string;
  fullLabel: string;
  isToday: boolean;
  minutes: number;
  sessionCount: number;
  activityLoad: number;
  observedSessions: number;
  /** Carga percebida dos blocos registrados (u.a.), em ordem, para sparkline. */
  setVolumes: number[];
}

const sessionDate = (session: NativeWorkoutSession): Date => new Date(session.completedAt ?? session.startedAt);

export const buildWeekBuckets = (
  sessions: NativeWorkoutSession[],
  weekStartsOn: 0 | 1,
  reference: Date = new Date()
): DayBucket[] => {
  const start = startOfWeek(reference, { weekStartsOn });
  const completed = sessions.filter(isCompleted);

  return Array.from({ length: 7 }, (_, index) => {
    const date = addDays(start, index);
    const daySessions = completed
      .filter((session) => isSameDay(sessionDate(session), date))
      .sort((left, right) => sessionDate(left).getTime() - sessionDate(right).getTime());

    const activities = daySessions.map(sessionActivity);
    const setVolumes = activities.flatMap(activity => activity.series);

    return {
      key: format(date, 'yyyy-MM-dd'),
      date,
      initial: formatDayInitial(date),
      shortLabel: formatShortDayLabel(date),
      fullLabel: formatDayLabel(date),
      isToday: isSameDay(date, reference),
      minutes: activities.reduce((sum, activity) => sum + activity.seconds, 0) / 60,
      activityLoad: activities.reduce((sum, activity) => sum + activity.load, 0),
      observedSessions: activities.filter(activity => activity.observed).length,
      sessionCount: daySessions.length,
      setVolumes,
    };
  });
};

/** Minutos de exercício concluídos hoje (soma de sessões concluídas). */
export const getTodayExerciseMinutes = (sessions: NativeWorkoutSession[], reference: Date = new Date()): number =>
  sessions
    .filter(isCompleted)
    .filter((session) => isSameDay(sessionDate(session), reference))
    .reduce((sum, session) => sum + sessionActivity(session).seconds, 0) / 60;

/* -------------------------------------------------------------------------- */
/* Corpo                                                                       */
/* -------------------------------------------------------------------------- */

const BODY_FIELD_ORDER: Array<{ key: keyof BodyMeasurement; label: string; unit: string }> = [
  { key: 'heightCm', label: 'Altura', unit: 'cm' },
  { key: 'weightKg', label: 'Peso', unit: 'kg' },
  { key: 'waterPercent', label: 'Água', unit: '%' },
  { key: 'bodyFatPercent', label: 'Gordura', unit: '%' },
  { key: 'muscleMassKg', label: 'Massa muscular', unit: 'kg' },
];

/** Até 4 medidas realmente registradas na última avaliação. */
export const mapMeasurementToMetrics = (measurement: BodyMeasurement | undefined): MetricItem[] => {
  if (!measurement) return [];
  return BODY_FIELD_ORDER.flatMap((field) => {
    const raw = measurement[field.key];
    if (typeof raw !== 'number') return [];
    return [{ id: String(field.key), label: field.label, ...formatMetric(raw, field.unit, Number.isInteger(raw) ? 0 : 1) }];
  }).slice(0, 4);
};
