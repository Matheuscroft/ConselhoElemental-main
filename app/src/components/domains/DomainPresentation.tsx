import { useState, type CSSProperties } from 'react';
import { ElementIcon } from '@/components/elemental/ArcaneIcon';
import { ELEMENTS, type ElementId } from '@/constants';
import type { Area } from '@/types';
import { transicaoDaArea } from '@/components/pilares/transicao';
import { RunasVaziasDominios } from '@/components/dominios/RunasVaziasDominios';

export const DOMAIN_ELEMENTS: ElementId[] = ['terra', 'fogo', 'agua', 'ar'];
const TINTS = { terra: '151 192 144', fogo: '245 162 109', agua: '125 207 229', ar: '197 223 229' };
const tint = (id: ElementId) => ({ '--domain-tint': TINTS[id] } as CSSProperties);

function DomainArt({ element }: { element: ElementId }) {
  const [failed, setFailed] = useState(false);
  return failed ? <ElementIcon element={element} size={80} /> : <img src={`/sanctuary/elements/${element}-v1.webp`} alt="" width={240} height={240} loading="lazy" onError={() => setFailed(true)} />;
}

export function DomainShowcase({ area, taskCount, habitCount, subareaCount }: { area: Area; taskCount: number; habitCount: number; subareaCount: number }) {
  // The area's sphere (its art, lit by its element) stays; the name and the line under it are the guide's header.
  // The title shares its transition name with the area's rune. The three figures sit between two threads.
  return <div className="dom-showcase-cena" data-element={area.elementId}><span className="dom-showcase-luz" aria-hidden="true" />
  <section className="domain-showcase" style={tint(area.elementId)} aria-label={`Resumo de ${area.name}`}>
    <div className="domain-showcase-cover"><span className="domain-showcase-orbit" aria-hidden="true" /><span className="domain-showcase-art" aria-hidden="true"><DomainArt element={area.elementId} /></span></div>
    <header className="ds-topo-guia domain-showcase-topo">
      <p className="domain-showcase-elemento"><ElementIcon element={area.elementId} size={20} />{ELEMENTS[area.elementId].name}{area.isCustom ? ' · Área personalizada' : ''}</p>
      <h1 style={{ viewTransitionName: transicaoDaArea(area.id) }}>{area.name}</h1>
      <p>{area.description || `Um espaço de ${ELEMENTS[area.elementId].name} para organizar suas atividades e subáreas.`}</p>
    </header>
    <dl className="domain-showcase-numeros"><div><dt>Encargos na área</dt><dd>{taskCount}</dd></div><div><dt>Ciclos na área</dt><dd>{habitCount}</dd></div><div><dt>Subáreas</dt><dd>{subareaCount}</dd></div></dl>
  </section></div>;
}

export function DomainEmpty({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="domain-empty dom-vazio ds-convite"><RunasVaziasDominios /><h3>{title}</h3>{children}</div>;
}
