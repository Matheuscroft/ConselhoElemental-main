/** Peso, altura, gordura e cintura vêm das medidas do corpo do Treino (decisão 12): o último valor de cada um. Puro. */
import type { BodyMeasurement } from '@/types/workout';
import type { Corpo } from './metas';

type Campo = 'weightKg' | 'heightCm' | 'bodyFatPercent' | 'waistCm';

export const ultimoValor = (medidas: readonly BodyMeasurement[], campo: Campo): number | undefined =>
  // Com o mesmo horário, vale a que foi gravada por último.
  [...medidas].reverse().sort((a, b) => b.measuredAt.localeCompare(a.measuredAt)).find(item => item[campo] !== undefined)?.[campo];

export const corpoDe = (medidas: readonly BodyMeasurement[]): Corpo => ({
  pesoKg: ultimoValor(medidas, 'weightKg'), alturaCm: ultimoValor(medidas, 'heightCm'),
  gorduraPct: ultimoValor(medidas, 'bodyFatPercent'), cinturaCm: ultimoValor(medidas, 'waistCm'),
});
