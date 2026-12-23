import { apagandoSemPerder } from './preservando';
/** Estante e livro da vez do módulo de Leitura (ADR-006, fase 1). */
import { AREA_LEITURA, BASE_DA_LEITURA, SUBAREA_LIVROS, validarLivro, type EntradaLivro, type FocoDaLeitura, type Livro, type PlanoDeLeitura } from '@/lib/leitura/livros';
import { paginasPorDia } from '@/lib/leitura/meta';
import { acertarMarcos } from '@/lib/leitura/marcos';
import { acertarConclusao } from '@/lib/leitura/extras';
import { AREAS } from '@/constants';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { completionDay } from '@/lib/cycles/completion-day';
import type { Habit, HabitCompletion } from '@/types';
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

/** A página da sessão mais recente da leitura atual daquele livro que tem página. */
function paginaDasSessoes(completions: readonly HabitCompletion[], livro: Livro): number | undefined {
  return completions.filter(item => item.leitura?.bookId === livro.id && (item.leitura.volta ?? 0) === (livro.volta ?? 0) && item.leitura.pagina !== undefined)
    .sort((a, b) => completionDay(a).getTime() - completionDay(b).getTime()).at(-1)?.leitura?.pagina;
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
    const livro = acertarConclusao(atual, validarLivro({ ...junto, paginaInicial: Math.min(junto.paginaInicial, paginas), paginaAtual: Math.min(junto.paginaAtual, paginas) },
      bookId, atual.criadoEm), dailyDateKey(new Date()));
    if (livro.isbn && get().books.some(item => item.id !== bookId && item.isbn === livro.isbn)) throw new Error(REPETIDO);
    const eraDaVez = daVez()?.id === bookId;
    if (eraDaVez && livro.estado !== 'lendo') stopReading();
    set(state => ({ books: state.books.map(item => item.id === bookId ? livro : item) }));
    if (eraDaVez && livro.estado === 'lendo') get().updateHabit(findReadingHabit(get().habits)!.id, doLivro(livro));
    return livro;
  };

  /**
   * A página do livro é a da última sessão com página; sem nenhuma, a de quando a leitura começou.
   * Só mexe nos livros que tinham página em `antes` (as sessões de antes da mudança).
   */
  const alinharPagina = (antes: readonly HabitCompletion[], date = new Date()) => {
    const agora = findReadingHabit(get().habits)?.completions ?? [];
    const tocados = new Set(antes.filter(item => item.leitura?.pagina !== undefined).map(item => item.leitura!.bookId));
    agora.forEach(item => { if (item.leitura?.pagina !== undefined) tocados.add(item.leitura.bookId); });
    const areas = [...AREAS, ...get().customAreas];
    const elementoDa = (areaId: string) => areas.find(area => area.id === areaId)?.elementId;
    // É a página que paga o bônus do livro: os marcos se acertam aqui, junto com ela.
    set(state => ({
      books: state.books.map(livro => {
        if (!tocados.has(livro.id)) return livro;
        const paginaAtual = Math.min(livro.paginas, paginaDasSessoes(agora, livro) ?? livro.paginaInicial);
        const movido = paginaAtual === livro.paginaAtual ? livro : acertarConclusao(livro, { ...livro, paginaAtual }, dailyDateKey(date));
        return acertarMarcos(movido, { data: new Date().toISOString(), dia: dailyDateKey(date) }, elementoDa, { areaId: AREA_LEITURA, subareaId: SUBAREA_LIVROS });
      }),
    }));
  };

  return {
    books: [] as Livro[],
    alinharPagina,

    trocarLivroDaVez: (bookId: string) => {
      const habit = findReadingHabit(get().habits);
      if (!habit) throw new Error('Escolha o livro da vez na Biblioteca.');
      const livro = updateBook(bookId, { estado: 'lendo' });
      get().updateHabit(habit.id, doLivro(livro));
    },

    registrarLeitura: (date: Date, registro: { pagina?: number; foco?: FocoDaLeitura }) => {
      const habit = findReadingHabit(get().habits);
      const sessao = habit?.completions.find(item => completionDay(item).toDateString() === date.toDateString());
      const bookId = sessao?.leitura?.bookId;
      const livro = get().books.find(item => item.id === bookId);
      if (!habit || !sessao || !livro) throw new Error('Marque a leitura do dia primeiro.');
      const { pagina, foco } = registro;
      if (pagina !== undefined && (!Number.isInteger(pagina) || pagina < 0 || pagina > livro.paginas)) throw new Error(`A página vai de 0 a ${livro.paginas}.`);
      const leitura = { bookId: livro.id, ...(sessao.leitura?.volta ? { volta: sessao.leitura.volta } : {}), ...(pagina !== undefined ? { pagina } : {}), ...(foco ? { foco } : {}) };
      const antes = habit.completions;
      get().updateHabit(habit.id, { completions: antes.map(item => item.id === sessao.id ? { ...item, leitura } : item) });
      alinharPagina(antes, date);
    },

    // Releitura: começa do zero e os marcos pagam de novo; os já pagos ficam.
    relerLivro: (bookId: string) => {
      const livro = get().books.find(item => item.id === bookId);
      if (!livro) throw new Error('Livro não encontrado.');
      updateBook(bookId, { volta: (livro.volta ?? 0) + 1, paginaInicial: 0, paginaAtual: 0, estado: 'quero-ler' });
    },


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
      apagandoSemPerder(set, bookId, state => ({ books: state.books.filter(item => item.id !== bookId) }));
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
