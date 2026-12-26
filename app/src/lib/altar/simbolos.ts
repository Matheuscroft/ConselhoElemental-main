/**
 * Símbolos que marcam um ritual ou um objeto (Matheus, 24/12/2026): um da lista, traçado por conta do app, um sigilo da própria pessoa ou o
 * selo de um anjo ou planeta, copiado do livro (`selos.ts`).
 * É só visual: não paga e não muda o que o objeto faz. Os traços usam o quadro de 0 a 1000 do sigilo. Puro.
 */
import { circulo, reta, type Ponto } from './desenho';
import { seloPorId } from './selos';
import type { ItemDoAltar } from './tipos';

export interface Simbolo { id: string; nome: string; tracos: readonly (readonly number[])[] }

const em = (raio: number, graus: number, [x, y]: Ponto = [500, 500]): Ponto => [x + raio * Math.cos((graus - 90) * Math.PI / 180), y + raio * Math.sin((graus - 90) * Math.PI / 180)];
const linha = (pontos: readonly Ponto[]) => pontos.flatMap(([x, y]) => [Math.round(x), Math.round(y)]);
const arco = (centro: Ponto, raio: number, de: number, ate: number, n = 24, raioFinal = raio) => linha(Array.from({ length: n + 1 }, (_, i) => em(raio + (raioFinal - raio) * i / n, de + (ate - de) * i / n, centro)));
const estrela = (n: number, passo: number, giro = 0) => linha(Array.from({ length: n + 1 }, (_, i) => em(400, i * passo * 360 / n + giro)));
const raios = (de: number, ate: number, n: number) => Array.from({ length: n }, (_, i) => reta(em(de, i * 360 / n), em(ate, i * 360 / n)));
const olho = (sinal: 1 | -1) => linha(Array.from({ length: 25 }, (_, i) => [100 + i * 800 / 24, 500 - sinal * 240 * Math.sin(i * Math.PI / 24)] as const));

export const SIMBOLOS: readonly Simbolo[] = [
  { id: 'circulo', nome: 'Círculo com centro', tracos: [circulo([500, 500], 400), circulo([500, 500], 40, 16)] },
  { id: 'espiral', nome: 'Espiral', tracos: [arco([500, 500], 20, 0, 1080, 90, 400)] },
  { id: 'triskle', nome: 'Triskle', tracos: [0, 120, 240].map(giro => arco(em(215, giro), 200, giro + 180, giro + 180 + 630, 60, 25)) },
  { id: 'triquetra', nome: 'Triquetra', tracos: [0, 120, 240].map(giro => arco(em(210, giro), 364, giro + 90, giro + 270, 36)) },
  { id: 'pentagrama', nome: 'Pentagrama', tracos: [estrela(5, 2), circulo([500, 500], 400)] },
  { id: 'hexagrama', nome: 'Hexagrama', tracos: [estrela(3, 1), estrela(3, 1, 180)] },
  { id: 'heptagrama', nome: 'Heptagrama', tracos: [estrela(7, 3)] },
  { id: 'ankh', nome: 'Ankh', tracos: [linha([[500, 460], ...Array.from({ length: 25 }, (_, i) => { const a = i * 2 * Math.PI / 24; return [500 - 150 * Math.sin(a) * (1 - .35 * Math.cos(a / 2) ** 8), 275 + 185 * Math.cos(a)] as const; })]), reta([500, 460], [500, 920]), reta([280, 500], [720, 500])] },
  { id: 'cruz', nome: 'Cruz', tracos: [reta([500, 90], [500, 910]), reta([250, 350], [750, 350])] },
  { id: 'lua', nome: 'Lua crescente', tracos: [arco([500, 500], 400, 50, -230, 40), arco([637, 500], 307, 33, -213, 32)] },
  { id: 'sol', nome: 'Sol', tracos: [circulo([500, 500], 210), ...raios(270, 420, 8)] },
  { id: 'olho', nome: 'Olho', tracos: [olho(1), olho(-1), circulo([500, 500], 130), circulo([500, 500], 35, 16)] },
  { id: 'roda', nome: 'Roda de oito raios', tracos: [circulo([500, 500], 400), ...raios(0, 400, 8)] },
  { id: 'vesica', nome: 'Vesica piscis', tracos: [circulo([370, 500], 260), circulo([630, 500], 260)] },
];

const SIMBOLO = 'simbolo:', SIGILO = 'sigilo:', SELO = 'selo:';
export const marcaDoSimbolo = (id: string) => `${SIMBOLO}${id}`;
export const marcaDoSigilo = (id: string) => `${SIGILO}${id}`;
export const marcaDoSelo = (id: string) => `${SELO}${id}`;
/** Traçado na tela ou, no selo de um livro, a imagem dele. */
export interface DesenhoDaMarca { nome: string; tracos?: Simbolo['tracos']; imagem?: string }
/** O desenho de uma marca. Nada, se o sigilo foi apagado ou o símbolo não existe. */
export function desenhoDaMarca(marca: string | undefined, itens: readonly ItemDoAltar[]): DesenhoDaMarca | undefined {
  if (marca?.startsWith(SELO)) return seloPorId(marca.slice(SELO.length));
  if (marca?.startsWith(SIMBOLO)) return SIMBOLOS.find(item => marcaDoSimbolo(item.id) === marca);
  const achado = marca?.startsWith(SIGILO) ? itens.find(item => item.id === marca.slice(SIGILO.length)) : undefined;
  return achado?.kind === 'sigilo' ? achado : undefined;
}
