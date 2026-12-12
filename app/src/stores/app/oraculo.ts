/**
 * Módulo Oráculo (ADR-014): as leituras de tarô e as anotações sobre cada carta, uma linha cada em `oracle_entries`
 * (`leitura` e `nota`). Nenhuma ação daqui dá pontos nem toca nos ciclos. A tela grava a cada gesto: a carta que saiu
 * não muda depois.
 */
import type { Gesto, Leitura } from '@/lib/oraculo/leitura';
import { notaDaCarta, type NotaDaCarta } from '@/lib/oraculo/notas';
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
    notasDoOraculo: [] as NotaDaCarta[],
    /** Uma por carta; texto vazio apaga a nota daquela carta. */
    salvarNotaDaCarta: (carta: string, texto: string, agora: Date = new Date()) => {
      const nota = notaDaCarta(carta, texto, agora);
      set(state => ({ notasDoOraculo: [...state.notasDoOraculo.filter(item => item.carta !== carta), ...(nota ? [nota] : [])] }));
    },
  };
}
