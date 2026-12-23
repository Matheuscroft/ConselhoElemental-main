/**
 * As Listas e o Cofre (ADR-028, fase 2). O dinheiro mora no Cofre: o desejo só aponta para a meta dele, e o total de uma compra vira
 * um lançamento de lá. A lista não guarda soma nenhuma. Puro.
 */
import type { ItemDoCofre } from '@/lib/cofre/tipos';
import type { Desejo, Lista } from './tipos';

/** A meta criada por "Juntar para isso", se ainda existe: apagada no Cofre, o desejo volta a oferecer. */
export const metaDoDesejo = (desejo: Pick<Desejo, 'metaId'>, cofreItens: readonly ItemDoCofre[]): ItemDoCofre | undefined =>
  desejo.metaId ? cofreItens.find(item => item.id === desejo.metaId && item.kind === 'goal') : undefined;

/** Como a compra aparece nos lançamentos do Cofre. */
export const descricaoDaCompra = (lista: Pick<Lista, 'titulo'>) => `Compras · ${lista.titulo}`;
