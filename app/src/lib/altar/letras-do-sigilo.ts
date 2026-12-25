/**
 * As letras viram traços, e os traços, um desenho só (ADR-031, seção 25). Cada letra mora numa grade de 6 por 10, com o y para baixo; o
 * que sai são as mesmas listas de x, y de 0 a 1000 que o sigilo já guarda, e por isso a pessoa pode continuar por cima. Puro.
 */
import { letrasDoSigilo } from './camada';

/** Um pedaço de elipse, em graus: 0 é a direita, 90 é embaixo. */
const arco = (x: number, y: number, rx: number, ry: number, de: number, ate: number) => { const n = Math.max(6, Math.round(Math.abs(ate - de) / 9)); return Array.from({ length: n + 1 }, (_, i) => { const a = (de + (ate - de) * i / n) * Math.PI / 180; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; }).flat(); };
const anel = (x: number, y: number, r: number) => arco(x, y, r, r, -90, 270).map(Math.round);
const LETRAS: Readonly<Record<string, readonly (readonly number[])[]>> = {
  A: [[0, 10, 3, 0, 6, 10], [1.2, 6, 4.8, 6]], B: [[0, 0, 0, 10], [0, 0, ...arco(3, 2.5, 3, 2.5, -90, 90), 0, 5], [0, 5, ...arco(3, 7.5, 3, 2.5, -90, 90), 0, 10]], C: [arco(3, 5, 3, 5, -50, -310)],
  D: [[0, 0, 0, 10], [0, 0, ...arco(3, 5, 3, 5, -90, 90), 0, 10]], E: [[6, 0, 0, 0, 0, 10, 6, 10], [0, 5, 4.6, 5]], F: [[6, 0, 0, 0, 0, 10], [0, 5, 4.6, 5]], G: [[...arco(3, 5, 3, 5, -50, -360), 3, 5]],
  H: [[0, 0, 0, 10], [6, 0, 6, 10], [0, 5, 6, 5]], I: [[3, 0, 3, 10]], J: [[5, 0, ...arco(2.6, 7.6, 2.4, 2.4, 0, 180)]], K: [[0, 0, 0, 10], [6, 0, 0, 5, 6, 10]], L: [[0, 0, 0, 10, 6, 10]], M: [[0, 10, 0, 0, 3, 5, 6, 0, 6, 10]], N: [[0, 10, 0, 0, 6, 10, 6, 0]],
  O: [arco(3, 5, 3, 5, -90, 270)], P: [[0, 10, 0, 0, ...arco(3, 2.5, 3, 2.5, -90, 90), 0, 5]], Q: [arco(3, 5, 3, 5, -90, 270), [3.6, 7, 6.4, 10.4]], R: [[0, 10, 0, 0, ...arco(3, 2.5, 3, 2.5, -90, 90), 0, 5], [3, 5, 6, 10]],
  S: [[...arco(3, 2.5, 2.7, 2.5, -30, -270), ...arco(3, 7.5, 3, 2.5, -90, 150)]], T: [[0, 0, 6, 0], [3, 0, 3, 10]], U: [[0, 0, ...arco(3, 7, 3, 3, 180, 0), 6, 0]], V: [[0, 0, 3, 10, 6, 0]], W: [[0, 0, 1.5, 10, 3, 4, 4.5, 10, 6, 0]], X: [[0, 0, 6, 10], [6, 0, 0, 10]], Y: [[0, 0, 3, 5, 6, 0], [3, 5, 3, 10]], Z: [[0, 0, 6, 0, 0, 10, 6, 10]],
};

/** Cada letra da frase, com a marca das que saem. O espaço vem como `''`. */
export function letrasComCorte(frase: string): { letra: string; sai: boolean }[] {
  const vistas = new Set<string>();
  return [...frase.trim()].map(sinal => {
    const letra = sinal.normalize('NFD').replace(/[^a-zA-Z]/g, '').toUpperCase();
    if (!letra) return { letra: '', sai: false };
    const sai = vistas.has(letra); vistas.add(letra); return { letra, sai };
  });
}

export const JEITOS = ['juntas', 'roda', 'tronco'] as const;
export type Jeito = typeof JEITOS[number];

/** Um desenho com todas as letras da frase: uma sobre a outra, em volta do centro ou presas num tronco. */
export function juntarLetras(frase: string, jeito: Jeito): number[][] {
  const letras = letrasDoSigilo(frase).split(' ').filter(letra => LETRAS[letra]), n = letras.length;
  if (!n) return [];
  const vistos = new Set<string>(), tracos: number[][] = [];
  const por = (traco: readonly number[], lugar: (x: number, y: number) => readonly [number, number]) => {
    const pronto: number[] = [];
    for (let i = 0; i < traco.length; i += 2) { const [x, y] = lugar(traco[i] - 3, traco[i + 1] - 5); pronto.push(Math.round(x), Math.round(y)); }
    const chave = pronto.join(' ');
    if (!vistos.has(chave)) { vistos.add(chave); tracos.push(pronto); }
  };
  if (jeito === 'tronco') tracos.push([500, 80, 500, 920]);
  // Os remates dos selos antigos: um anel no alto e uma base.
  if (jeito === 'juntas') tracos.push([500, 180, 500, 128], anel(500, 88, 40), [500, 840, 500, 910], [430, 910, 570, 910]);
  if (jeito === 'roda') tracos.push(anel(500, 500, 70));
  letras.forEach((letra, i) => {
    const giro = i / n * Math.PI * 2, cos = Math.cos(giro), sen = Math.sin(giro), roda = Math.min(28, 100 / Math.sqrt(n)), degrau = 760 / n, lado = i % 2 ? 1 : -1, alto = Math.min(26, degrau / 11);
    for (const traco of LETRAS[letra]) por(traco, jeito === 'juntas' ? (x, y) => [500 + x * 78, 510 + y * 66]
      : jeito === 'roda' ? (x, y) => { const px = x * roda, py = y * roda - 280; return [500 + px * cos - py * sen, 500 + px * sen + py * cos]; }
        : (x, y) => [500 + lado * (x + 3) * 40, 120 + degrau * (i + .5) + y * alto]);
  });
  return tracos;
}

/** O nome que não entrega o desejo: as primeiras letras que sobraram. */
export const nomeDoSigilo = (frase: string) => { const letras = letrasDoSigilo(frase).replace(/ /g, '').slice(0, 5); return letras ? `Sigilo ${letras}` : ''; };
