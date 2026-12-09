/**
 * Módulo Maré, fase 1 (ADR-007): os registros de humor ficam em `mares` (uma linha cada, sincroniza por registro);
 * o ciclo "Maré do dia" é opcional e, quando está nos Ciclos, o primeiro registro do dia o conclui pelas regras comuns
 * (+5 de Água em Emoções, uma vez por dia); apagar o último registro do dia desfaz a conclusão.
 * O valor da régua, as emoções e os motivos nunca mudam pontos. É código do módulo: chama as ações do Core, e o Core não importa nada daqui.
 */
import { AREA_EMOCOES, BASE_DA_MARE, SUBAREA_MARE, chaveDoDia, dataDaChave, validarRegistro, type EntradaMare, type RegistroMare } from '@/lib/mare/registros';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import type { Habit } from '@/types';
import { isHabitCompletedOnDate } from './helpers';
import type { StoreGet, StoreSet } from './types';

/** O ciclo da Maré: o primeiro hábito raiz que o módulo criou (um segundo, vindo de outro aparelho, segue comum). */
export const findMareHabit = (habits: readonly Habit[]): Habit | undefined =>
  habits.find(habit => habit.sourceModule === 'modulo_mare' && !habit.parentId);

/** O ciclo está valendo: existe e não foi encerrado. */
export const mareNosCiclos = (habits: readonly Habit[], hoje = new Date()): Habit | undefined => {
  const habit = findMareHabit(habits);
  return habit && !(habit.recurrenceConfig.until && habit.recurrenceConfig.until < dailyDateKey(hoje)) ? habit : undefined;
};

export function createMareSlice(set: StoreSet, get: StoreGet) {
  /** A conclusão acompanha os registros: o primeiro do dia conclui, apagar o último desfaz. Sem o ciclo nos Ciclos, nada paga. */
  const settleDay = (dia: string) => {
    const habit = mareNosCiclos(get().habits);
    if (!habit) return;
    const date = dataDaChave(dia);
    const has = get().mares.some(item => item.dia === dia);
    const completed = isHabitCompletedOnDate(habit, date);
    if (has && !completed) get().completeHabit(habit.id, 0, date);
    else if (!has && completed) get().uncompleteHabit(habit.id, date);
  };

  return {
    mares: [] as RegistroMare[],

    /** Um registro novo. Hoje vale o instante; um dia passado (pela faixa de dias) fica no meio-dia dele. */
    addMare: (entrada: EntradaMare, date: Date = new Date()): RegistroMare => {
      const dia = chaveDoDia(date), hoje = dia === chaveDoDia(new Date());
      const registro = validarRegistro(entrada, crypto.randomUUID(), dia, (hoje ? new Date() : dataDaChave(dia)).toISOString());
      set(state => ({ mares: [...state.mares, registro] }));
      settleDay(dia);
      return registro;
    },

    /** Corrige um registro: o dia e o instante ficam, o resto muda. */
    updateMare: (id: string, entrada: EntradaMare): RegistroMare => {
      const atual = get().mares.find(item => item.id === id);
      if (!atual) throw new Error('Registro não encontrado.');
      const registro = validarRegistro(entrada, atual.id, atual.dia, atual.registradoEm);
      set(state => ({ mares: state.mares.map(item => item.id === id ? registro : item) }));
      return registro;
    },

    removeMare: (id: string) => {
      const atual = get().mares.find(item => item.id === id);
      if (!atual) return;
      set(state => ({ mares: state.mares.filter(item => item.id !== id) }));
      settleDay(atual.dia);
    },

    /** Dado sensível: a pessoa pode apagar tudo. As conclusões do ciclo que dependiam dos registros também se desfazem. */
    removeAllMares: () => {
      const dias = [...new Set(get().mares.map(item => item.dia))];
      set({ mares: [] });
      dias.forEach(settleDay);
    },

    ensureMareHabit: (): Habit => {
      const existing = findMareHabit(get().habits);
      if (existing) return existing;
      const habit = get().addHabit({
        title: 'Maré do dia', description: 'Registrar o humor do dia. Os registros ficam no módulo Maré.',
        areaId: AREA_EMOCOES, subareaId: SUBAREA_MARE, elementId: 'agua', recurrenceType: 'DAILY',
        sourceModule: 'modulo_mare', effortLevel: 1, baseValue: BASE_DA_MARE, plannedPoints: BASE_DA_MARE, plannedTimeMinutes: 0,
      });
      return get().habits.find(item => item.id === habit.id) ?? habit;
    },

    /** "Colocar nos Ciclos": cria o ciclo (ou o retoma, se foi tirado) e conclui hoje se já há registro. */
    putMareInCycles: (): Habit => {
      const habit = get().ensureMareHabit();
      if (habit.recurrenceConfig.until) {
        const resto = { ...habit.recurrenceConfig };
        delete resto.until;
        get().updateHabit(habit.id, { recurrenceConfig: resto });
      }
      settleDay(chaveDoDia(new Date()));
      return get().habits.find(item => item.id === habit.id) ?? habit;
    },

    /** "Tirar dos Ciclos": a agenda termina ontem; o histórico de conclusões fica. */
    takeMareOutOfCycles: () => {
      const habit = mareNosCiclos(get().habits);
      if (!habit) return;
      const ontem = new Date(); ontem.setDate(ontem.getDate() - 1);
      get().updateHabit(habit.id, { recurrenceConfig: { ...habit.recurrenceConfig, until: dailyDateKey(ontem) } });
    },
  };
}
