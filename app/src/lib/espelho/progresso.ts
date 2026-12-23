/**
 * Fotos de progresso (ADR-024, fase 5): a mesma moldura a cada vez e dois dias lado a lado. Sem nota, sem legenda automática,
 * sem análise; só aparecem dentro do Espelho, nunca no painel nem em recado. Puro.
 */
import type { FotoDeProgresso, InterruptorId, Interruptores, ItemDoEspelho } from './tipos';

export interface AssuntoDaFoto {
  id: 'rosto' | 'cabelo' | 'barba' | 'pele'; nome: string; interruptor: InterruptorId | null; /** O lembrete de luz e ângulo. */ dica: string;
  /** A moldura num quadro de 300 × 400: a elipse onde encaixar o que se quer comparar. */ moldura: { cx: number; cy: number; rx: number; ry: number };
}
export const ASSUNTOS: readonly AssuntoDaFoto[] = [
  { id: 'rosto', nome: 'Rosto', interruptor: null, dica: 'De frente, com a luz no rosto (perto de uma janela), o celular na altura dos olhos.', moldura: { cx: 150, cy: 190, rx: 95, ry: 130 } },
  { id: 'cabelo', nome: 'Cabelo', interruptor: 'cabelo', dica: 'A cabeça inteira dentro da moldura, com a mesma luz e o mesmo lado da vez anterior.', moldura: { cx: 150, cy: 170, rx: 125, ry: 140 } },
  { id: 'barba', nome: 'Barba', interruptor: 'barba', dica: 'Queixo na parte de baixo da moldura, luz de frente e a boca fechada.', moldura: { cx: 150, cy: 225, rx: 105, ry: 115 } },
  { id: 'pele', nome: 'Pele', interruptor: 'pele', dica: 'Sem filtro, de dia, a mesma distância de sempre.', moldura: { cx: 150, cy: 200, rx: 115, ry: 115 } },
];
export const assuntoDe = (id: string) => ASSUNTOS.find(item => item.id === id);
/** Quem não liga um item nunca o vê; o rosto aparece sempre. */
export const assuntosVisiveis = (interruptores: Interruptores) => ASSUNTOS.filter(item => !item.interruptor || interruptores[item.interruptor]);

/** As fotos de um assunto, da mais antiga à mais nova. */
export const fotosDe = (itens: readonly ItemDoEspelho[], assunto: string): FotoDeProgresso[] => itens
  .filter((item): item is FotoDeProgresso => item.kind === 'progresso' && item.assunto === assunto)
  .sort((a, b) => a.dia.localeCompare(b.dia) || a.criada.localeCompare(b.criada));
