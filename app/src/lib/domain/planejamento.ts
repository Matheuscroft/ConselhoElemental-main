/**
 * Clareza do Planejamento (ADR-009; Matheus, 09/12/2026, opção mista).
 *
 * - Planejar: +1 em Ar quando um encargo ganha, pela primeira vez, um dia futuro ou um período, até 10
 *   por semana (segunda a domingo da hora em que se planejou). Acima do teto, o carimbo fica com 0:
 *   o encargo continua "planejado" e paga a parte de cumprir.
 * - Cumprir: ao concluir, cada passo pago do encargo planejado rende 10% em Ar (`task-rewards.ts`).
 *
 * Pure: no stores, storage or network.
 */
import { RESONANCE } from './ledger';
import { keyOf, periodOf, plannedAhead, toKey, type PeriodTaskLike } from '../temporal/periodo';

export interface PlanningBonus { amount: number; at: string; ruleset: 'air-planning-v1' }
interface Planned extends PeriodTaskLike { id: string; planningBonus?: PlanningBonus }

/**
 * The stamp an encargo gets now, if any: its own when it already has one (paid once), a new one when it is
 * planned ahead for the first time, or none. `others` are the account's encargos, for the weekly cap.
 */
export function planningStampFor(task: Planned, others: readonly Pick<Planned, 'id' | 'planningBonus'>[], now: Date): PlanningBonus | undefined {
  if (task.planningBonus) return task.planningBonus;
  if (task.isCompleted || !plannedAhead(task, keyOf(now))) return undefined;
  const week = periodOf('week', now);
  const paid = others.filter(item => item.id !== task.id && (item.planningBonus?.amount ?? 0) > 0).filter(item => {
    const at = toKey(item.planningBonus!.at);
    return !!at && at >= week.start && at <= week.end;
  }).length;
  return { amount: paid < RESONANCE.planningWeeklyCap ? RESONANCE.planning : 0, at: now.toISOString(), ruleset: 'air-planning-v1' };
}
