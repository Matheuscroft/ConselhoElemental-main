/** O dia local `YYYY-MM-DD` por extenso; meio-dia evita a troca de dia pelo fuso. */
export function diaPorExtenso(dia: string, hoje: string): string {
  if (dia === hoje) return 'Hoje';
  const [ano, mes, numero] = dia.split('-').map(Number);
  return new Date(ano, mes - 1, numero, 12).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', ...(dia.slice(0, 4) === hoje.slice(0, 4) ? {} : { year: 'numeric' }) });
}
