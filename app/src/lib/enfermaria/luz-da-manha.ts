/**
 * Luz da manhã (ADR-020; Matheus, 24/12/2026): sair um pouco ao ar livre de manhã, com a pele protegida. Puro.
 *
 * Um ciclo comum da Enfermaria que vale sempre 5 pontos, uma vez por dia, em Terra. O tempo não conta: o app não premia quem
 * fica mais ao Sol, não dá meta de minutos e não promete vitamina D.
 */
import { MODULO_DA_ENFERMARIA } from './regras';
import type { Habit } from '@/types';

export const NOME_DA_LUZ = 'Luz da manhã', PONTOS_DA_LUZ = 5;
/** O id é fixo: ligada em dois aparelhos, é o mesmo ciclo. */
export const CICLO_DA_LUZ = 'enfermaria-luz-da-manha', REF_DA_LUZ = 'luz:manha';
export const AVISO_DO_SOL = 'Nunca olhe direto para o Sol. Proteja a pele e evite o Sol forte, das 10 às 16 horas.';

export const ehLuzDaManha = (habit: Pick<Habit, 'sourceModule' | 'sourceRefId'> | undefined): boolean =>
  habit?.sourceModule === MODULO_DA_ENFERMARIA && habit.sourceRefId === REF_DA_LUZ;
export const cicloDaLuz = (habits: readonly Habit[]) => habits.find(h => h.id === CICLO_DA_LUZ);
