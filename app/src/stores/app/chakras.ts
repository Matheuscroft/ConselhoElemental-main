/**
 * Módulo Chakras (ADR-017): uma linha por leitura em `chakra_entries`. A leitura não dá pontos. A respiração e a meditação anotadas
 * pagam como as do Altar, que faz a conta (ADR-031, fase 2). Prana não muda. Só tipos vêm de `lib/chakras`: os textos são carregados apenas pela página.
 */
import type { ChakraId } from '@/lib/chakras/chakras';
import type { LeituraDosChakras } from '@/lib/chakras/leitura';
import type { PraticaDosChakras } from '@/lib/chakras/praticas';
import { chaveDaPratica, type PraticaDosChakrasPaga } from '@/lib/altar/pontos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { isHabitCompletedOnDate } from './helpers';
import type { Habit } from '@/types';
import type { AppState, StoreGet, StoreSet } from './types';

/** O que tem `tipo` não é leitura: apagar leituras nunca o remove. */
const ehOutra = (item: object) => 'tipo' in item;

const REF = 'chakra:';
const todos = (habits: readonly Habit[]): Habit[] => habits.flatMap(habit => [habit, ...todos(habit.childHabits)]);
/** `noCiclo`: o ciclo comum daquele chakra já pagou o dia, e a prática não paga outra vez (Matheus, 24/12/2026). */
type NaLista = PraticaDosChakrasPaga & { chakra?: ChakraId; noCiclo?: true };

/** Concluir ou desmarcar o ciclo comum "Prática do chakra" acerta as práticas do dia, venha a conclusão de onde vier. */
export const acertandoChakras = <T extends Pick<AppState, 'completeHabitChild' | 'uncompleteHabitChild'>>(get: StoreGet, slice: T): T => ({
  ...slice,
  completeHabitChild: (id, minutos, data, dados) => { const pontos = slice.completeHabitChild(id, minutos, data, dados); get().acertarCicloDoChakra(id, data ?? new Date()); return pontos; },
  uncompleteHabitChild: (id, data, periodo) => { slice.uncompleteHabitChild(id, data, periodo); get().acertarCicloDoChakra(id, data); },
} satisfies Pick<AppState, 'completeHabitChild' | 'uncompleteHabitChild'> as T);

export function createChakrasSlice(set: StoreSet, get: StoreGet) {
  const pratica = (id: string) => get().leiturasDosChakras.find(item => item.id === id && (item as { tipo?: string }).tipo === 'pratica') as unknown as PraticaDosChakrasPaga | undefined;
  return {
    leiturasDosChakras: [] as LeituraDosChakras[],
    /** A leitura chega concluída e conferida (`concluirLeitura`). */
    guardarLeituraDosChakras: (nova: LeituraDosChakras) => { set(state => ({ leiturasDosChakras: [...state.leiturasDosChakras, nova] })); },
    /** Trocar o foco de uma leitura; `null` é ficar sem foco. */
    definirFocoDosChakras: (id: string, foco: ChakraId | null) => {
      set(state => ({ leiturasDosChakras: state.leiturasDosChakras.map(item => {
        if (item.id !== id || ehOutra(item)) return item;
        const resto = { ...item };
        delete resto.foco;
        return foco ? { ...resto, foco } : resto;
      }) }));
    },
    apagarLeituraDosChakras: (id: string) => { set(state => ({ leiturasDosChakras: state.leiturasDosChakras.filter(item => item.id !== id || ehOutra(item)) })); },
    apagarLeiturasDosChakras: () => { set(state => ({ leiturasDosChakras: state.leiturasDosChakras.filter(ehOutra) })); },
    /** Anotar uma prática é opcional. Fica na mesma lista, marcada por `tipo`; quem lê filtra. */
    registrarPraticaDosChakras: (nova: PraticaDosChakras) => {
      const [ano, mes, dia] = nova.dia.split('-').map(Number), meioDia = new Date(ano, mes - 1, dia, 12);
      const noCiclo = todos(get().habits).some(habit => habit.sourceRefId === `${REF}${nova.chakra}` && isHabitCompletedOnDate(habit, meioDia));
      const comCarimbo = { ...nova, ...(noCiclo ? { noCiclo } : get().carimboDoAltar(chaveDaPratica(nova.pratica))) } as unknown as LeituraDosChakras;
      set(state => ({ leiturasDosChakras: [...state.leiturasDosChakras, comCarimbo] }));
      get().acertarDiaDoAltar(nova.dia);
    },
    /** O ciclo comum de um chakra e a prática anotada pagam uma vez só por dia: feito o ciclo, vale o dele; desmarcado, volta a valer a prática. */
    acertarCicloDoChakra: (id: string, data: Date) => {
      const habit = todos(get().habits).find(item => item.id === id);
      if (!habit?.sourceRefId?.startsWith(REF)) return;
      const dia = dailyDateKey(data), feito = isHabitCompletedOnDate(habit, data);
      let mudou = false;
      const novas = get().leiturasDosChakras.map(item => {
        const atual = item as unknown as NaLista;
        if (atual.tipo !== 'pratica' || atual.dia !== dia || `${REF}${atual.chakra}` !== habit.sourceRefId || (feito ? !atual.paga : !atual.noCiclo)) return item;
        mudou = true;
        const resto = { ...atual };
        delete resto.paga; delete resto.ciclo; delete resto.noCiclo;
        return { ...resto, ...(feito ? { noCiclo: true } : get().carimboDoAltar(chaveDaPratica(atual.pratica))) } as unknown as LeituraDosChakras;
      });
      if (!mudou) return;
      set({ leiturasDosChakras: novas });
      get().acertarDiaDoAltar(dia);
    },
    /** Sai do histórico e não tira pontos: se pagou, fica só o que os sustenta, sem o chakra nem a hora. */
    apagarPraticaDosChakras: (id: string) => {
      const atual = pratica(id);
      if (!atual) return;
      const { tipo, dia, pratica: qual, minutos, ciclo } = atual;
      const vazia = { id, tipo, dia, pratica: qual, minutos, paga: true, ...(ciclo ? { ciclo } : {}), apagada: true } as unknown as LeituraDosChakras;
      set(state => ({ leiturasDosChakras: state.leiturasDosChakras.flatMap(item => item.id !== id ? [item] : atual.paga ? [vazia] : []) }));
    },
    /** "Não pratiquei": sai do histórico e leva os pontos. */
    desmarcarPraticaDosChakras: (id: string) => {
      const atual = pratica(id);
      if (!atual) return;
      set(state => ({ leiturasDosChakras: state.leiturasDosChakras.filter(item => item.id !== id) }));
      get().acertarDiaDoAltar(atual.dia);
    },
  };
}
