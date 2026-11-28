import type { CSSProperties } from 'react';
import { glifoDaArea, tamanhoMinimoGlifo } from './glifos-area';

/**
 * Glifo de uma área da vida, solto (sem disco), na cor do texto com opacidade .85. Fica depois do selo do elemento e
 * antes do nome. Devolve null quando a área não tem glifo (personalizada ou desconhecida) ou quando o tamanho pedido é
 * menor que o mínimo da área (16 px; 20 px em Família, Comunidade, Arte e Tecnologia): nesses casos só o nome fica.
 * Subárea mostra o glifo da área-mãe. É decorativo: o nome ao lado diz a área.
 */
export function GlifoArea({ areaId, size = 20, ativo = false, className = '', style }: {
  areaId: string | null | undefined;
  size?: 16 | 20 | 24;
  ativo?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const glifo = glifoDaArea(areaId);
  if (!glifo || size < tamanhoMinimoGlifo(areaId)) return null;
  const pequeno = size <= 16;
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={pequeno ? 2 : 1.5} strokeLinecap="round" strokeLinejoin="round" className={`glifo-area ${className}`.trim()} style={{ display: 'inline-block', verticalAlign: '-0.3em', flexShrink: 0, opacity: 0.85, ...style }} aria-hidden="true" focusable="false">
      {!pequeno && glifo.ornamento ? <path d={glifo.ornamento} strokeWidth={1} opacity={0.55} fill="none" /> : null}
      <path d={glifo.traco} />
      {ativo && glifo.nucleo ? <path d={glifo.nucleo} fill="currentColor" /> : null}
    </svg>
  );
}

export default GlifoArea;
