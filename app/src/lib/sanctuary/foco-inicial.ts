import { AREAS_WITH_SUBAREAS } from '@/constants/areas-with-subareas';

/**
 * The areas the opening offers, grouped by element: the same thirty top-level areas the Pilares page shows. Read
 * straight from the areas file (not the constants barrel) so the opening stays light.
 */
export type ElementoDoFoco = 'terra' | 'fogo' | 'agua' | 'ar';
export interface AreaDoFoco { readonly id: string; readonly nome: string; readonly elemento: ElementoDoFoco }

export const ORDEM_DO_FOCO: readonly ElementoDoFoco[] = ['terra', 'fogo', 'agua', 'ar'];

const TODAS: readonly AreaDoFoco[] = AREAS_WITH_SUBAREAS
  .filter((area) => area.id !== 'sem-categoria' && area.parentId === null)
  .map((area) => ({ id: area.id, nome: area.name, elemento: area.elementId }));

export const areasDoElemento = (elemento: ElementoDoFoco): readonly AreaDoFoco[] => TODAS.filter((area) => area.elemento === elemento);
