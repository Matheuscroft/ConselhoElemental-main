/** As posturas do Yoga (ADR-031, seção 37) no corpo da figura dos Treinos, uma pose parada para cada uma. Os ids são os do catálogo de lá. Puro. */
import type { Junta, PadraoDef } from '@/components/fitness-kit/figura-tipos';

type Angulos = readonly [tronco: number, pescoco: number, bracoE: number, antebracoE: number, bracoD: number, antebracoD: number, coxaE: number, canelaE: number, coxaD: number, canelaD: number];
const JUNTAS: readonly Junta[] = ['tronco', 'pescoco', 'bracoE', 'antebracoE', 'bracoD', 'antebracoD', 'coxaE', 'canelaE', 'coxaD', 'canelaD'];
const pose = (id: string, vista: PadraoDef['vista'], x: number, y: number, angulos: Angulos): readonly [string, PadraoDef] => {
  const quadro = { raiz: { x, y }, ang: Object.fromEntries(JUNTAS.map((junta, i) => [junta, angulos[i]])) as Record<Junta, number> };
  return [id, { id: `yoga-${id}`, rotulo: 'Postura de yoga', vista, equipamento: 'nenhum', duracaoS: 1, modo: 'ciclo', quadros: [{ t: 0, pose: quadro }, { t: 1, pose: quadro }] }];
};
export const FIGURAS_DO_YOGA: Readonly<Record<string, PadraoDef>> = Object.fromEntries([
  pose('tadasana', 'frente', 50, 53.4, [0, 0, -14, -8, 14, 8, -3, -1, 3, 1]),
  pose('vrksasana', 'frente', 50, 53.4, [0, 0, -156, -196, 156, 196, 3, 3, 64, -78]),
  pose('virabhadrasana-ii', 'frente', 46, 64.8, [0, 0, -90, -90, 90, 90, -54, -45, 72, 3]),
  pose('trikonasana', 'frente', 46, 59.5, [66, 66, -178, -178, 4, 4, -24, -24, 45, 45]),
  pose('sukhasana', 'frente', 50, 79.6, [0, 0, -34, -12, 34, 12, -78, 74, 78, -74]),
  pose('uttanasana', 'lado', 46, 53.7, [158, 166, -30, 50, -26, 54, 6, -6, 6, -6]),
  pose('ardha-uttanasana', 'lado', 40, 54, [92, 92, 4, -34, 8, -30, 6, -6, 6, -6]),
  pose('utkatasana', 'lado', 40, 63.6, [30, 22, 152, 154, 156, 158, 62, -20, 62, -20]),
  pose('adho-mukha-svanasana', 'lado', 45, 57.8, [136, 142, 43, 47, 46, 50, -31, -32, -31, -32]),
  pose('balasana', 'lado', 32, 77.5, [103, 108, 80, 88, 82, 90, 72, -86, 72, -86]),
  pose('marjaryasana-bitilasana', 'lado', 36, 67.6, [84, 60, 14, -14, 18, -10, 0, -88, 0, -88]),
  pose('salamba-bhujangasana', 'lado', 46, 84, [62, 24, 4, 86, 8, 88, -86, -90, -86, -90]),
  pose('setu-bandhasana', 'lado', 48, 70, [-124, -100, 82, 88, 84, 90, 90, -2, 90, -2]),
  pose('savasana', 'lado', 52, 84, [-90, -90, 82, 88, 84, 90, 90, 90, 90, 90]),
  pose('ananda-balasana', 'lado', 50, 82.5, [-88, -84, 128, 130, 132, 134, 218, 172, 214, 168]),
  pose('paschimottanasana', 'lado', 32, 83.4, [70, 78, 78, 84, 80, 86, 90, 90, 90, 90]),
  pose('navasana', 'lado', 44, 82, [-32, -14, 82, 86, 86, 90, 128, 128, 128, 128]),
]);
