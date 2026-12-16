/**
 * Que pedaços de um texto estão na escrita do idioma estudado (ADR-012). No japonês, no coreano e no chinês as perguntas
 * misturam o idioma com português: só os pedaços na escrita própria levam o `lang` do idioma, para o leitor de tela não
 * ler português com a voz errada. Nos idiomas de alfabeto latino não há como separar pela escrita: vai o texto inteiro.
 */
export interface TrechoDeTexto { texto: string; lingua?: string }

const ESCRITAS: Record<string, string> = {
  ja: '\\u3000-\\u30ff\\u3400-\\u9fff\\uff00-\\uffef',
  ko: '\\u1100-\\u11ff\\u3130-\\u318f\\uac00-\\ud7a3',
  zh: '\\u3000-\\u303f\\u3400-\\u9fff\\uff00-\\uffef',
};

export function trechosPorEscrita(texto: string, codigo: string | null): TrechoDeTexto[] {
  const escrita = codigo ? ESCRITAS[codigo] : undefined;
  if (!escrita) return [{ texto, lingua: codigo ?? undefined }];
  // Um trecho vai do primeiro ao último caractere da escrita, levando junto espaços, sinais e números do meio.
  const trecho = new RegExp(`([${escrita}](?:[\\s\\d.,?!~()_'‘’“”\\-]*[${escrita}])*[.?!]?)`);
  return texto.split(trecho).map((parte, i) => i % 2 ? { texto: parte, lingua: codigo! } : { texto: parte }).filter(item => item.texto);
}
