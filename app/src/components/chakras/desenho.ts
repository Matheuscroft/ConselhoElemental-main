import type { ChakraId } from '@/lib/chakras/chakras';

/**
 * O desenho das rosáceas. O número de pétalas é o da tradição, conferido na fonte do ADR-017 (The Serpent Power): 4, 6,
 * 10, 12, 16, 2 e o lótus de mil, que aqui vira duas voltas.
 */
export const PETALAS: Record<ChakraId, number> = { raiz: 4, sacral: 6, plexo: 10, cardiaco: 12, laringeo: 16, frontal: 2, coronario: 1000 };

const canais = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
/** Mistura duas cores; `t` é quanto entra da segunda. */
export const mistura = (a: string, b: string, t: number) =>
  `#${canais(a).map((v, i) => Math.round(v * (1 - t) + canais(b)[i] * t).toString(16).padStart(2, '0')).join('')}`;

const ponto = (raio: number, angulo: number) => `${(raio * Math.cos(angulo)).toFixed(2)} ${(raio * Math.sin(angulo)).toFixed(2)}`;
function petala(dentro: number, fora: number, angulo: number, meia: number) {
  const meio = dentro + (fora - dentro) * .58;
  return `M${ponto(dentro, angulo - meia * .35)}Q${ponto(meio, angulo - meia * 1.72)} ${ponto(fora, angulo)}Q${ponto(meio, angulo + meia * 1.72)} ${ponto(dentro, angulo + meia * .35)}Z`;
}

export interface Petala { d: string; /** A luz por dentro da pétala, menor que ela. */ veio: string; angulo: number }

/** As pétalas num disco de raio 50, a partir do alto e no sentido do relógio. */
export function petalasDe(chakra: ChakraId): Petala[] {
  const total = PETALAS[chakra];
  const volta = (n: number, dentro: number, fora: number, giro = 0): Petala[] => Array.from({ length: n }, (_, i) => {
    const angulo = -Math.PI / 2 + giro + i * 2 * Math.PI / n;
    return { d: petala(dentro, fora, angulo, Math.min(.6, Math.PI / n)), veio: petala(dentro + 2, dentro + (fora - dentro) * .78, angulo, Math.min(.6, Math.PI / n) * .5), angulo };
  });
  if (total === 2) return [1, -1].map(x => ({
    d: `M${10 * x} 0C${16 * x} -26 ${36 * x} -20 ${47 * x} 0C${36 * x} 20 ${16 * x} 26 ${10 * x} 0Z`,
    veio: `M${18 * x} 0C${22 * x} -14 ${32 * x} -11 ${40 * x} 0C${32 * x} 11 ${22 * x} 14 ${18 * x} 0Z`,
    angulo: x > 0 ? 0 : Math.PI,
  }));
  if (total === 1000) return [...volta(12, 16, 33, .2), ...volta(18, 30, 47.5)];
  return volta(total, 15, 46.5, total === 4 ? Math.PI / 4 : 0);
}

/** O lado que fica aceso quando o chakra oscila. */
export const ladoEsquerdo = ({ angulo }: Petala) => {
  const x = Math.cos(angulo);
  return x < -.001 || (Math.abs(x) < .001 && Math.sin(angulo) > 0);
};

/** Os raios curtos que passam da moldura quando está intenso. */
export const RAIOS = Array.from({ length: 12 }, (_, i) => {
  const a = i * Math.PI / 6 + .13;
  return `M${ponto(55, a - .035)}L${ponto(i % 2 ? 69 : 78, a)}L${ponto(55, a + .035)}Z`;
}).join('');

/** A cena do vitral, em unidades do desenho: largura, altura, o eixo e a altura de cada rosácea, da raiz ao alto. */
export const CENA = { largura: 390, altura: 448, eixo: 116, alturas: { raiz: 358, sacral: 310, plexo: 262, cardiaco: 214, laringeo: 166, frontal: 118, coronario: 68 } satisfies Record<ChakraId, number> } as const;

/** Um vidro em fatia de anel, entre dois raios e dois ângulos, em volta do ponto 0 0. */
export const fatia = (dentro: number, fora: number, de: number, ate: number) =>
  `M${ponto(dentro, de)}L${ponto(fora, de)}A${fora} ${fora} 0 0 1 ${ponto(fora, ate)}L${ponto(dentro, ate)}A${dentro} ${dentro} 0 0 0 ${ponto(dentro, de)}Z`;
