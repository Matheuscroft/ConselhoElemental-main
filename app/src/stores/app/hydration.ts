/**
 * Módulo de Hidratação, fase 1: recipientes e perfil em `user.hydration` (sincroniza com o perfil),
 * registros como `dailyEntries` do ciclo do módulo (um modelo de hábito, uma persistência).
 * Alcançar a meta do dia conclui o ciclo pelas regras comuns; voltar abaixo dela desfaz a conclusão.
 * É código do módulo: chama as ações do Core (ciclos), e o Core não importa nada daqui.
 */
import {
  AREA_NUTRICAO, SUBAREA_HIDRATACAO, UNIDADE_AGUA, calcularMetaDiaria, readHydrationSettings, validarPerfil, validarRecipiente,
  type HydrationSettings, type PerfilHidratacao, type Recipiente, type TipoRecipiente,
} from '@/lib/hidratacao/meta';
import { dailyQuantity } from '@/lib/cycles/daily-tracking';
import type { Habit } from '@/types';
import { isHabitCompletedOnDate } from './helpers';
import type { StoreGet, StoreSet } from './types';

/** Noon of a `YYYY-MM-DD` day, so the day stays the same in any time zone offset. */
const dateFromKey = (key: string) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, 12); };

/** The module's cycle: the first root habit it created (a second one from another device stays an ordinary cycle). */
export const findHydrationHabit = (habits: readonly Habit[]): Habit | undefined =>
  habits.find(habit => habit.sourceModule === 'modulo_hidratacao' && !habit.parentId);

/** Completion follows the day's goal: reaching it completes, dropping below it undoes. */
export function settleHydrationDay(get: StoreGet, habitId: string, date: Date) {
  const habit = get().habits.find(item => item.id === habitId);
  if (!habit?.dailyTracking || habit.sourceModule !== 'modulo_hidratacao') return;
  const { total } = dailyQuantity(habit.dailyEntries ?? [], date, habit.dailyTracking.unit);
  const completed = isHabitCompletedOnDate(habit, date);
  if (total >= habit.dailyTracking.target && !completed) get().completeHabit(habit.id, 0, date);
  else if (total < habit.dailyTracking.target && completed) get().uncompleteHabit(habit.id, date);
}

export const createHydrationSlice = (_set: StoreSet, get: StoreGet) => ({
  hydrationSettings: (): HydrationSettings => readHydrationSettings(get().user.hydration),

  ensureHydrationHabit: (): Habit => {
    const existing = findHydrationHabit(get().habits);
    if (existing) return existing;
    const { metaMl } = calcularMetaDiaria(get().hydrationSettings().perfil);
    const habit = get().addHabit({
      title: 'Hidratação', description: 'Beber água ao longo do dia. Os registros ficam no módulo de Hidratação.',
      areaId: AREA_NUTRICAO, subareaId: SUBAREA_HIDRATACAO, elementId: 'terra', recurrenceType: 'DAILY',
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
    const { metaMl } = calcularMetaDiaria(validated);
    get().updateHabit(habit.id, { dailyTracking: { ...habit.dailyTracking, target: metaMl } });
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
    const habit = get().ensureHydrationHabit();
    const entryId = get().recordHabitQuantity(habit.id, date, { quantity: vessel.volumeMl, vesselId: vessel.id });
    settleHydrationDay(get, habit.id, date);
    return entryId;
  },

  undoWater: (entryId: string) => {
    const habit = findHydrationHabit(get().habits);
    const entry = habit?.dailyEntries?.find(item => item.id === entryId);
    if (!habit || !entry) return;
    get().removeHabitQuantity(habit.id, entryId);
    settleHydrationDay(get, habit.id, dateFromKey(entry.dateKey));
  },
});
