import { useRef, type CSSProperties } from 'react';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { SeloElemental } from '@/components/elemental/SeloElemental';
import { ELEMENT_ORDER } from '@/components/elemental/navigation';
import { useChegada } from './useChegada';
import type { ElementId } from '@/constants';
import './equilibrio-elemental.css';

/** What the panel reads of one element; the page already computed it. */
export interface FatiaEquilibrio {
  readonly id: ElementId;
  readonly pontos: number;
  readonly porcentagem: number;
}

const NOMES: Record<ElementId, string> = { terra: 'Terra', fogo: 'Fogo', agua: 'Água', ar: 'Ar' };
const RAIO = 42;
/** A quarter of the ring, in percent, minus the hairline of dark between two sectors. */
const QUARTO = 25;
const VAO = 2;
/** The smallest and the largest a sector swells, relative to its resting size. */
const ESCALA_MIN = 0.86;
const ESCALA_MAX = 1.14;

const formatar = (valor: number) => valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 });

const juntar = (ids: readonly ElementId[]) => {
  const nomes = ids.map((id) => NOMES[id]);
  return nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}` : nomes[0] ?? '';
};

/** The short line under the ring, from the same points the ring swells with. */
function frase(ordenadas: readonly FatiaEquilibrio[]) {
  const maior = Math.max(...ordenadas.map((fatia) => fatia.pontos));
  const menor = Math.min(...ordenadas.map((fatia) => fatia.pontos));
  const lideres = ordenadas.filter((fatia) => fatia.pontos === maior).map((fatia) => fatia.id);
  const fracos = ordenadas.filter((fatia) => fatia.pontos === menor).map((fatia) => fatia.id);
  if (maior === menor) return { lideres, texto: 'Os quatro elementos estão em equilíbrio' };
  return { lideres, texto: `${juntar(lideres)} ${lideres.length > 1 ? 'lideram' : 'lidera'} · ${juntar(fracos)} ${fracos.length > 1 ? 'precisam' : 'precisa'} de atenção` };
}

/**
 * The balance of the four: one ring cut into four sectors, one per element,
 * that swell with the share of points each holds. The leader keeps full light,
 * the others rest a little dimmer; the seal of the leader sits in the middle.
 * Only transform and opacity move. Without points the four quarters are equal
 * and unlit, and the panel asks for the first ritual.
 */
export function EquilibrioElemental({ fatias, total, areasAtivas }: {
  fatias: readonly FatiaEquilibrio[];
  total: number;
  areasAtivas: number;
}) {
  const painelRef = useRef<HTMLDetailsElement>(null);
  const chegou = useChegada(painelRef);
  const vazio = total <= 0;
  const ordenadas = ELEMENT_ORDER.map((id) => fatias.find((fatia) => fatia.id === id) ?? { id, pontos: 0, porcentagem: 0 });
  const maior = Math.max(...ordenadas.map((fatia) => fatia.pontos));
  const { lideres, texto } = frase(ordenadas);
  const dominante = vazio ? null : lideres[0] ?? null;
  const descricao = vazio
    ? 'Balança dos quatro elementos, ainda sem pontos: quatro quartos iguais e apagados'
    : `Balança dos quatro elementos: ${ordenadas.map((fatia) => `${NOMES[fatia.id]} ${formatar(fatia.porcentagem)}%`).join(', ')}. ${texto}`;

  return (
    <details ref={painelRef} className="eq-painel ds-pane" open data-vazio={vazio} data-chegou={chegou}>
      <summary>
        <span>A balança dos quatro</span>
        <small>{formatar(total)} pontos registrados</small>
        <ArcaneIcon name="chevron" size={16} />
      </summary>
      <div className="eq-corpo">
        <div className="eq-anel" role="img" aria-label={descricao}>
          <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">
            <circle className="eq-trilha" cx="60" cy="60" r={RAIO} />
            {ordenadas.map((fatia, indice) => {
              const escala = vazio || maior <= 0 ? 1 : ESCALA_MIN + (ESCALA_MAX - ESCALA_MIN) * (fatia.pontos / maior);
              const estilo = { '--giro': `${indice * 90 - 90 + VAO * 1.8}deg`, '--inchaco': escala.toFixed(3), '--ordem': indice } as CSSProperties;
              return (
                <g key={fatia.id} className="eq-setor" data-element={fatia.id} data-lider={lideres.includes(fatia.id) && !vazio} style={estilo}>
                  <circle className="eq-setor-arco" cx="60" cy="60" r={RAIO} pathLength={100} strokeDasharray={`${QUARTO - VAO} ${100 - QUARTO + VAO}`} />
                </g>
              );
            })}
          </svg>
          <div className="eq-centro" aria-hidden="true">
            {dominante
              ? <SeloElemental element={dominante} diametro={52} decorativo />
              : <ArcaneIcon name="invocar" size={28} />}
          </div>
        </div>

        <div className="eq-leitura">
          {vazio
            ? <p className="eq-frase">Registre rituais para ver o equilíbrio</p>
            : <p className="eq-frase">{texto}</p>}
          <ul className="eq-partes" aria-hidden="true">
            {ordenadas.map((fatia) => (
              <li key={fatia.id} data-element={fatia.id} data-lider={fatia.id === dominante}>
                <SeloElemental element={fatia.id} size="filtro" decorativo />
                <span>{vazio ? '0%' : `${formatar(fatia.porcentagem)}%`}</span>
              </li>
            ))}
          </ul>
        </div>

        <table className="sr-only">
          <caption>Pontos por elemento</caption>
          <thead><tr><th scope="col">Elemento</th><th scope="col">Pontos</th><th scope="col">Parte</th></tr></thead>
          <tbody>
            {ordenadas.map((fatia) => (
              <tr key={fatia.id}><th scope="row">{NOMES[fatia.id]}</th><td>{formatar(fatia.pontos)}</td><td>{formatar(fatia.porcentagem)}%</td></tr>
            ))}
          </tbody>
        </table>

        <p className="eq-nota">{areasAtivas} {areasAtivas === 1 ? 'área ativa' : 'áreas ativas'}. {vazio ? 'Prontas para receber seus registros.' : 'A distribuição mostra onde seus pontos foram registrados.'}</p>
      </div>
    </details>
  );
}

export default EquilibrioElemental;
