/**
 * "Sem área" (Matheus, 10/12/2026): a thing with no area has no element either. What it earns when done is kept
 * ("guardado") and goes to the area, and to that area's element, once the person gives it one. The marks that mean
 * "no area" differ by kind (null on an encargo, 'sem-categoria' on a ciclo, 'area-sem-categoria' on a journey).
 */
export function semArea(areaId: unknown): boolean {
  return typeof areaId !== 'string' || !areaId || areaId === 'sem-categoria' || areaId === 'area-sem-categoria';
}
