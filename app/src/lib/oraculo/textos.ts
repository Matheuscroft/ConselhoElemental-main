/**
 * O texto de cada carta no sentido em que ela saiu (ADR-014, fase 1). São 100 textos próprios: os 22 maiores nos dois
 * sentidos e os 56 menores no normal. O menor invertido mostra o texto normal com a explicação geral do invertido.
 * EM REVISÃO até alguém conferir.
 */
import { TEXTOS_DOS_MAIORES } from './textos-maiores';
import { TEXTOS_DOS_MENORES } from './textos-menores';

export const TEXTOS_EM_REVISAO = true;

export const SOBRE_AS_INVERTIDAS = 'Uma carta invertida não é um mau sinal. O mesmo tema pode estar voltado para dentro, travado, exagerado ou já se desfazendo. Leia o texto da carta e veja qual dessas formas conversa com a sua pergunta.';

export interface TextoDaCarta {
  simbolos: readonly string[];
  texto: string;
  /** Só quando a carta saiu invertida e ainda não tem texto próprio: mostrar junto do texto normal. */
  explicacao?: string;
}

export function textoDaCarta(id: string, invertida = false): TextoDaCarta | null {
  const maior = TEXTOS_DOS_MAIORES[id];
  if (maior) return { simbolos: maior.simbolos, texto: invertida ? maior.invertida : maior.normal };
  const menor = TEXTOS_DOS_MENORES[id];
  if (!menor) return null;
  return { simbolos: menor.simbolos, texto: menor.normal, ...(invertida ? { explicacao: SOBRE_AS_INVERTIDAS } : {}) };
}
