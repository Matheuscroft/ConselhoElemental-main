import type { ElementId } from '@/types';
import './joia-mini.css';

/** A joia de uma estação em miniatura, na cor do elemento dela: a mesma que marca o começo dela na roda do ano. Decorativa: o nome da estação fica ao lado. */
export function JoiaMini({ elemento, className = '' }: { readonly elemento: ElementId; readonly className?: string }) {
  return <i className={`joia-mini ${className}`.trim()} data-element={elemento} aria-hidden="true" />;
}
