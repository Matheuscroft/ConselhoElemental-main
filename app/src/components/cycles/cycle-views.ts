import type { CycleStatusFilter } from './cycle-discovery';

/**
 * As visões da rotina do dia. Só apresentação: nenhuma delas muda a ordem gravada nem o que foi concluído.
 * - `all`: uma lista só, na ordem do usuário; o que já foi feito desce para o fim.
 * - `pending` / `completed`: a mesma lista, só com um estado.
 * - `element`: a lista separada em um cordão por elemento (somente leitura).
 * - `time`: a lista separada por parte do dia e ordenada pela hora, quando o ciclo tem horário (somente leitura).
 */
export type CycleView = 'all' | 'pending' | 'completed' | 'element' | 'time';
/** Como a lista é desenhada: corrida (a ordem do usuário) ou separada só para leitura. */
export type CycleLayout = 'flat' | 'element' | 'time';

export const CYCLE_VIEWS: readonly { id: CycleView; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'pending', label: 'Pendentes' },
  { id: 'completed', label: 'Feitos' },
  { id: 'time', label: 'Horário' },
  { id: 'element', label: 'Elementos' },
];

export const DEFAULT_CYCLE_VIEW: CycleView = 'all';
export const CYCLE_VIEW_STORAGE_KEY = 'ce:ciclos:visao-padrao';

const isCycleView = (value: unknown): value is CycleView => CYCLE_VIEWS.some((view) => view.id === value);

/** O que cada visão pede da lista: o filtro de estado e como a lista é desenhada. */
export function cycleViewState(view: CycleView): { status: CycleStatusFilter; layout: CycleLayout } {
  if (view === 'element' || view === 'time') return { status: 'all', layout: view };
  return { status: view, layout: 'flat' };
}

/** A visão que está valendo, dados o filtro de estado e o desenho da lista. */
export function cycleViewOf(status: CycleStatusFilter, layout: CycleLayout): CycleView {
  return layout === 'flat' ? status : layout;
}

type ViewStorage = Pick<Storage, 'getItem' | 'setItem'>;
const browserStorage = (): ViewStorage | null => {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
};

/** A visão padrão deste aparelho; qualquer valor ausente ou desconhecido volta para "Todos". */
export function readDefaultCycleView(storage: ViewStorage | null = browserStorage()): CycleView {
  try {
    const saved = storage?.getItem(CYCLE_VIEW_STORAGE_KEY);
    return isCycleView(saved) ? saved : DEFAULT_CYCLE_VIEW;
  } catch { return DEFAULT_CYCLE_VIEW; }
}

export function saveDefaultCycleView(view: CycleView, storage: ViewStorage | null = browserStorage()): void {
  try { storage?.setItem(CYCLE_VIEW_STORAGE_KEY, view); } catch { /* sem armazenamento: o padrão vale só nesta sessão */ }
}
