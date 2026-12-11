/**
 * Onde cada carta fica na mesa, em larguras (x) e alturas (y) de carta. Uma carta deitada ocupa 12/7 de largura,
 * por isso a cruz celta abre espaço dos dois lados do centro. Tiragem sem desenho próprio vira fileiras de quatro.
 */
import type { Posicao } from '@/lib/oraculo/tiragens';

export const PROPORCAO = { largura: 7, altura: 12 } as const;
export interface Lugar { x: number; y: number; deitada?: true }
export interface DesenhoDaMesa { colunas: number; linhas: number; lugares: Record<string, Lugar> }

const DESENHOS: Record<string, DesenhoDaMesa> = {
  'dois-caminhos': {
    colunas: 3, linhas: 2,
    lugares: { 'ponto-de-partida': { x: 1, y: 0.5 }, 'a-oferece': { x: 0, y: 0 }, 'a-pede': { x: 0, y: 1 }, 'b-oferece': { x: 2, y: 0 }, 'b-pede': { x: 2, y: 1 } },
  },
  // A rosa do menu Mais: Fogo no alto, Ar à direita, Água embaixo, Terra à esquerda.
  'quatro-elementos': { colunas: 3, linhas: 2, lugares: { fogo: { x: 1, y: 0 }, ar: { x: 2, y: 0.5 }, agua: { x: 1, y: 1 }, terra: { x: 0, y: 0.5 } } },
  ferradura: {
    colunas: 5, linhas: 3,
    lugares: {
      passado: { x: 0, y: 2 }, presente: { x: 0, y: 1 }, oculto: { x: 1, y: 0.25 }, obstaculo: { x: 2, y: 0 }, 'em-volta': { x: 3, y: 0.25 }, conselho: { x: 4, y: 1 }, direcao: { x: 4, y: 2 },
    },
  },
  'cruz-celta': {
    colunas: 4.85, linhas: 4,
    lugares: {
      centro: { x: 1.357, y: 1.5 }, cruzamento: { x: 1.357, y: 1.5, deitada: true }, acima: { x: 1.357, y: 0.5 }, abaixo: { x: 1.357, y: 2.5 },
      atras: { x: 0, y: 1.5 }, 'a-frente': { x: 2.714, y: 1.5 },
      eu: { x: 3.85, y: 3 }, 'em-volta': { x: 3.85, y: 2 }, 'esperancas-e-receios': { x: 3.85, y: 1 }, sintese: { x: 3.85, y: 0 },
    },
  },
};

const POR_FILEIRA = 4;
export function desenhoDaMesa(tiragem: string, posicoes: readonly Pick<Posicao, 'id'>[]): DesenhoDaMesa {
  const desenho = DESENHOS[tiragem];
  if (desenho && posicoes.every(posicao => desenho.lugares[posicao.id])) return desenho;
  const colunas = Math.min(POR_FILEIRA, Math.max(1, posicoes.length));
  return {
    colunas, linhas: Math.max(1, Math.ceil(posicoes.length / colunas)),
    lugares: Object.fromEntries(posicoes.map((posicao, i) => [posicao.id, { x: i % colunas, y: Math.floor(i / colunas) }])),
  };
}
