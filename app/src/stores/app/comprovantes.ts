/** Fatura e comprovante dos pagamentos do Cofre (ADR-033, fase 2). Os arquivos ficam no servidor; aqui, só os endereços. Nada paga ponto. */
import { comArquivo, comprovanteDe, semArquivo, type AlvoDoComprovante, type PapelDoPagamento } from '@/lib/cofre/comprovantes';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import type { StoreGet, StoreSet } from './types';

export function createComprovantesSlice(set: StoreSet, get: StoreGet) {
  const tirar = (id: string) => set(state => ({ listasItens: state.listasItens.filter(item => item.id !== id) }));
  return {
    juntarNoPagamento: (alvo: AlvoDoComprovante, papel: PapelDoPagamento, arquivo: string) => {
      const antes = comprovanteDe(get().listasItens, alvo), novo = comArquivo(antes, alvo, papel, arquivo, dailyDateKey(new Date()));
      set(state => ({ listasItens: antes ? state.listasItens.map(item => item.id === novo.id ? novo : item) : [...state.listasItens, novo] }));
    },
    tirarDoPagamento: (alvo: AlvoDoComprovante, arquivo: string) => {
      const antes = comprovanteDe(get().listasItens, alvo);
      if (!antes) return;
      const novo = semArquivo(antes, arquivo);
      if (novo) set(state => ({ listasItens: state.listasItens.map(item => item.id === novo.id ? novo : item) })); else tirar(antes.id);
    },
    /** Quando o próprio lançamento avulso é apagado. */
    removerComprovante: (alvo: Pick<AlvoDoComprovante, 'id'>) => { const antes = comprovanteDe(get().listasItens, alvo); if (antes) tirar(antes.id); },
  };
}
