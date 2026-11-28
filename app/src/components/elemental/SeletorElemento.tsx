import { useRef, type CSSProperties, type KeyboardEvent } from 'react';
import { ElementStackSlider } from '@/components/cycles/ElementStackSlider';
import { SeloElemental } from '@/components/elemental/SeloElemental';
import { ELEMENTS } from '@/constants';
import type { ElementId } from '@/types';
import './seletor-elemento.css';

const ORDEM: readonly ElementId[] = ['terra', 'fogo', 'agua', 'ar'];

export interface SeletorElementoProps {
  valor: ElementId | null;
  onChange: (elemento: ElementId | null) => void;
  /** Allows clearing: the chosen element can be tapped again (compact) or "Sem elemento" shows (large). */
  opcional?: boolean;
  /** A subset of the four elements; the order stays Terra, Fogo, Água, Ar. */
  elementos?: readonly ElementId[];
  /** "grande" is the approved vertical stack; "compacta" is four seals in a row with the name below. */
  variante?: 'grande' | 'compacta';
  /** Accessible name of the group. */
  rotulo?: string;
}

/**
 * The one element chooser, in two sizes. Large: the vertical stack (the element in view is the chosen one).
 * Compact: four seals, each with its visible name, a radiogroup (arrows move and choose). The compact group writes
 * `--selo-wash` (the chosen element's colour) on itself and `data-elemento`, so a parent can wash with `:has()`.
 */
export function SeletorElemento({ valor, onChange, opcional = false, elementos, variante = 'compacta', rotulo = 'Elemento' }: SeletorElementoProps) {
  const lista = elementos && elementos.length > 0 ? ORDEM.filter((id) => elementos.includes(id)) : ORDEM;
  const refs = useRef(new Map<ElementId, HTMLButtonElement>());

  if (variante === 'grande') {
    return <ElementStackSlider elemento={valor} onElemento={onChange} semConfirmar elementos={lista} permitirLimpar={opcional} />;
  }

  const foco = valor && lista.includes(valor) ? valor : lista[0];
  const mover = (id: ElementId) => { onChange(id); refs.current.get(id)?.focus(); };
  const aoTeclar = (evento: KeyboardEvent<HTMLDivElement>) => {
    const passo = evento.key === 'ArrowRight' || evento.key === 'ArrowDown' ? 1 : evento.key === 'ArrowLeft' || evento.key === 'ArrowUp' ? -1 : 0;
    if (!passo) return;
    evento.preventDefault();
    const i = lista.indexOf(valor ?? foco);
    mover(lista[(i + passo + lista.length) % lista.length]);
  };
  const estilo = { '--selo-wash': valor ? `var(--element-${valor})` : 'transparent', '--sel-n': lista.length } as CSSProperties;

  return (
    <div className="seletor-elemento" role="radiogroup" aria-label={rotulo} data-variante="compacta" data-elemento={valor ?? undefined} style={estilo} onKeyDown={aoTeclar}>
      {lista.map((id) => {
        const ativo = valor === id;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={ativo}
            tabIndex={id === foco ? 0 : -1}
            className="ds-medalhao-botao seletor-elemento-item"
            ref={(no) => { if (no) refs.current.set(id, no); else refs.current.delete(id); }}
            onClick={() => onChange(ativo && opcional ? null : id)}
          >
            <SeloElemental element={id} size="aba" ativo={ativo} rotulo label={ELEMENTS[id].name} />
          </button>
        );
      })}
    </div>
  );
}

export default SeletorElemento;
