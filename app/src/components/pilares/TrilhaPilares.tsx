import { ArrowLeft } from 'lucide-react';
import { LinkComTransicao } from '@/components/motion/TransicaoDePagina';
import { PILARES_HOME, elementReturnHref } from '@/components/elemental/navigation';
import { ELEMENTS, type ElementId } from '@/constants';
import './trilha-pilares.css';

/**
 * The way back inside Pilares, in the guide style (`ds-trilha` + `ds-elo`):
 * from an element to Pilares, from an area to its element (with the element's own filters).
 */
export function TrilhaPilares({ elemento, area, busca }: { elemento: ElementId; area?: string; busca?: string }) {
  const nome = ELEMENTS[elemento].name;
  return <nav className="ds-trilha trilha-pilares" aria-label="Caminho em Pilares" data-element={elemento} data-area={area ? '' : undefined}>
    {area
      ? <LinkComTransicao className="ds-elo" to={elementReturnHref(elemento, busca)}><ArrowLeft size={16} aria-hidden="true" />{nome}</LinkComTransicao>
      : <LinkComTransicao className="ds-elo" to={PILARES_HOME}><ArrowLeft size={16} aria-hidden="true" />Pilares</LinkComTransicao>}
  </nav>;
}

export default TrilhaPilares;
