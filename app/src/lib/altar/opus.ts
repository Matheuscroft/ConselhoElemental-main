/**
 * Magnum Opus (ADR-031, fase 8; Matheus, 23/12/2026): uma transformação interior acompanhada pelas fases da alquimia. Sem prazo, sem
 * pontos e sem vínculo com as Grandes Obras do app; o que paga são os rituais, pela regra de sempre. A pedra é o símbolo do resultado,
 * e muda de cor a cada fase. Textos em rascunho. Puro.
 */
import type { FaseDaOpus, ItemDoAltar, Opus } from './tipos';

export const opusDe = (itens: readonly ItemDoAltar[]) => itens.filter((item): item is Opus => item.kind === 'opus');

export interface Fase { id: FaseDaOpus; nome: string; cor: string; oQue: string; pergunta: string }
export const FASES_DA_OPUS: readonly Fase[] = [
  { id: 'nigredo', nome: 'Nigredo', cor: 'preto', oQue: 'O que se desfaz', pergunta: 'O que já não serve do jeito que está?' },
  { id: 'albedo', nome: 'Albedo', cor: 'branco', oQue: 'O que se limpa', pergunta: 'O que sobra quando você tira o que não é seu?' },
  { id: 'citrinitas', nome: 'Citrinitas', cor: 'amarelo', oQue: 'O que clareia', pergunta: 'O que você começa a entender?' },
  { id: 'rubedo', nome: 'Rubedo', cor: 'vermelho', oQue: 'O que se completa', pergunta: 'Como isso aparece na sua vida, agora?' },
];
/** A citrinitas é opcional: muitas versões da obra têm só três fases. */
export const fasesDa = (opus: Pick<Opus, 'comCitrinitas'>) => FASES_DA_OPUS.filter(fase => fase.id !== 'citrinitas' || opus.comCitrinitas);
/** Sem a citrinitas, quem estava nela volta à albedo. */
export const faseValida = (fase: FaseDaOpus, comCitrinitas: boolean | undefined): FaseDaOpus => fase === 'citrinitas' && !comCitrinitas ? 'albedo' : fase;

/** O modelo de ritual da transmutação mental (`modelos.ts`): do que sinto ao que quero sentir. */
export const RITUAL_DE_TRANSMUTACAO = 'transmutacao';
