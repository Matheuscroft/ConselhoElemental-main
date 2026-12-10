/**
 * O mapa de um idioma (ADR-012): a lista do que existe para aprender, para a pessoa marcar onde está em cada tópico.
 * Só nomes, um resumo curto e um exemplo; o app não dá aula. Um idioma novo é só outra lista neste formato.
 */

/** `escrita` é dos idiomas com escrita própria: kana e kanji, hangul, pinyin e caracteres. */
export type Trilha = 'gramatica' | 'vocabulario' | 'pronuncia' | 'situacoes' | 'escrita';

/** Os níveis de cada escala, do primeiro ao último. O HSK é o de nove níveis (a prova 7–9 é uma só). */
export const ESCALAS = {
  cefr: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'],
  jlpt: ['N5', 'N4', 'N3', 'N2', 'N1'],
  topik: ['1', '2', '3', '4', '5', '6'],
  hsk: ['1', '2', '3', '4', '5', '6', '7-9'],
} as const;
export type Escala = keyof typeof ESCALAS;
export type NivelDe<E extends Escala> = (typeof ESCALAS)[E][number];

export interface Topico<E extends Escala = Escala> {
  /** Não muda nunca: é o que o progresso da pessoa guarda. Por isso não leva o nível, que a revisão pode trocar. */
  id: string;
  trilha: Trilha;
  nivel: NivelDe<E>;
  /** No idioma estudado, como aparece nos livros. Nas situações, em português. */
  nome: string;
  resumo: string;
  exemplo: string;
  /** Para quem revisa: por que o nível é discutível. Não aparece para a pessoa. */
  conferir?: string;
}

export interface MapaDeIdioma<E extends Escala = Escala> {
  idioma: string;
  nome: string;
  escala: E;
  /** `rascunho` aparece na tela como "em revisão" até alguém que domina o idioma conferir. */
  situacao: 'rascunho' | 'revisado';
  topicos: readonly Topico<E>[];
}
