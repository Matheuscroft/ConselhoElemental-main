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

/** O modelo de ritual que fecha o caminho (`modelos.ts`). */
export const RITUAL_DE_INTEGRACAO = 'integrar-sombra';
