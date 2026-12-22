import type { ChakraId } from '@/lib/chakras/chakras';
import { PETALAS } from './desenho';

export type Ponto = readonly [number, number];
export interface PetalaDaTrilha { contorno: readonly Ponto[]; /** Em que parte da trilha ela se completa, 0 a 1. */ fim: number }
export interface Trilha { pontos: readonly Ponto[]; petalas: readonly PetalaDaTrilha[] }

const em = (raio: number, angulo: number): Ponto => [raio * Math.cos(angulo), raio * Math.sin(angulo)];
const quadratica = (a: Ponto, c: Ponto, b: Ponto, n: number): Ponto[] => Array.from({ length: n }, (_, i) => { const t = (i + 1) / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; });
const cubica = (a: Ponto, c: Ponto, d: Ponto, b: Ponto, n: number): Ponto[] => Array.from({ length: n }, (_, i) => { const t = (i + 1) / n, u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return [k[0] * a[0] + k[1] * c[0] + k[2] * d[0] + k[3] * b[0], k[0] * a[1] + k[1] * c[1] + k[2] * d[1] + k[3] * b[1]]; });
const arco = (raio: number, de: number, ate: number): Ponto[] => { const n = Math.max(2, Math.ceil(Math.abs(ate - de) / .12)); return Array.from({ length: n }, (_, i) => em(raio, de + (ate - de) * (i + 1) / n)); };

/**
 * A rosácea do chakra num traço só, para a brasa andar sem saltar: pétala por pétala no sentido do relógio e, no fim, uma
 * espiral até o centro. Mesmo desenho e mesma medida (raio 50) de `petalasDe`.
 */
export function trilhaDe(chakra: ChakraId): Trilha {
  const total = PETALAS[chakra], pontos: Ponto[] = [], brutas: { contorno: Ponto[]; ate: number }[] = [];
  const andar = (novos: readonly Ponto[]) => { pontos.push(...novos); };
  const volta = (n: number, dentro: number, fora: number, giro: number) => {
    const meia = Math.min(.6, Math.PI / n), meio = dentro + (fora - dentro) * .58, passo = Math.PI * 2 / n, comeco = -Math.PI / 2 + giro;
    for (let i = 0; i < n; i++) {
      const a = comeco + i * passo, entrada = em(dentro, a - meia * .35), ponta = em(fora, a), saida = em(dentro, a + meia * .35);
      const contorno = [entrada, ...quadratica(entrada, em(meio, a - meia * 1.72), ponta, 14), ...quadratica(ponta, em(meio, a + meia * 1.72), saida, 14)];
      if (i) andar(arco(dentro, a - passo + meia * .35, a - meia * .35)); else andar([entrada]);
      andar(contorno.slice(1)); brutas.push({ contorno, ate: pontos.length - 1 });
    }
    return comeco + (n - 1) * passo + meia * .35;
  };
  let raio = 15, angulo: number;
  if (total === 2) {
    raio = 10;
    const petala = (x: number) => { const c: Ponto[] = [[10 * x, 0], ...cubica([10 * x, 0], [16 * x, -26], [36 * x, -20], [47 * x, 0], 26), ...cubica([47 * x, 0], [36 * x, 20], [16 * x, 26], [10 * x, 0], 26)]; andar(x > 0 ? c : c.slice(1)); brutas.push({ contorno: c, ate: pontos.length - 1 }); };
    petala(1); andar(arco(10, 0, Math.PI)); petala(-1); angulo = Math.PI;
  } else if (total === 1000) {
    const fim = volta(18, 30, 47.5, 0), giro = .2 + Math.ceil((fim + Math.PI / 2 - .2) / (Math.PI / 6)) * Math.PI / 6 - Math.PI * 2;
    raio = 16; angulo = volta(12, 16, 33, giro);
  } else angulo = volta(total, 15, 46.5, total === 4 ? Math.PI / 4 : 0);
  // A espiral: duas voltas, até o centro.
  const voltas = 60; andar(Array.from({ length: voltas }, (_, i) => { const t = (i + 1) / voltas; return em(raio * (1 - t) ** .85 * .98 + .2, angulo + t * Math.PI * 4); }));

  const andado = [0]; for (let i = 1; i < pontos.length; i++) andado.push(andado[i - 1] + Math.hypot(pontos[i][0] - pontos[i - 1][0], pontos[i][1] - pontos[i - 1][1]));
  const comprimento = andado[andado.length - 1];
  return { pontos, petalas: brutas.map(({ contorno, ate }) => ({ contorno, fim: andado[ate] / comprimento })) };
}

/** A trilha em passos iguais: o tempo anda sempre na mesma velocidade. */
export function emPassos({ pontos }: Trilha, passos: number): Ponto[] {
  const andado = [0]; for (let i = 1; i < pontos.length; i++) andado.push(andado[i - 1] + Math.hypot(pontos[i][0] - pontos[i - 1][0], pontos[i][1] - pontos[i - 1][1]));
  const total = andado[andado.length - 1], feitos: Ponto[] = [];
  for (let i = 0, k = 1; i <= passos; i++) {
    const alvo = total * i / passos; while (k < pontos.length - 1 && andado[k] < alvo) k++;
    const t = Math.min(1, Math.max(0, (alvo - andado[k - 1]) / (andado[k] - andado[k - 1] || 1)));
    feitos.push([pontos[k - 1][0] + (pontos[k][0] - pontos[k - 1][0]) * t, pontos[k - 1][1] + (pontos[k][1] - pontos[k - 1][1]) * t]);
  }
  return feitos;
}
