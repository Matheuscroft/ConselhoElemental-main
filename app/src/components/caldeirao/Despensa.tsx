import { useId, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Archive, ArchiveRestore, ArrowLeft, Check, MoreHorizontal, Package, PencilLine, Plus, ShoppingBasket } from 'lucide-react';
import { tirarComVolta } from '@/components/listas/desfazer';
import { useFontesDasListas } from '@/components/listas/fontes';
import { Folha, LinhaDeMarcar } from '@/components/listas/pecas';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { buscarAlimentos, type Alimento } from '@/lib/alimentacao/alimentos';
import { ingredientesDaCompra, type IngredienteDaCompra } from '@/lib/listas/ingredientes';
import { idDoPedido, itensComPedidos } from '@/lib/listas/origens';
import { ID_DO_MERCADO, type ItemDeLista } from '@/lib/listas/tipos';
import { useAppStore } from '@/stores/appStore';
import { FiguraDaComida } from './FiguraDaComida';
import { FormularioDeAlimento } from './FormularioDeAlimento';
import { FormularioDeReceita } from './FormularioDeReceita';

const n = (valor: number) => valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const A_VISTA = 6, PEDE_BUSCA = 10;
const idDaDespensa = (id: string) => idDoPedido({ modulo: 'caldeirao', id });
const doMercado = (): ItemDeLista[] => useAppStore.getState().listasItens.filter((item): item is ItemDeLista => item.kind === 'item' && item.paiId === ID_DO_MERCADO);

/** O que a pessoa tem em casa: tocar no nome edita, tocar na cesta pede para a lista de mercado. */
export function Despensa() {
  const id = useId(), topo = useRef<HTMLElement>(null);
  const despensa = useAppStore(state => state.pantryFoods), registros = useAppStore(state => state.listasItens), fontes = useFontesDasListas();
  const [editando, setEditando] = useState<Alimento | 'novo' | 'receita' | null>(null), [receita, setReceita] = useState<Alimento | null>(null);
  const [tudo, setTudo] = useState(false), [busca, setBusca] = useState(''), [arquivados, setArquivados] = useState(false);
  const naLista = useMemo(() => itensComPedidos(registros, ID_DO_MERCADO, fontes), [registros, fontes]);
  const emUso = despensa.filter(item => !item.arquivado), guardados = despensa.filter(item => item.arquivado);
  const pedidos = new Set(naLista.map(item => item.id)), quantos = emUso.filter(item => pedidos.has(idDaDespensa(item.id))).length;
  const buscando = busca.trim() !== '', visiveis = buscando ? buscarAlimentos(emUso, busca, 20) : [...(tudo ? emUso : emUso.slice(0, A_VISTA)), ...(arquivados ? guardados : [])];
  const editar = (alvo: Alimento | 'novo' | 'receita') => { setEditando(alvo); topo.current?.scrollIntoView({ block: 'start' }); };
  const alternar = (item: Alimento) => {
    const pedido = naLista.find(outro => outro.id === idDaDespensa(item.id));
    if (pedido) tirarComVolta([pedido]); else useAppStore.getState().pedirNaLista({ modulo: 'caldeirao', id: item.id });
  };

  const linha = (item: Alimento) => {
    const pedido = pedidos.has(idDaDespensa(item.id));
    return <li key={item.id} data-arquivado={item.arquivado ? '' : undefined}>
      <button type="button" className="cald-comida" aria-label={`Editar ${item.nome}`} onClick={() => editar(item)}>
        {item.receita ? <span className="cald-receita" aria-hidden="true"><ArcaneIcon name="caldeirao" size={24} /></span> : <FiguraDaComida nome={item.nome} />}<span><strong>{item.nome}</strong><small>{item.receita ? 'Receita · ' : ''}{n(item.kcal)} kcal por 100 {item.base}</small></span></button>
      {!item.arquivado && (item.receita
        ? <button type="button" className="cald-cesta" aria-haspopup="dialog" aria-label={`Escolher os ingredientes de ${item.nome} para a lista`} onClick={() => setReceita(item)}><ShoppingBasket size={20} aria-hidden="true" /><i aria-hidden="true"><Plus size={12} /></i></button>
        : <button type="button" className="cald-cesta" aria-pressed={pedido} aria-label={`${item.nome} na lista de mercado`} onClick={() => alternar(item)}><ShoppingBasket size={20} aria-hidden="true" /><i aria-hidden="true">{pedido ? <Check size={12} /> : <Plus size={12} />}</i></button>)}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild><button type="button" className="cald-mais" aria-label={`Mais ações de ${item.nome}`}><MoreHorizontal size={20} aria-hidden="true" /></button></DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="elemental-system ds-menu">
          <DropdownMenuItem onSelect={() => editar(item)}><PencilLine size={16} aria-hidden="true" />Editar</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => useAppStore.getState().setPantryFoodArchived(item.id, !item.arquivado)}>{item.arquivado ? <ArchiveRestore size={16} aria-hidden="true" /> : <Archive size={16} aria-hidden="true" />}{item.arquivado ? 'Voltar para a despensa' : 'Arquivar'}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>;
  };

  return <section ref={topo} className="ds-moldura cald-despensa" aria-labelledby={`${id}-despensa`}>
    <h2 id={`${id}-despensa`} className="ds-titulo-ornado">Despensa e receitas</h2>
    {editando
      ? <><button type="button" className="ds-elo" onClick={() => setEditando(null)}><ArrowLeft size={16} aria-hidden="true" />Voltar</button>
        {editando === 'receita' || (typeof editando === 'object' && editando.receita)
          ? <FormularioDeReceita editando={editando === 'receita' ? undefined : editando as Alimento} aoSalvar={() => setEditando(null)} />
          : <FormularioDeAlimento editando={editando === 'novo' ? undefined : editando as Alimento} aoSalvar={() => setEditando(null)} />}</>
      : <>
        {emUso.length > 0 && <p className="caldeirao-dica cald-despensa-dica">{quantos ? <Link className="ds-elo" to="/listas">{quantos === 1 ? '1 item' : `${quantos} itens`} daqui na lista de mercado</Link> : 'Acabou algo? Toque na cesta e ele vai para a lista de mercado.'}</p>}
        {emUso.length > PEDE_BUSCA && <input type="search" aria-label="Procurar na despensa" placeholder="Procurar na despensa…" value={busca} onChange={evento => setBusca(evento.target.value)} />}
        {buscando && !visiveis.length && <p className="caldeirao-dica" role="status">Nada com esse nome na despensa.</p>}
        {visiveis.length > 0 && <ul className="caldeirao-itens caldeirao-despensa">{visiveis.map(linha)}</ul>}
        {!despensa.length && <div className="ds-convite"><span className="ds-convite-medalhao" aria-hidden="true"><Package size={22} /></span><p>Cadastre uma vez pelo rótulo e depois é só reusar. Quando acabar, a cesta manda para a lista de mercado.</p></div>}
        <div className="cald-despensa-pe">
          {!buscando && emUso.length > A_VISTA && <button type="button" className="ds-elo" aria-expanded={tudo} onClick={() => setTudo(!tudo)}>{tudo ? 'Mostrar menos' : `Ver os ${emUso.length}`}</button>}
          {!buscando && guardados.length > 0 && <button type="button" className="ds-elo" aria-expanded={arquivados} onClick={() => setArquivados(!arquivados)}>{arquivados ? 'Esconder arquivados' : `Arquivados (${guardados.length})`}</button>}
        </div>
        <div className="cald-novos">
          <button type="button" className="ds-botao" data-tipo={despensa.length ? 'secundario' : 'primario'} aria-label="Novo alimento" onClick={() => editar('novo')}><Plus size={16} aria-hidden="true" />Alimento</button>
          <button type="button" className="ds-botao" data-tipo="secundario" aria-label="Nova receita" onClick={() => editar('receita')}><Plus size={16} aria-hidden="true" />Receita</button>
        </div>
      </>}
    {receita && <FolhaDaReceita receita={receita} ingredientes={ingredientesDaCompra(receita, despensa, naLista.map(item => item.nome))} aoFechar={() => setReceita(null)} />}
  </section>;
}

/** O que falta para fazer a receita. Quase nunca falta tudo: a pessoa desmarca o que tem em casa. */
function FolhaDaReceita({ receita, ingredientes, aoFechar }: { receita: Alimento; ingredientes: readonly IngredienteDaCompra[]; aoFechar: () => void }) {
  const navegar = useNavigate(), [tenho, setTenho] = useState<string[]>([]);
  const faltam = ingredientes.filter(item => !item.naLista), escolhidos = faltam.filter(item => !tenho.includes(item.chave));
  const por = () => {
    const loja = useAppStore.getState(), antes = new Set(doMercado().map(item => item.id));
    for (const { alimentoId, nome } of escolhidos) { if (alimentoId) loja.pedirNaLista({ modulo: 'caldeirao', id: alimentoId }); else loja.addItensNaLista(ID_DO_MERCADO, nome); }
    const novos = doMercado().filter(item => !antes.has(item.id));
    aoFechar();
    toast(novos.length === 1 ? `${novos[0].nome} foi para a lista de mercado.` : `${novos.length} ingredientes foram para a lista de mercado.`, {
      action: { label: 'Desfazer', onClick: () => novos.forEach(item => useAppStore.getState().removerItemDaLista(item.id)) },
    });
  };
  return <Folha titulo={receita.nome} descricao={faltam.length ? 'Desmarque o que você já tem em casa.' : 'Os ingredientes já estão na lista de mercado.'} aoFechar={aoFechar}>
    <ul className="liceu-lista liceu-fios">{[...faltam, ...ingredientes.filter(item => item.naLista)].map(item => <LinhaDeMarcar key={item.chave} nome={item.nome} figura={<FiguraDaComida nome={item.nome} />} detalhe={item.naLista ? item.naLista === item.nome ? 'Já está na lista' : `Já está na lista: ${item.naLista}` : undefined}
      marcado={!!item.naLista || !tenho.includes(item.chave)} travado={!!item.naLista} aoMarcar={() => setTenho(atuais => atuais.includes(item.chave) ? atuais.filter(outra => outra !== item.chave) : [...atuais, item.chave])} />)}</ul>
    <div className="cald-por">{faltam.length
      ? <button type="button" className="ds-botao" data-tipo="primario" disabled={!escolhidos.length} onClick={por}>Pôr na lista{escolhidos.length ? ` (${escolhidos.length})` : ''}</button>
      : <button type="button" className="ds-botao" data-tipo="primario" onClick={() => navegar('/listas')}>Abrir a lista</button>}</div>
  </Folha>;
}
