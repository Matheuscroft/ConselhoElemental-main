import { dataDaChave, diasEntre } from '@/lib/metas-do-ceu/periodos';

/** "21 de dezembro". */
export const dia = (chave: string): string => dataDaChave(chave).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });

export function tempoRestante(hoje: string, fim: string): string {
  const dias = diasEntre(hoje, fim);
  if (dias <= 0) return 'termina hoje';
  return dias === 1 ? 'falta 1 dia' : `faltam ${dias} dias`;
}
