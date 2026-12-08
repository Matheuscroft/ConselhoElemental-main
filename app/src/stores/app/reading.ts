/** Estante do módulo de Leitura (ADR-006, fase 1). */
import { validarLivro, type EntradaLivro, type Livro } from '@/lib/leitura/livros';
import type { StoreGet, StoreSet } from './types';

const REPETIDO = 'Esse livro já está na estante.';

export const createReadingSlice = (set: StoreSet, get: StoreGet) => ({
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

      updateBook: (bookId: string, entrada: EntradaLivro) => {
        const atual = get().books.find(item => item.id === bookId);
        if (!atual) throw new Error('Livro não encontrado.');
        const junto = { ...atual, ...entrada };
        // Corrigir o total para menos puxa as páginas junto.
        const paginas = junto.paginas ?? atual.paginas;
        const livro = validarLivro({ ...junto, paginaInicial: Math.min(junto.paginaInicial, paginas), paginaAtual: Math.min(junto.paginaAtual, paginas) },
          bookId, atual.criadoEm);
        if (livro.isbn && get().books.some(item => item.id !== bookId && item.isbn === livro.isbn)) throw new Error(REPETIDO);
        set(state => ({ books: state.books.map(item => item.id === bookId ? livro : item) }));
        return livro;
      },

      removeBook: (bookId: string) => set(state => ({ books: state.books.filter(item => item.id !== bookId) })),
    });
