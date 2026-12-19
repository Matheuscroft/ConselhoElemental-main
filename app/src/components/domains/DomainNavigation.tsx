import { ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';
import { LinkComTransicao } from '@/components/motion/TransicaoDePagina';
import type { Area } from '@/types';
import { ELEMENTS } from '@/constants';
import { DOMAIN_ELEMENTS } from './DomainPresentation';
import { focusDomainSection } from './navigation';
import { areaHref } from '@/components/elemental/navigation';
import { Seletor } from '@/components/ui/Seletor';

export function DomainSectionJump({ target, children }: { target: string; children: React.ReactNode }) {
  return <button type="button" className="domain-section-jump" onClick={() => focusDomainSection(target)}>{children}<ArrowDown size={16} aria-hidden="true" /></button>;
}

export function DomainAreaNavigator({ areas, current, returnSearch, onSelect }: { areas: Area[]; current: Area; returnSearch: string; onSelect: (id: string) => void }) {
  const siblings = areas.filter(area => area.elementId === current.elementId);
  const index = siblings.findIndex(area => area.id === current.id);
  const previous = siblings[index - 1];
  const next = siblings[index + 1];
  return <nav className="domain-area-navigator ds-moldura" data-element={current.elementId} aria-label="Navegar entre áreas">
    <h2 className="ds-titulo-ornado"><label htmlFor="domain-area-switch">Ir para outra área</label></h2>
    <Seletor id="domain-area-switch" rotulo="Ir para outra área" opcoes={DOMAIN_ELEMENTS.flatMap(element => areas.filter(area => area.elementId === element).map(area => ({ valor: area.id, rotulo: area.name, detalhe: ELEMENTS[element].name })))} value={current.id} onChange={onSelect} />
    <div className="domain-neighbors">
      {previous ? <LinkComTransicao to={areaHref(previous.elementId, previous.id)} state={{ elementoBusca: returnSearch }} aria-label={`Área anterior: ${previous.name}`}><ArrowLeft size={17} aria-hidden="true" /><span>{previous.name}</span></LinkComTransicao> : <span />}
      <small>{index + 1} de {siblings.length} em {ELEMENTS[current.elementId].name}</small>
      {next ? <LinkComTransicao to={areaHref(next.elementId, next.id)} state={{ elementoBusca: returnSearch }} aria-label={`Próxima área: ${next.name}`}><span>{next.name}</span><ArrowRight size={17} aria-hidden="true" /></LinkComTransicao> : <span />}
    </div>
  </nav>;
}
