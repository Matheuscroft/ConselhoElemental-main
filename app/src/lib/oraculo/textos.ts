/**
 * O texto de cada carta no sentido em que ela saiu (ADR-014): 156 textos próprios, as 78 cartas nos dois sentidos.
 * EM REVISÃO até alguém conferir.
 */
import { TEXTOS_DOS_MAIORES } from './textos-maiores';
import { TEXTOS_DOS_MENORES } from './textos-menores';

export const TEXTOS_EM_REVISAO = true;

export interface TextoDaCarta {
  simbolos: readonly string[];
  texto: string;
}

export function textoDaCarta(id: string, invertida = false): TextoDaCarta | null {
  const carta = TEXTOS_DOS_MAIORES[id] ?? TEXTOS_DOS_MENORES[id];
  if (!carta) return null;
  return { simbolos: carta.simbolos, texto: invertida ? carta.invertida : carta.normal };
}
