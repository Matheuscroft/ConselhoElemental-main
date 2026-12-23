/**
 * Módulo Repouso (ADR-010, fase 1): os registros de sono ficam em `sleepEntries` (uma linha cada, sincroniza por registro) e a meta
 * em `user.repouso`. O ciclo "Sono da noite" é opcional e é o único caminho dos pontos: com ele nos Ciclos, a noite que bate a meta
 * o conclui pelas regras comuns (+5 de Terra); abaixo da meta, nada. Sem o ciclo, o registro funciona e não pontua.
 * É código do módulo: chama as ações do Core, e o Core não importa nada daqui (a guarda da conclusão usa só `lib/repouso`).
 */
import {
  AREA_SONO, BASE_DO_REPOUSO, DIAS_PARA_TRAS, SUBAREA_ROTINA_DE_SONO, bateuAMeta, chaveDoDia, dataDaChave, diasAntes, lerRepouso,
  metaEm, noiteDoDia, validarSono, type EntradaDeSono, type RegistroDeSono, type RepousoSettings,
} from '@/lib/repouso/noites';
import {
  AREA_SONHOS, BASE_DO_SONHO, SUBAREA_SONHOS, ehSonho, podeAnotarSonho, tentativaDoDia, tentativaSemSonho, temSonhoNoDia, validarSonho, type EntradaDeSonho,
} from '@/lib/repouso/sonhos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { getBirthDatePreference } from '@/lib/sanctuary/zodiac';
import { habitMatchesDate } from '@/lib/temporal/habit-schedule';
import type { Habit } from '@/types';
import { isHabitCompletedOnDate } from './helpers';
import type { StoreGet, StoreSet } from './types';

export const findRepousoHabit = (habits: readonly Habit[]): Habit | undefined =>
  habits.find(habit => habit.sourceModule === 'modulo_sono' && !habit.parentId);

/** O ciclo está valendo: existe e não foi encerrado. */
export const repousoNosCiclos = (habits: readonly Habit[], hoje = new Date()): Habit | undefined => {
  const habit = findRepousoHabit(habits);
  return habit && !(habit.recurrenceConfig.until && habit.recurrenceConfig.until < dailyDateKey(hoje)) ? habit : undefined;
};

export const findSonhosHabit = (habits: readonly Habit[]): Habit | undefined =>
  habits.find(habit => habit.sourceModule === 'modulo_sonhos' && !habit.parentId);

/** O ciclo "Anotar o sonho" está valendo: existe e não foi encerrado. */
export const sonhosNosCiclos = (habits: readonly Habit[], hoje = new Date()): Habit | undefined => {
  const habit = findSonhosHabit(habits);
  return habit && !(habit.recurrenceConfig.until && habit.recurrenceConfig.until < dailyDateKey(hoje)) ? habit : undefined;
};

export function createRepousoSlice(set: StoreSet, get: StoreGet) {
  const settings = (): RepousoSettings => lerRepouso(get().user.repouso);
  const salvar = (next: RepousoSettings) => get().updateUser({ repouso: next });
  /** A data informada neste aparelho vai para a conta junto com o primeiro uso do módulo. */
  const guardarNascimento = () => {
    const nascimento = getBirthDatePreference();
    if (nascimento && nascimento !== settings().nascimento) salvar({ ...settings(), nascimento });
  };
  const meta = (dia: string) => metaEm(settings(), getBirthDatePreference(), dia);

  /** A conclusão acompanha a noite: bate a meta, conclui; deixa de bater ou some, desfaz. */
  const settleDay = (dia: string) => {
    const habit = findRepousoHabit(get().habits);
    if (!habit) return;
    const date = dataDaChave(dia);
    const bateu = bateuAMeta(noiteDoDia(get().sleepEntries, dia));
    const completed = isHabitCompletedOnDate(habit, date);
    const recente = dia >= chaveDoDia(diasAntes(new Date(), DIAS_PARA_TRAS));
    if (bateu && !completed && recente && habitMatchesDate(habit, date)) get().completeHabit(habit.id, 0, date);
    else if (!bateu && completed) get().uncompleteHabit(habit.id, date);
  };

  /** O ciclo dos sonhos acompanha o diário: um sonho com texto no dia conclui; sem ele, desfaz. A tentativa ("não lembro") não conclui. */
  const settleSonho = (dia: string) => {
    const habit = findSonhosHabit(get().habits);
    if (!habit) return;
    const date = dataDaChave(dia);
    const tem = temSonhoNoDia(get().sleepEntries, dia);
    const completed = isHabitCompletedOnDate(habit, date);
    const recente = dia >= chaveDoDia(diasAntes(new Date(), DIAS_PARA_TRAS));
    if (tem && !completed && recente && habitMatchesDate(habit, date)) get().completeHabit(habit.id, 0, date);
    else if (!tem && completed) get().uncompleteHabit(habit.id, date);
  };
  const acertar = (dia: string) => { settleDay(dia); settleSonho(dia); };

  const garantirCiclo = (): Habit => {
    const existing = findRepousoHabit(get().habits);
    if (existing) return existing;
    return get().addHabit({
      title: 'Sono da noite', description: 'Dormir o suficiente. As noites ficam no módulo Repouso.',
      areaId: AREA_SONO, subareaId: SUBAREA_ROTINA_DE_SONO, elementId: 'terra', recurrenceType: 'DAILY',
      sourceModule: 'modulo_sono', effortLevel: 1, baseValue: BASE_DO_REPOUSO, plannedPoints: BASE_DO_REPOUSO, plannedTimeMinutes: 0,
    });
  };

  return {
    sleepEntries: [] as RegistroDeSono[],
    repousoSettings: settings,
    /** A meta de um dia, pela escolha da pessoa e pela idade. */
    metaDoSono: meta,

    addSono: (entrada: EntradaDeSono): RegistroDeSono => {
      const hoje = chaveDoDia(new Date());
      if (entrada.dia > hoje) throw new Error('Esse dia ainda não chegou.');
      if (entrada.dia < chaveDoDia(diasAntes(new Date(), DIAS_PARA_TRAS))) throw new Error(`Dá para registrar até ${DIAS_PARA_TRAS} dias atrás.`);
      if (entrada.tipo === 'noite' && noiteDoDia(get().sleepEntries, entrada.dia)) throw new Error('Este dia já tem uma noite registrada. Edite a que existe.');
      const registro = validarSono(entrada, crypto.randomUUID(), meta(entrada.dia));
      guardarNascimento();
      set(state => ({ sleepEntries: [...state.sleepEntries, registro] }));
      settleDay(registro.dia);
      return registro;
    },

    /** Corrige um registro: o dia, o tipo e a meta daquela noite ficam; o resto muda. */
    updateSono: (id: string, entrada: EntradaDeSono): RegistroDeSono => {
      const atual = get().sleepEntries.find(item => item.id === id);
      if (!atual || atual.tipo === 'sonho') throw new Error('Registro não encontrado.');
      const registro = validarSono({ ...entrada, tipo: atual.tipo, dia: atual.dia }, atual.id, atual.metaMinutos);
      set(state => ({ sleepEntries: state.sleepEntries.map(item => item.id === id ? registro : item) }));
      settleDay(registro.dia);
      return registro;
    },

    removeSono: (id: string) => {
      const atual = get().sleepEntries.find(item => item.id === id);
      if (!atual) return;
      set(state => ({ sleepEntries: state.sleepEntries.filter(item => item.id !== id) }));
      acertar(atual.dia);
    },

    /** Dado sensível: apaga os registros, desfaz as conclusões que dependiam deles e tira a data de nascimento da conta. */
    removeAllSono: () => {
      const dias = [...new Set(get().sleepEntries.map(item => item.dia))];
      set({ sleepEntries: [] });
      dias.forEach(acertar);
      const { metaMinutos } = settings();
      salvar(metaMinutos === undefined ? {} : { metaMinutos });
    },

    /** Anota um sonho com texto. Uma tentativa ("não lembro") do mesmo dia sai: o sonho vale mais. */
    addSonho: (entrada: EntradaDeSonho): RegistroDeSono => {
      if (entrada.dia > chaveDoDia(new Date())) throw new Error('Esse dia ainda não chegou.');
      if (!podeAnotarSonho(entrada.dia)) throw new Error(`Dá para anotar até ${DIAS_PARA_TRAS} dias atrás.`);
      const registro = validarSonho(entrada, crypto.randomUUID());
      const tentativa = tentativaDoDia(get().sleepEntries, entrada.dia);
      set(state => ({ sleepEntries: [...state.sleepEntries.filter(item => item.id !== tentativa?.id), registro] }));
      settleSonho(registro.dia);
      return registro;
    },

    /** Corrige um sonho: o dia fica; texto, etiquetas e selos mudam. Sem texto, não é mais sonho: o ciclo desfaz. */
    updateSonho: (id: string, entrada: Omit<EntradaDeSonho, 'dia'>): RegistroDeSono => {
      const atual = get().sleepEntries.find(item => item.id === id);
      if (!atual || !ehSonho(atual) || !atual.sonho.lembrou) throw new Error('Sonho não encontrado.');
      const registro = { ...validarSonho({ ...entrada, dia: atual.dia }, atual.id), inicio: atual.inicio, fim: atual.fim };
      set(state => ({ sleepEntries: state.sleepEntries.map(item => item.id === id ? registro : item) }));
      settleSonho(registro.dia);
      return registro;
    },

    /** "Não lembro do sonho": marca a tentativa do dia. Não pontua; se o dia já tem sonho, nada muda. */
    marcarNaoLembro: (dia: string): RegistroDeSono | null => {
      if (dia > chaveDoDia(new Date())) throw new Error('Esse dia ainda não chegou.');
      if (!podeAnotarSonho(dia)) throw new Error(`Dá para anotar até ${DIAS_PARA_TRAS} dias atrás.`);
      if (temSonhoNoDia(get().sleepEntries, dia)) return null;
      const existente = tentativaDoDia(get().sleepEntries, dia);
      if (existente) return existente;
      const registro = tentativaSemSonho(dia, crypto.randomUUID());
      set(state => ({ sleepEntries: [...state.sleepEntries, registro] }));
      return registro;
    },

    /** A meta escolhida, sempre dentro da faixa da idade; vale das próximas noites em diante. */
    setMetaDoSono: (minutos: number) => {
      guardarNascimento();
      const dia = chaveDoDia(new Date());
      salvar({ ...settings(), metaMinutos: metaEm({ ...settings(), metaMinutos: minutos }, getBirthDatePreference(), dia) });
    },

    putRepousoInCycles: (): Habit => {
      guardarNascimento();
      const habit = garantirCiclo();
      if (habit.recurrenceConfig.until) {
        const resto = { ...habit.recurrenceConfig };
        delete resto.until;
        get().updateHabit(habit.id, { recurrenceConfig: resto });
      }
      settleDay(chaveDoDia(new Date()));
      return get().habits.find(item => item.id === habit.id) ?? habit;
    },

    putSonhosInCycles: (): Habit => {
      const existing = findSonhosHabit(get().habits);
      const habit = existing ?? get().addHabit({
        title: 'Anotar o sonho', description: 'Guardar o sonho da noite. Os sonhos ficam no módulo Repouso.',
        areaId: AREA_SONHOS, subareaId: SUBAREA_SONHOS, elementId: 'agua', recurrenceType: 'DAILY',
        sourceModule: 'modulo_sonhos', effortLevel: 1, baseValue: BASE_DO_SONHO, plannedPoints: BASE_DO_SONHO, plannedTimeMinutes: 0,
      });
      if (habit.recurrenceConfig.until) {
        const resto = { ...habit.recurrenceConfig };
        delete resto.until;
        get().updateHabit(habit.id, { recurrenceConfig: resto });
      }
      settleSonho(chaveDoDia(new Date()));
      return get().habits.find(item => item.id === habit.id) ?? habit;
    },

    takeSonhosOutOfCycles: () => {
      const habit = sonhosNosCiclos(get().habits);
      if (!habit) return;
      get().updateHabit(habit.id, { recurrenceConfig: { ...habit.recurrenceConfig, until: dailyDateKey(diasAntes(new Date(), 1)) } });
    },

    /** "Tirar dos Ciclos": a agenda termina ontem; o histórico e os pontos já ganhos ficam, e as noites novas deixam de pontuar. */
    takeRepousoOutOfCycles: () => {
      const habit = repousoNosCiclos(get().habits);
      if (!habit) return;
      get().updateHabit(habit.id, { recurrenceConfig: { ...habit.recurrenceConfig, until: dailyDateKey(diasAntes(new Date(), 1)) } });
    },
  };
}
