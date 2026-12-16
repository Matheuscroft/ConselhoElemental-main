/**
 * As 21 frases da leitura (ADR-017, rascunho em revisão): sobre as últimas duas semanas, três por chakra. Mudou o texto
 * de uma frase, sobe `VERSAO_DAS_FRASES`; as leituras antigas guardam o resultado e não são recalculadas.
 */
import type { ChakraId } from './chakras';

export const VERSAO_DAS_FRASES = '1';
export type TipoDeFrase = 'falta' | 'equilibrio' | 'excesso';
export interface Frase { id: string; chakra: ChakraId; tipo: TipoDeFrase; texto: string }

const TEXTOS: Record<ChakraId, Record<TipoDeFrase, string>> = {
  raiz: { falta: 'Senti falta de chão: casa, dinheiro ou rotina me preocuparam.', equilibrio: 'Senti uma base firme para o dia a dia.', excesso: 'Resisti a mudanças, mesmo pequenas ou boas.' },
  sacral: { falta: 'Fiz as coisas no automático, com pouco prazer.', equilibrio: 'Tive momentos de prazer e leveza.', excesso: 'Fui pelo impulso e me arrependi depois.' },
  plexo: { falta: 'Duvidei da minha capacidade de decidir ou de começar.', equilibrio: 'Decidi o que queria e dei o passo seguinte.', excesso: 'Me irritei quando algo não saiu do meu jeito.' },
  cardiaco: { falta: 'Me fechei, mesmo perto de quem gosto.', equilibrio: 'Dei e recebi carinho com naturalidade.', excesso: 'Cuidei dos outros e me deixei para depois.' },
  laringeo: { falta: 'Engoli algo que eu queria dizer.', equilibrio: 'Falei o que penso com clareza e respeito.', excesso: 'Falei mais do que ouvi.' },
  frontal: { falta: 'Tive dificuldade de enxergar o que era importante.', equilibrio: 'Vi as coisas com clareza e confiei na minha percepção.', excesso: 'Fiquei remoendo os mesmos pensamentos.' },
  coronario: { falta: 'Senti que faltava sentido no que eu fazia.', equilibrio: 'Senti que faço parte de algo maior que eu.', excesso: 'Me refugiei em ideias ou na espiritualidade para adiar o que era prático.' },
};

export const idDaFrase = (chakra: ChakraId, tipo: TipoDeFrase) => `${chakra}-${tipo}`;

/** Cada passo tem uma frase de cada chakra, com os tipos misturados e fora da ordem dos chakras. */
const ROTEIRO: readonly (readonly [ChakraId, TipoDeFrase])[][] = [
  [['cardiaco', 'equilibrio'], ['raiz', 'falta'], ['frontal', 'excesso'], ['sacral', 'equilibrio'], ['coronario', 'falta'], ['plexo', 'excesso'], ['laringeo', 'falta']],
  [['plexo', 'falta'], ['laringeo', 'equilibrio'], ['raiz', 'excesso'], ['coronario', 'equilibrio'], ['sacral', 'falta'], ['cardiaco', 'excesso'], ['frontal', 'equilibrio']],
  [['sacral', 'excesso'], ['frontal', 'falta'], ['plexo', 'equilibrio'], ['laringeo', 'excesso'], ['raiz', 'equilibrio'], ['cardiaco', 'falta'], ['coronario', 'excesso']],
];

export const PASSOS: readonly (readonly Frase[])[] = ROTEIRO.map(passo =>
  passo.map(([chakra, tipo]) => ({ id: idDaFrase(chakra, tipo), chakra, tipo, texto: TEXTOS[chakra][tipo] })));
export const FRASES: readonly Frase[] = PASSOS.flat();

/** As respostas de 0 a 4; "Prefiro não responder" é `null`. */
export const OPCOES = ['Nunca', 'Raramente', 'Às vezes', 'Muitas vezes', 'Sempre'] as const;
