/**
 * Módulo Oráculo, fase 1 (ADR-014): as leituras de tarô, uma linha cada em `oracle_entries`. Nenhuma ação daqui dá
 * pontos nem toca nos ciclos. A tela grava a cada gesto: a carta que saiu não muda depois.
 */
import type { Gesto, Leitura } from '@/lib/oraculo/leitura';
import type { StoreSet } from './types';

export function createOraculoSlice(set: StoreSet) {
  return {
    leiturasDoOraculo: [] as Leitura[],
    guardarLeitura: (nova: Leitura) => { set(state => ({ leiturasDoOraculo: [...state.leiturasDoOraculo, nova] })); },
    mudarLeitura: (id: string, gesto: Gesto) => {
      set(state => ({ leiturasDoOraculo: state.leiturasDoOraculo.map(item => item.id === id ? gesto(item) : item) }));
    },
    apagarLeitura: (id: string) => { set(state => ({ leiturasDoOraculo: state.leiturasDoOraculo.filter(item => item.id !== id) })); },
    apagarLeituras: () => { set({ leiturasDoOraculo: [] }); },
  };
}
