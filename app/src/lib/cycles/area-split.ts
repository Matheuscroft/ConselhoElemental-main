/**
 * A cycle's points shared between up to three areas (02-Motor §3; ADR-006, phase 0, Matheus 08/12/2026):
 * 100, 70/30 or 60/25/15 of the same total. A completion with two or three areas records each share
 * (`xpShares`); with one area it records nothing new, and older completions are never recalculated.
 *
 * Pure, with type imports only: the ledger, the notices and the tests read it directly.
 */
import type { ElementId } from '../../types';

export const AREA_PERCENTS = [[100], [70, 30], [60, 25, 15]] as const;

export interface AreaPart { areaId: string; subareaId: string | null; percent: number }
export interface XpShare { areaId: string; subareaId: string | null; elementId: ElementId; xp: number }

interface HabitAreas {
  areaId?: string | null;
  subareaId?: string | null;
  areaSecondaryId1?: string | null;
  subareaSecondaryId1?: string | null;
  areaTertiaryId1?: string | null;
  subareaTertiaryId1?: string | null;
  sourceModule?: string;
}

const real = (id: string | null | undefined): id is string => !!id && id !== 'sem-categoria';
const ELEMENT_IDS: readonly string[] = ['fogo', 'agua', 'ar', 'terra'];

/**
 * The areas a cycle splits into, the primary first. Extras count only with a real primary, never repeat
 * an area, and (with `known`) must still exist. Workouts pay Terra by their own path and never split.
 */
export function areaParts(habit: HabitAreas, known: (areaId: string) => boolean = () => true): AreaPart[] {
  if (!habit.areaId) return [];
  const areas = [{ areaId: habit.areaId, subareaId: habit.subareaId ?? null }];
  if (real(habit.areaId) && habit.sourceModule !== 'modulo_treino') {
    for (const [areaId, subareaId] of [[habit.areaSecondaryId1, habit.subareaSecondaryId1], [habit.areaTertiaryId1, habit.subareaTertiaryId1]]) {
      if (real(areaId) && known(areaId) && !areas.some(area => area.areaId === areaId)) areas.push({ areaId, subareaId: subareaId ?? null });
    }
  }
  const percents = AREA_PERCENTS[areas.length - 1];
  return areas.map((area, index) => ({ ...area, percent: percents[index] }));
}

const round = (value: number) => Math.round(value * 1000) / 1000;

/**
 * The shares to stamp on a completion, or `null` with a single area. The primary keeps the cycle's own
 * element, as before; the last share takes the rest, so the sum is always exactly the total.
 */
export function xpSharesFor(
  habit: HabitAreas & { elementId: ElementId },
  total: number,
  elementOf: (areaId: string) => ElementId | undefined,
): XpShare[] | null {
  const parts = areaParts(habit, areaId => !!elementOf(areaId));
  if (parts.length < 2 || !(total > 0)) return null;
  let paid = 0;
  return parts.map(({ areaId, subareaId, percent }, index) => {
    const xp = round(index === parts.length - 1 ? total - paid : total * percent / 100);
    paid += xp;
    return { areaId, subareaId, elementId: index === 0 ? habit.elementId : elementOf(areaId)!, xp };
  });
}

/** The shares recorded on a completion, only when they are well formed and add up to what it paid. */
export function recordedShares(completion: { xpAwarded?: unknown; xpShares?: unknown; xpRuleset?: unknown }): XpShare[] | null {
  const shares = completion.xpShares;
  // A Liceu day (ADR-018) may hold many themes and study subareas, or a single share in a subarea other than the cycle's.
  // An Ateliê day (ADR-022) holds from one (a rehearsal, all Fire) to five (Fire plus four destinations).
  // An Altar day (ADR-031) holds up to five subareas of Espiritualidade and, for each other element, its area with and without subarea.
  const [least, most] = completion.xpRuleset === 'altar-v1' ? [1, 11] : completion.xpRuleset === 'liceu-v1' ? [1, 40] : completion.xpRuleset === 'atelie-v1' ? [1, 5] : completion.xpRuleset === 'morada-v1' || completion.xpRuleset === 'jardim-v1' ? [1, 1] : [2, 3];
  if (!Array.isArray(shares) || shares.length < least || shares.length > most || typeof completion.xpAwarded !== 'number') return null;
  const valid = shares.every(share => !!share && typeof share === 'object' && typeof share.areaId === 'string' && !!share.areaId
    && (share.subareaId === null || typeof share.subareaId === 'string')
    && ELEMENT_IDS.includes(share.elementId) && typeof share.xp === 'number' && Number.isFinite(share.xp) && share.xp >= 0);
  if (!valid) return null;
  const sum = (shares as XpShare[]).reduce((total, share) => total + share.xp, 0);
  return Math.abs(sum - completion.xpAwarded) < 0.01 ? shares as XpShare[] : null;
}
