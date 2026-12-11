/**
 * O baralho virtual (ADR-014): embaralhar sem viés e cortar. O acaso vem de `crypto.getRandomValues`, nunca de
 * `Math.random`. A ordem e as invertidas ficam decididas aqui, antes de a pessoa escolher qualquer carta.
 */
import { CARTAS } from './cartas';

/** Um inteiro de 32 bits sem sinal. Os testes passam a sua própria fonte. */
export type Acaso = () => number;
const FAIXA = 0x1_0000_0000;
export const acasoDoAparelho: Acaso = () => crypto.getRandomValues(new Uint32Array(1))[0];

/** Inteiro de 0 a `limite` − 1, todos com a mesma chance: descarta a sobra da faixa em vez de só tirar o resto da divisão. */
export function inteiroAte(limite: number, acaso: Acaso = acasoDoAparelho): number {
  if (!Number.isInteger(limite) || limite < 1 || limite > FAIXA) throw new Error('Limite de sorteio inválido.');
  const teto = FAIXA - (FAIXA % limite);
  let valor = acaso();
  while (valor >= teto) valor = acaso();
  return valor % limite;
}

export interface CartaDoBaralho { carta: string; invertida: boolean }

/** As 78 cartas em ordem sorteada (Fisher-Yates). Sem `invertidas`, todas saem no sentido normal. */
export function embaralhado(invertidas: boolean, acaso: Acaso = acasoDoAparelho): CartaDoBaralho[] {
  const baralho = CARTAS.map(carta => ({ carta: carta.id, invertida: invertidas && inteiroAte(2, acaso) === 1 }));
  for (let i = baralho.length - 1; i > 0; i -= 1) {
    const j = inteiroAte(i + 1, acaso);
    [baralho[i], baralho[j]] = [baralho[j], baralho[i]];
  }
  return baralho;
}

/** Corta o monte: as `quantas` primeiras cartas vão para o fim. */
export function cortado(baralho: readonly CartaDoBaralho[], quantas: number): CartaDoBaralho[] {
  if (!Number.isInteger(quantas) || quantas < 1 || quantas >= baralho.length) throw new Error('Corte fora do baralho.');
  return [...baralho.slice(quantas), ...baralho.slice(0, quantas)];
}
