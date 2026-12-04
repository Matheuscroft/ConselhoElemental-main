import { LinkComTransicao } from '@/components/motion/TransicaoDePagina';
import { ElementIcon } from '@/components/elemental/ArcaneIcon';
import { PILARES_HOME, elementReturnHref } from '@/components/elemental/navigation';
import { ELEMENTS, type ElementId } from '@/constants';
import './trilha-pilares.css';

/**
 * Where you are inside Pilares: Pilares › element › area. Every step above the
 * current one is a link back, so the three levels read as one place.
 */
export function TrilhaPilares({ elemento, area, busca }: { elemento: ElementId; area?: string; busca?: string }) {
  const nome = ELEMENTS[elemento].name;
  return <nav className="trilha-pilares" aria-label="Caminho em Pilares" data-element={elemento}>
    <ol>
      <li><LinkComTransicao to={PILARES_HOME}>Pilares</LinkComTransicao></li>
      <li>{area
        ? <LinkComTransicao to={elementReturnHref(elemento, busca)}><ElementIcon element={elemento} size={16} />{nome}</LinkComTransicao>
        : <span aria-current="page"><ElementIcon element={elemento} size={16} />{nome}</span>}</li>
      {area ? <li><span aria-current="page">{area}</span></li> : null}
    </ol>
  </nav>;
}

export default TrilhaPilares;
