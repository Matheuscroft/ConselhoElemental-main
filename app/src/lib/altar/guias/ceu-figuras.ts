/**
 * As quatro figuras do céu tupi-guarani, riscadas por nós em cima das estrelas que Germano Afonso cita para cada parte do corpo.
 * O risco fica em graus, com a figura em pé; `gira` diz quanto ela está tombada quando o norte fica em cima.
 */
import { doRisco, noRisco, type Ponto } from './ceu-estrelas';

export type FiguraId = 'ema' | 'homem-velho' | 'anta' | 'veado';
export interface RiscoDaFigura { centro: Ponto; gira: number; corpo: readonly Ponto[]; partes: readonly (readonly Ponto[])[]; tracos: readonly (readonly Ponto[])[]; nome: Ponto; /** O quadro em volta da figura em pé: esquerda, alto, largura e altura. */ quadro: readonly [number, number, number, number] }
export const RISCOS: Readonly<Record<FiguraId, RiscoDaFigura>> = {
  // A cabeça é a mancha escura ao lado da Magalhães; as duas do Centauro vão no pescoço; a cauda do Escorpião é uma perna.
  ema: { centro: [15, -50], gira: 90, nome: [-8, 10], quadro: [-34, -26, 64, 66],
    corpo: [[21.6, -13.2], [18.6, -15.6], [16, -16.8], [13.8, -15.4], [12.6, -11.6], [10.6, -6.6], [8.6, -1.6], [5.6, 1.2], [0, 1], [-7, 1.6], [-14, 4.6], [-21, 9.6], [-28.6, 14.4], [-26, 17.2], [-29, 20], [-23.6, 20.4], [-23, 23.4], [-17.4, 21.4], [-10, 21.4], [-2, 21], [5, 19], [10.8, 14.6], [13.8, 8.8], [14.2, 2], [14.4, -4], [15.6, -9.6], [18, -12.6]],
    partes: [[[-10.4, 20.4], [-6.6, 21.4], [-3.6, 22], [-1, 26], [.6, 29.4], [-1.2, 31.8], [-5.8, 32.4], [-1.6, 33.4], [2.8, 33], [2.6, 29], [1, 24.4], [-1, 20.4]], [[1.2, 19.6], [5.6, 20.4], [7.6, 24.6], [9.4, 30], [8, 32.6], [4, 33.6], [9, 34.4], [14, 33.4], [11.8, 29.6], [10, 24], [8, 17.8]]],
    tracos: [[[6, 5], [-2, 5.6], [-10, 9], [-18, 13.4]], [[8.6, 9], [0, 10], [-9, 13], [-18, 16.8]], [[7, 13], [-2, 15], [-11, 17.4]], [[16.6, -14.4], [16.9, -14.3]]] },
  // As Plêiades são o penacho; as Híades, a cabeça; Betelgeuse, o corte; as Três Marias, o joelho bom; Saiph, o pé.
  'homem-velho': { centro: [5.1, 8], gira: 36.87, nome: [2, -5], quadro: [-25, -32, 46, 58],
    corpo: [[2.2, -18.2], [-.6, -17.2], [-1.8, -14.6], [-1.2, -11.8], [-.2, -10], [-3.4, -8.6], [-7.6, -6.6], [-11.6, -4.6], [-13.6, -2.8], [-11.6, -1.6], [-7.4, -2.8], [-4, -4], [-4.8, 0], [-5.6, 3.2], [-8.6, 5], [-10.8, 6.6], [-9.2, 9.6], [-5.8, 8.6], [-3, 7.4], [-2.6, 11.6], [-1.6, 16], [-1.6, 20.2], [.2, 21.6], [4.4, 21.4], [1.8, 19], [1.6, 14.4], [1.2, 9.6], [1, 4.4], [1.4, -1], [2.2, -4.6], [3.4, -1.2], [4.6, 3], [6.2, 4.8], [6.8, 2.4], [6, -2], [5.4, -6.4], [4.2, -9.4], [5, -11.6], [5.4, -14.8], [4.4, -17.4]],
    partes: [[[.6, -18], [1.4, -22], [2.6, -26.4], [3.8, -22.6], [5.4, -27], [5.6, -22.4], [8, -24.6], [6.2, -20.4], [4.2, -17.4]]],
    tracos: [[[-14.4, -9.4], [-13.8, -2], [-14.2, 8], [-14, 21.4]], [[-1.2, -13.8], [2, -14.8], [5.2, -13.6]], [[-4.4, 1.6], [-1.8, 3], [1, 2.4]]] },
  // Deneb é o focinho. Os pés ficam para o lado do norte, e por isso, no sul, ela mal sai do chão.
  anta: { centro: [22.9, 53], gira: 180, nome: [3, -1], quadro: [-29, -20, 56, 38],
    corpo: [[-24, -4.2], [-26, -1.6], [-26.4, 1.2], [-24.8, 2.4], [-22.6, 1], [-19, .2], [-14.6, .8], [-11, 3.4], [-7.4, 6.4], [-3, 7.6], [3, 8], [9.6, 7.8], [15, 6.6], [17.6, 3], [17.4, -1], [14.6, -5.2], [9, -7.6], [2, -8], [-5, -7.6], [-11, -9], [-15, -11], [-16.6, -13.8], [-18.6, -14], [-18.8, -11.2], [-20.4, -8.8], [-22, -6.4]],
    partes: [[[-9.8, 3.6], [-10.6, 7.6], [-12, 11.4], [-11.2, 12.8], [-8, 12.8], [-6.8, 9.4], [-5, 6.4]], [[-4.2, 6.6], [-2.8, 10], [-2.4, 13], [-1, 14.2], [1.8, 13.8], [1.8, 10], [2, 6.8]], [[7.6, 7], [9, 10], [9.4, 12.4], [10.8, 13.4], [13.2, 12.6], [13, 9.6], [12.6, 6]], [[13, 5.4], [15.8, 8.4], [16.6, 12], [18, 13.6], [20.4, 12.8], [19.4, 9], [17.2, 4]], [[16.4, 2.6], [18.6, 4.6], [19.8, 7], [18, 6.8], [15.6, 5]]],
    tracos: [[[-14.4, -9.8], [-9, -6.4], [-2, -5.2], [6, -5]], [[-19.2, -7.4], [-18.9, -7.3]], [[-22.6, -1.6], [-20.4, -2], [-18.6, -1.4]]] },
  // O Cruzeiro é a parte de trás e a cauda; o pescoço sobe da Falsa Cruz até a cabeça.
  veado: { centro: [10.4, -57], gira: 0, nome: [-4, 3], quadro: [-25, -31, 54, 56],
    corpo: [[23, -4.6], [21.6, -2.8], [18.6, -3.6], [16, -3.2], [14.4, .6], [11.6, 4.6], [7, 7.4], [1, 8.6], [-6, 8.8], [-12.4, 9.8], [-16.4, 9], [-18.4, 6], [-20.4, 4.4], [-19.4, 2.2], [-16.4, 2.4], [-13, .2], [-8, -1.6], [-1, -2.4], [5, -2.6], [9, -4], [11.8, -8], [12.4, -11.2], [15.4, -11.8], [18, -9.6], [20.6, -6.8]],
    partes: [[[7, 6], [7, 10], [6.4, 13.4], [6.6, 15.4], [4.8, 15.6], [4.6, 13], [4, 9.6], [3.4, 6.6]], [[2.6, 7], [2, 10.4], [1.4, 13], [1.6, 15.2], [-.4, 15.2], [-.6, 12.6], [-1.4, 7]], [[-8.2, 7.4], [-9.2, 11.6], [-8.6, 15.6], [-8.6, 18.6], [-10.6, 18.6], [-11, 15.2], [-12.4, 11], [-12.6, 7.4]], [[-12.4, 8], [-12.6, 12.4], [-11.4, 16.6], [-11.2, 20], [-13.4, 20], [-13.8, 16.6], [-15.6, 12.4], [-16.4, 7.6]]],
    tracos: [[[14, -11.4], [13.2, -16], [10.2, -20], [10.8, -25]], [[13, -16.4], [16, -19.6], [16.2, -23.4]], [[10.4, -19.8], [6.8, -21.4], [5.6, -25]], [[16, -11], [18.6, -14.6], [21.6, -16.6], [23.4, -21]], [[18.8, -14.8], [18.8, -19]], [[17.6, -7.8], [17.9, -7.7]]] },
};

/** A linha macia que passa por todos os pontos. */
export function macia(pontos: readonly Ponto[], fecha: boolean, cada = 5): Ponto[] {
  const n = pontos.length, em = (i: number) => fecha ? pontos[(i + n) % n] : pontos[Math.max(0, Math.min(n - 1, i))], feita: Ponto[] = [];
  for (let i = 0; i < (fecha ? n : n - 1); i++) for (let j = 0; j < cada; j++) {
    const t = j / cada, [a, b, c, d] = [em(i - 1), em(i), em(i + 1), em(i + 2)], eixo = (k: 0 | 1) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
    feita.push([eixo(0), eixo(1)]);
  }
  if (!fecha) feita.push(pontos[n - 1]);
  return feita;
}
const girar = ([p, q]: Ponto, graus: number): Ponto => { const a = graus * Math.PI / 180; return [p * Math.cos(a) - q * Math.sin(a), p * Math.sin(a) + q * Math.cos(a)]; };
/** Do risco em pé para o lugar no céu, e do céu para o risco em pé. */
export const noCeu = (risco: RiscoDaFigura, ponto: Ponto): Ponto => doRisco(risco.centro, girar(ponto, risco.gira));
export const emPe = (risco: RiscoDaFigura, hora: number, grau: number): Ponto => girar(noRisco(risco.centro, hora, grau), -risco.gira);
