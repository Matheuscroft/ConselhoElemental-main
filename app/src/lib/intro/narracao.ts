import { LENDA } from '@/lib/intro/textos';

/**
 * The narrator: what is said, where it sits in the voice files and when each part of it is heard.
 *
 * Three short mono files (AAC at 16 kHz, dry: the hall is added while playing, see som.ts), each fetched only when its part of
 * the story is near. Every caption on screen follows these times, and the same times drive the captions
 * when there is no voice, so nothing depends on the sound.
 *
 * Voice: "Algieba" (Google Gemini TTS, through Speko), chosen by Fábio on 25/12/2026. Synthetic: nobody's voice was cloned.
 */

export type ArquivoDeVoz = 'citacao' | 'lenda' | 'perguntas';
export type FalaId = 'citacao' | 'lenda-1' | 'lenda-2' | 'final' | 'nome' | 'lugar' | 'nascimento' | 'foco' | 'personagem';

export const ARQUIVO_DE_VOZ: Record<ArquivoDeVoz, string> = {
  citacao: '/intro/som/voz-citacao.m4a',
  lenda: '/intro/som/voz-lenda.m4a',
  perguntas: '/intro/som/voz-perguntas.m4a',
};

export interface Fala {
  readonly arquivo: ArquivoDeVoz;
  /** Seconds into the file. */
  readonly inicio: number;
  readonly duracao: number;
}

export const FALA: Record<FalaId, Fala> = {
  citacao: { arquivo: 'citacao', inicio: 0.1, duracao: 15.57 },
  'lenda-1': { arquivo: 'lenda', inicio: 0.1, duracao: 18.34 },
  'lenda-2': { arquivo: 'lenda', inicio: 18.69, duracao: 13.41 },
  final: { arquivo: 'lenda', inicio: 32.35, duracao: 6.53 },
  nome: { arquivo: 'perguntas', inicio: 0.1, duracao: 3.21 },
  lugar: { arquivo: 'perguntas', inicio: 3.56, duracao: 2.88 },
  nascimento: { arquivo: 'perguntas', inicio: 6.69, duracao: 6.17 },
  foco: { arquivo: 'perguntas', inicio: 13.11, duracao: 3.36 },
  personagem: { arquivo: 'perguntas', inicio: 16.72, duracao: 3.88 },
};

/** When each clause of the legend starts, in seconds from the start of its paragraph. */
export const TEMPO_DAS_ORACOES: readonly (readonly number[])[] = [
  [0, 2.45, 5.95, 9.85, 13.85],
  [0, 1.7, 5.2, 8.3, 10.5],
];
/** A breath after each paragraph, before the story moves on. */
export const RESPIRO = 0.7;

/** The clause (0-based, over the whole legend) → its paragraph, its line, when it starts and when the next one does. */
export function tempoDaOracao(indice: number): { fala: FalaId; inicio: number; fim: number } {
  let resto = indice, p = 0;
  while (p < LENDA.length - 1 && resto >= LENDA[p].length) { resto -= LENDA[p].length; p += 1; }
  const tempos = TEMPO_DAS_ORACOES[p];
  const i = Math.min(resto, tempos.length - 1);
  const fala: FalaId = p === 0 ? 'lenda-1' : 'lenda-2';
  return { fala, inicio: tempos[i], fim: tempos[i + 1] ?? FALA[fala].duracao + RESPIRO };
}

/** Without the voice the same line is read a little faster than it is spoken. */
export const RITMO_SEM_VOZ = 0.62;

/**
 * The epigraph, alone on the dark before the book. One place to change or remove it: with `null` the opening goes
 * straight to the book. It is a line from a film, quoted with credit; Fábio decides whether it is published.
 */
export interface Citacao {
  /** Each word with the second it starts and the second it ends in the narration. */
  readonly palavras: readonly (readonly [texto: string, de: number, ate: number])[];
  /** Index of the words that open a line of their own. */
  readonly versos: readonly number[];
  readonly autor: string;
  readonly obra: string;
}

export const CITACAO: Citacao | null = {
  palavras: [
    ['Palavras', 0, 1.1], ['são,', 1.2, 1.5], ['na', 2.0, 2.1], ['minha', 2.1, 2.5], ['nada', 2.5, 3.1], ['humilde', 3.1, 3.9], ['opinião,', 3.9, 4.6],
    ['nossa', 5.1, 5.5], ['inesgotável', 5.5, 6.8], ['fonte', 6.8, 7.5], ['de', 7.5, 7.6], ['magia.', 7.6, 8.5],
    ['Capazes', 9.6, 10.4], ['de', 10.4, 10.5], ['formar', 10.5, 11.0], ['grandes', 11.0, 11.6], ['sofrimentos', 11.6, 12.7],
    ['e', 13.3, 13.4], ['também', 13.4, 14.1], ['de', 14.2, 14.4], ['remediá-los.', 14.4, 15.4],
  ],
  versos: [0, 2, 7, 12, 17],
  autor: 'Alvo Dumbledore',
  obra: 'Harry Potter e as Relíquias da Morte – Parte 2. Roteiro de Steve Kloves, da obra de J. K. Rowling.',
};
