import type { CSSProperties } from 'react';
import { LinkComTransicao } from '@/components/motion/TransicaoDePagina';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { areaHref } from '@/components/elemental/navigation';
import { transicaoDaArea } from '@/components/pilares/transicao';
import type { ElementId } from '@/constants';
import { ElementoSigilo } from './ElementoSigilo';

const formatar = (valor: number) => valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 });

export interface ElementoRunaProps {
  readonly elemento: ElementId;
  readonly nomeDoElemento: string;
  readonly areaId: string;
  readonly nome: string;
  readonly descricao?: string;
  readonly ativa: boolean;
  readonly pontos: number;
  readonly rituais: number;
  readonly subareas: number;
  /** The area's share of the strongest area of the element, 0 to 1. */
  readonly fracao: number;
  /** Position in the list, for the cascade of the arrival. */
  readonly ordem: number;
  /** The element page's own filters, so the way back finds them again. */
  readonly busca?: string;
}

/**
 * An area of life as a rune: its sigil (its own glyph inside the ring of its
 * share of the points), the name, a line of description and its numbers, all in
 * sight. The whole rune is one link: one touch goes into the area.
 */
export function ElementoRuna({ elemento, nomeDoElemento, areaId, nome, descricao, ativa, pontos, rituais, subareas, fracao, ordem, busca = '' }: ElementoRunaProps) {
  return <LinkComTransicao
    to={areaHref(elemento, areaId)}
    state={{ elementoBusca: busca }}
    className="elemento-runa ds-pane"
    data-element={elemento}
    data-ativa={ativa ? '' : undefined}
    data-luz
    style={{ '--ordem': ordem } as CSSProperties}
  >
    <ElementoSigilo elemento={elemento} nome={nome} fracao={fracao} ativa={ativa} areaId={areaId} />
    <span className="elemento-runa-titulo">
      <strong style={{ viewTransitionName: transicaoDaArea(areaId) }}>{nome}</strong>
      <small className="elemento-runa-estado">{ativa ? 'Com registros' : 'Ainda sem registros'}</small>
      <span className="elemento-runa-descricao">{descricao || `Uma área da sua jornada em ${nomeDoElemento}.`}</span>
      <span className="elemento-runa-dados">
        <span><strong>{formatar(pontos)}</strong> {pontos === 1 ? 'ponto' : 'pontos'}</span>
        <span><strong>{rituais}</strong> {rituais === 1 ? 'encargo' : 'encargos'}</span>
        <span><strong>{subareas}</strong> {subareas === 1 ? 'subárea' : 'subáreas'}</span>
      </span>
    </span>
    <ArcaneIcon className="elemento-runa-seta" name="chevron" size={16} />
  </LinkComTransicao>;
}

export default ElementoRuna;
