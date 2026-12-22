import type { ComponentProps } from 'react';
import { PecaViva } from '@/components/foco/PecaViva';
import { TINTA_DO_ELEMENTO, type Tinta } from '@/lib/atelie/tintas';

const carregar = () => import('./clepsidra-cena').then(modulo => modulo.montarClepsidra);

/** O relógio de tinta em desenho, para onde não há WebGL: o vidro enche em camadas. */
export function ClepsidraSimples({ fracao, tintas }: { fracao: number; tintas: readonly Tinta[] }) {
  const cheio = Math.min(1, Math.max(0, fracao)), camadas = tintas.map((tinta, i) => ({ cor: tinta.cor, de: tintas[i - 1]?.ate ?? 0, ate: Math.min(cheio, tinta.ate) })).filter(camada => camada.ate > camada.de);
  return <svg className="tp-simples" viewBox="0 0 80 112" aria-hidden="true" focusable="false">
    <path d="M20 14h40c2 14-8 22-17 25h-6c-9-3-19-11-17-25z" fill={tintas[tintas.length - 1]?.cor ?? TINTA_DO_ELEMENTO.fogo} fillOpacity={.25 + .5 * (1 - cheio)} stroke="#e0b15a" strokeWidth="1.6" /><path d="M22 8h36v6H22z" fill="#a9742c" />
    <path d="M36 39h8l-4 12z" fill="#e0b15a" />{camadas.map(camada => <path key={camada.de} d={`M22 ${98 - 42 * camada.ate}h36V${98 - 42 * camada.de}H22z`} fill={camada.cor} />)}
    <path d="M21 54v45h38V54" fill="none" stroke="#cfe0ff" strokeOpacity=".7" strokeWidth="1.6" /><path d="M10 99h60l3 8H7z" fill="#a9742c" stroke="#e0b15a" strokeWidth="1.4" />
  </svg>;
}

/** O relógio de tinta vivo: `fracao` é o tempo e `tintas` são as camadas de cor. */
export function ClepsidraViva({ tintas, ...props }: Omit<ComponentProps<typeof PecaViva>, 'carregar' | 'simples' | 'tintas'> & { tintas: readonly Tinta[] }) {
  return <PecaViva {...props} tintas={tintas} carregar={carregar} simples={<ClepsidraSimples fracao={props.fracao} tintas={tintas} />} />;
}
