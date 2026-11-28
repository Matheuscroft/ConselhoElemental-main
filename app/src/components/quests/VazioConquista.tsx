import { useId, type CSSProperties, type ReactNode } from 'react';
import type { ElementId } from '@/types';
import { SeloElemental } from '@/components/elemental/SeloElemental';

/** One seal of each element, resting in an arc: the four forces waiting for a first conquest. */
const RUNAS: readonly ElementId[] = ['fogo', 'terra', 'agua', 'ar'];

/**
 * Nothing to show yet, said as an invitation. Same box as the system's empty state.
 * `forma="selos"` (default) lights the four elements; `forma="corrente"` is the sleeping chain: three diamond nodes in a
 * diagonal joined by a brass thread, the first holding the four-colour ring ("the trail has not chosen its element yet").
 * The compact one is a row of three small diamonds. It enters once and never moves again.
 */
export function VazioConquista({ titulo, texto, acao, compacto = false, forma = 'selos' }: { titulo: string; texto?: ReactNode; acao?: ReactNode; compacto?: boolean; forma?: 'selos' | 'corrente' }) {
  const id = useId();
  return <div className="ds-vazio cq-vazio" role="group" aria-labelledby={id} data-compacto={compacto ? '' : undefined} data-forma={forma}>
    {forma === 'corrente'
      ? <span className="cq-corrente" aria-hidden="true">
        {[0, 1, 2].map(ordem => <span key={ordem} className="cq-corrente-no" style={{ '--ordem': ordem } as CSSProperties}>
          <i>{ordem === 0 && !compacto ? <span className="cq-corrente-anel" /> : null}</i>
        </span>)}
      </span>
      : <span className="cq-vazio-runas" aria-hidden="true">
        {RUNAS.map((elemento, ordem) => <span key={elemento} className="cq-vazio-runa" data-element={elemento} style={{ '--ordem': ordem } as CSSProperties}>
          <SeloElemental element={elemento} size="vazio" diametro={compacto ? 32 : 44} decorativo />
        </span>)}
      </span>}
    <h3 id={id}>{titulo}</h3>
    {texto ? <p>{texto}</p> : null}
    {acao ?? null}
  </div>;
}
