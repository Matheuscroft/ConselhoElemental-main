/** O que a banca mostra: os caixotes, na ordem dos corredores da pessoa, e o que a lousa diz. Puro. */
import { diaFalado, ordemDosCorredores, type DiaDaCompra } from './regras';
import { retratoDoItem, type Retrato } from './retratos';
import type { ItemDeLista, Lista } from './tipos';

export interface Caixote { id: string; itens: { id: string; retrato: Retrato; naCesta: boolean }[] }
/** Numa lista sem corredores, quantos itens dividem um caixote e quantos caixotes cabem. */
const POR_CAIXOTE = 4, CAIXOTES = 8;

/** Um caixote por corredor com itens, mesmo que já estejam todos na cesta: ele só some quando a compra termina. */
export function caixotesDaBanca(lista: Lista, itens: readonly ItemDeLista[]): Caixote[] {
  const peca = (item: ItemDeLista) => ({ id: item.id, retrato: retratoDoItem(item), naCesta: !!item.marcado });
  if (lista.porCorredor) return ordemDosCorredores(lista).flatMap(corredor => {
    const deles = itens.filter(item => (item.corredor ?? 'outros') === corredor);
    return deles.length ? [{ id: corredor, itens: deles.map(peca) }] : [];
  });
  const cabem = Math.max(POR_CAIXOTE, Math.ceil(itens.length / CAIXOTES));
  return Array.from({ length: Math.ceil(itens.length / cabem) }, (_, i) => ({ id: `caixote-${i + 1}`, itens: itens.slice(i * cabem, (i + 1) * cabem).map(peca) }));
}

/** A lousa: o nome da lista e o dia da compra aberta, sem cobrança quando ele passou. */
export function lousaDaLista(lista: Pick<Lista, 'titulo'>, compra: DiaDaCompra | null, hoje: string): readonly [string, string] {
  return [lista.titulo, !compra || compra.feito ? 'Que dia?' : compra.dia ? diaFalado(compra.dia, hoje) : 'Sem dia'];
}
