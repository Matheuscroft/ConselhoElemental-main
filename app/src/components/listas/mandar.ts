import { toast } from 'sonner';
import { DA_BOTICA } from '@/lib/botica/nome';
import { listaParaMandar } from '@/lib/listas/escrita';
import type { ItemDeLista, Lista } from '@/lib/listas/tipos';

/**
 * Abre o compartilhar do aparelho com o que falta, em texto; sem ele, copia. Quem recebe pode colar de volta no app. Os pedidos dos
 * Elixires ficam de fora: nome de remédio não sai do app sem a pessoa perceber.
 */
export async function mandarLista(lista: Lista, itens: readonly ItemDeLista[]) {
  const vao = itens.filter(item => item.origem?.modulo !== 'botica'), fora = itens.filter(item => !item.marcado).length - vao.filter(item => !item.marcado).length;
  const aviso = fora ? `${fora === 1 ? 'Um pedido' : `${fora} pedidos`} ${DA_BOTICA} ${fora === 1 ? 'ficou' : 'ficaram'} de fora.` : '';
  if (!vao.some(item => !item.marcado)) return void toast(`Só faltam pedidos ${DA_BOTICA}, e eles não são mandados.`);
  const text = listaParaMandar(lista, vao);
  try {
    if (typeof navigator.share === 'function') { if (aviso) toast(aviso); return await navigator.share({ text }); }
    await navigator.clipboard.writeText(text); toast.success(`Lista copiada.${aviso ? ` ${aviso}` : ''}`);
  } catch (erro) { if (!(erro instanceof DOMException && erro.name === 'AbortError')) toast.error('Não deu para mandar a lista.'); }
}
