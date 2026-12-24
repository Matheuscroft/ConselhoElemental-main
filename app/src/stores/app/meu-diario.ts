/**
 * Meu diário (ADR-036). Cada página é um item de `listasItens` sob `ID_DO_DIARIO`: segue a conta e a cópia de segurança. Não paga nada.
 */
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { ID_DO_DIARIO } from '@/lib/listas/tipos';
import { conferirPagina, paginasDe, type EntradaDePagina, type Pagina } from '@/lib/meu-diario/regras';
import type { StoreGet, StoreSet } from './types';

export function createMeuDiarioSlice(set: StoreSet, get: StoreGet) {
  return {
    /** Cria ou atualiza. O id vem da tela: salvar várias vezes enquanto se escreve dá sempre a mesma página. */
    guardarPagina: (id: string, entrada: EntradaDePagina): Pagina => {
      const agora = new Date(), hoje = dailyDateKey(agora), antes = paginasDe(get().listasItens).find(item => item.id === id);
      const nova: Pagina = { id, kind: 'item', paiId: ID_DO_DIARIO, ...conferirPagina(entrada, hoje, antes?.pagina.criada ?? agora.toISOString()), cadastro: antes?.cadastro ?? hoje };
      if (antes && JSON.stringify(antes.pagina) === JSON.stringify(nova.pagina)) return antes;
      set(state => ({ listasItens: antes ? state.listasItens.map(item => item.id === id ? nova : item) : [...state.listasItens, nova] }));
      return nova;
    },
    apagarPagina: (id: string) => set(state => ({ listasItens: state.listasItens.filter(item => !(item.id === id && item.kind === 'item' && item.paiId === ID_DO_DIARIO)) })),
  };
}
