import type { CSSProperties } from 'react';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import type { ElementId } from '@/types';

const NOMES: Record<ElementId, string> = { fogo: 'Fogo', terra: 'Terra', agua: 'Água', ar: 'Ar' };
/** Disco e glifo, em px, de cada tamanho. */
const MEDIDAS = { filtro: [32, 16], aba: [40, 20], vazio: [64, 32] } as const;

export interface SeloElementalProps {
  element: ElementId;
  size?: keyof typeof MEDIDAS;
  /** Diâmetro do disco em px quando o tamanho nomeado não serve (o glifo acompanha, na metade). */
  diametro?: number;
  ativo?: boolean;
  desabilitado?: boolean;
  /** Mostra o nome do elemento sob o disco. */
  rotulo?: boolean;
  /** Nome acessível; padrão é o nome do elemento. */
  label?: string;
  /** O nome já está dito ao lado (ou no invólucro): o selo fica só como ornamento. */
  decorativo?: boolean;
  /** Selo sobre superfície elevada: anel mais claro. */
  sobreElevada?: boolean;
}

/**
 * Medalhão redondo com o glifo do elemento. O estado ativo também pode vir do invólucro
 * (aria-selected, aria-pressed ou aria-current); a cor sozinha nunca diz o elemento: há glifo e nome.
 */
export function SeloElemental({ element, size = 'aba', diametro, ativo = false, desabilitado = false, rotulo = false, label, decorativo = false, sobreElevada = false }: SeloElementalProps) {
  const [disco, glifo] = MEDIDAS[size];
  const d = diametro ?? disco;
  const g = diametro ? Math.round(diametro / 2) : glifo;
  const nome = label ?? NOMES[element];
  const estilo = { '--md-d': `${d}px`, '--md-cor': `var(--element-${element})` } as CSSProperties;
  const mudo = decorativo || rotulo;
  const medalhao = <span
    className={`ds-medalhao${sobreElevada ? ' ds-medalhao--sobre-elevada' : ''}`}
    data-element={element}
    data-size={size}
    data-ativo={ativo ? '' : undefined}
    data-desabilitado={desabilitado ? '' : undefined}
    style={estilo}
    role={mudo ? undefined : 'img'}
    aria-label={mudo ? undefined : nome}
    aria-hidden={mudo ? true : undefined}
  >
    <span className="ds-medalhao-feixe" aria-hidden="true" />
    <ArcaneIcon name={element} size={g} semOrnamento style={{ color: 'var(--md-cor)' }} />
    <ArcaneIcon name={element} size={g} semOrnamento className="ds-medalhao-glifo-ativo" style={{ color: 'rgb(var(--el-canvas))' }} />
    <span className="ds-medalhao-gema" aria-hidden="true" />
  </span>;
  if (!rotulo) return medalhao;
  return <span className="ds-medalhao-conjunto">{medalhao}<span className="ds-medalhao-nome">{nome}</span></span>;
}

export default SeloElemental;
