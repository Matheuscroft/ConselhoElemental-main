import { useId, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { ElementIcon } from '@/components/elemental/ArcaneIcon';
import { GlifoArea } from '@/components/elemental/GlifoArea';
import { glifoDaArea } from '@/components/elemental/glifos-area';
import { RevealPanel } from '@/components/motion/RevealPanel';
import { ELEMENTS } from '@/constants';
import type { Area, ElementId } from '@/types';
import { DOMAIN_ELEMENTS } from '@/components/domains/DomainPresentation';
import { vidroRef } from '@/lib/design/vidro-cartao';
import { Escudo } from './BrasaoArea';

interface Props {
  areas: Area[];
  scores: { areaId: string; score: number; taskCount: number }[];
  selectedElement: ElementId | null;
  expanded?: ElementId | null;
  searching: boolean;
  returnSearch: string;
  onExpand: (element: ElementId | null) => void;
}
const format = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const COLUNAS = 3;

/**
 * The land map: one crest per element, and its areas as shields in three columns.
 * Touching the element's crest (or its heading) fans its areas out; the chosen
 * shield opens the area like before. A brass ribbon on a shield means the area
 * belongs to everyone (Matheus, 01/12/2026): there is nothing to link, every shield is lit.
 */
export function LequeDeBrasoes({ areas, scores, selectedElement, expanded, searching, returnSearch, onExpand }: Props) {
  const instance = useId();
  const revealResults = searching || !!selectedElement;
  const groups = DOMAIN_ELEMENTS.map(element => ({ element, areas: areas.filter(area => area.elementId === element) })).filter(group => group.areas.length);
  const scoreById = new Map(scores.map(score => [score.areaId, score]));

  return <div className="domain-catalogue dom-leque">
    <div className="domain-catalogue-tools"><p>{!areas.length ? 'Nenhuma área corresponde aos filtros atuais.' : revealResults ? 'Toque em um brasão para abrir a área.' : 'Toque no brasão de um elemento para filtrar e abrir suas áreas.'}</p></div>
    <div className="domain-catalogue-groups">{groups.map(group => {
      const open = revealResults || expanded === group.element;
      const panelId = `${instance}-${group.element}`;
      const title = <><Escudo><ElementIcon element={group.element} size={26} /></Escudo><span><strong>{ELEMENTS[group.element].name}</strong><small>{group.areas.length} {group.areas.length === 1 ? 'área' : 'áreas'}</small></span></>;
      return <section key={group.element} ref={vidroRef} className="domain-catalogue-group dom-leque-grupo material-vidro" data-element={group.element} data-open={open} style={{ '--catalogue-accent': `var(--element-${group.element})` } as CSSProperties}>
        {searching ? <h3 className="domain-catalogue-heading dom-leque-cabeca">{title}</h3> : <h3><button type="button" className="domain-catalogue-heading dom-leque-cabeca" aria-expanded={open} aria-controls={panelId} aria-label={selectedElement ? `${ELEMENTS[group.element].name}: mostrar todos os elementos` : `${ELEMENTS[group.element].name}: filtrar e abrir as áreas`} onClick={() => onExpand(selectedElement ? null : group.element)}>{title}<ChevronDown size={19} aria-hidden="true" /></button></h3>}
        <RevealPanel id={panelId} open={open}><div className="domain-catalogue-content"><ul className="dom-leque-grade">{group.areas.map((area, position) => {
          const score = scoreById.get(area.id);
          const tasks = score?.taskCount || 0;
          return <li key={area.id} className="dom-brasao-item" style={{ '--i': position, '--col': position % COLUNAS, '--lin': Math.floor(position / COLUNAS) } as CSSProperties}>
            <Link to={`/dominios/${area.id}`} state={{ domainsReturnSearch: returnSearch }} className="dom-brasao" data-ativo="" aria-label={`Abrir ${area.name}, ${format(score?.score || 0)} pts · ${tasks} encargos${area.isCustom ? ' · Personalizada' : ''}`}>
              <Escudo ativo>{glifoDaArea(area.id) ? <GlifoArea areaId={area.id} size={24} ativo /> : <ElementIcon element={area.elementId} size={24} />}</Escudo>
              <strong>{area.name}</strong>
              <small>{tasks > 0 ? `${tasks} ${tasks === 1 ? 'encargo' : 'encargos'}` : 'sem encargos'}</small>
            </Link>
          </li>;
        })}</ul></div></RevealPanel>
      </section>;
    })}</div>
  </div>;
}
