import { toast } from 'sonner';
import { listaParaMandar } from '@/lib/listas/escrita';
import type { ItemDeLista, Lista } from '@/lib/listas/tipos';

/** Abre o compartilhar do aparelho com o que falta, em texto; sem ele, copia. Quem recebe pode colar de volta no app. */
export async function mandarLista(lista: Lista, itens: readonly ItemDeLista[]) {
  const text = listaParaMandar(lista, itens);
  try {
    if (typeof navigator.share === 'function') return await navigator.share({ text });
    await navigator.clipboard.writeText(text); toast.success('Lista copiada.');
  } catch (erro) { if (!(erro instanceof DOMException && erro.name === 'AbortError')) toast.error('Não deu para mandar a lista.'); }
}
