/**
 * A forma comum dos bancos de perguntas do nivelamento (ADR-012): cada idioma escreve só as linhas, e aqui elas viram
 * perguntas com id, tópico e a certa num lugar fixo. Uma pergunta por linha: tópico, enunciado, a certa, as três erradas
 * (erros que quem aprende costuma cometer) e a explicação em português.
 */
/** O nível, como está na escala do idioma (`A1`, `N5`, `3`, `7-9`). Os níveis do banco seguem a ordem dos blocos. */
export type NivelDoBanco = string;

export interface PerguntaDeNivel {
  id: string;
  nivel: NivelDoBanco;
  /** O tópico do mapa que a pergunta confere. */
  topicoId: string;
  enunciado: string;
  /** Sempre quatro. */
  opcoes: readonly [string, string, string, string];
  /** O lugar da resposta certa em `opcoes`. */
  certa: 0 | 1 | 2 | 3;
  /** Mostrada no resultado, em português. */
  explicacao: string;
}

export type LinhaDePergunta = [topico: string, enunciado: string, certa: string, erradas: [string, string, string], explicacao: string];
export type BlocosDePerguntas = readonly (readonly [NivelDoBanco, readonly LinhaDePergunta[]])[];

/** O teste sorteia 6 de cada nível; o banco traz o dobro, para refazer trazer perguntas novas. */
export const PERGUNTAS_POR_NIVEL_NO_BANCO = 12;

/** Onde cada certa cai: uma volta fixa pelas quatro letras, para cada uma ser a certa o mesmo tanto de vezes. */
const lugarDaCerta = (indice: number): 0 | 1 | 2 | 3 => ((indice * 3 + 1) % 4) as 0 | 1 | 2 | 3;

/** `codigo` é o do idioma (`en`, `es`...): vira o prefixo dos ids das perguntas e dos tópicos do mapa. */
export const montarBanco = (codigo: string, blocos: BlocosDePerguntas): readonly PerguntaDeNivel[] => blocos.flatMap(([nivel, linhas], bloco) => linhas.map(([topico, enunciado, certa, erradas, explicacao], i) => {
  const lugar = lugarDaCerta(bloco * PERGUNTAS_POR_NIVEL_NO_BANCO + i);
  const opcoes = [...erradas];
  opcoes.splice(lugar, 0, certa);
  return { id: `${codigo}-nivel-${nivel.toLowerCase()}-${i + 1}`, nivel, topicoId: `${codigo}-${topico}`, enunciado, opcoes: opcoes as unknown as PerguntaDeNivel['opcoes'], certa: lugar, explicacao };
}));
