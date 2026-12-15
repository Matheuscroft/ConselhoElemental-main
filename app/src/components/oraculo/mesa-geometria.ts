/**
 * Onde cada carta fica na mesa, em larguras (x) e alturas (y) de carta. Uma carta deitada ocupa 12/7 de largura,
 * por isso a cruz celta abre espaço dos dois lados do centro. Tiragem sem desenho próprio vira fileiras de quatro.
 */
import { MESES, type Posicao } from '@/lib/oraculo/tiragens';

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
  // Lua nova: um arco fino, como a lua que volta a aparecer. Lua cheia: o disco, com a luz no centro.
  'lua-nova': { colunas: 5, linhas: 1.6, lugares: { semente: { x: 0, y: 0 }, solo: { x: 1, y: 0.45 }, cuidado: { x: 2, y: 0.6 }, obstaculo: { x: 3, y: 0.45 }, 'primeiro-passo': { x: 4, y: 0 } } },
  'lua-cheia': { colunas: 3, linhas: 2, lugares: { luz: { x: 1, y: 0.5 }, colheita: { x: 0, y: 0 }, soltar: { x: 2, y: 0 }, gratidao: { x: 0, y: 1 }, seguir: { x: 2, y: 1 } } },
  'cruz-celta': {
    colunas: 4.85, linhas: 4,
    lugares: {
      centro: { x: 1.357, y: 1.5 }, cruzamento: { x: 1.357, y: 1.5, deitada: true }, acima: { x: 1.357, y: 0.5 }, abaixo: { x: 1.357, y: 2.5 },
      atras: { x: 0, y: 1.5 }, 'a-frente': { x: 2.714, y: 1.5 },
      eu: { x: 3.85, y: 3 }, 'em-volta': { x: 3.85, y: 2 }, 'esperancas-e-receios': { x: 3.85, y: 1 }, sintese: { x: 3.85, y: 0 },
    },
  },
};

// O ano: um quadrado de doze lugares em volta do tema. As casas seguem a roda do mapa, a 1 à esquerda e descendo,
// com a 10 no alto; os meses andam como o relógio, janeiro no canto de cima à esquerda.
const ANEL: ReadonlyArray<readonly [number, number]> = [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1]];
const lugar = ([x, y]: readonly [number, number]): Lugar => ({ x, y });
DESENHOS.ano = {
  colunas: 4, linhas: 4,
  lugares: {
    tema: { x: 1.5, y: 1.5 },
    ...Object.fromEntries(MESES.map((mes, i) => [mes, lugar(ANEL[i])])),
    // casa 1 em (0,1), descendo pela esquerda: (0,1) é o índice 11 do anel; o anel corre no sentido do relógio, as casas no contrário.
    ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`casa-${i + 1}`, lugar(ANEL[(11 - i + 12) % 12])])),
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
