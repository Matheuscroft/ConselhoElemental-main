import type { RecurrenceConfig, RecurrenceType } from '@/types';
import { toDayStamp, toValidDate } from './date';

export interface RecurrenceSchedule {
  recurrenceType: RecurrenceType;
  recurrenceConfig: RecurrenceConfig;
  createdAt: Date | string;
  startDate?: Date | string;
}

// Calendar-day difference through UTC day numbers, so DST never shifts the count.
const dayNumber = (item: Date) => Math.floor(Date.UTC(item.getFullYear(), item.getMonth(), item.getDate()) / 86400000);

export interface FaseDaPausa {
  /** O dia cai na parte sem. */
  emPausa: boolean;
  /** Que dia é da parte em que está, a partir de 1, e quantos ela tem. */
  dia: number; de: number;
  /** Quantos dias faltam para a outra parte começar. */
  faltam: number;
}
/** Em que parte de "N dias com, M sem" cai o dia; `null` quando a agenda não tem pausa. Antes da referência a conta segue para trás. */
export function faseDaPausa(config: RecurrenceConfig, inicio: Date | string, data: Date): FaseDaPausa | null {
  const { onDays: com, restDays: sem } = config;
  if (!Number.isInteger(com) || !Number.isInteger(sem) || com! < 1 || sem! < 1) return null;
  const referencia = operationalDate(config.restAnchor) ?? operationalDate(inicio);
  if (!referencia) return null;
  const total = com! + sem!, posicao = (((dayNumber(data) - dayNumber(referencia)) % total) + total) % total;
  return posicao < com! ? { emPausa: false, dia: posicao + 1, de: com!, faltam: com! - posicao }
    : { emPausa: true, dia: posicao - com! + 1, de: sem!, faltam: total - posicao };
}

/** Read-only projection; never rewrites legacy configurations or completion receipts. */
export function recurrenceMatchesDate(schedule: RecurrenceSchedule, value: Date | string | number): boolean {
  const date = toValidDate(value);
  const start = toValidDate(schedule.startDate ?? schedule.createdAt);
  if (!date || !start || toDayStamp(date)! < toDayStamp(start)!) return false;
  const config = schedule.recurrenceConfig;
  if (config.until) {
    try {
      const until = dateFromInput(config.until);
      if (!until || toDayStamp(date)! > toDayStamp(until)!) return false;
    } catch { return false; }
  }
  switch (schedule.recurrenceType) {
    case 'DAILY':
    case 'WEEKLY':
      if (faseDaPausa(config, start, date)?.emPausa) return false;
      return config.daysOfWeek?.includes(date.getDay()) ?? true;
    case 'MONTHLY':
      // Preserve older empty schedules. New forms must supply explicit days.
      return config.daysOfMonth?.includes(date.getDate()) ?? true;
    case 'YEARLY': {
      // Compatibility with the pre-existing Temporal annual projection, without migration.
      const month = config.month ?? start.getMonth() + 1;
      const day = config.day ?? start.getDate();
      return date.getMonth() + 1 === month && date.getDate() === day;
    }
    case 'INTERVAL': {
      const every = config.everyDays;
      if (!Number.isInteger(every) || every! < 2) return false;
      // Counted from the last time (ADR-009): no fixed day; `periodo.ts` says when it is due.
      if (config.fromLast) return false;
      const anchor = config.anchor ? operationalDate(config.anchor) : start;
      if (!anchor) return false;
      const gap = dayNumber(date) - dayNumber(anchor);
      return gap >= 0 && gap % every! === 0;
    }
    case 'PERIOD':
      // Once per week, month or year on any day (ADR-009): never "of a day". `periodo.ts` lists what is pending.
      return false;
    default:
      return false;
  }
}

export function defaultRecurrenceConfig(type: RecurrenceType, anchor: Date): RecurrenceConfig {
  if (type === 'YEARLY') return { month: anchor.getMonth() + 1, day: anchor.getDate() };
  if (type === 'MONTHLY') return { daysOfMonth: [anchor.getDate()] };
  if (type === 'INTERVAL') return { everyDays: 2, anchor: dateToInput(anchor) };
  if (type === 'PERIOD') return { per: 'month' };
  return { daysOfWeek: type === 'WEEKLY' ? [anchor.getDay()] : [0, 1, 2, 3, 4, 5, 6] };
}

/** Validation applies to explicit agenda edits, not passive reads of old records. */
export function validateRecurrence(type: RecurrenceType, config: RecurrenceConfig, startDate?: Date | string): void {
  if (config.until !== undefined) {
    const until = dateFromInput(config.until);
    if (!until) throw new Error('Escolha a data final da recorrência.');
    if (startDate && toDayStamp(until)! < toDayStamp(startDate)!) throw new Error('A data final deve ser igual ou posterior ao início.');
  }
  if (config.onDays !== undefined || config.restDays !== undefined) {
    if (type !== 'DAILY' && type !== 'WEEKLY') throw new Error('Os dias de pausa valem para todo dia ou para dias da semana.');
    for (const dias of [config.onDays, config.restDays]) {
      if (!Number.isInteger(dias) || dias! < 1 || dias! > 365) throw new Error('Nos dias de pausa, use de 1 a 365 dias em cada parte.');
    }
    if (config.restAnchor !== undefined && !dateFromInput(config.restAnchor)) throw new Error('Escolha o primeiro dia da contagem da pausa.');
  }
  if (type === 'DAILY' || type === 'WEEKLY' || type === 'MONTHLY') {
    const days = type === 'MONTHLY' ? config.daysOfMonth : config.daysOfWeek;
    const min = type === 'MONTHLY' ? 1 : 0;
    const max = type === 'MONTHLY' ? 31 : 6;
    if (!days?.length || days.some(day => !Number.isInteger(day) || day < min || day > max)) {
      throw new Error(type === 'MONTHLY' ? 'Escolha pelo menos um dia do mês.' : 'Escolha pelo menos um dia da semana.');
    }
    return;
  }
  if (type === 'PERIOD') {
    if (config.per !== 'week' && config.per !== 'month' && config.per !== 'year') throw new Error('Escolha semana, mês ou ano.');
    const from = config.windowFrom, to = config.windowTo;
    const limit = config.per === 'week' ? 7 : config.per === 'month' ? 31 : 52;
    if (config.times !== undefined && (!Number.isInteger(config.times) || config.times < 1 || config.times > limit)) {
      throw new Error(`Escolha de 1 a ${limit} vezes por ${config.per === 'week' ? 'semana' : config.per === 'month' ? 'mês' : 'ano'}.`);
    }
    if (from === undefined && to === undefined) return;
    if (config.per === 'week') throw new Error('A semana não tem janela: o ciclo vale de segunda a domingo.');
    const max = config.per === 'month' ? 31 : 12;
    if (!Number.isInteger(from) || !Number.isInteger(to) || from! < 1 || to! > max || from! > to!) {
      throw new Error(config.per === 'month' ? 'Escolha a janela entre os dias 1 e 31, com o início antes do fim.' : 'Escolha a janela entre os meses, com o início antes do fim.');
    }
    if (config.per === 'month' && (config.times ?? 1) > to! - from! + 1) throw new Error('A janela tem menos dias do que as vezes escolhidas.');
    return;
  }
  if (type === 'INTERVAL') {
    if (!Number.isInteger(config.everyDays) || config.everyDays! < 2 || config.everyDays! > 365) throw new Error('Escolha de 2 a 365 dias entre as repetições.');
    if (config.anchor === undefined || !dateFromInput(config.anchor)) throw new Error('Escolha a data de referência da contagem.');
    return;
  }
  if (type !== 'YEARLY' || !Number.isInteger(config.month) || !Number.isInteger(config.day)
    || config.month! < 1 || config.month! > 12 || config.day! < 1
    || config.day! > new Date(2000, config.month!, 0).getDate()) {
    throw new Error('Escolha um mês e um dia válidos para a recorrência anual.');
  }
}

/** HTML date controls represent a local calendar date, never UTC midnight. */
export function dateFromInput(value: string): Date | null {
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Escolha uma data válida.');
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(12, 0, 0, 0);
  if (year < 1 || date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) throw new Error('Escolha uma data válida.');
  return date;
}

export function dateToInput(value: Date | string | null | undefined): string {
  const date = operationalDate(value);
  return date ? `${String(date.getFullYear()).padStart(4, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}` : '';
}

/** Read calendar keys locally; retain compatibility with older ISO timestamps. */
export function operationalDate(value: Date | string | null | undefined): Date | null {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    try { return dateFromInput(value); } catch { return null; }
  }
  return toValidDate(value);
}

export function operationalDateKey(value: Date | string | null | undefined): string | null {
  if (value == null || value === '') return null;
  const key = dateToInput(value);
  if (!key) throw new Error('Escolha uma data válida.');
  return key;
}
