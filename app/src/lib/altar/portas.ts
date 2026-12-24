/**
 * As portas de entrada das Sombras (ADR-031, fase 5): o que o mapa, os chakras e as cartas invertidas podem perguntar. Cada pista é
 * uma pergunta, nunca uma afirmação sobre a pessoa. Textos em rascunho. Carregado só quando a folha abre. Puro.
 */
import type { ElementId } from '@/types';
import type { PontoExtraId } from '../astrologia/pontos';
import type { AstroId } from '../astrologia/astros';
import type { Mapa } from '../astrologia/mapa';
import { NOME_DO_ELEMENTO, SIGNOS, elementoDoSigno, indiceDoSigno } from '../astrologia/zodiaco';
import { CHAKRAS, type ChakraId } from '../chakras/chakras';
import { cartaPorId } from '../oraculo/cartas';
import type { Leitura } from '../oraculo/leitura';
import { SOMBRA_DOS_ELEMENTOS } from './sombras';

export interface Pista { id: string; /** O que fica guardado com a sombra. */ pista: string; pergunta: string; elemento?: ElementId }

const ORDEM: readonly ElementId[] = ['fogo', 'agua', 'ar', 'terra'];
/** Os oito lados. Com o mapa, os elementos de menor e de maior presença vêm antes e dizem por quê. */
export function pistasDosElementos(presenca?: Mapa['elementos']): Pista[] {
  const valores = presenca ? ORDEM.map(id => presenca[id]) : [], menor = Math.min(...valores), maior = Math.max(...valores);
  const todas = ORDEM.flatMap(id => (['falta', 'excesso'] as const).map(lado => {
    const doMapa = !!presenca && menor < maior && presenca[id] === (lado === 'falta' ? menor : maior);
    return { doMapa, id: `${id}:${lado}`, elemento: id, pista: `${NOME_DO_ELEMENTO[id]}, ${lado === 'falta' ? 'na falta' : 'no excesso'}`, pergunta: `${doMapa ? `É o elemento que ${lado === 'falta' ? 'menos' : 'mais'} aparece no seu mapa. ` : ''}Às vezes aparece como ${SOMBRA_DOS_ELEMENTOS[id][lado]}.` };
  }));
  return todas.sort((a, b) => Number(b.doMapa) - Number(a.doMapa)).map(({ id, elemento, pista, pergunta }) => ({ id, elemento, pista, pergunta }));
}

const DO_MAPA: readonly { id: AstroId | PontoExtraId; nome: string; tema: string }[] = [
  { id: 'saturno', nome: 'Saturno', tema: 'onde a gente se cobra e tem medo de falhar' },
  { id: 'plutao', nome: 'Plutão', tema: 'o que a gente tenta controlar para não perder' },
  { id: 'lilith', nome: 'Lilith', tema: 'o que a gente quer e aprendeu a esconder' },
  { id: 'quiron', nome: 'Quíron', tema: 'uma dor antiga que ainda pede cuidado' },
  { id: 'nodoSul', nome: 'Nodo Sul', tema: 'o jeito conhecido em que a gente se acomoda' },
];
const DAS_CASAS = [{ casa: 8, tema: 'o que a gente divide com alguém e teme perder' }, { casa: 12, tema: 'o que a gente esconde até de si' }] as const;

/** As casas 8 e 12 só existem com a hora do nascimento. Sem ela, um astro que trocou de signo no dia fica com os dois. */
export function pistasDoMapa(mapa: Pick<Mapa, 'astros' | 'pontos' | 'angulos'>): Pista[] {
  const corpos = [...mapa.astros, ...mapa.pontos.map(ponto => ({ ...ponto, signosPossiveis: null }))];
  return [
    ...DO_MAPA.flatMap(({ id, nome, tema }): Pista[] => {
      const corpo = corpos.find(item => item.id === id);
      if (!corpo) return [];
      const signo = indiceDoSigno(corpo.longitude), signos = corpo.signosPossiveis, pista = `${nome} em ${signos ? signos.map(item => SIGNOS[item]).join(' ou ') : SIGNOS[signo]}${corpo.casa ? `, na casa ${corpo.casa}` : ''}`;
      return [{ id, pista, pergunta: `Costuma falar de ${tema}. Isso conversa com você?`, elemento: signos ? undefined : elementoDoSigno(signo) }];
    }),
    ...(mapa.angulos ? DAS_CASAS.map(({ casa, tema }): Pista => { const signo = indiceDoSigno(mapa.angulos!.cuspides[casa - 1]); return { id: `casa-${casa}`, pista: `Casa ${casa} em ${SIGNOS[signo]}`, pergunta: `Costuma falar de ${tema}. Isso conversa com você?`, elemento: elementoDoSigno(signo) }; }) : []),
  ];
}

const DO_CHAKRA: Partial<Record<ChakraId, ElementId>> = { raiz: 'terra', sacral: 'agua', plexo: 'fogo', cardiaco: 'ar' };
export const pistasDosChakras = (): Pista[] => CHAKRAS.flatMap(chakra => (['falta', 'excesso'] as const).map(lado => ({ id: `${chakra.id}:${lado}`, pista: `${chakra.nome}, ${lado === 'falta' ? 'na falta' : 'no excesso'}`, pergunta: chakra[lado], elemento: DO_CHAKRA[chakra.id] })));

/** As últimas cartas que a pessoa já virou invertidas, sem repetir. */
export function pistasDoOraculo(leituras: readonly Pick<Leitura, 'dia' | 'mesa'>[], quantas = 8): Pista[] {
  const vistas = new Set<string>();
  return [...leituras].sort((a, b) => b.dia.localeCompare(a.dia)).flatMap(leitura => leitura.mesa).flatMap((item): Pista[] => {
    const carta = item.invertida && item.virada && !vistas.has(item.carta) ? cartaPorId(item.carta) : undefined;
    if (!carta) return [];
    vistas.add(item.carta);
    return [{ id: carta.id, pista: `${carta.nome}, invertida`, pergunta: `Fala de ${carta.palavras.join(', ')}. O que disso você evita olhar?`, elemento: carta.tipo === 'menor' ? carta.elemento : undefined }];
  }).slice(0, quantas);
}
