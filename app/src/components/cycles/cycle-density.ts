/**
 * A densidade dos cartões da rotina. Só apresentação e ortogonal às visões (`cycle-views.ts`): qualquer visão
 * pode ser desenhada em qualquer densidade, e nenhuma delas muda o que é gravado nem como se conclui.
 * - `detalhado`: o cartão inteiro (o padrão).
 * - `linha`: uma linha de ~48 px que abre ao tocar no título.
 * - `conta`: a conta no fio (FitaDaConta), sempre a última opção.
 */
export type CycleDensity = 'detalhado' | 'linha' | 'conta';

export const CYCLE_DENSITIES: readonly { id: CycleDensity; label: string; short: string }[] = [
  { id: 'detalhado', label: 'Detalhado', short: 'Detalhado' },
  { id: 'linha', label: 'Linha compacta', short: 'Linha' },
  { id: 'conta', label: 'Conta', short: 'Conta' },
];

export const DEFAULT_CYCLE_DENSITY: CycleDensity = 'detalhado';
export const CYCLE_DENSITY_STORAGE_KEY = 'ce:ciclos:densidade';

const isCycleDensity = (value: unknown): value is CycleDensity => CYCLE_DENSITIES.some((density) => density.id === value);

type DensityStorage = Pick<Storage, 'getItem' | 'setItem'>;
const browserStorage = (): DensityStorage | null => {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
};

/** A última densidade escolhida neste aparelho; ausente ou desconhecida volta para "Detalhado". */
export function readCycleDensity(storage: DensityStorage | null = browserStorage()): CycleDensity {
  try {
    const saved = storage?.getItem(CYCLE_DENSITY_STORAGE_KEY);
    return isCycleDensity(saved) ? saved : DEFAULT_CYCLE_DENSITY;
  } catch { return DEFAULT_CYCLE_DENSITY; }
}

/** Grava a escolha; ela passa a valer ao reabrir (não há "tornar padrão": vale a última). */
export function saveCycleDensity(density: CycleDensity, storage: DensityStorage | null = browserStorage()): void {
  try { storage?.setItem(CYCLE_DENSITY_STORAGE_KEY, density); } catch { /* sem armazenamento: vale só nesta sessão */ }
}
