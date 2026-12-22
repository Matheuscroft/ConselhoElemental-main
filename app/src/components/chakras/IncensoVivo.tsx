import type { ComponentProps } from 'react';
import { PecaViva, type Montar } from '@/components/foco/PecaViva';
import { CHAKRAS, chakraPorId, type ChakraId } from '@/lib/chakras/chakras';
import { petalasDe } from './desenho';

/** Uma função fixa por chakra: `PecaViva` remonta a cena quando ela muda. */
const CARREGAR = Object.fromEntries(CHAKRAS.map(({ id }) => [id, () => import('./incenso-cena').then((modulo): Montar => canvas => modulo.montarIncenso(canvas, id))])) as Record<ChakraId, () => Promise<Montar>>;

/** O incenso em desenho, para onde não há WebGL: uma pétala acende por vez. */
export function IncensoSimples({ chakra, fracao }: { chakra: ChakraId; fracao: number }) {
  const petalas = petalasDe(chakra), cor = chakraPorId(chakra)!.cor, acesas = Math.floor(fracao * petalas.length + 1e-6);
  return <svg className="tp-simples" viewBox="-64 -64 128 128" aria-hidden="true" focusable="false">
    <circle r="61" fill="#1b2130" stroke="#e0b15a" strokeWidth="3" />{petalas.map(({ d }, i) => <path key={d} d={d} fill={cor} fillOpacity={i < acesas ? .85 : .08} stroke={cor} strokeWidth="1.4" />)}
    <circle r="7" fill={fracao >= 1 ? '#ffe2a8' : cor} fillOpacity={fracao >= 1 ? 1 : .4} />
  </svg>;
}

/** O relógio de incenso vivo: a brasa percorre o desenho do chakra. */
export function IncensoVivo({ chakra, ...props }: Omit<ComponentProps<typeof PecaViva>, 'carregar' | 'simples' | 'elemento'> & { chakra: ChakraId }) {
  return <PecaViva {...props} elemento="agua" carregar={CARREGAR[chakra]} simples={<IncensoSimples chakra={chakra} fracao={props.fracao} />} />;
}
