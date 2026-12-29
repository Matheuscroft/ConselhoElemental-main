/**
 * As 16 figuras da geomancia e a conta que as junta (ADR-031, seção 43). Uma figura é um código de quatro algarismos, de cima para baixo:
 * `1` é um ponto e `2`, dois. Serve ao Oráculo e à página do Altar; os textos longos moram em `altar/guias/geomancia.ts`. Puro.
 */
import { acasoDoAparelho, inteiroAte, type Acaso } from './baralho';

export interface FiguraDaTerra { id: string; codigo: string; nome: string; latim: string; sentido: string }
const f = (id: string, codigo: string, nome: string, latim: string, sentido: string): FiguraDaTerra => ({ id, codigo, nome, latim, sentido });
/** De duas em duas, cada figura ao lado do seu par. */
export const FIGURAS: readonly FiguraDaTerra[] = [
  f('caminho', '1111', 'Caminho', 'Via', 'mudança, passagem'), f('povo', '2222', 'Povo', 'Populus', 'muita gente, espelho'),
  f('menino', '1121', 'Menino', 'Puer', 'impulso, coragem'), f('menina', '1211', 'Menina', 'Puella', 'encanto, acordo'),
  f('branco', '2212', 'Branco', 'Albus', 'calma, clareza'), f('vermelho', '2122', 'Vermelho', 'Rubeus', 'paixão, briga'),
  f('alegria', '1222', 'Alegria', 'Laetitia', 'ânimo, subida'), f('tristeza', '2221', 'Tristeza', 'Tristitia', 'peso, raiz'),
  f('entrada', '2111', 'Entrada', 'Caput Draconis', 'começo, porta aberta'), f('saida', '1112', 'Saída', 'Cauda Draconis', 'fim, despedida'),
  f('fortuna-maior', '2211', 'Fortuna maior', 'Fortuna Major', 'força própria, o que dura'), f('fortuna-menor', '1122', 'Fortuna menor', 'Fortuna Minor', 'ajuda de fora, o que é rápido'),
  f('ganho', '2121', 'Ganho', 'Acquisitio', 'receber, guardar'), f('perda', '1212', 'Perda', 'Amissio', 'soltar, deixar ir'),
  f('prisao', '1221', 'Prisão', 'Carcer', 'limite, proteção'), f('uniao', '2112', 'União', 'Conjunctio', 'encontro, cruzamento'),
];
export const figuraPorCodigo = (codigo: string | null | undefined) => FIGURAS.find(item => item.codigo === codigo);
export const figuraPorId = (id: string | null | undefined) => FIGURAS.find(item => item.id === id);

/** Uma linha riscada sem contar: tirando de dois em dois, sobra um ou sobram dois. */
export const sobra = (pontos: number): '1' | '2' => pontos % 2 ? '1' : '2';
/** Soma linha a linha: um com um dá dois, um com dois dá um, dois com dois dá dois. */
export const juntar = (a: string, b: string): string => [...a].map((ponto, i) => sobra(Number(ponto) + Number(b[i]))).join('');
export const virar = (codigo: string): string => [...codigo].reverse().join('');
export const trocar = (codigo: string): string => [...codigo].map(ponto => ponto === '1' ? '2' : '1').join('');
export const pontosDe = (codigo: string): number => [...codigo].reduce((soma, ponto) => soma + Number(ponto), 0);

/** Uma figura, ou as quatro "mães" que abrem o escudo. */
export type QuantasFiguras = 1 | 4;
/** Quatro linhas de 6 a 17 pontos, como quem risca sem contar: seis chances de par e seis de ímpar. */
export const riscarPontos = (acaso: Acaso = acasoDoAparelho): number[] => Array.from({ length: 4 }, () => 6 + inteiroAte(12, acaso));
export const codigosValidos = (valor: unknown): valor is string[] => Array.isArray(valor) && (valor.length === 1 || valor.length === 4) && valor.every(codigo => typeof codigo === 'string' && !!figuraPorCodigo(codigo));

export interface Escudo { maes: string[]; filhas: string[]; netas: string[]; /** A da direita e a da esquerda. */ testemunhas: string[]; juiz: string; reconciliador: string; /** Os pontos das dezesseis. */ total: number }
/** As quatro mães geram todo o resto. Na leitura antiga, tudo corre da direita para a esquerda. */
export function escudoDe(maes: readonly string[]): Escudo {
  const filhas = [0, 1, 2, 3].map(linha => maes.map(mae => mae[linha]).join('')), pares = (lista: readonly string[]) => lista.flatMap((codigo, i) => i % 2 ? [juntar(lista[i - 1], codigo)] : []);
  const netas = pares([...maes, ...filhas]), testemunhas = pares(netas), [juiz] = pares(testemunhas), reconciliador = juntar(juiz, maes[0]);
  return { maes: [...maes], filhas, netas, testemunhas, juiz, reconciliador, total: [...maes, ...filhas, ...netas, ...testemunhas, juiz, reconciliador].reduce((soma, codigo) => soma + pontosDe(codigo), 0) };
}
