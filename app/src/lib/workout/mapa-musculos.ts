/**
 * Corpo trabalhado (ADR-021): as regiões dos grupos musculares, de frente e de costas, por cima da silhueta do boneco
 * da Enfermaria (o mesmo quadro de 240 x 500). Uma região por grupo, sem lado: cada forma é desenhada do lado esquerdo
 * da tela e espelhada. Puro: só caminhos SVG.
 */
import { capsula, elipse, espelhar } from '@/lib/enfermaria/desenho';
import type { Vista } from '@/lib/enfermaria/corpo';
import type { MuscleGroupId } from '@/types/workout';

export interface RegiaoMuscular { musculo: MuscleGroupId; vista: Vista; d: string[] }

const par = (d: string) => [d, espelhar(d)];

const FORMAS: ReadonlyArray<{ musculo: MuscleGroupId; vistas: Vista[]; d: string }> = [
  // Frente
  { musculo: 'upper_chest', vistas: ['frente'], d: 'M118 97L107 93Q97 97 94 106L96 117Q107 113 118 115Z' },
  { musculo: 'sternal_chest', vistas: ['frente'], d: 'M118 118Q107 116 96 120L94 140Q105 151 118 147Z' },
  { musculo: 'front_delts', vistas: ['frente'], d: elipse(87, 107, 8.5, 12) },
  { musculo: 'biceps', vistas: ['frente'], d: capsula(80, 125, 6.5, 73.5, 176, 5) },
  { musculo: 'serratus', vistas: ['frente'], d: 'M93 143L102 148L101 158L92 158Z' },
  { musculo: 'core', vistas: ['frente'], d: 'M119 162L105 162Q103 190 106 220L119 220Z' },
  { musculo: 'obliques', vistas: ['frente'], d: 'M102 162L92 162Q95 190 93 220L103 220Q100 190 102 162Z' },
  { musculo: 'hip_flexors', vistas: ['frente'], d: 'M104 224L95 224Q91 238 97 254L106 258Q107 240 104 224Z' },
  { musculo: 'quadriceps', vistas: ['frente'], d: capsula(104, 284, 10, 104, 340, 7.5) },
  { musculo: 'adductors', vistas: ['frente'], d: capsula(117, 280, 4, 112, 318, 2.5) },
  { musculo: 'tibialis', vistas: ['frente'], d: capsula(102.5, 381, 3.8, 104.5, 428, 2.5) },
  // Costas
  { musculo: 'upper_back', vistas: ['costas'], d: 'M119 89L108 91Q99 96 97 104L110 112L114 140L119 150Z' },
  { musculo: 'rear_delts', vistas: ['costas'], d: elipse(87, 107, 8.5, 12) },
  { musculo: 'triceps', vistas: ['costas'], d: capsula(80, 125, 6.5, 73.5, 176, 5) },
  { musculo: 'lats', vistas: ['costas'], d: 'M108 116L95 111Q89 133 93 166Q103 181 114 189L113 146Z' },
  { musculo: 'lower_back', vistas: ['costas'], d: 'M119 191L111 193Q106 209 108 225L119 225Z' },
  { musculo: 'glutes', vistas: ['costas'], d: 'M93 228L118 228L118 268Q104 275 95 266Q88 250 93 228Z' },
  { musculo: 'hamstrings', vistas: ['costas'], d: capsula(106, 286, 10.5, 105.5, 340, 7.5) },
  { musculo: 'calves', vistas: ['costas'], d: capsula(105, 381, 8, 106, 422, 4.5) },
  // Nas duas vistas: o deltoide lateral fica na borda do ombro, e o antebraço aparece dos dois lados.
  { musculo: 'side_delts', vistas: ['frente', 'costas'], d: elipse(75.5, 110, 5, 10.5) },
  { musculo: 'forearms', vistas: ['frente', 'costas'], d: capsula(69, 206, 6.2, 63.5, 248, 4.3) },
];

/** Os grupos que o mapa desenha, na ordem das listas: de cima para baixo. */
export const GRUPOS_DO_MAPA: readonly MuscleGroupId[] = [
  'upper_chest', 'sternal_chest', 'front_delts', 'side_delts', 'rear_delts', 'upper_back', 'lats', 'serratus', 'biceps',
  'triceps', 'forearms', 'core', 'obliques', 'lower_back', 'hip_flexors', 'glutes', 'quadriceps', 'adductors', 'hamstrings',
  'calves', 'tibialis',
];

/** As regiões de uma vista, cada uma com as duas metades (esquerda e espelhada). */
export function regioesMusculares(vista: Vista): RegiaoMuscular[] {
  return FORMAS.filter(forma => forma.vistas.includes(vista)).map(forma => ({ musculo: forma.musculo, vista, d: par(forma.d) }));
}
