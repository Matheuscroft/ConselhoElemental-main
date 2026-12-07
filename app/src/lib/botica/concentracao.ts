/**
 * A concentração continua gravada como um texto ("500 mg", "2%"); a tela é que a separa em número e unidade.
 * O que não for "número + unidade conhecida" (texto antigo ou incomum) fica inteiro, como texto livre.
 */
export const UNIDADES_CONCENTRACAO = ['mg', 'mcg', 'g', 'ml', '%', 'UI', 'mg/ml', 'mg/g', 'mcg/ml', 'UI/ml', 'mg/5 ml', 'mEq', 'bilhões UFC'] as const;
export type UnidadeConcentracao = typeof UNIDADES_CONCENTRACAO[number];

/** `unidade` vazia significa texto livre, e aí `valor` é o texto inteiro. */
export interface Concentracao { valor: string; unidade: UnidadeConcentracao | '' }

export function separarConcentracao(texto: string): Concentracao {
  const achado = /^\s*(\d[\d.,]*)\s*(.+?)\s*$/.exec(texto);
  const unidade = achado && UNIDADES_CONCENTRACAO.find(u => u.toLowerCase() === achado[2].toLowerCase());
  return achado && unidade ? { valor: achado[1], unidade } : { valor: texto, unidade: '' };
}

/** Sem número não há concentração. A porcentagem cola no número; as outras unidades levam espaço. */
export function juntarConcentracao({ valor, unidade }: Concentracao): string {
  if (!unidade) return valor;
  const numero = valor.replace(/[^\d.,]/g, '').replace(/^[.,]+/, '');
  return numero ? `${numero}${unidade === '%' ? '' : ' '}${unidade}` : '';
}
