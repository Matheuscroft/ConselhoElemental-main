import { toast } from 'sonner';
import type { ItemDeLista } from '@/lib/listas/tipos';
import { useAppStore } from '@/stores/appStore';

const loja = useAppStore.getState;

/** Volta como item novo, com tudo o que tinha: assim o outro aparelho não o confunde com o que saiu. */
function devolver(item: ItemDeLista) {
  const { novos: [novo] } = loja().addItensNaLista(item.paiId, item.nome);
  if (!novo) return;
  loja().updateItemDaLista(novo.id, { nome: item.nome, quantidade: item.quantidade, unidade: item.unidade, corredor: item.corredor, nota: item.nota });
  if (item.marcado) loja().marcarItemDaLista(novo.id, true);
}
/** Tira os itens e dá alguns segundos para voltar atrás. */
export function tirarComVolta(itens: readonly ItemDeLista[]) {
  if (!itens.length) return;
  for (const item of itens) loja().removerItemDaLista(item.id);
  toast(itens.length === 1 ? `${itens[0].nome} saiu da lista.` : `${itens.length} itens saíram da lista.`, { action: { label: 'Desfazer', onClick: () => itens.forEach(devolver) } });
}
