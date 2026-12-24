import type { Gesto, Leitura } from '@/lib/oraculo/leitura';
import type { NotaDaCarta } from '@/lib/oraculo/notas';
import type { TiragemPropria } from '@/lib/oraculo/tiragens-proprias';
import type { CuidadoDoBaralho } from '@/lib/oraculo/cuidado';
import type { RegistroMare } from '@/lib/mare/registros';
import type { Mapa } from '@/lib/astrologia/mapa';
import type { EstudoDaCarta } from '@/lib/oraculo/estudo';
import type { MeuBaralho } from '@/lib/oraculo/meus-baralhos';
import type { Consulta } from '@/lib/oraculo/outras-artes';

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
  /** As tiragens que a pessoa criou (fase 2). */
  tiragens: readonly TiragemPropria[];
  salvarTiragem: (tiragem: TiragemPropria) => void;
  apagarTiragem: (id: string) => void;
  /** O cuidado do baralho (fase 2): limpeza, consagração e descanso, com data. */
  cuidados: readonly CuidadoDoBaralho[];
  registrarCuidado: (cuidado: CuidadoDoBaralho) => void;
  apagarCuidado: (id: string) => void;
  /** Os registros da Maré, só para ler (fase 3): a Maré do dia ao lado da leitura. O Oráculo nunca grava nela. */
  mares: readonly RegistroMare[];
  /** O mapa do Astrolábio, calculado no aparelho, só para ler (fase 3); nulo sem os dados de nascimento. */
  mapa: Mapa | null;
  /** O modo estudo (fase 4): um registro por carta estudada. */
  estudo: readonly EstudoDaCarta[];
  guardarEstudo: (registro: EstudoDaCarta) => void;
  /** Meus baralhos (fase 4): os baralhos físicos da pessoa, pelo nome. */
  baralhos: readonly MeuBaralho[];
  salvarBaralho: (baralho: MeuBaralho) => void;
  apagarBaralho: (id: string) => void;
  /** Outras artes: runas, I Ching, números e as que a pessoa só registra. */
  consultas: readonly Consulta[];
  guardarConsulta: (consulta: Consulta) => void;
  apagarConsulta: (id: string) => void;
}

/** O que a nova leitura precisa das tiragens próprias: a lista e as ações do editor. */
export interface Tiragens { proprias: readonly TiragemPropria[]; salvar: (tiragem: TiragemPropria) => void; apagar: (id: string) => void }

/** O que a ficha precisa para virar o livro da pessoa: a anotação e as leituras em que a carta saiu. */
export interface Livro { leituras: readonly Leitura[]; notas: readonly NotaDaCarta[]; hoje: string; anotar: (carta: string, texto: string) => void; aoAbrir: (id: string) => void }
