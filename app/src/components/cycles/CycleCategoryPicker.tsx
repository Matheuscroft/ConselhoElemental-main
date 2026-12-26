import { useState, type CSSProperties } from 'react';
import { ELEMENTS } from '@/constants';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { GlifoArea } from '@/components/elemental/GlifoArea';
import { ACENTO, ELEMENTOS, type ElementoId } from '@/lib/design/palette';
import type { Area } from '@/types';
import './area-picker.css';

/**
 * Where a thing is born: its area, and its subarea when the area has them. The area is the choice; the element only
 * narrows the list (four small tabs), so nothing can be created with an element and no area. Leaving the area out is a
 * choice of its own ("Sem área"): the thing goes without a category and can be given one later. Controlled: it creates nothing.
 */
export function CycleCategoryPicker({ areas, areaId, onArea, subareas = [], subareaId = null, onSubarea, rotulo = 'Em que área isso entra?', rotuloOculto = false }: {
  /** Top-level areas, built-in and the person's own. */
  areas: readonly Area[];
  /** The chosen area, or `null` for "Sem área". */
  areaId: string | null;
  onArea: (area: Area | null) => void;
  /** The subareas of the chosen area, when the caller offers them. */
  subareas?: readonly Area[];
  subareaId?: string | null;
  onSubarea?: (subarea: Area | null) => void;
  /** The question on top. */
  rotulo?: string;
  /** The step already asks it out loud: the question stays for screen readers only. */
  rotuloOculto?: boolean;
}) {
  const escolhida = areaId ? areas.find((area) => area.id === areaId) ?? null : null;
  const [filtro, setFiltro] = useState<ElementoId>(escolhida?.elementId ?? 'terra');
  // An area chosen from outside (a suggestion card) brings its element's tab with it: adjusted while rendering, not in an effect.
  const [elementoVisto, setElementoVisto] = useState<ElementoId | null>(escolhida?.elementId ?? null);
  if (escolhida && escolhida.elementId !== elementoVisto) { setElementoVisto(escolhida.elementId); setFiltro(escolhida.elementId); }
  const doFiltro = areas.filter((area) => area.elementId === filtro);
  const cor = ACENTO[filtro];
  return (
    <fieldset className="area-picker" style={{ '--acento': cor } as CSSProperties}>
      <legend className={rotuloOculto ? 'sr-only' : undefined}>{rotulo}</legend>
      <button type="button" className="ap-sem" aria-pressed={!escolhida} onClick={() => onArea(null)}>
        <strong>Sem área</strong><span>vai sem categoria; dá para escolher depois</span>
      </button>
      <div className="ap-filtro" role="group" aria-label="Mostrar as áreas de um elemento">
        {ELEMENTOS.map((el) => (
          <button key={el} type="button" aria-pressed={filtro === el} style={{ '--acento': ACENTO[el] } as CSSProperties} onClick={() => setFiltro(el)}>
            <ArcaneIcon name={el} size={16} />{ELEMENTS[el].name}
            {escolhida?.elementId === el ? <span className="sr-only"> (área escolhida aqui)</span> : null}
          </button>
        ))}
      </div>
      <div className="ap-areas" data-element={filtro} role="group" aria-label={`Áreas de ${ELEMENTS[filtro].name}`}>
        {doFiltro.map((area, i) => (
          <button key={area.id} type="button" aria-pressed={areaId === area.id} style={{ '--i': i } as CSSProperties} onClick={() => onArea(areaId === area.id ? null : area)}>
            <GlifoArea areaId={area.id} style={{ marginInlineEnd: 6 }} />{area.name}
          </button>
        ))}
      </div>
      {escolhida && onSubarea && subareas.length > 0 ? (
        <div className="ap-sub" data-element={escolhida.elementId} style={{ '--acento': ACENTO[escolhida.elementId] } as CSSProperties}>
          <h4>Subárea de {escolhida.name} <small>opcional</small></h4>
          <div className="ap-areas" role="group" aria-label={`Subáreas de ${escolhida.name}`}>
            {subareas.map((sub, i) => (
              <button key={sub.id} type="button" aria-pressed={subareaId === sub.id} style={{ '--i': i } as CSSProperties} onClick={() => onSubarea(subareaId === sub.id ? null : sub)}>{sub.name}</button>
            ))}
          </div>
        </div>
      ) : null}
      <p className="ap-escolha" aria-live="polite">
        {escolhida ? <>Vai para <strong>{ELEMENTS[escolhida.elementId].name} · {escolhida.name}{subareas.find((s) => s.id === subareaId) ? ` · ${subareas.find((s) => s.id === subareaId)!.name}` : ''}</strong></> : <>Vai <strong>sem área</strong></>}
      </p>
    </fieldset>
  );
}
