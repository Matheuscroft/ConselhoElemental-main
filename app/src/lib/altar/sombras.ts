/**
 * Sombras (ADR-031, fase 5; Matheus, 23/12/2026): o que a pessoa reconhece em si, escuta, de que acha o dom e que integra. A ideia vem
 * de Jung: integrar, não eliminar. O app pergunta e nunca afirma. Reconhecer e integrar não pagam: só a sessão, pela prática
 * `sombra`, como qualquer outra. As portas de entrada que leem o mapa, os chakras e o Oráculo ficam em `portas.ts`. Puro.
 */
import type { ElementId } from '@/types';
import type { ItemDoAltar, PortaDaSombra, Sombra } from './tipos';

export const sombrasDe = (itens: readonly ItemDoAltar[]) => itens.filter((item): item is Sombra => item.kind === 'sombra');

export const PORTAS: readonly { id: PortaDaSombra; nome: string }[] = [
  { id: 'livre', nome: 'Já sei qual é' }, { id: 'elemento', nome: 'Elementos' }, { id: 'mapa', nome: 'Mapa astral' }, { id: 'chakra', nome: 'Chakras' }, { id: 'oraculo', nome: 'Oráculo' }, { id: 'outros', nome: 'Os outros' },
];

/** Textos em rascunho. O éter não tem sombra: é o centro onde as quatro se encontram. */
export const SOMBRA_DOS_ELEMENTOS: Readonly<Record<ElementId, { falta: string; excesso: string; dom: string }>> = {
  fogo: { falta: 'apatia, medo de agir', excesso: 'raiva, pressa', dom: 'coragem e limite' },
  agua: { falta: 'frieza, distância', excesso: 'afogar-se no que sente', dom: 'empatia e entrega' },
  ar: { falta: 'confusão, silêncio', excesso: 'dispersão, viver na cabeça', dom: 'clareza e palavra' },
  terra: { falta: 'desamparo, falta de chão', excesso: 'rigidez, apego', dom: 'firmeza e cuidado' },
};

export type PassoDaSombra = 'reconhecer' | 'escutar' | 'dom' | 'integrar';
export const PASSOS_DA_SOMBRA: readonly { id: PassoDaSombra; nome: string }[] = [
  { id: 'reconhecer', nome: 'Reconhecer' }, { id: 'escutar', nome: 'Escutar' }, { id: 'dom', nome: 'Achar o dom' }, { id: 'integrar', nome: 'Integrar' },
];
/** Onde ela está, pelo que já foi escrito. É só o passo que se abre primeiro: a pessoa vai a qualquer um, na ordem que quiser. */
export const passoDaSombra = (sombra: Pick<Sombra, 'escuta' | 'protege' | 'dom'>): PassoDaSombra => !sombra.escuta && !sombra.protege ? 'escutar' : !sombra.dom ? 'dom' : 'integrar';

/** Gestos pequenos para começar, do lado de onde a sombra veio. Textos em rascunho: são sugestões, e a pessoa escreve o que quiser. */
const GESTOS: Readonly<Record<ElementId, { falta: readonly string[]; excesso: readonly string[] }>> = {
  fogo: { falta: ['Começar hoje uma coisa que venho adiando', 'Dizer em voz alta o que eu quero'], excesso: ['Respirar dez vezes antes de responder', 'Deixar alguém terminar de falar'] },
  agua: { falta: ['Contar a alguém como estou de verdade', 'Perguntar a alguém como está e só escutar'], excesso: ['Escrever o que sinto antes de agir', 'Dizer não a um pedido que me esgota'] },
  ar: { falta: ['Escrever em uma frase o que eu penso', 'Fazer a pergunta que ficou presa'], excesso: ['Ficar dez minutos sem tela', 'Terminar uma coisa antes de abrir outra'] },
  terra: { falta: ['Pedir ajuda em uma coisa concreta', 'Fazer uma refeição sem pressa'], excesso: ['Doar uma coisa que não uso', 'Mudar um detalhe da minha rotina'] },
};
/** A pista diz de onde a sombra veio, e o elemento, o lado. Sem saber o lado, vem um de cada. Sem elemento, sugestões que servem a qualquer uma. */
export function gestosPara({ elemento, pista = '', luz }: Pick<Sombra, 'elemento' | 'pista' | 'luz'>): readonly string[] {
  if (luz) return ['Fazer uma vez o que admiro na outra pessoa', 'Mostrar a alguém algo que eu fiz'];
  if (!elemento) return ['Dizer não uma vez nesta semana', 'Pedir desculpa a alguém', 'Fazer uma coisa só por mim'];
  const { falta, excesso } = GESTOS[elemento];
  return pista.endsWith('na falta') ? falta : pista.endsWith('no excesso') ? excesso : [falta[0], excesso[0]];
}

/** O modelo de ritual que fecha o caminho (`modelos.ts`). */
export const RITUAL_DE_INTEGRACAO = 'integrar-sombra';
