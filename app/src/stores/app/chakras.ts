/**
 * Módulo Chakras (ADR-017): uma linha por leitura em `chakra_entries`. Nenhuma ação daqui dá pontos, mexe em Prana ou
 * toca nos ciclos. Só tipos vêm de `lib/chakras`: os textos são carregados apenas pela página.
 */
import type { ChakraId } from '@/lib/chakras/chakras';
import type { LeituraDosChakras } from '@/lib/chakras/leitura';
import type { StoreSet } from './types';

/** O que tem `tipo` não é leitura (próximas fases) e nenhuma ação daqui remove. */
const ehOutra = (item: object) => 'tipo' in item;

export function createChakrasSlice(set: StoreSet) {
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
  };
}
