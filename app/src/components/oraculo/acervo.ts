import type { Gesto, Leitura } from '@/lib/oraculo/leitura';

/**
 * De onde a tela lê e onde ela grava as leituras. A tela grava a cada gesto (ADR-014) e não sabe onde: quando a
 * tabela `oracle_entries` existir, quem a monta passa as ações da conta.
 */
export interface Acervo {
  leituras: readonly Leitura[];
  guardar: (nova: Leitura) => void;
  /** Aplica o gesto à versão mais recente da leitura, não à que estava na tela; leitura apagada não volta. */
  mudar: (id: string, gesto: Gesto) => void;
  apagar: (id: string) => void;
  apagarTodas: () => void;
}
