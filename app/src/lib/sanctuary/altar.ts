/**
 * O altar da entrada: a ordem dos quatro cristais, o passeio por eles, o relógio da galáxia e a luz da chegada.
 * Onde cada coisa fica é assunto da folha (`components/entry/altar.css`). Só conta: nada daqui grava nem pontua.
 */
import type { ElementId } from '@/types';

/** A ordem dos quadros na tira dos cristais, e a de tudo o que o desenho guarda por elemento. */
export const CRISTAIS: readonly ElementId[] = ['terra', 'ar', 'agua', 'fogo'];

/** A ordem em que os elementos acendem na chegada e se apresentam no passeio. */
export const ORDEM_DO_ALTAR: readonly ElementId[] = ['fogo', 'agua', 'terra', 'ar'];

/** O disco da galáxia na pintura: o centro, o raio, a inclinação em graus e quanto ele aparece deitado. Os mesmos números estão na folha. */
export const DISCO = { x: 512, y: 533, raio: 720, giro: -23, achata: 0.46 } as const;

/** Onde o cristal escolhido vem parar: entre as mãos dele, maior. Também está na folha, para a cena parada. */
export const NO_COLO = { x: 512, y: 758, escala: 1.42 } as const;

/** Uma volta da galáxia, em segundos. As voltas daqui e o vaivém dos cristais cabem inteiros em uma hora. */
export const VOLTA_S = 180;

/** Os segundos dentro da hora: o relógio comum à abertura, às telas e ao desenho vivo, para nada pular entre elas. */
export const horaDoAltar = (agora: number = Date.now()): number => (agora / 1000) % 3600;

/** O intervalo de cada parada do passeio e a pausa antes de ele começar, em milissegundos. */
export const PASSEIO = { espera: 2_600, parada: 3_600 } as const;

/** A parada seguinte do passeio; depois da última, volta a cena inteira e ele acaba. */
export function proximaParada(atual: ElementId | null): ElementId | null {
  if (atual === null) return ORDEM_DO_ALTAR[0];
  return ORDEM_DO_ALTAR[ORDEM_DO_ALTAR.indexOf(atual) + 1] ?? null;
}

/**
 * A chegada, em segundos: tudo começa no escuro, os cristais acendem um a um, ele abre os olhos e a galáxia aparece.
 * A luz de cada cristal vem na ordem da tira e passa de 1 no instante em que ele acende; `olhos` vai de 0 a 1 (abertos).
 */
export const CHEGADA_S = 2.8;
const suave = (x: number): number => { const v = Math.max(0, Math.min(1, x)); return v * v * (3 - 2 * v); };
export function luzDaChegada(t: number): { readonly lugar: number; readonly olhos: number; readonly cristais: readonly number[] } {
  const acende = (id: ElementId): number => {
    const passou = t - 0.12 - ORDEM_DO_ALTAR.indexOf(id) * 0.34;
    return passou <= 0 ? 0 : suave(passou / 0.42) + 0.9 * Math.exp(-passou / 0.24) * suave(passou / 0.1) * (t < CHEGADA_S ? 1 : 0);
  };
  return { lugar: suave((t - 1) / (CHEGADA_S - 1)), olhos: suave((t - 1.5) / 0.5), cristais: CRISTAIS.map(acende) };
}
