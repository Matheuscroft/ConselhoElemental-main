import type { ComponentProps } from 'react';
import { AmpulhetaSimples } from './AmpulhetaSimples';
import { PecaViva } from './PecaViva';

const carregar = () => import('./ampulheta-cena').then(modulo => modulo.montarAmpulheta);

/** A ampulheta viva; sem WebGL, o desenho simples. */
export function AmpulhetaViva(props: Omit<ComponentProps<typeof PecaViva>, 'carregar' | 'simples' | 'forca'>) {
  return <PecaViva {...props} carregar={carregar} simples={<AmpulhetaSimples fracao={props.fracao} correndo={props.correndo} />} />;
}
