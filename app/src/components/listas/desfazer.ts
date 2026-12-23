import { toast } from 'sonner';
import { tentar } from '@/components/liceu/comum';
import { chaveDoNome } from '@/lib/listas/corredores';
import { itensDaLista, pedidoEscrito, type ItemDeLista } from '@/lib/listas/tipos';
import { idDoPedido } from '@/lib/listas/origens';
import { useAppStore } from '@/stores/appStore';

const loja = useAppStore.getState;

/** O id do item de volta. O que um módulo pediu é pedido de novo lá, para não perder a ligação; o resto entra como item novo. */
function porDeVolta({ paiId, nome, origem }: ItemDeLista): string | undefined {
  if (!origem) return loja().addItensNaLista(paiId, nome).novos[0]?.id;
  loja().pedirNaLista(origem, nome);
  if (!pedidoEscrito(origem.modulo)) return idDoPedido(origem);
  return itensDaLista(loja().listasItens, paiId).find(outro => outro.origem?.modulo === origem.modulo && outro.origem.id === origem.id && chaveDoNome(outro.nome) === chaveDoNome(nome))?.id;
}
function devolver(item: ItemDeLista) {
  const falha = tentar(() => {
    const id = porDeVolta(item);
    // No Espelho a marca de lá já basta: só se grava o que a pessoa tinha ajustado.
    const soAMarca = item.origem?.modulo === 'espelho' && !item.quantidade && !item.unidade && !item.nota && !item.marcado && item.corredor === 'higiene';
    if (!id || soAMarca) return;
    loja().updateItemDaLista(id, { nome: item.nome, quantidade: item.quantidade, unidade: item.unidade, corredor: item.corredor, nota: item.nota });
    if (item.marcado) loja().marcarItemDaLista(id, true);
  });
  if (falha) toast.error(`${item.nome} não voltou: ${falha}`);
}
/** Tira os itens e dá alguns segundos para voltar atrás. */
export function tirarComVolta(itens: readonly ItemDeLista[]) {
  if (!itens.length) return;
  for (const item of itens) loja().removerItemDaLista(item.id);
  toast(itens.length === 1 ? `${itens[0].nome} saiu da lista.` : `${itens.length} itens saíram da lista.`, { action: { label: 'Desfazer', onClick: () => itens.forEach(devolver) } });
}
