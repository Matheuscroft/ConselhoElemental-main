import type { CSSProperties } from 'react';
import { ElementIcon } from '@/components/elemental/ArcaneIcon';
import type { ElementId } from '@/types';
import { Escudo } from './BrasaoArea';

/** One crest of each element, put out: the four lands waiting for an area. */
const RUNAS: readonly ElementId[] = ['fogo', 'terra', 'agua', 'ar'];

/** Decorative only; the title and the text beside it say what is empty. */
export function RunasVaziasDominios() {
  return <span className="dom-vazio-runas" aria-hidden="true">
    {RUNAS.map((elemento, ordem) => <span key={elemento} className="dom-vazio-runa" data-element={elemento} style={{ '--ordem': ordem, '--catalogue-accent': `var(--element-${elemento})` } as CSSProperties}>
      <Escudo ativo={false}><ElementIcon element={elemento} size={24} /></Escudo>
    </span>)}
  </span>;
}
