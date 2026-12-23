import { Minus, Pencil, Plus } from 'lucide-react';
import { podeTrazerParte, quantidadeEscrita } from '@/lib/listas/regras';
import { retratoDoItem } from '@/lib/listas/retratos';
import type { ItemDeLista } from '@/lib/listas/tipos';
import { useAppStore } from '@/stores/appStore';
import { LinhaDeMarcar } from './pecas';
import { Retrato } from './Retrato';

/** Um item de compra: a figura, o nome, quanto, e o toque que o leva para a cesta. */
export function LinhaDoItem({ item, aoAjustar }: { item: ItemDeLista; /** Sem isto, a linha só marca (modo de compras). */ aoAjustar?: () => void }) {
  const parte = item.marcado && podeTrazerParte(item);
  return <LinhaDeMarcar nome={item.nome} detalhe={item.nota} quanto={parte ? undefined : quantidadeEscrita(item)} figura={<Retrato qual={retratoDoItem(item)} apagado={item.marcado} />} marcado={!!item.marcado} aoMarcar={() => useAppStore.getState().marcarItemDaLista(item.id, !item.marcado)}>
    {parte && <Trouxe item={item} />}
    {aoAjustar && !parte && <button type="button" className="ds-botao li-ajustar" data-tipo="fantasma" data-icone aria-label={`Ajustar ${item.nome}`} onClick={aoAjustar}><Pencil size={16} aria-hidden="true" /></button>}
  </LinhaDeMarcar>;
}

/** "Trouxe 1 de 2": o que faltar volta para a lista quando a compra terminar. */
function Trouxe({ item }: { item: ItemDeLista }) {
  const quanto = item.trouxe ?? item.quantidade!, mudar = (novo: number) => useAppStore.getState().quantoTrouxe(item.id, novo);
  return <span className="listas-trouxe" role="group" aria-label={`Quanto trouxe de ${item.nome}`}>
    <button type="button" aria-label="Menos" disabled={quanto <= 1} onClick={() => mudar(quanto - 1)}><Minus size={16} aria-hidden="true" /></button>
    <output>{quanto} de {item.quantidade}</output>
    <button type="button" aria-label="Mais" disabled={quanto >= item.quantidade!} onClick={() => mudar(quanto + 1)}><Plus size={16} aria-hidden="true" /></button>
  </span>;
}

/** Quanto já está na cesta e o botão de terminar, sempre ao alcance do polegar. */
export function PeDaCesta({ trouxe, total, erro, aoTerminar }: { trouxe: number; total: number; erro: string; aoTerminar: () => void }) {
  return <div className="li-pe">
    <p role="status"><strong>{trouxe} de {total}</strong> na cesta</p>
    <button type="button" className="ds-botao" data-tipo="primario" disabled={!trouxe} onClick={aoTerminar}>Terminei as compras</button>
    <i aria-hidden="true" style={{ inlineSize: `${total ? trouxe / total * 100 : 0}%` }} />
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
  </div>;
}
