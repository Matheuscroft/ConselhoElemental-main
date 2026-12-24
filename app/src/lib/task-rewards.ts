import type { Action, ElementId, Task, TaskItem, User } from '@/types';
import { EFFORT_MULTIPLIERS } from '@/constants';
import { airPlanOf, fireSparkOf } from '@/lib/domain/ledger';
import { semArea } from '@/lib/areas/sem-area';
import { dividirPorTema } from '@/lib/liceu/pontos';
import { recordedShares, xpSharesFor } from '@/lib/cycles/area-split';
import { AREAS_WITH_SUBAREAS } from '@/constants/areas-with-subareas';
import { AREA_DA_COMUNIDADE, SUBAREA_DO_VOLUNTARIADO } from '@/lib/lacos/comunidade';
import { AREA_ESTUDOS } from '@/lib/liceu/tipos';
import type { EncargoDoLiceu } from '@/lib/liceu/registros';

const keys = { terra: 'xp_earth', fogo: 'xp_fire', agua: 'xp_water', ar: 'xp_air' } as const;
type Node = Task | TaskItem;
const elementOf = (areaId: string) => AREAS_WITH_SUBAREAS.find(area => area.id === areaId)?.elementId as ElementId | undefined;
/** Voluntariado (ADR-019; Matheus, 24/12/2026): the one common encargo that splits, 70/30, when it names a second area. */
const segundaDoVoluntariado = (item: Node) => item.areaId === AREA_DA_COMUNIDADE && item.subareaId === SUBAREA_DO_VOLUNTARIADO ? item.areaSecondaryId1 ?? null : null;

/** Wrap the existing completion updates. Only fresh leaf transitions pay; parents do not pay again. */
export function withTaskXpUpdate<T extends { tasks?: Task[]; user?: User; actions?: Action[] }>(state: { tasks: Task[]; user: User; actions?: Action[] }, update: T): T {
  if (!update.tasks || update.tasks === state.tasks) return update;
  const before = new Map<string, Action>();
  const index = (items: Node[]) => items.forEach(item => { before.set(item.id, item); index(item.childItems ?? []); });
  index(state.tasks);
  const user = { ...(update.user ?? state.user) };
  const walk = <N extends Node>(items: N[], root = true, native = false, inheritedElement: ElementId = 'terra', inheritedPlan = false, inheritedKept = false, inheritedLiceu: EncargoDoLiceu | null = null, inheritedSegunda: string | null = null): N[] => items.map(item => {
    const old = before.get(item.id);
    // Clareza do Planejamento (ADR-009): an encargo planned ahead pays, when done, a share of each paid step in Ar.
    const planned = root ? !!item.planningBonus : inheritedPlan;
    const isNative = native || item.sourceModule === 'modulo_treino';
    const element = item.elementId ?? inheritedElement;
    // Sem área (the encargo's own area, which its steps follow): no element, the points wait for an area (Matheus, 10/12/2026).
    const kept = root ? semArea(item.areaId) : inheritedKept;
    let reward = item.completionXp;
    // Liceu (ADR-018): an encargo of a subject splits 70/30 like its classes, while it stays in Estudos.
    const liceu = root ? (item.sourceModule === 'modulo_liceu' && item.areaId === AREA_ESTUDOS ? item.liceu ?? null : null) : inheritedLiceu;
    const segunda = root ? segundaDoVoluntariado(item) : inheritedSegunda;
    // The completion date lives on the step itself (item 11d); `actions` is derived from here.
    let completedAt = item.completedAt;
    if (!isNative && old) {
      if (item.isCompleted && !old.isCompleted) {
        const semantic = item.semanticType ?? 'VALUABLE';
        const valuable = semantic === 'VALUABLE' || semantic === 'valuable';
        const leaf = !item.childItems?.length;
        // Root score is the original command result. Item score follows its existing fixed effort rule.
        const points = root ? item.completedScore : Math.round((item.baseValue || 1) * EFFORT_MULTIPLIERS[2]);
        // Encargos and steps pay their points 1:1, like ciclos, plus the Faísca de Fogo (Matheus, 01/12/2026).
        const amount = valuable && leaf && Object.hasOwn(keys, element) && typeof points === 'number' && Number.isFinite(points) ? Math.max(0, Math.round(points)) : 0;
        reward = amount > 0 ? { amount, points: amount, fireSpark: fireSparkOf(amount), ...(planned ? { airPlan: airPlanOf(amount) } : {}), elementId: element, ruleset: 'ritual-leaf-xp-v1', ...(kept ? { guardado: true } : {}) } : { amount, elementId: element, ruleset: 'ritual-leaf-xp-v1' };
        const shares = amount > 0 && !kept && liceu ? dividirPorTema(amount, liceu.areaTema, liceu.subarea, liceu.arteSub)
          : amount > 0 && !kept && segunda ? xpSharesFor({ areaId: AREA_DA_COMUNIDADE, subareaId: SUBAREA_DO_VOLUNTARIADO, areaSecondaryId1: segunda, elementId: element }, amount, elementOf) ?? [] : [];
        if (shares.length > 1) { reward = { ...reward, xpShares: shares }; shares.forEach(share => { user[keys[share.elementId]] += share.xp; }); }
        else if (amount > 0 && !kept) user[keys[element]] += amount;
        completedAt = item.completedAt ?? new Date();
      } else if (!item.isCompleted && old.isCompleted) {
        // Historical completions lack a paid snapshot: never estimate their debit from today's settings.
        const paid = old.completionXp;
        if (paid && !paid.guardado && Number.isFinite(paid.amount) && paid.amount > 0 && Object.hasOwn(keys, paid.elementId)) {
          const shares = recordedShares({ xpAwarded: paid.amount, xpShares: paid.xpShares }) ?? [{ elementId: paid.elementId, xp: paid.amount }];
          for (const share of shares) user[keys[share.elementId]] = Math.max(0, user[keys[share.elementId]] - share.xp);
        }
        reward = undefined;
        completedAt = null;
      }
    }
    return { ...item, completionXp: reward, completedAt, childItems: walk(item.childItems ?? [], false, isNative, element, planned, kept, liceu, segunda) };
  });
  const tasks = walk(update.tasks);
  // `actions` mirrors these completions on its own: the store derives it from `tasks` (item 11d).
  return { ...update, tasks, user };
}
