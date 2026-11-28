import type { CSSProperties } from 'react';
import { SeloElemental } from '@/components/elemental/SeloElemental';
import { ACENTO, TINTA } from '@/lib/design/palette';
import type { Carta } from './CartasDeFeitico';

/**
 * Suggestions as a hand of spell cards, fanned and scrolling sideways (the touch is the same as a pill's: it hands back the
 * card's value). Each card is 96 x 128: the veil of its element, the seal and the text. The chosen one rises and takes a
 * brass frame. The fan opens once, by rotation; reduced motion shows it already open. It holds no state and creates nothing.
 */
export function LequeDeCartas<T>({ titulo, cartas, ativa, onEscolher }: { titulo: string; cartas: readonly Carta<T>[]; ativa: string | null; onEscolher: (valor: T) => void }) {
  const meio = (cartas.length - 1) / 2;
  return (
    <section className="cr-cartas-secao" aria-label={titulo}>
      <header><h4>{titulo}</h4></header>
      <div className="cr-leque">
        {cartas.map((carta, i) => {
          const p = i - meio;
          const estilo = {
            '--i': i, '--rot': `${meio > 0 ? (p / meio) * 12 : 0}deg`, '--lift': `${Math.round(p * p * 3)}px`,
            ...(carta.elemento ? { '--carta-cor': ACENTO[carta.elemento], '--carta-tinta': TINTA[carta.elemento] } : {}),
          } as CSSProperties;
          return (
            <button key={carta.chave} type="button" className="cr-carta" data-ativa={ativa === carta.chave || undefined} aria-pressed={ativa === carta.chave}
              aria-label={carta.texto} title={carta.texto} style={estilo} onClick={() => onEscolher(carta.valor)}>
              {carta.elemento ? <SeloElemental element={carta.elemento} diametro={40} decorativo /> : <span className="cr-carta-vazio" aria-hidden="true" />}
              <span className="cr-carta-texto" aria-hidden="true">{carta.texto}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default LequeDeCartas;
