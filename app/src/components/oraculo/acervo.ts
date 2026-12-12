import type { Gesto, Leitura } from '@/lib/oraculo/leitura';
import type { NotaDaCarta } from '@/lib/oraculo/notas';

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
  /** Minha anotação sobre cada carta (fase 2), uma por carta. */
  notas: readonly NotaDaCarta[];
  /** Texto vazio apaga a anotação da carta. */
  anotarCarta: (carta: string, texto: string) => void;
}

/** O que a ficha precisa para virar o livro da pessoa: a anotação e as leituras em que a carta saiu. */
export interface Livro { leituras: readonly Leitura[]; notas: readonly NotaDaCarta[]; hoje: string; anotar: (carta: string, texto: string) => void; aoAbrir: (id: string) => void }
