/**
 * Os quadros da pessoa viva fora da criação: que pose ela tem e que pedaço do mundo aparece. Sem three aqui: o Santuário
 * lê estas medidas para pôr os orbes em volta do corpo antes de o 3D chegar.
 * Medidas em decímetros, com a origem entre os olhos; `y` é o meio do quadro.
 */
import type { Pose } from './pose';

export type Quadro = 'acolhe' | 'atenta';
export interface MedidasDoQuadro {
  pose: Pose;
  w: number; h: number; y: number; z: number;
  dist: number;
  /** `true`: o quadro cobre a pessoa dos pés à cabeça, qualquer que seja a altura dela; `h` e `y` são só a proporção. */
  inteira: boolean;
}
export const QUADROS: Record<Quadro, MedidasDoQuadro> = {
  // o Santuário: da cabeça ao quadril, com as mãos abertas dentro da tela
  acolhe: { pose: 'acolhe', w: 8.7, h: 8.8, y: -2.75, z: -0.6, dist: 17, inteira: false },
  // o Grimório: de pé, com os braços soltos à frente do corpo
  atenta: { pose: 'atenta', w: 10.5, h: 18.6, y: -7.7, z: -0.8, dist: 60, inteira: true },
};
/** Píxeis da foto para cada decímetro. */
export const NITIDEZ_DO_QUADRO = 100;

/** Onde ficam as partes do corpo no quadro do Santuário, em píxeis da foto. */
export function marcosDaFigura(q: MedidasDoQuadro = QUADROS.acolhe) {
  const K = NITIDEZ_DO_QUADRO, y = (dm: number) => (q.y + q.h / 2 - dm) * K, x = (q.w / 2) * K;
  return {
    topo: y(0.75),
    centroX: x,
    rosto: { x, y: y(-0.25), rx: 82, ry: 118 },
    chapeu: null,
    pingente: { x, y: y(-2.15), r: 26 },
    ombros: { x, y: y(-2.1), meia: 2.7 * K },
  };
}
