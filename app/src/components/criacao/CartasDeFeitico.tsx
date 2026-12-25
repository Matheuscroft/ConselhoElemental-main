import { useState, type CSSProperties } from 'react';
import { GlifoArea } from '@/components/elemental/GlifoArea';
import { ACENTO, type ElementoId } from '@/lib/design/palette';

export interface Carta<T> {
  chave: string;
  texto: string;
  /** The area whose glyph the card shows. */
  areaId?: string;
  /** The element the card brings, shown as a coloured edge before the touch. */
  elemento?: ElementoId | null;
  valor: T;
}

/** The cards themselves, with no state of their own. */
export function ListaDeCartas<T>({ cartas, ativa, aberta, onEscolher }: { cartas: readonly Carta<T>[]; ativa: string | null; aberta: boolean; onEscolher: (valor: T) => void }) {
  return (
    <div className="cr-cartas" data-aberto={aberta || undefined}>
      {cartas.map((carta, i) => (
        <button key={carta.chave} type="button" className="cr-carta" data-ativa={ativa === carta.chave || undefined} data-element={carta.elemento ?? undefined}
          style={{ '--i': i, ...(carta.elemento ? { '--carta-cor': ACENTO[carta.elemento] } : {}) } as CSSProperties} onClick={() => onEscolher(carta.valor)}>
          {carta.areaId ? <GlifoArea areaId={carta.areaId} size={16} /> : null}{carta.texto}
        </button>
      ))}
    </div>
  );
}

/** Suggestions as spell cards: the glyph of the area and, before the touch, the element each one brings. */
export function CartasDeFeitico<T>({ titulo, cartas, ativa, onEscolher }: { titulo: string; cartas: readonly Carta<T>[]; ativa: string | null; onEscolher: (valor: T) => void }) {
  const [aberta, setAberta] = useState(false);
  return (
    <section className="cr-cartas-secao" aria-label={titulo}>
      <header>
        <h4>{titulo}</h4>
        {cartas.length > 3 ? <button type="button" aria-expanded={aberta} onClick={() => setAberta((v) => !v)}>{aberta ? 'Recolher' : 'Ver todas'}</button> : null}
      </header>
      <ListaDeCartas cartas={cartas} ativa={ativa} aberta={aberta} onEscolher={onEscolher} />
    </section>
  );
}

export default CartasDeFeitico;
