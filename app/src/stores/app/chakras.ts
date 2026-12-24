/**
 * Módulo Chakras (ADR-017): uma linha por leitura em `chakra_entries`. A leitura não dá pontos. A respiração e a meditação anotadas
 * pagam como as do Altar, que faz a conta (ADR-031, fase 2). Prana não muda. Só tipos vêm de `lib/chakras`: os textos são carregados apenas pela página.
 */
import type { ChakraId } from '@/lib/chakras/chakras';
import type { LeituraDosChakras } from '@/lib/chakras/leitura';
import type { PraticaDosChakras } from '@/lib/chakras/praticas';
import { chaveDaPratica, type PraticaDosChakrasPaga } from '@/lib/altar/pontos';
import type { StoreGet, StoreSet } from './types';

/** O que tem `tipo` não é leitura: apagar leituras nunca o remove. */
const ehOutra = (item: object) => 'tipo' in item;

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
      const comCarimbo = { ...nova, ...get().carimboDoAltar(chaveDaPratica(nova.pratica)) } as unknown as LeituraDosChakras;
      set(state => ({ leiturasDosChakras: [...state.leiturasDosChakras, comCarimbo] }));
      get().acertarDiaDoAltar(nova.dia);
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
