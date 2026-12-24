/**
 * Módulo de Hidratação, fase 1: recipientes e perfil em `user.hydration` (sincroniza com o perfil),
 * registros como `dailyEntries` do ciclo do módulo (um modelo de hábito, uma persistência).
 * Alcançar a meta do dia conclui o ciclo pelas regras comuns; voltar abaixo dela desfaz a conclusão.
 * É código do módulo: chama as ações do Core (ciclos), e o Core não importa nada daqui.
 */
import {
  AREA_NUTRICAO, FONTE_DA_HIDRATACAO, LIMITES, SUBAREA_HIDRATACAO, UNIDADE_AGUA, calcularMetaDiaria, metaDoDia, readHydrationSettings, registrosAoDesmarcar, validarPerfil, validarRecipiente, validarVolume,
  type HydrationSettings, type PerfilHidratacao, type Recipiente, type TipoRecipiente,
} from '@/lib/hidratacao/meta';
import { BEBIDAS, hidratacaoDe, type Modo } from '@/lib/hidratacao/bebidas';
import { dailyDateKey, dailyQuantity } from '@/lib/cycles/daily-tracking';
import type { Habit } from '@/types';
import { isHabitCompletedOnDate } from './helpers';
import type { StoreGet, StoreSet } from './types';

/** Noon of a `YYYY-MM-DD` day, so the day stays the same in any time zone offset. */
const dateFromKey = (key: string) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, 12); };

/** The module's cycle: the first root habit it created (a second one from another device stays an ordinary cycle). */
export const findHydrationHabit = (habits: readonly Habit[]): Habit | undefined =>
  habits.find(habit => habit.sourceModule === 'modulo_hidratacao' && !habit.parentId);

/** The goal of a day: the one its records saved, or the current one when they saved none. */
export const goalOf = (habit: Habit, date: Date) => metaDoDia(habit.dailyEntries ?? [], dailyDateKey(date)) ?? habit.dailyTracking?.target ?? 0;

/** A cycle from before 23/12/2026 takes the second area before it pays again; areas the person chose stay. */
function comAFonte(get: StoreGet, habit: Habit): Habit {
  if (habit.areaId !== AREA_NUTRICAO || habit.areaSecondaryId1 || habit.areaTertiaryId1) return habit;
  get().updateHabit(habit.id, FONTE_DA_HIDRATACAO);
  return get().habits.find(item => item.id === habit.id) ?? habit;
}

/** Completion follows the day's goal: reaching it completes, dropping below it undoes. */
export function settleHydrationDay(get: StoreGet, habitId: string, date: Date) {
  const habit = get().habits.find(item => item.id === habitId);
  if (!habit?.dailyTracking || habit.sourceModule !== 'modulo_hidratacao') return;
  const { total } = dailyQuantity(habit.dailyEntries ?? [], date, habit.dailyTracking.unit);
  const completed = isHabitCompletedOnDate(habit, date), goal = goalOf(habit, date);
  if (total >= goal && !completed) get().completeHabit(habit.id, 0, date);
  else if (total < goal && completed) get().uncompleteHabit(habit.id, date);
}

/** One drink: the amount, the vessel if any, and the goal of that day, kept with the record for the history. */
function drink(get: StoreGet, quantity: number, vesselId: string | undefined, date: Date, detail?: { drinkId?: string; drinkMode?: string; drinkVolumeMl?: number }): string {
  const habit = get().ensureHydrationHabit();
  const entryId = get().recordHabitQuantity(habit.id, date, { quantity, ...(vesselId ? { vesselId } : {}), ...detail, target: goalOf(habit, date) });
  settleHydrationDay(get, habit.id, date);
  return entryId;
}

export const createHydrationSlice = (_set: StoreSet, get: StoreGet) => ({
  hydrationSettings: (): HydrationSettings => readHydrationSettings(get().user.hydration),

  ensureHydrationHabit: (): Habit => {
    const existing = findHydrationHabit(get().habits);
    if (existing) return comAFonte(get, existing);
    const { metaMl } = calcularMetaDiaria(get().hydrationSettings().perfil);
    const habit = get().addHabit({
      title: 'Hidratação', description: 'Beber água ao longo do dia. Os registros ficam no módulo de Hidratação.',
      areaId: AREA_NUTRICAO, subareaId: SUBAREA_HIDRATACAO, ...FONTE_DA_HIDRATACAO, elementId: 'terra', recurrenceType: 'DAILY',
      sourceModule: 'modulo_hidratacao', effortLevel: 1,
    });
    get().updateHabit(habit.id, { dailyTracking: { target: metaMl, step: 250, unit: UNIDADE_AGUA } });
    return get().habits.find(item => item.id === habit.id) ?? habit;
  },

  saveHydrationProfile: (perfil: PerfilHidratacao) => {
    const validated = validarPerfil(perfil);
    const settings = get().hydrationSettings();
    get().updateUser({ hydration: { ...settings, perfil: validated } });
    const habit = findHydrationHabit(get().habits);
    if (!habit?.dailyTracking) return;
    comAFonte(get, habit);
    const { metaMl } = calcularMetaDiaria(validated);
    // Today's records take the new goal (the goal of a day is the one in force when it ends); past days keep theirs.
    const todayKey = dailyDateKey(new Date());
    get().updateHabit(habit.id, {
      dailyTracking: { ...habit.dailyTracking, target: metaMl },
      dailyEntries: (habit.dailyEntries ?? []).map(entry => entry.dateKey === todayKey && entry.target !== undefined ? { ...entry, target: metaMl } : entry),
    });
    // A new goal can be reached by what was already drunk today; it never takes back a completion.
    const today = new Date(), updated = get().habits.find(item => item.id === habit.id);
    if (updated?.dailyTracking && !isHabitCompletedOnDate(updated, today)
      && dailyQuantity(updated.dailyEntries ?? [], today, updated.dailyTracking.unit).total >= metaMl) get().completeHabit(habit.id, 0, today);
  },

  addHydrationVessel: (nome: string, volumeMl: number, tipo: TipoRecipiente): Recipiente => {
    const valid = validarRecipiente(nome, volumeMl, tipo);
    const settings = get().hydrationSettings();
    const vessel: Recipiente = { id: crypto.randomUUID(), ...valid, padrao: false };
    get().updateUser({ hydration: { ...settings, recipientes: [...settings.recipientes, vessel] } });
    return vessel;
  },

  setHydrationVesselArchived: (vesselId: string, arquivado: boolean) => {
    const settings = get().hydrationSettings();
    if (!settings.recipientes.some(item => item.id === vesselId)) throw new Error('Recipiente não encontrado.');
    const recipientes = settings.recipientes.map(item => item.id === vesselId ? { ...item, arquivado } : item);
    if (!recipientes.some(item => !item.arquivado)) throw new Error('Mantenha pelo menos um recipiente visível.');
    get().updateUser({ hydration: { ...settings, recipientes } });
  },

  drinkWater: (vesselId: string, date: Date = new Date()): string => {
    const vessel = get().hydrationSettings().recipientes.find(item => item.id === vesselId);
    if (!vessel || vessel.arquivado) throw new Error('Escolha um recipiente disponível.');
    return drink(get, vessel.volumeMl, vessel.id, date);
  },

  /** A free amount (part of a bottle, a glass away from home): it counts like a vessel and names none. */
  drinkWaterAmount: (volumeMl: number, date: Date = new Date()): string => {
    return drink(get, validarVolume(volumeMl), undefined, date);
  },

  /** Any drink of the logger: what counts for the goal is its hydrating share; the drunk volume is kept beside it. */
  drinkBeverage: ({ drinkId, volumeMl, mode, vesselId }: { drinkId: string; volumeMl: number; mode: string; vesselId?: string }, date: Date = new Date()): string => {
    const bebida = BEBIDAS.find(item => item.id === drinkId);
    if (!bebida || !bebida.modos.includes(mode as Modo)) throw new Error('Escolha uma bebida disponível.');
    const volume = validarVolume(volumeMl);
    const vessel = vesselId ? get().hydrationSettings().recipientes.find(item => item.id === vesselId) : undefined;
    return drink(get, hidratacaoDe(bebida, volume), vessel?.volumeMl === volume ? vessel.id : undefined, date, {
      ...(bebida.id === 'agua' ? {} : { drinkId: bebida.id, drinkVolumeMl: volume }),
      ...(mode === bebida.modoPadrao ? {} : { drinkMode: mode }),
    });
  },

  /** The cycle's checkbox: the person drank all that was left of the day's goal, so it is recorded and the cycle completes. */
  completeHydrationDay: (date: Date, timeSpentMinutes: number, metadata?: { timedSeconds?: number }) => {
    const habit = get().ensureHydrationHabit(), goal = goalOf(habit, date);
    let missing = Math.ceil(goal - dailyQuantity(habit.dailyEntries ?? [], date, UNIDADE_AGUA).total);
    // Each record keeps the module's per-record ceiling.
    for (; missing > 0; missing -= LIMITES.volumeMaxMl) {
      get().recordHabitQuantity(habit.id, date, { quantity: Math.min(missing, LIMITES.volumeMaxMl), target: goal, fromCheck: true });
    }
    const updated = get().habits.find(item => item.id === habit.id);
    if (updated && !isHabitCompletedOnDate(updated, date)) get().completeHabit(habit.id, timeSpentMinutes, date, metadata);
  },

  uncheckHydrationDay: (date: Date) => {
    const habit = findHydrationHabit(get().habits);
    if (!habit) return;
    const { ids } = registrosAoDesmarcar(dailyQuantity(habit.dailyEntries ?? [], date, UNIDADE_AGUA).items, goalOf(habit, date));
    ids.forEach(id => get().removeHabitQuantity(habit.id, id));
    settleHydrationDay(get, habit.id, date);
  },

  undoWater: (entryId: string) => {
    const habit = findHydrationHabit(get().habits);
    const entry = habit?.dailyEntries?.find(item => item.id === entryId);
    if (!habit || !entry) return;
    get().removeHabitQuantity(habit.id, entryId);
    settleHydrationDay(get, habit.id, dateFromKey(entry.dateKey));
  },
});
