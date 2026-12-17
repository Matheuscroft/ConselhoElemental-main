import { useId } from 'react';
import { CONTORNO_DO_VIDRO, areiaDeBaixo, areiaDeCima, contornoDaAreia } from '@/lib/foco/ampulheta';

/** A ampulheta em desenho: no mini-player, no carregamento e onde não há WebGL. Pega a cor de `--foco-cor`. */
export function AmpulhetaSimples({ fracao, correndo = false, className = '' }: { fracao: number; correndo?: boolean; className?: string }) {
  const id = useId(), cima = areiaDeCima(fracao), baixo = areiaDeBaixo(fracao);
  return <svg className={`foco-ampulheta-simples ${className}`} viewBox="-1.35 -1.95 2.7 3.9" aria-hidden="true" focusable="false" data-correndo={correndo || undefined}>
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#efd08a" /><stop offset="1" stopColor="#8d6427" /></linearGradient></defs>
    <g className="foco-as-areia">{cima && <path d={contornoDaAreia(cima, -1)} />}{baixo && <path d={contornoDaAreia(baixo, 1)} />}{cima && <line x1="0" x2="0" y1="0" y2={baixo?.centro ?? 1.5} />}</g>
    <path className="foco-as-vidro" d={CONTORNO_DO_VIDRO} />
    <g fill={`url(#${id})`}><rect x="-1.2" y="-1.8" width="2.4" height=".3" rx=".1" /><rect x="-1.2" y="1.5" width="2.4" height=".3" rx=".1" /><rect x="-1.08" y="-1.5" width=".1" height="3" /><rect x=".98" y="-1.5" width=".1" height="3" /></g>
  </svg>;
}
