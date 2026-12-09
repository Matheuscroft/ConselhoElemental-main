/**
 * Pontos do Ofício (ADR-008, decisão 3; Matheus, 09/12/2026):
 *   pontos do dia = minutos ÷ 60 × 10 × multiplicador de esforço do ofício.
 * Linear, por minuto, sem teto, sem régua de tempo dos Ciclos e sem bônus de presença. Fica fora de `calculateTaskScore`,
 * que não muda. Hora extra vale na mesma proporção. Puro: só constantes.
 */
import { EFFORT_MULTIPLIERS } from '../../constants/effort';

/** Pontos por hora de trabalho, antes do esforço. */
export const PONTOS_POR_HORA = 10;
/** Marca da conclusão: não passou pela régua de tempo, pela presença nem pelo teto. */
export const REGRA_DO_OFICIO = 'oficio-v1';
const milesimos = (valor: number) => Math.round(valor * 1000) / 1000;

export const esforcoValido = (valor: unknown): valor is 1 | 2 | 3 | 4 | 5 => Number.isInteger(valor) && (valor as number) >= 1 && (valor as number) <= 5;

/** Os pontos de um dia de trabalho. Minutos inválidos ou negativos valem zero. */
export function pontosDoOficio(minutos: number, esforco: number): number {
  if (!Number.isFinite(minutos) || minutos <= 0 || !esforcoValido(esforco)) return 0;
  return milesimos(minutos / 60 * PONTOS_POR_HORA * EFFORT_MULTIPLIERS[esforco]);
}
