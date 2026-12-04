import type { Area } from '@/types';

/**
 * The subareas of one area, from every place they live: the built-in catalogue (nested in any
 * area), the area itself and the ones the person created. The same id from two places counts once.
 */
export function subareasDaArea(area: Area, todasAsAreas: readonly Area[], personalizadas: Readonly<Record<string, Area[]>>): Area[] {
  const juntas = [
    ...todasAsAreas.flatMap((raiz) => raiz.subareas || []).filter((sub) => sub.parentId === area.id),
    ...(area.subareas || []).filter((sub) => sub.parentId === area.id),
    ...(personalizadas[area.id] || []),
  ];
  return Array.from(new Map(juntas.map((sub) => [sub.id, sub])).values());
}
