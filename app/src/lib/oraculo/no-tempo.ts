/**
 * As cartas ao longo do tempo (ADR-014, fase 3): quais saíram mais, quais ainda não saíram e como os naipes e os
 * maiores se dividem no diário. Com 78 cartas, repetir é comum por acaso: nada aparece antes de um mínimo de cartas
 * tiradas, o total vem sempre ao lado, com a média que cada carta teria, e a tela nunca diz que a frequência
 * significa algo. Calculado na hora a partir do diário; nada é guardado.
 */
import type { ElementId } from '@/types';
import { CARTAS, NAIPES, type Carta } from './cartas';
import { somarDias, type Leitura } from './leitura';

/** Pouco mais de meio baralho: antes disso, qualquer repetição é acaso demais para virar lista. */
export const MINIMO_NO_TEMPO = 40;
/** Quantas cartas a lista das que mais saíram mostra, no máximo. */
const MAIS_VEZES = 5;

export type PeriodoNoTempo = 'tudo' | 'ano' | 'trimestre';
export const PERIODOS_NO_TEMPO: ReadonlyArray<{ id: PeriodoNoTempo; nome: string; dias: number | null }> = [
  { id: 'tudo', nome: 'Tudo', dias: null },
  { id: 'ano', nome: '12 meses', dias: 365 },
  { id: 'trimestre', nome: '3 meses', dias: 91 },
];

export interface CartaNoTempo { carta: Carta; vezes: number; invertida: number }
export interface GrupoNoTempo {
  id: 'maiores' | ElementId;
  nome: string;
  quantas: number;
  /** Parte das cartas tiradas, de 0 a 1. */
  parte: number;
  /** Parte que o grupo tem no baralho: 22/78 nos maiores, 14/78 em cada naipe. */
  noBaralho: number;
}
export interface CartasNoTempo {
  /** Cartas viradas no período, contando cada vez que saíram. */
  total: number;
  /** Leituras com ao menos uma carta virada no período. */
  leituras: number;
  /** Quantas vezes cada carta sairia, em média, se todas saíssem por igual. */
  media: number;
  /** Se já há cartas o bastante para mostrar a lista. */
  basta: boolean;
  /** Até cinco, só as que saíram duas vezes ou mais; um empate no corte sai inteiro, para a lista não escolher. */
  maisVezes: CartaNoTempo[];
  /** Na ordem do baralho. */
  nuncaSairam: Carta[];
  /** Maiores e depois os naipes na ordem da rosa: Fogo, Ar, Água, Terra. */
  grupos: GrupoNoTempo[];
}

const ORDEM: readonly ElementId[] = ['fogo', 'ar', 'agua', 'terra'];
const ORDEM_NO_BARALHO = new Map(CARTAS.map((carta, i) => [carta.id, i]));

/** As leituras do período: as do dia `hoje` para trás, dentro de `dias`. */
export function leiturasDoPeriodo(leituras: readonly Leitura[], hoje: string, periodo: PeriodoNoTempo): Leitura[] {
  return leituras.filter(leitura => noPeriodo(leitura.dia, hoje, periodo));
}

/** Se o dia `YYYY-MM-DD` cai no período, contado de `hoje` para trás; "tudo" aceita qualquer dia. */
export function noPeriodo(dia: string, hoje: string, periodo: PeriodoNoTempo): boolean {
  const dias = PERIODOS_NO_TEMPO.find(item => item.id === periodo)?.dias ?? null;
  return dias === null || (dia >= somarDias(hoje, 1 - dias) && dia <= hoje);
}

export function cartasNoTempo(leituras: readonly Leitura[], hoje: string, periodo: PeriodoNoTempo = 'tudo'): CartasNoTempo {
  const contagem = new Map<string, CartaNoTempo>(CARTAS.map(carta => [carta.id, { carta, vezes: 0, invertida: 0 }]));
  let total = 0, comCartas = 0;
  for (const leitura of leiturasDoPeriodo(leituras, hoje, periodo)) {
    let viradas = 0;
    for (const item of leitura.mesa) {
      const conta = item.virada ? contagem.get(item.carta) : undefined;
      if (!conta) continue;
      conta.vezes += 1; if (item.invertida) conta.invertida += 1;
      viradas += 1;
    }
    total += viradas; if (viradas) comCartas += 1;
  }

  const todas = [...contagem.values()];
  const ordenadas = todas.filter(item => item.vezes >= 2)
    .sort((a, b) => b.vezes - a.vezes || ORDEM_NO_BARALHO.get(a.carta.id)! - ORDEM_NO_BARALHO.get(b.carta.id)!);
  let maisVezes = ordenadas.slice(0, MAIS_VEZES);
  if (ordenadas.length > MAIS_VEZES && ordenadas[MAIS_VEZES].vezes === maisVezes[MAIS_VEZES - 1].vezes) {
    const corte = maisVezes[MAIS_VEZES - 1].vezes;
    maisVezes = maisVezes.filter(item => item.vezes > corte);
  }

  const parte = (quantas: number) => total ? quantas / total : 0;
  const maiores = todas.filter(item => item.carta.tipo === 'maior').reduce((soma, item) => soma + item.vezes, 0);
  const grupos: GrupoNoTempo[] = [
    { id: 'maiores', nome: 'Arcanos maiores', quantas: maiores, parte: parte(maiores), noBaralho: 22 / 78 },
    ...ORDEM.map(elemento => {
      const naipe = NAIPES.find(item => item.elemento === elemento)!;
      const quantas = todas.filter(item => item.carta.tipo === 'menor' && item.carta.naipe === naipe.id).reduce((soma, item) => soma + item.vezes, 0);
      return { id: elemento, nome: naipe.nome, quantas, parte: parte(quantas), noBaralho: 14 / 78 };
    }),
  ];

  return {
    total, leituras: comCartas, media: total / CARTAS.length, basta: total >= MINIMO_NO_TEMPO,
    maisVezes, nuncaSairam: todas.filter(item => !item.vezes).map(item => item.carta), grupos,
  };
}

/** "28%", sem casas: a precisão de um diário pessoal não pede mais. */
export const porcento = (parte: number): string => `${Math.round(parte * 100)}%`;

/** "0,5" ou "2": a média com uma casa, à brasileira. */
export const mediaEmTexto = (media: number): string => (Math.round(media * 10) / 10).toLocaleString('pt-BR');
