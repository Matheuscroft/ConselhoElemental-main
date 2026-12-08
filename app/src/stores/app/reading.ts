/** Estante e livro da vez do módulo de Leitura (ADR-006, fase 1). */
import { AREA_LEITURA, BASE_DA_LEITURA, SUBAREA_LIVROS, validarLivro, type EntradaLivro, type Livro, type PlanoDeLeitura } from '@/lib/leitura/livros';
import { paginasPorDia } from '@/lib/leitura/meta';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import type { Habit } from '@/types';
import type { StoreGet, StoreSet } from './types';

const REPETIDO = 'Esse livro já está na estante.';

/** O ciclo de leitura é um só: trocar de livro troca para onde ele aponta, então há uma sessão por dia. */
export const findReadingHabit = (habits: readonly Habit[]) => habits.find(habit => habit.sourceModule === 'modulo_leitura' && !habit.parentId);

/** O livro da vez, enquanto o ciclo de leitura está valendo. */
export function livroDaVez(habits: readonly Habit[], books: readonly Livro[], hoje = new Date()): Livro | null {
  const habit = findReadingHabit(habits);
  if (!habit || (habit.recurrenceConfig.until && habit.recurrenceConfig.until < dailyDateKey(hoje))) return null;
  return books.find(item => item.id === habit.sourceRefId) ?? null;
}

const doLivro = (livro: Livro) => ({
  title: `Ler: ${livro.titulo}`, sourceRefId: livro.id, elementId: 'ar' as const, areaId: AREA_LEITURA, subareaId: SUBAREA_LIVROS,
  areaSecondaryId1: livro.areaSecundariaId, subareaSecondaryId1: livro.subareaSecundariaId, areaTertiaryId1: null, subareaTertiaryId1: null,
});

export const createReadingSlice = (set: StoreSet, get: StoreGet) => {
  const daVez = () => livroDaVez(get().habits, get().books);

  // Encerra a agenda ontem: o ciclo sai da rotina sem apagar as sessões feitas.
  const stopReading = () => {
    const habit = findReadingHabit(get().habits);
    if (!habit || !daVez()) return;
    const ontem = new Date(); ontem.setDate(ontem.getDate() - 1);
    get().updateHabit(habit.id, { recurrenceConfig: { ...habit.recurrenceConfig, until: dailyDateKey(ontem) } });
  };

  const updateBook = (bookId: string, entrada: EntradaLivro) => {
    const atual = get().books.find(item => item.id === bookId);
    if (!atual) throw new Error('Livro não encontrado.');
    const junto = { ...atual, ...entrada };
    // Corrigir o total para menos puxa as páginas junto.
    const paginas = junto.paginas ?? atual.paginas;
    const livro = validarLivro({ ...junto, paginaInicial: Math.min(junto.paginaInicial, paginas), paginaAtual: Math.min(junto.paginaAtual, paginas) },
      bookId, atual.criadoEm);
    if (livro.isbn && get().books.some(item => item.id !== bookId && item.isbn === livro.isbn)) throw new Error(REPETIDO);
    const eraDaVez = daVez()?.id === bookId;
    if (eraDaVez && livro.estado !== 'lendo') stopReading();
    set(state => ({ books: state.books.map(item => item.id === bookId ? livro : item) }));
    if (eraDaVez && livro.estado === 'lendo') get().updateHabit(findReadingHabit(get().habits)!.id, doLivro(livro));
    return livro;
  };

  return {
    books: [] as Livro[],

    addBook: (entrada: EntradaLivro) => {
      // Livro cadastrado como lido começa na última página: nada dele paga bônus depois.
      const lido = entrada.estado === 'lido';
      const livro = validarLivro(lido ? { ...entrada, paginaInicial: entrada.paginas, paginaAtual: entrada.paginas } : entrada,
        crypto.randomUUID(), new Date().toISOString());
      if (livro.isbn && get().books.some(item => item.isbn === livro.isbn)) throw new Error(REPETIDO);
      set(state => ({ books: [livro, ...state.books] }));
      return livro;
    },

    updateBook,

    removeBook: (bookId: string) => {
      if (daVez()?.id === bookId) stopReading();
      set(state => ({ books: state.books.filter(item => item.id !== bookId) }));
    },

    startReading: (bookId: string, plano: PlanoDeLeitura) => {
      const atual = get().books.find(item => item.id === bookId);
      if (!atual) throw new Error('Livro não encontrado.');
      if (!Number.isInteger(plano.minutos) || plano.minutos < 1 || plano.minutos > 600) throw new Error('Informe os minutos de leitura por dia.');
      const habit = findReadingHabit(get().habits), hoje = new Date();
      const agenda = { recurrenceType: plano.recurrenceType, recurrenceConfig: plano.recurrenceConfig, createdAt: hoje };
      if ('porDia' in plano.meta) {
        if (!Number.isInteger(plano.meta.porDia) || plano.meta.porDia < 1 || plano.meta.porDia > atual.paginas) throw new Error('Informe quantas páginas por dia.');
      } else if (paginasPorDia(atual, plano.meta, agenda, hoje) === null) throw new Error('Escolha uma data com pelo menos um dia de leitura até lá.');
      const livro = updateBook(bookId, { meta: plano.meta, estado: 'lendo' });
      const patch = { ...doLivro(livro), recurrenceType: plano.recurrenceType, recurrenceConfig: plano.recurrenceConfig, plannedTimeMinutes: plano.minutos };
      if (habit) get().updateHabit(habit.id, patch);
      else get().addHabit({ ...patch, description: 'Leitura do livro da vez.', sourceModule: 'modulo_leitura', baseValue: BASE_DA_LEITURA, plannedPoints: BASE_DA_LEITURA, effortLevel: 1, startDate: hoje });
    },

    stopReading,
  };
};
