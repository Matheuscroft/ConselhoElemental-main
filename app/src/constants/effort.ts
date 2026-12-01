/** Effort multipliers of the scoring engine (02-Motor §2.1). On their own so pure domain code can read them. */
export const EFFORT_MULTIPLIERS: Record<number, number> = {
  1: 1.0,   // Automático
  2: 1.2,   // Leve
  3: 1.5,   // Moderado
  4: 2.0,   // Forte
  5: 2.8,   // Muito alta
};
