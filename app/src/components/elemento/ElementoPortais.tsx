import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ElementIcon } from '@/components/elemental/ArcaneIcon';
import { ELEMENT_ORDER, elementHref } from '@/components/elemental/navigation';
import { ELEMENTS, type ElementId } from '@/constants';

/**
 * The four elements as square inventory slots (`.ds-slot`) in each one's own
 * colour; the one you are in is lit. The links are the same links as
 * before (`aria-current` marks the page); only what surrounds them is new.
 */
export function ElementoPortais({ id }: { id: ElementId }) {
  return <nav className="elemento-portais" aria-label="Trocar elemento">
    {ELEMENT_ORDER.map((item, ordem) => <Link
      key={item}
      to={elementHref(item)}
      className="elemento-portal"
      data-element={item}
      aria-current={item === id ? 'page' : undefined}
      style={{ '--ordem': ordem } as CSSProperties}
    >
      <span className="ds-slot elemento-orbe" aria-hidden="true"><ElementIcon element={item} size={30} /></span>
      <span className="elemento-portal-nome">{ELEMENTS[item].name}</span>
    </Link>)}
  </nav>;
}

export default ElementoPortais;
