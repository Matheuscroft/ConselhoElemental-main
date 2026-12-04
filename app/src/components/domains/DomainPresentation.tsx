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
  // The one real pane of glass of the detail (`.ds-glass-float`, no blur of its own), lit from behind by the area's element.
  // Everything is in sight: nothing to unfold before reading the area. The title shares its transition name with the area's rune.
  return <div className="dom-showcase-cena" data-element={area.elementId}><span className="dom-showcase-luz" aria-hidden="true" />
  <section className="domain-showcase dom-painel ds-glass-float" data-luz style={tint(area.elementId)} aria-label={`Resumo de ${area.name}`}>
    <div className="domain-showcase-cover"><span className="domain-showcase-orbit" aria-hidden="true" /><span className="domain-showcase-art" aria-hidden="true"><DomainArt element={area.elementId} /></span>
      <div className="domain-showcase-title"><p><ElementIcon element={area.elementId} size={20} />{ELEMENTS[area.elementId].name}{area.isCustom ? ' · Área personalizada' : ''}</p><h1 style={{ viewTransitionName: transicaoDaArea(area.id) }}>{area.name}</h1></div>
    </div>
    <div className="domain-showcase-detail">
      <p>{area.description || `Um espaço de ${ELEMENTS[area.elementId].name} para organizar suas atividades e subáreas.`}</p>
      <dl><div><dt>Encargos na área</dt><dd>{taskCount}</dd></div><div><dt>Ciclos na área</dt><dd>{habitCount}</dd></div><div><dt>Subáreas</dt><dd>{subareaCount}</dd></div></dl>
    </div>
  </section></div>;
}

export function DomainEmpty({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="domain-empty dom-vazio"><RunasVaziasDominios /><h3>{title}</h3>{children}</div>;
}
