/** Ações das fotos de progresso (ADR-024, fase 5). Só registro: não paga. Os registros moram em `espelhoItens`. */
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { assuntoDe } from '@/lib/espelho/progresso';
import type { FotoDeProgresso } from '@/lib/espelho/tipos';
import type { StoreGet, StoreSet } from './types';

export interface EntradaDeProgresso { assunto: string; foto: string; dia?: string }

export function createProgressoSlice(set: StoreSet, get: StoreGet) {
  return {
    addFotoDeProgresso: ({ assunto, foto, dia = dailyDateKey(new Date()) }: EntradaDeProgresso): FotoDeProgresso => {
      if (!assuntoDe(assunto)) throw new Error('Escolha o que a foto mostra.');
      if (!foto) throw new Error('Falta a foto.');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dia) || dia > dailyDateKey(new Date())) throw new Error('A data não pode ser no futuro.');
      const nova: FotoDeProgresso = { id: crypto.randomUUID(), kind: 'progresso', assunto, dia, foto, criada: new Date().toISOString() };
      set(state => ({ espelhoItens: [...state.espelhoItens, nova] }));
      return nova;
    },

    /** Devolve as fotos para o aparelho apagar do servidor. */
    removerFotoDeProgresso: (id: string): string[] => {
      const atual = get().espelhoItens.find((item): item is FotoDeProgresso => item.id === id && item.kind === 'progresso');
      if (!atual) throw new Error('Foto não encontrada.');
      set(state => ({ espelhoItens: state.espelhoItens.filter(item => item.id !== id) }));
      return [atual.foto];
    },

    removerTodasAsFotosDeProgresso: (): string[] => {
      const fotos = get().espelhoItens.flatMap(item => item.kind === 'progresso' ? [item.foto] : []);
      set(state => ({ espelhoItens: state.espelhoItens.filter(item => item.kind !== 'progresso') }));
      return fotos;
    },
  };
}
