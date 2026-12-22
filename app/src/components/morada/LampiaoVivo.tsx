import type { ComponentProps } from 'react';
import { PecaViva } from '@/components/foco/PecaViva';

const carregar = () => import('./lampiao-cena').then(modulo => modulo.montarLampiao);

/** O lampião em desenho, para onde não há WebGL: a vela desce com o tempo. */
export function LampiaoSimples({ fracao, correndo }: { fracao: number; correndo: boolean }) {
  const topo = 74 - 34 * (1 - Math.min(1, Math.max(0, fracao)));
  return <svg className="mv-lampiao-simples" viewBox="0 0 80 112" aria-hidden="true" focusable="false">
    <circle cx="40" cy="8" r="5" fill="none" stroke="#e0b15a" strokeWidth="2" /><path d="M34 13h12v7H34z" fill="#a9742c" /><path d="M34 20h12l20 14H14z" fill="#2b478c" stroke="#e0b15a" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M18 34h44v52H18z" fill="#ffb45a" fillOpacity={correndo ? .2 : .06} stroke="#e0b15a" strokeWidth="2" /><path d={`M33 ${topo}h14V84H33z`} fill="#eadfc6" />
    <path d={`M40 ${topo - 18}c6 8 6 15 0 17c-6-2-6-9 0-17z`} fill={correndo ? '#ffb03a' : '#5f8dff'} /><path d="M12 86h56l4 12H8z" fill="#a9742c" stroke="#e0b15a" strokeWidth="1.4" />
  </svg>;
}

/** O lampião vivo: `fracao` é o tempo (a vela) e `forca` é o que já foi feito (a chama). */
export function LampiaoVivo(props: Omit<ComponentProps<typeof PecaViva>, 'carregar' | 'simples'>) {
  return <PecaViva {...props} carregar={carregar} simples={<LampiaoSimples fracao={props.fracao} correndo={props.correndo} />} />;
}
