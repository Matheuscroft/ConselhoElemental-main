import { useState } from 'react';
import { Minus, Pencil, Plus } from 'lucide-react';
import { SigiloBotica } from '@/components/botica/SigiloBotica';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { corredoresDaLista } from '@/lib/listas/banca';
import { seloDaOrigem } from '@/lib/listas/origens';
import { podeTrazerParte, quantidadeEscrita } from '@/lib/listas/regras';
import { retratoDoItem } from '@/lib/listas/retratos';
import type { ItemDeLista, Lista } from '@/lib/listas/tipos';
import { useAppStore } from '@/stores/appStore';
import { useFontesDasListas } from './fontes';
import { LinhaDeMarcar } from './pecas';
import { Retrato } from './Retrato';

/**
 * Os corredores com os itens, na página e no modo de compras. O marcado fica riscado onde está, para a linha de baixo não escorregar para
 * debaixo do dedo; quem preferir mostra só o que falta.
 */
export function Corredores({ lista, itens, novos, aoAjustar, aoFechar }: { lista: Lista; itens: readonly ItemDeLista[]; /** Os que acabaram de entrar. */ novos?: readonly string[]; aoAjustar: (item: ItemDeLista) => void; /** Um corredor inteiro foi para a cesta. */ aoFechar?: () => void }) {
  const [soFalta, setSoFalta] = useState(false), marcados = itens.filter(item => item.marcado).length, falta = itens.length - marcados, filtra = soFalta && marcados > 0 && falta > 0;
  const marcar = (item: ItemDeLista, doCorredor: readonly ItemDeLista[]) => {
    useAppStore.getState().marcarItemDaLista(item.id, !item.marcado);
    if (!item.marcado && doCorredor.every(outro => outro.id === item.id || outro.marcado)) aoFechar?.();
  };
  return <>
    {/* Sempre presente: se só aparecesse depois da primeira marca, empurraria a lista. */}
    {itens.length > 0 && <div className="li-conta" data-tudo={falta ? undefined : ''}>
      <p role="status">{falta === 0 ? 'Tudo na cesta' : falta === 1 ? 'Falta 1 item' : `Faltam ${falta} itens`}</p>
      <button type="button" className="li-filtro" aria-pressed={filtra} disabled={!marcados || !falta} onClick={() => setSoFalta(!soFalta)}>Só o que falta</button>
    </div>}
    {corredoresDaLista(lista, itens).map(grupo => {
      const naCesta = grupo.itens.filter(item => item.marcado).length, pronto = naCesta === grupo.itens.length;
      if (filtra && pronto) return null;
      return <section key={grupo.corredor ?? 'todos'} className="listas-grupo" data-lugar={grupo.corredor ?? 'todos'} data-pronto={pronto || undefined} aria-label={grupo.nome || lista.titulo}>
        {grupo.nome && <h3>{grupo.nome}{(naCesta > 0 || grupo.itens.length > 1) && <small>{pronto ? 'na cesta' : naCesta ? `${naCesta} de ${grupo.itens.length}` : grupo.itens.length}</small>}</h3>}
        <ul className="liceu-lista liceu-fios">{grupo.itens.filter(item => !filtra || !item.marcado).map(item => <LinhaDoItem key={item.id} item={item} nova={novos?.includes(item.id)} aoMarcar={() => marcar(item, grupo.itens)} aoAjustar={() => aoAjustar(item)} />)}</ul>
      </section>;
    })}
  </>;
}

/** Um item de compra: a figura, o nome, quanto (que também abre o ajuste) e a marca. */
function LinhaDoItem({ item, nova, aoMarcar, aoAjustar }: { item: ItemDeLista; nova?: boolean; aoMarcar: () => void; aoAjustar: () => void }) {
  const quanto = quantidadeEscrita(item), fontes = useFontesDasListas(), selo = seloDaOrigem(fontes, item);
  const detalhe = selo ? <><span className="li-de">{item.origem!.modulo === 'botica' ? <SigiloBotica size={15} /> : <ArcaneIcon name={item.origem!.modulo} size={15} />}{selo}</span>{item.nota && ` · ${item.nota}`}</> : item.nota;
  return <LinhaDeMarcar nome={item.nome} detalhe={detalhe} figura={<Retrato qual={retratoDoItem(item)} apagado={item.marcado} />} marcado={!!item.marcado} nova={nova} aoMarcar={aoMarcar}>
    {item.marcado && podeTrazerParte(item) ? <Trouxe item={item} />
      : <button type="button" className="li-quanto" aria-label={`Ajustar ${item.nome}${quanto ? `, ${quanto}` : ''}`} onClick={aoAjustar}>{quanto || <Pencil size={15} aria-hidden="true" />}</button>}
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
  return <div className="li-pe" data-cheia={trouxe > 0 && trouxe === total ? '' : undefined}>
    <p role="status"><strong>{trouxe} de {total}</strong> na cesta</p>
    <button type="button" className="ds-botao" data-tipo="primario" data-longo="" disabled={!trouxe} onClick={aoTerminar}>Terminei as compras</button>
    <i aria-hidden="true" style={{ inlineSize: `${total ? trouxe / total * 100 : 0}%` }} />
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
  </div>;
}
