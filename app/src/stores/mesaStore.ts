/** A pergunta "lançar no Caldeirão?" pendente depois de uma dose. Só vive na tela: não é salva nem sincronizada. */
import { create } from 'zustand';

export interface PerguntaDaDose {
  /** A marca da dose (`lib/alimentacao/da-botica`). */
  chave: string;
  itemId: string;
  dia: string;
}

interface MesaState {
  perguntas: PerguntaDaDose[];
  perguntar: (pergunta: PerguntaDaDose) => void;
  descartar: (chave: string) => void;
}

export const useMesaStore = create<MesaState>()(set => ({
  perguntas: [],
  perguntar: pergunta => set(state => ({ perguntas: [...state.perguntas.filter(item => item.chave !== pergunta.chave), pergunta] })),
  descartar: chave => set(state => ({ perguntas: state.perguntas.filter(item => item.chave !== chave) })),
}));
