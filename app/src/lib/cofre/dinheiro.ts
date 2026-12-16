/** Dinheiro em centavos inteiros: ler o que a pessoa digitou e mostrar em reais. Puro. */
const REAIS = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const ESCONDIDO = 'R$ •••';
export const emReais = (centavos: number, oculto = false) => oculto ? ESCONDIDO : REAIS.format(centavos / 100);

/** "1.234,56", "99,9", "99.90" ou "R$ 50" em centavos; `null` quando não é um número. */
export function lerCentavos(texto: string): number | null {
  let limpo = texto.replace(/R\$|\s/g, '');
  const negativo = limpo.startsWith('-') || limpo.startsWith('−');
  if (negativo) limpo = limpo.slice(1);
  if (limpo.includes(',')) limpo = limpo.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(limpo)) limpo = limpo.replace(/\./g, '');
  if (!/^\d+(\.\d{0,2})?$/.test(limpo) && !/^\.\d{1,2}$/.test(limpo)) return null;
  const centavos = Math.round(Number(limpo) * 100);
  return negativo ? -centavos : centavos;
}
/** O valor como se edita: "1234,56". */
export const paraCampo = (centavos: number) => (centavos / 100).toFixed(2).replace('.', ',');
