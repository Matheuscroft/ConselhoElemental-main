/**
 * Módulo Laços, fase 1 (ADR-019; Matheus, 17/12/2026). Pessoas e grupos em `lacosItens`, momentos e rolês em
 * `lacosMomentos`. Nenhuma ação daqui dá pontos, mexe em Prana ou toca nos ciclos.
 */
import { aconteceramNaSemana, adiarPorUmaSemana, descansaAoFalar, semGrupo, semPessoa, semanaDe, type Alvo } from '@/lib/lacos/regras';
import type { ItemDoLacos, Momento } from '@/lib/lacos/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import type { Habit } from '@/types';
import { completionDay } from '@/lib/cycles/completion-day';
import type { StoreGet, StoreSet } from './types';

export const BASE_DE_LACOS = 5;
export const findLacosHabit = (habits: readonly Habit[]) => habits.find(habit => habit.sourceModule === 'modulo_lacos' && !habit.parentId);
/** O ciclo existe e não foi encerrado. */
export const lacosNosCiclos = (habits: readonly Habit[], hoje = new Date()) => {
  const habit = findLacosHabit(habits);
  return habit && !(habit.recurrenceConfig.until && habit.recurrenceConfig.until < dailyDateKey(hoje)) ? habit : undefined;
};
const conclusoesDaSemana = (habit: Habit, dia: string) => {
  const { de, ate } = semanaDe(dia);
  return habit.completions.map(completionDay).filter(data => dailyDateKey(data) >= de && dailyDateKey(data) <= ate);
};
/** O ciclo só se marca numa semana com momento, e uma vez por semana. */
export const podeConcluirLacos = (habit: Habit, momentos: readonly Momento[], dia: string) =>
  aconteceramNaSemana(momentos, dia).length > 0 && conclusoesDaSemana(habit, dia).length === 0;

export function createLacosSlice(set: StoreSet, get: StoreGet) {
  const trocar = <T extends { id: string }>(lista: T[], novo: T) =>
    lista.some(item => item.id === novo.id) ? lista.map(item => item.id === novo.id ? novo : item) : [...lista, novo];
  /** Tira os campos vazios: o registro salvo não leva `undefined`. */
  const limpo = <T extends object>(item: T): T => Object.fromEntries(Object.entries(item).filter(([, valor]) => valor !== undefined && valor !== '')) as T;

  const guardarItemDoLacos = (item: ItemDoLacos) => set(state => ({ lacosItens: trocar(state.lacosItens, limpo(item)) }));
  /** A conclusão acompanha os momentos da semana: o primeiro conclui; sem nenhum, desfaz. Sem o ciclo, nada acontece. */
  const acertarSemana = (dia: string) => {
    const habit = findLacosHabit(get().habits);
    if (!habit) return;
    const feitas = conclusoesDaSemana(habit, dia), momentos = aconteceramNaSemana(get().lacosMomentos, dia);
    if (!momentos.length) return feitas.forEach(data => get().uncompleteHabit(habit.id, data));
    if (feitas.length || !lacosNosCiclos(get().habits)) return;
    // Semanas anteriores à entrada do ciclo não contam; na semana de entrada, vale o dia em que ele entrou.
    const inicio = dailyDateKey(new Date(habit.startDate ?? habit.createdAt));
    if (semanaDe(dia).ate < inicio) return;
    const quando = momentos[0].dia > inicio ? momentos[0].dia : inicio;
    const [a, m, d] = quando.split('-').map(Number);
    get().completeHabit(habit.id, 0, new Date(a, m - 1, d, 12));
  };
  const acertarSemanas = (dias: string[]) => [...new Set(dias.map(dia => semanaDe(dia).de))].forEach(acertarSemana);
  const guardarMomentoDoLacos = (momento: Momento) => {
    const antes = get().lacosMomentos.find(m => m.id === momento.id);
    set(state => ({ lacosMomentos: trocar(state.lacosMomentos, limpo(momento)) }));
    acertarSemanas([momento.dia, ...(antes ? [antes.dia] : [])]);
  };
  const hojeNaoNoLacos = (alvo: Alvo) => {
    const item: ItemDoLacos = alvo.tipo === 'pessoa' ? alvo.pessoa : alvo.grupo;
    guardarItemDoLacos({ ...item, hojeNaoAte: adiarPorUmaSemana(dailyDateKey(new Date())) });
  };

  return {
    lacosItens: [] as ItemDoLacos[],
    lacosMomentos: [] as Momento[],
    guardarItemDoLacos,
    guardarMomentoDoLacos,
    hojeNaoNoLacos,
    /** "Já nos falamos": anota a mensagem de hoje. Devolve se o convite vai descansar uma semana. */
    jaNosFalamosNoLacos: (alvo: Alvo): boolean => {
      guardarMomentoDoLacos({
        id: crypto.randomUUID(), kind: 'momento', tipo: 'mensagem', situacao: 'aconteceu', dia: dailyDateKey(new Date()),
        pessoas: alvo.tipo === 'pessoa' ? [alvo.pessoa.id] : [...alvo.grupo.membros],
        grupoId: alvo.tipo === 'grupo' ? alvo.grupo.id : undefined,
      });
      const descansa = descansaAoFalar(alvo);
      if (descansa) hojeNaoNoLacos(alvo);
      return descansa;
    },
    apagarPessoaDoLacos: (id: string) => {
      const antes = get().lacosMomentos;
      const fica = semPessoa({ itens: get().lacosItens, momentos: antes }, id);
      set({ lacosItens: fica.itens, lacosMomentos: fica.momentos });
      acertarSemanas(antes.filter(m => !fica.momentos.some(outro => outro.id === m.id)).map(m => m.dia));
    },
    apagarGrupoDoLacos: (id: string) => set(state => {
      const fica = semGrupo({ itens: state.lacosItens, momentos: state.lacosMomentos }, id);
      return { lacosItens: fica.itens, lacosMomentos: fica.momentos };
    }),
    apagarIdeiaDoLacos: (id: string) => set(state => ({ lacosItens: state.lacosItens.filter(item => item.id !== id || item.kind !== 'ideia') })),
    apagarMomentoDoLacos: (id: string) => {
      const apagado = get().lacosMomentos.find(m => m.id === id);
      set(state => ({ lacosMomentos: state.lacosMomentos.filter(m => m.id !== id) }));
      if (apagado) acertarSemanas([apagado.dia]);
    },
    apagarTudoDoLacos: () => {
      const dias = get().lacosMomentos.map(m => m.dia);
      set({ lacosItens: [], lacosMomentos: [] });
      acertarSemanas(dias);
    },

    colocarLacosNosCiclos: () => {
      const habit = findLacosHabit(get().habits);
      if (!habit) get().addHabit({
        title: 'Cultivar um laço', description: 'Um momento na semana com alguém. Os momentos ficam no módulo Laços.',
        areaId: 'area-relacionamentos', subareaId: 'sub-relacionamentos-vida-social', elementId: 'agua', recurrenceType: 'PERIOD', recurrenceConfig: { per: 'week' },
        sourceModule: 'modulo_lacos', effortLevel: 1, baseValue: BASE_DE_LACOS, plannedPoints: BASE_DE_LACOS, plannedTimeMinutes: 0, startDate: new Date(),
      });
      else if (habit.recurrenceConfig.until) {
        const config = { ...habit.recurrenceConfig };
        delete config.until;
        get().updateHabit(habit.id, { recurrenceConfig: config });
      }
      acertarSemana(dailyDateKey(new Date()));
    },
    /** A agenda termina ontem; o histórico e os pontos já ganhos ficam. */
    tirarLacosDosCiclos: () => {
      const habit = lacosNosCiclos(get().habits);
      if (!habit) return;
      const ontem = new Date(); ontem.setDate(ontem.getDate() - 1);
      get().updateHabit(habit.id, { recurrenceConfig: { ...habit.recurrenceConfig, until: dailyDateKey(ontem) } });
    },
  };
}
