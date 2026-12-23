import type { ItemDaFila, MomentoDeLazer } from '@/lib/arcadia/tipos';

/** Uma janela de cada vez para o módulo inteiro. */
export type PedidoDeJanela =
  | { tipo: 'registrar'; item: ItemDaFila }
  | { tipo: 'verItem'; item: ItemDaFila }
  | { tipo: 'verMomento'; momento: MomentoDeLazer }
  | { tipo: 'momento'; momento: MomentoDeLazer }
  | { tipo: 'fila'; item?: ItemDaFila }
  | { tipo: 'confirmar'; titulo: string; texto: string; rotulo: string; aoConfirmar: () => void };
export type Abrir = (pedido: PedidoDeJanela) => void;
