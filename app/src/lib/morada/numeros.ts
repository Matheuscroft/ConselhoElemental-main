/**
 * Lê o número como se escreve no Brasil: "1.280,50", "49.500", "12,5" ou "12.5". Ponto sozinho com três dígitos depois
 * (1.500) é milhar, não decimal. Devolve `undefined` para vazio e `NaN` para o que não é número.
 */
export function lerNumero(texto: string): number | undefined {
  const limpo = texto.trim().replace(/\s/g, '');
  if (!limpo) return undefined;
  if (limpo.includes(',')) return Number(limpo.replace(/\./g, '').replace(',', '.'));
  if (/^\d{1,3}(\.\d{3})+$/.test(limpo)) return Number(limpo.replace(/\./g, ''));
  return Number(limpo);
}
