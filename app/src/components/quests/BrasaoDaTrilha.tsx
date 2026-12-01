import type { CSSProperties } from 'react';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import type { ElementId } from '@/types';
import { marcosDaTrilha } from './CartaDeTrilha';
import './brasao-da-trilha.css';

const NOMES: Record<ElementId, string> = { fogo: 'Fogo', terra: 'Terra', agua: 'Água', ar: 'Ar' };
/** The hexagon of the victory seal (viewBox 160 x 180), shared by the crest and the final seal. */
export const HEXAGONO = 'm80 10 60 35v70l-60 35-60-35V45Z';

/**
 * The crest of the trail: where you are, in one glance. A hexagonal shield with the current step, the kind and element, "Etapa N de M"
 * and a row of diamonds (gold done, element outline for the current one, brass outline for what is left). Not a button, and it
 * moves only once, on entering. A complete trail turns it gold. A plain function, no hooks.
 */
export function BrasaoDaTrilha({ tipo, element, done, total }: { tipo: 'jornada' | 'obra'; element: ElementId; done: number; total: number }) {
  const completa = total > 0 && done >= total;
  const { marcos, feitos } = marcosDaTrilha(done, total);
  const atual = Math.min(done + 1, Math.max(total, 1));
  return <div className="tr-brasao" data-completa={completa ? '' : undefined} data-element={element}>
    <svg className="tr-brasao-escudo" viewBox="0 0 160 180" aria-hidden="true" focusable="false">
      <path className="tr-brasao-fundo" d={HEXAGONO} />
      <path className="tr-brasao-filete" d="m80 22 49 28v62l-49 28-49-28V50Z" />
      <path className="tr-brasao-traco" d={HEXAGONO} />
    </svg>
    <span className="tr-brasao-miolo" aria-hidden="true">
      {completa ? <ArcaneIcon name="conquista" size={28} /> : <><b>{atual}</b><small>de {total}</small></>}
    </span>
    <div className="tr-brasao-texto">
      <span className="tr-brasao-kicker">{tipo === 'jornada' ? 'Jornada' : 'Grande Obra'} · {NOMES[element]}</span>
      <strong>{completa ? 'Trilha completa' : `Etapa ${atual} de ${total}`}</strong>
      {completa && <span className="tr-brasao-nota">Todos os encargos concluídos</span>}
      {marcos > 0 && <span className="tr-brasao-losangos" aria-hidden="true">
        {Array.from({ length: marcos }, (_, n) => <i key={n} data-marco={n < feitos ? 'feito' : n === feitos && !completa ? 'atual' : 'resta'} style={{ '--n': n } as CSSProperties} />)}
      </span>}
    </div>
    <hr className="ds-filete tr-brasao-filete-base" />
  </div>;
}
