/**
 * As 78 cartas do tarô (ADR-014, fase 1). O id é estável e não depende do número: Força e Justiça trocam de lugar
 * (8 e 11) conforme a tradição do baralho. O que fica guardado é o id; nome e palavras podem ser reescritos.
 * A ordem e a numeração são as do baralho de 1909.
 */
import type { ElementId } from '@/types';

export type NaipeId = 'paus' | 'copas' | 'espadas' | 'ouros';
export interface Naipe { id: NaipeId; nome: string; elemento: ElementId; /** Do que o naipe trata, no meio de uma frase. */ tema: string }
export const NAIPES: readonly Naipe[] = [
  { id: 'paus', nome: 'Paus', elemento: 'fogo', tema: 'vontade, impulso e criação' },
  { id: 'copas', nome: 'Copas', elemento: 'agua', tema: 'afeto, vínculo e imaginação' },
  { id: 'espadas', nome: 'Espadas', elemento: 'ar', tema: 'pensamento, palavra e conflito' },
  { id: 'ouros', nome: 'Ouros', elemento: 'terra', tema: 'corpo, trabalho e sustento' },
];

export type Figura = 'valete' | 'cavaleiro' | 'rainha' | 'rei';
interface Base { id: string; nome: string; palavras: readonly string[] }
/** Os maiores ficam acima dos naipes: não têm elemento no app. */
export interface ArcanoMaior extends Base { tipo: 'maior'; /** 0 a 21, no baralho de 1909. */ numero: number }
export interface ArcanoMenor extends Base { tipo: 'menor'; naipe: NaipeId; elemento: ElementId; /** 1 (Ás) a 10, e 11 a 14 nas figuras. */ numero: number; figura: Figura | null }
export type Carta = ArcanoMaior | ArcanoMenor;

const MAIORES: ReadonlyArray<readonly [string, string, string]> = [
  ['louco', 'O Louco', 'começo, leveza, salto'],
  ['mago', 'O Mago', 'intenção, habilidade, foco'],
  ['sacerdotisa', 'A Sacerdotisa', 'silêncio, intuição, mistério'],
  ['imperatriz', 'A Imperatriz', 'cuidado, fertilidade, prazer'],
  ['imperador', 'O Imperador', 'estrutura, limite, autoridade'],
  ['hierofante', 'O Hierofante', 'tradição, ensino, pertencimento'],
  ['enamorados', 'Os Enamorados', 'escolha, encontro, valores'],
  ['carro', 'O Carro', 'direção, vontade, avanço'],
  ['forca', 'A Força', 'coragem, paciência, doçura'],
  ['eremita', 'O Eremita', 'recolhimento, busca, sabedoria'],
  ['roda-da-fortuna', 'A Roda da Fortuna', 'ciclo, virada, movimento'],
  ['justica', 'A Justiça', 'equilíbrio, verdade, responsabilidade'],
  ['enforcado', 'O Enforcado', 'pausa, entrega, outro ângulo'],
  ['morte', 'A Morte', 'fim de fase, passagem, renovação'],
  ['temperanca', 'A Temperança', 'medida, mistura, paciência'],
  ['diabo', 'O Diabo', 'apego, desejo, hábito'],
  ['torre', 'A Torre', 'ruptura, revelação, verdade'],
  ['estrela', 'A Estrela', 'esperança, calma, inspiração'],
  ['lua', 'A Lua', 'incerteza, sonho, instinto'],
  ['sol', 'O Sol', 'clareza, alegria, vitalidade'],
  ['julgamento', 'O Julgamento', 'chamado, balanço, despertar'],
  ['mundo', 'O Mundo', 'conclusão, inteireza, passagem'],
];

const NUMEROS = ['Ás', 'Dois', 'Três', 'Quatro', 'Cinco', 'Seis', 'Sete', 'Oito', 'Nove', 'Dez'];
export const FIGURAS: ReadonlyArray<{ id: Figura; nome: string }> = [
  { id: 'valete', nome: 'Valete' }, { id: 'cavaleiro', nome: 'Cavaleiro' }, { id: 'rainha', nome: 'Rainha' }, { id: 'rei', nome: 'Rei' },
];

/** Do Ás ao Rei, na ordem do naipe. */
const PALAVRAS: Record<NaipeId, readonly string[]> = {
  paus: [
    'faísca, impulso, início', 'plano, horizonte, escolha', 'expansão, espera ativa, visão', 'celebração, chão, acolhida', 'atrito, disputa, energia',
    'reconhecimento, conquista, visibilidade', 'defesa, posição, firmeza', 'rapidez, notícia, movimento', 'resistência, guarda, cansaço', 'peso, excesso, dever',
    'curiosidade, entusiasmo, descoberta', 'aventura, pressa, paixão', 'calor, confiança, presença', 'visão, liderança, iniciativa',
  ],
  copas: [
    'abertura, afeto, transbordar', 'encontro, reciprocidade, acordo', 'amizade, partilha, festa', 'tédio, recusa, introspecção', 'perda, luto, o que ficou',
    'memória, ternura, infância', 'fantasia, opções, ilusão', 'partida, busca, desapego', 'contentamento, gosto, satisfação', 'harmonia, lar, pertencimento',
    'sensibilidade, surpresa, mensagem', 'romance, convite, ideal', 'empatia, escuta, intuição', 'serenidade, maturidade, acolhimento',
  ],
  espadas: [
    'clareza, verdade, corte', 'impasse, proteção, adiamento', 'dor, separação, palavra dura', 'repouso, trégua, silêncio', 'vitória vazia, conflito, orgulho',
    'travessia, transição, alívio', 'estratégia, segredo, atalho', 'restrição, medo, saída', 'angústia, insônia, preocupação', 'esgotamento, limite, fim de ciclo',
    'vigilância, curiosidade, pergunta', 'pressa, franqueza, ímpeto', 'lucidez, independência, limite', 'critério, razão, imparcialidade',
  ],
  ouros: [
    'semente, oportunidade, matéria', 'equilíbrio, jogo, adaptação', 'ofício, colaboração, aprendizado', 'segurança, controle, apego', 'falta, exclusão, abrigo',
    'troca, generosidade, medida', 'espera, avaliação, paciência', 'prática, dedicação, detalhe', 'autonomia, conforto, colheita', 'legado, família, permanência',
    'estudo, interesse, projeto', 'constância, método, rotina', 'cuidado prático, fartura, presença', 'solidez, provisão, experiência',
  ],
};

const lista = (palavras: string): readonly string[] => palavras.split(', ');

const maiores = MAIORES.map(([id, nome, palavras], numero): ArcanoMaior => ({ id: `maior-${id}`, tipo: 'maior', nome, numero, palavras: lista(palavras) }));
const menores = NAIPES.flatMap(naipe => PALAVRAS[naipe.id].map((palavras, indice): ArcanoMenor => {
  const figura = indice >= NUMEROS.length ? FIGURAS[indice - NUMEROS.length] : null;
  return {
    id: `${naipe.id}-${String(indice + 1).padStart(2, '0')}`, tipo: 'menor', nome: `${figura ? figura.nome : NUMEROS[indice]} de ${naipe.nome}`,
    naipe: naipe.id, elemento: naipe.elemento, numero: indice + 1, figura: figura?.id ?? null, palavras: lista(palavras),
  };
}));

export const CARTAS: readonly Carta[] = [...maiores, ...menores];
const POR_ID: ReadonlyMap<string, Carta> = new Map(CARTAS.map(carta => [carta.id, carta]));
export const cartaPorId = (id: string): Carta | undefined => POR_ID.get(id);
export const cartaExiste = (id: unknown): id is string => typeof id === 'string' && POR_ID.has(id);
export const naipePorId = (id: NaipeId): Naipe => NAIPES.find(naipe => naipe.id === id)!;
