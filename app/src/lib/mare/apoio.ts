import { chaveDoDia, dataDaChave, valorDoDia, type RegistroMare } from './registros';

/** Quantos dias seguidos de humor desagradável (agrado −2 ou pior) fazem o app oferecer um apoio (ADR-007, fase 3). */
export const DIAS_PARA_APOIO = 5;
/** Depois de dispensado, o cartão não volta por este tempo. */
export const DIAS_SEM_VOLTAR = 14;
export const CHAVE_DO_APOIO = 'mare-apoio-dispensado';

/**
 * Os dias seguidos de humor desagradável que terminam hoje ou ontem (um dia sem registro encerra a sequência).
 * Só olha o humor do dia; nunca diagnostica nem sai da tela da Maré.
 */
export function diasDificeisSeguidos(registros: readonly RegistroMare[], hoje: string): number {
  const dia = dataDaChave(hoje);
  const volta = (n: number) => chaveDoDia(new Date(dia.getFullYear(), dia.getMonth(), dia.getDate() - n, 12));
  let inicio = 0;
  const ehDificil = (chave: string) => { const valor = valorDoDia(registros, chave); return valor !== null && valor <= -2; };
  // Hoje ainda sem registro não quebra a sequência: ela pode terminar ontem.
  if (!registros.some(item => item.dia === hoje)) inicio = 1;
  let total = 0;
  while (ehDificil(volta(inicio + total))) total += 1;
  return total;
}

/** O cartão aparece com a sequência atingida e sem dispensa recente. `dispensadoEm` é a chave do dia em que foi dispensado. */
export function mostrarApoio(registros: readonly RegistroMare[], hoje: string, dispensadoEm: string | null): boolean {
  if (diasDificeisSeguidos(registros, hoje) < DIAS_PARA_APOIO) return false;
  if (!dispensadoEm || !/^\d{4}-\d{2}-\d{2}$/.test(dispensadoEm)) return true;
  const passou = (dataDaChave(hoje).getTime() - dataDaChave(dispensadoEm).getTime()) / 86_400_000;
  return passou >= DIAS_SEM_VOLTAR;
}
