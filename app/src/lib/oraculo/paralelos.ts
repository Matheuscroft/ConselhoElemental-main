/**
 * Paralelos dentro da leitura (ADR-014, fase 3): elemento dominante e ausente, arcanos maiores, números repetidos,
 * figuras da corte e invertidas. Só conta as cartas já viradas. São curiosidades para olhar o conjunto, ditas no tom de
 * reflexão do Oráculo: nada aqui prevê, e o equilíbrio é da leitura, sem se somar nem se comparar com os pontos
 * elementais do app.
 */
import type { ElementId } from '@/types';
import { cartaPorId, NAIPES, type Carta } from './cartas';
import type { Leitura } from './leitura';

/** Com menos cartas, qualquer "padrão" é acaso demais para virar frase. */
export const MINIMO_PARA_PADROES = 3;
/** Ausência só diz algo quando cabe uma carta de cada elemento. */
const MINIMO_PARA_AUSENCIA = 4;

export interface ElementoNaLeitura { elemento: ElementId; nome: string; naipe: string; quantas: number }
export interface PadroesDaLeitura {
  total: number;
  /** Na ordem da rosa do app: Fogo, Ar, Água, Terra. */
  elementos: ElementoNaLeitura[];
  maiores: number;
  figuras: number;
  invertidas: number;
  dominante: ElementId | null;
  ausentes: ElementId[];
  /** Números de 1 a 10 que saíram mais de uma vez nos menores. */
  repetidos: Array<{ numero: number; quantas: number }>;
  /** As frases, na ordem: elementos, maiores, números, figuras, invertidas. */
  observacoes: string[];
}

const ORDEM: readonly ElementId[] = ['fogo', 'ar', 'agua', 'terra'];
const NOME: Record<ElementId, string> = { fogo: 'Fogo', ar: 'Ar', agua: 'Água', terra: 'Terra' } as Record<ElementId, string>;
const naipeDo = (elemento: ElementId) => NAIPES.find(naipe => naipe.elemento === elemento)!;
const POR_EXTENSO = ['', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze'];
const NUMERO_POR_EXTENSO = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze'];
const PLURAL = ['', 'Ases', 'Dois', 'Três', 'Quatros', 'Cincos', 'Seis', 'Setes', 'Oitos', 'Noves', 'Dez'];
const maiuscula = (texto: string) => texto[0].toUpperCase() + texto.slice(1);

/** Os padrões das cartas já viradas; nulo com menos de três. */
export function padroesDaLeitura(leitura: Leitura): PadroesDaLeitura | null {
  const viradas = leitura.mesa.filter(item => item.virada)
    .map(item => ({ carta: cartaPorId(item.carta), invertida: item.invertida }))
    .filter((item): item is { carta: Carta; invertida: boolean } => !!item.carta);
  const total = viradas.length;
  if (total < MINIMO_PARA_PADROES) return null;

  const elementos = ORDEM.map(elemento => ({
    elemento, nome: NOME[elemento], naipe: naipeDo(elemento).nome,
    quantas: viradas.filter(({ carta }) => carta.tipo === 'menor' && carta.elemento === elemento).length,
  }));
  const maiores = viradas.filter(({ carta }) => carta.tipo === 'maior').length;
  const figuras = viradas.filter(({ carta }) => carta.tipo === 'menor' && carta.figura).length;
  const invertidas = viradas.filter(item => item.invertida).length;

  const maximo = Math.max(...elementos.map(item => item.quantas));
  const dominante = maximo >= 2 && elementos.filter(item => item.quantas === maximo).length === 1 ? elementos.find(item => item.quantas === maximo)!.elemento : null;
  const ausentes = total >= MINIMO_PARA_AUSENCIA && maiores < total ? elementos.filter(item => !item.quantas).map(item => item.elemento) : [];
  const contagem = new Map<number, number>();
  for (const { carta } of viradas) if (carta.tipo === 'menor' && !carta.figura) contagem.set(carta.numero, (contagem.get(carta.numero) ?? 0) + 1);
  const repetidos = [...contagem].filter(([, quantas]) => quantas >= 2).map(([numero, quantas]) => ({ numero, quantas })).sort((a, b) => a.numero - b.numero);

  const observacoes: string[] = [];
  if (dominante) {
    const item = elementos.find(e => e.elemento === dominante)!;
    observacoes.push(`${item.nome} aparece mais: ${POR_EXTENSO[item.quantas]} das ${POR_EXTENSO[total]} cartas são de ${item.naipe}. A leitura pode estar puxando para ${naipeDo(dominante).tema}.`);
  }
  if (ausentes.length && ausentes.length < 4) {
    const nomes = ausentes.map(elemento => `${naipeDo(elemento).nome} (${NOME[elemento]})`);
    const temas = ausentes.map(elemento => naipeDo(elemento).tema);
    const nomesComNem = nomes.length < 2 ? nomes[0] : `${nomes.slice(0, -1).join(', ')} nem ${nomes[nomes.length - 1]}`;
    observacoes.push(`Nenhuma carta de ${nomesComNem}. ${maiuscula(temas.join('; '))}: o que disso pode estar fora do quadro?`);
  }
  if (maiores === total) observacoes.push(`Todas as ${POR_EXTENSO[total]} cartas são arcanos maiores: a questão pode tocar em algo grande, de fase da vida.`);
  else if (maiores >= 2 && maiores * 2 >= total) observacoes.push(`${maiuscula(POR_EXTENSO[maiores])} das ${POR_EXTENSO[total]} cartas são arcanos maiores: a questão pode tocar em algo grande, de fase da vida.`);
  else if (!maiores && total >= 5) observacoes.push('Nenhum arcano maior: a questão pode estar mais no dia a dia, ao alcance das suas mãos.');
  for (const { numero, quantas } of repetidos) observacoes.push(`${maiuscula(NUMERO_POR_EXTENSO[quantas])} ${PLURAL[numero]}: o mesmo número em naipes diferentes pode ser um tema só, visto por lados diferentes.`);
  if (figuras >= 2) observacoes.push(`${maiuscula(POR_EXTENSO[figuras])} figuras da corte: pessoas, ou jeitos de ser, podem ter um papel grande aqui.`);
  if (invertidas >= 2 && invertidas * 2 >= total) observacoes.push(`${maiuscula(POR_EXTENSO[invertidas])} cartas invertidas: algo pode estar travado, voltado para dentro ou ainda se formando.`);

  return { total, elementos, maiores, figuras, invertidas, dominante, ausentes, repetidos, observacoes };
}
