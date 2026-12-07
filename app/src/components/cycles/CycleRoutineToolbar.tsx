import { hasCycleFilters, type CycleFilters as Filters } from './cycle-discovery';
import { CYCLE_VIEWS, type CycleView } from './cycle-views';
import { CycleFilters } from './CycleFilters';
import { Link } from 'react-router-dom';
import { CalendarDays, CircleDot, LayoutList, Pin, Rows3, type LucideIcon } from 'lucide-react';
import { CYCLE_DENSITIES, type CycleDensity } from './cycle-density';
import type { CSSProperties } from 'react';
import { CycleSigil, type ElementoDoCiclo } from './CycleSigil';
import { FracaoDoDia } from './FracaoDoDia';
import { AbasDeslizantes } from './AbasDeslizantes';

const LIMITE_TRILHA = 14;
const ICONE_DA_DENSIDADE: Record<CycleDensity, LucideIcon> = { detalhado: LayoutList, linha: Rows3, conta: CircleDot };

interface Props {
  title: string;
  filters: Filters;
  onChange: (filters: Filters) => void;
  total: number;
  completed: number;
  shown: number;
  /** A visão que está valendo e a que abre por padrão neste aparelho. */
  view: CycleView;
  defaultView: CycleView;
  onView: (view: CycleView) => void;
  onDefaultView: (view: CycleView) => void;
  /** A densidade dos cartões, ortogonal à visão; vale a última escolha do aparelho. */
  density: CycleDensity;
  onDensity: (density: CycleDensity) => void;
  agendaHref?: string;
  selos?: readonly { element: ElementoDoCiclo; done: boolean }[];
}
/** Counts describe visible routine cards, not points or completed leaf activities. */
export function CycleRoutineToolbar({ title, filters, onChange, total, completed, shown, view, defaultView, onView, onDefaultView, density, onDensity, agendaHref, selos }: Props) {
  const counts: Partial<Record<CycleView, number>> = { all: total, pending: total - completed, completed };
  const current = CYCLE_VIEWS.find((item) => item.id === view)?.label ?? '';
  const reorderHint = view === 'element' || view === 'time'
    ? 'Nesta visão a ordem é só de leitura. Para mover itens, use Todos.'
    : hasCycleFilters(filters) ? 'Para mover itens, limpe os filtros e use Todos.' : null;
  return <div className="cycle-routine-toolbar" id="cycles-today-routine">
    <header><div><h3>{title}</h3><p className="sr-only">{completed} de {total} itens concluídos</p></div><FracaoDoDia feitos={completed} total={total} /></header>
    {agendaHref && <Link className="cycle-plan-link inline-flex min-h-12 items-center gap-2 text-sm text-mystic-gold" to={agendaHref}><CalendarDays size={18} aria-hidden="true" />Planejar esta semana</Link>}
    {selos ? <>
      <div className="sr-only" role="progressbar" aria-label="Itens da rotina concluídos" aria-valuemin={0} aria-valuemax={total || 1} aria-valuenow={completed} />
      {selos.length > LIMITE_TRILHA
        ? <div className="cycle-seal-thread" aria-hidden="true" style={{ '--cyc-feito': `${total ? completed / total * 100 : 0}%` } as CSSProperties} />
        : <ol className="cycle-seal-trail" aria-hidden="true">{selos.map((selo, index) => <li key={index} data-element={selo.element} data-done={selo.done}><CycleSigil size="trail" element={selo.element} filled={selo.done} /></li>)}</ol>}
    </> : <div className="cycle-day-progress" role="progressbar" aria-label="Itens da rotina concluídos" aria-valuemin={0} aria-valuemax={total || 1} aria-valuenow={completed}><span style={{ width: `${total ? completed / total * 100 : 0}%` }} /></div>}
    <div className="cycle-view-row">
      <AbasDeslizantes className="cycle-quick-status" role="group" aria-label="Visão da rotina">
        {CYCLE_VIEWS.map(({ id, label }) => <button key={id} type="button" aria-pressed={view === id} onClick={() => onView(id)}>{label}{counts[id] !== undefined && <span>{counts[id]}</span>}</button>)}
      </AbasDeslizantes>
      {view === defaultView
        ? <span className="cycle-view-default" data-active="true"><Pin size={15} aria-hidden="true" />Visão padrão</span>
        : <button type="button" className="cycle-view-default" onClick={() => onDefaultView(view)}><Pin size={15} aria-hidden="true" /><span className="sr-only">Definir {current} como </span>Tornar padrão</button>}
    </div>
    <div className="cycle-density-row" role="group" aria-label="Densidade dos cartões">
      {CYCLE_DENSITIES.map(({ id, label, short }) => {
        const Icone = ICONE_DA_DENSIDADE[id];
        return <button key={id} type="button" aria-pressed={density === id} aria-label={label} title={label} onClick={() => onDensity(id)}>
          <Icone size={16} aria-hidden="true" /><span aria-hidden="true">{short}</span>
        </button>;
      })}
    </div>
    <CycleFilters filters={filters} onChange={onChange} shown={shown} total={total} showStatus={false} />
    {reorderHint && <p className="cycle-order-hint">{reorderHint}</p>}
  </div>;
}
