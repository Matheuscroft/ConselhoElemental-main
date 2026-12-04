import type { DayPeriod, RecurrenceConfig } from '@/types';

/** As partes do dia, na ordem em que aparecem na visão "Por horário". `start` é o minuto em que cada uma começa. */
export const DAY_PERIODS: readonly { id: DayPeriod; label: string; start: number }[] = [
  { id: 'madrugada', label: 'Madrugada', start: 0 },
  { id: 'manha', label: 'Manhã', start: 6 * 60 },
  { id: 'tarde', label: 'Tarde', start: 12 * 60 },
  { id: 'noite', label: 'Noite', start: 18 * 60 },
];

const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;
export const isValidCycleTime = (value: unknown): value is string => typeof value === 'string' && TIME.test(value);
const isPeriod = (value: unknown): value is DayPeriod => DAY_PERIODS.some((period) => period.id === value);

/** Minutos desde 00:00 para um "HH:MM" válido; `null` para qualquer outra coisa. */
export function cycleTimeMinutes(value: unknown): number | null {
  const match = typeof value === 'string' ? TIME.exec(value) : null;
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

export function periodOfMinutes(minutes: number): DayPeriod {
  let found: DayPeriod = 'madrugada';
  for (const period of DAY_PERIODS) if (minutes >= period.start) found = period.id;
  return found;
}

/** A parte do dia de um ciclo: a da hora marcada, senão a escolhida; `null` quando não tem nenhuma. */
export function cyclePeriod(config: Pick<RecurrenceConfig, 'time' | 'period'> | null | undefined): DayPeriod | null {
  const minutes = cycleTimeMinutes(config?.time);
  if (minutes !== null) return periodOfMinutes(minutes);
  return isPeriod(config?.period) ? config.period : null;
}

/** Chave de ordenação dentro do dia: a hora marcada, ou o começo da parte do dia; `null` sem nenhuma das duas. */
export function cycleTimeKey(config: Pick<RecurrenceConfig, 'time' | 'period'> | null | undefined): number | null {
  const minutes = cycleTimeMinutes(config?.time);
  if (minutes !== null) return minutes;
  const period = cyclePeriod(config);
  return period ? DAY_PERIODS.find((entry) => entry.id === period)?.start ?? null : null;
}

export interface TimeSection<T> { period: DayPeriod | null; label: string; items: T[] }

/**
 * Separa os itens por parte do dia e ordena cada parte pela hora. Só apresentação: quem tem a mesma hora (ou nenhuma)
 * fica na ordem em que veio, e quem não tem horário vai para "Sem horário", no fim, também na ordem original.
 * Partes sem itens não existem.
 */
export function groupByDayPeriod<T>(items: readonly T[], configOf: (item: T) => Pick<RecurrenceConfig, 'time' | 'period'> | null | undefined): TimeSection<T>[] {
  const sections: TimeSection<T>[] = DAY_PERIODS.map((period) => ({ period: period.id, label: period.label, items: [] }));
  const none: TimeSection<T> = { period: null, label: 'Sem horário', items: [] };
  const keyed = items.map((item, index) => ({ item, index, key: cycleTimeKey(configOf(item)), period: cyclePeriod(configOf(item)) }));
  keyed.sort((a, b) => (a.key ?? Infinity) - (b.key ?? Infinity) || a.index - b.index);
  for (const entry of keyed) {
    const target = entry.period ? sections.find((section) => section.period === entry.period) : none;
    (target ?? none).items.push(entry.item);
  }
  return [...sections, none].filter((section) => section.items.length > 0);
}

/** "07:30", "Manhã" ou `null`: o texto curto para mostrar no resumo da agenda. */
export function cycleTimeLabel(config: Pick<RecurrenceConfig, 'time' | 'period'> | null | undefined): string | null {
  if (cycleTimeMinutes(config?.time) !== null) return config?.time ?? null;
  const period = cyclePeriod(config);
  return period ? DAY_PERIODS.find((entry) => entry.id === period)?.label ?? null : null;
}
