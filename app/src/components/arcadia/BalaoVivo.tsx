import type { ComponentProps } from 'react';
import { PecaViva } from '@/components/foco/PecaViva';

const carregar = () => import('./balao-cena').then(modulo => modulo.montarBalao);

/** O balão em desenho, para a barra de foco e para onde não há WebGL. */
export function BalaoSimples({ correndo }: { correndo: boolean }) {
  return <svg className="tp-simples" viewBox="0 0 80 112" aria-hidden="true" focusable="false">
    <path d="M40 4C21 4 8 18 8 35c0 18 17 28 25 42h14c8-14 25-24 25-42C72 18 59 4 40 4z" fill="#2350b4" stroke="#e0b15a" strokeWidth="2" />
    <path d="M40 4c-8 6-13 18-13 31 0 17 7 28 10 42h6c3-14 10-25 10-42 0-13-5-25-13-31z" fill="#f3e6c8" /><path d="M9 40c10 6 52 6 62 0" fill="none" stroke="#e0b15a" strokeWidth="4" />
    <path d="M34 77l2 14M46 77l-2 14" stroke="#e6d3a6" strokeWidth="1.6" /><path d="M31 91h18l-2.5 15h-13z" fill="#a9743c" stroke="#e0b15a" strokeWidth="1.6" strokeLinejoin="round" />
    {correndo && <path d="M40 74c5 6 4 12 0 13c-4-1-5-7 0-13z" fill="#ffb03a" />}
  </svg>;
}

/** O balão vivo: `fracao` é a altura do voo e `forca`, quanto do limite do dia já foi (sem limite, não há corda). */
export function BalaoVivo(props: Omit<ComponentProps<typeof PecaViva>, 'carregar' | 'simples'>) {
  return <PecaViva {...props} carregar={carregar} simples={<BalaoSimples correndo={props.correndo} />} />;
}
