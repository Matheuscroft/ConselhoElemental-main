import type { Cronometro } from '@/lib/arcadia/cronometro';
import type { ItemDaFila, MomentoDeLazer, TetoDoDia } from '@/lib/arcadia/tipos';

/** Uma janela de cada vez para o módulo inteiro. */
export type PedidoDeJanela =
  | { tipo: 'registrar'; /** Sem item, um momento qualquer. */ item?: ItemDaFila }
  | { tipo: 'verItem'; item: ItemDaFila }
  | { tipo: 'verMomento'; momento: MomentoDeLazer }
  | { tipo: 'momento'; momento: MomentoDeLazer }
  | { tipo: 'fila'; item?: ItemDaFila }
  | { tipo: 'parar'; cronometro: Cronometro }
  | { tipo: 'limite'; teto?: TetoDoDia }
  | { tipo: 'confirmar'; titulo: string; texto: string; rotulo: string; aoConfirmar: () => void };
export type Abrir = (pedido: PedidoDeJanela) => void;
