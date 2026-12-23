import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, CalendarDays, History, ListOrdered, Minus, Pencil, Plus, ShoppingBasket, Trash2 } from 'lucide-react';
import { ValidadeDaCompra } from '@/components/caldeirao/EmCasa';
import { numero, tentar } from '@/components/liceu/comum';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Seletor } from '@/components/ui/Seletor';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { formaDe } from '@/lib/botica/itens';
import { DA_BOTICA } from '@/lib/botica/nome';
import { itensComPedidos, nomeVemDaOrigem, seloDaOrigem, type FontesDasListas } from '@/lib/listas/origens';
import { diaDaCompra, diaFalado, gruposDaLista, ordemDosCorredores, osDeSempre, podeTrazerParte, quantidadeEscrita } from '@/lib/listas/regras';
import { CORREDORES, LIMITES, type CorredorId, type ItemDeLista, type Lista } from '@/lib/listas/tipos';
import type { CompraTerminada } from '@/stores/app/listas';
import { useAppStore } from '@/stores/appStore';
import { useFontesDasListas } from './fontes';
import { Acrescentar, Folha, LinhaDeMarcar } from './pecas';

const nomeDoCorredor = (id: CorredorId) => CORREDORES.find(corredor => corredor.id === id)!.nome;
const detalheDo = (item: ItemDeLista, fontes: FontesDasListas) => [quantidadeEscrita(item), item.nota, seloDaOrigem(fontes, item)].filter(Boolean).join(' · ');

/** Uma lista de compras (o mercado, a farmácia…): o dia da compra, o que falta, o carrinho e "Terminei as compras". */
export function ListaDeCompras({ lista }: { lista: Lista }) {
  const registros = useAppStore(state => state.listasItens), fontes = useFontesDasListas();
  const itens = useMemo(() => itensComPedidos(registros, lista.id, fontes), [registros, lista.id, fontes]);
  const grupos = useMemo(() => gruposDaLista(lista, itens), [lista, itens]), carrinho = itens.filter(item => item.marcado);
  const sempre = useMemo(() => osDeSempre(registros, lista.id, itens), [registros, lista.id, itens]);
  const [editando, setEditando] = useState<ItemDeLista | null>(null), [folha, setFolha] = useState<'sempre' | 'ordem' | null>(null);
  const [terminada, setTerminada] = useState<CompraTerminada | null>(null), [erro, setErro] = useState('');
  const loja = useAppStore.getState;
  const linha = (item: ItemDeLista) => <LinhaDeMarcar key={item.id} nome={item.nome} detalhe={detalheDo(item, fontes)} marcado={!!item.marcado} aoMarcar={() => loja().marcarItemDaLista(item.id, !item.marcado)}>
    {item.marcado && podeTrazerParte(item) && <Trouxe item={item} />}
    <button type="button" className="ds-botao" data-tipo="fantasma" data-icone aria-label={`Ajustar ${item.nome}`} onClick={() => setEditando(item)}><Pencil size={16} aria-hidden="true" /></button>
  </LinhaDeMarcar>;

  return <>
    <section className="ds-moldura" aria-labelledby="listas-compras">
      <h2 id="listas-compras" className="ds-titulo-ornado">{lista.titulo}</h2>
      <DiaDaCompra lista={lista} />
      <Acrescentar listaId={lista.id} exemplo="2 leite, 1 kg de tomate…" />
      {grupos.map(grupo => <div key={grupo.corredor ?? 'todos'} className="listas-grupo">
        {grupo.nome && <h3>{grupo.nome}</h3>}
        <ul className="liceu-lista liceu-fios">{grupo.itens.map(linha)}</ul>
      </div>)}
      {!itens.length && <div className="ds-convite"><span className="ds-convite-medalhao"><ShoppingBasket aria-hidden="true" /></span><p>Nada na lista. Escreva o que falta em casa ou cole uma lista pronta, uma linha por item.</p></div>}
      {itens.length > 0 && !grupos.length && <p className="liceu-nota">Tudo no carrinho.</p>}
      {(sempre.length > 0 || lista.porCorredor) && <div className="liceu-acoes">
        {sempre.length > 0 && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setFolha('sempre')}><History size={16} aria-hidden="true" />Os de sempre</button>}
        {lista.porCorredor && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setFolha('ordem')}><ListOrdered size={16} aria-hidden="true" />Ordem dos corredores</button>}
      </div>}
    </section>
    {carrinho.length > 0 && <section className="ds-moldura" aria-labelledby="listas-carrinho">
      <h2 id="listas-carrinho" className="ds-titulo-ornado">No carrinho ({carrinho.length})</h2>
      <ul className="liceu-lista liceu-fios">{carrinho.map(linha)}</ul>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => setErro(tentar(() => setTerminada(loja().terminarCompras(lista.id))))}>Terminei as compras</button></div>
    </section>}
    {editando && <FolhaDoItem item={editando} fontes={fontes} comCorredor={!!lista.porCorredor} aoFechar={() => setEditando(null)} />}
    {folha === 'sempre' && <FolhaDosDeSempre lista={lista} itens={itens} aoFechar={() => setFolha(null)} />}
    {folha === 'ordem' && <FolhaDaOrdem lista={lista} aoFechar={() => setFolha(null)} />}
    {terminada && <FolhaDaCompra lista={lista} itens={itens} fontes={fontes} compra={terminada} aoFechar={() => setTerminada(null)} />}
  </>;
}

/** O dia escolhido vira o encargo "Fazer compras", que aparece nos Ciclos. Sem dia, a lista só lembra. */
function DiaDaCompra({ lista }: { lista: Lista }) {
  const tasks = useAppStore(state => state.tasks), [erro, setErro] = useState(''), hoje = dailyDateKey(new Date());
  const compra = diaDaCompra(lista, tasks), aberta = compra && !compra.feito ? compra : null;
  const escolher = (dia: string) => setErro(tentar(() => useAppStore.getState().escolherDiaDaCompra(lista.id, dia || null)));
  return <div className="listas-dia">
    <CalendarDays size={18} aria-hidden="true" />
    <div className="listas-dia-texto">
      <strong>{aberta ? aberta.dia ? aberta.dia < hoje ? `As compras eram para ${diaFalado(aberta.dia, hoje)}` : `Compras ${diaFalado(aberta.dia, hoje)}` : 'Compras sem dia' : 'Vou fazer compras em…'}</strong>
      <small>{aberta ? 'Está nos seus Ciclos nesse dia.' : 'Escolha o dia e ele aparece nos seus Ciclos.'}</small>
    </div>
    <CampoDeData rotulo="Dia da compra" value={aberta?.dia ?? ''} min={hoje} vazio="Escolher" onChange={escolher} />
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
  </div>;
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

function FolhaDoItem({ item, fontes, comCorredor, aoFechar }: { item: ItemDeLista; fontes: FontesDasListas; comCorredor: boolean; aoFechar: () => void }) {
  const [nome, setNome] = useState(item.nome), [quantidade, setQuantidade] = useState(item.quantidade ? String(item.quantidade).replace('.', ',') : '');
  const [unidade, setUnidade] = useState(item.unidade ?? ''), [corredor, setCorredor] = useState<CorredorId>(item.corredor ?? 'outros'), [nota, setNota] = useState(item.nota ?? ''), [erro, setErro] = useState('');
  const salvar = () => {
    const falha = tentar(() => {
      const quanto = numero(quantidade);
      if (Number.isNaN(quanto)) throw new Error('Informe uma quantidade válida.');
      useAppStore.getState().updateItemDaLista(item.id, { nome, quantidade: quanto, unidade, nota, ...(comCorredor ? { corredor } : {}) });
    });
    setErro(falha);
    if (!falha) aoFechar();
  };
  const deLa = nomeVemDaOrigem(fontes, item);
  return <Folha titulo={deLa ? item.nome : 'Ajustar o item'} descricao={deLa ? `${seloDaOrigem(fontes, item)}. O nome muda por lá.` : 'Só o nome é obrigatório.'} aoFechar={aoFechar}>
    <form className="liceu-form" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
      {!deLa && <label className="ds-campo"><span>Nome</span><input value={nome} maxLength={LIMITES.nome} onChange={evento => setNome(evento.target.value)} /></label>}
      <div className="liceu-duas">
        <label className="ds-campo"><span>Quantidade</span><input value={quantidade} inputMode="decimal" placeholder="2" onChange={evento => setQuantidade(evento.target.value)} /></label>
        <label className="ds-campo"><span>Unidade</span><input value={unidade} maxLength={LIMITES.unidade} placeholder="kg, pacote…" onChange={evento => setUnidade(evento.target.value)} /></label>
      </div>
      {comCorredor && <label className="ds-campo"><span>Corredor</span><Seletor rotulo="Corredor" value={corredor} onChange={valor => setCorredor(valor as CorredorId)} opcoes={CORREDORES.map(opcao => ({ valor: opcao.id, rotulo: opcao.nome }))} /></label>}
      <label className="ds-campo"><span>Nota (opcional)</span><input value={nota} maxLength={LIMITES.nota} placeholder="Marca, tamanho…" onChange={evento => setNota(evento.target.value)} /></label>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes">
        <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { useAppStore.getState().removerItemDaLista(item.id); aoFechar(); }}><Trash2 size={16} aria-hidden="true" />Tirar da lista</button>
      </div>
    </form>
  </Folha>;
}

/** O que já foi comprado aqui. Nada volta sozinho: a pessoa marca o que quer de novo. */
function FolhaDosDeSempre({ lista, itens, aoFechar }: { lista: Lista; itens: readonly ItemDeLista[]; aoFechar: () => void }) {
  const registros = useAppStore(state => state.listasItens), sempre = osDeSempre(registros, lista.id, itens);
  const [escolhidos, setEscolhidos] = useState<string[]>([]);
  const alternar = (id: string) => setEscolhidos(atuais => atuais.includes(id) ? atuais.filter(outro => outro !== id) : [...atuais, id]);
  const validos = escolhidos.filter(id => sempre.some(item => item.id === id));
  return <Folha titulo="Os de sempre" descricao="O que você mais compra e não está na lista agora." aoFechar={aoFechar}>
    <ul className="liceu-lista liceu-fios">{sempre.map(item => <LinhaDeMarcar key={item.id} nome={item.nome} detalhe={`${item.vezes} ${item.vezes === 1 ? 'vez' : 'vezes'}`} marcado={validos.includes(item.id)} aoMarcar={() => alternar(item.id)}>
      <button type="button" className="ds-botao" data-tipo="fantasma" data-icone aria-label={`Esquecer ${item.nome}`} onClick={() => useAppStore.getState().esquecerDeSempre(item.id)}><Trash2 size={16} aria-hidden="true" /></button>
    </LinhaDeMarcar>)}</ul>
    {!sempre.length && <p className="liceu-nota">Tudo o que você costuma comprar já está na lista.</p>}
    <div className="liceu-acoes">
      <button type="button" className="ds-botao" data-tipo="primario" disabled={!validos.length} onClick={() => { useAppStore.getState().voltarOsDeSempre(lista.id, validos); aoFechar(); }}>Pôr na lista{validos.length ? ` (${validos.length})` : ''}</button>
      {sempre.length > validos.length && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setEscolhidos(sempre.map(item => item.id))}>Marcar todos</button>}
    </div>
  </Folha>;
}

/** Na ordem em que a pessoa anda no mercado dela. */
function FolhaDaOrdem({ lista, aoFechar }: { lista: Lista; aoFechar: () => void }) {
  const ordem = ordemDosCorredores(lista);
  const mover = (indice: number, passo: number) => {
    const nova = [...ordem], [saiu] = nova.splice(indice, 1);
    nova.splice(indice + passo, 0, saiu);
    useAppStore.getState().ordenarCorredores(lista.id, nova);
  };
  return <Folha titulo="Ordem dos corredores" descricao="Deixe na ordem em que você passa no seu mercado." aoFechar={aoFechar}>
    <ol className="liceu-lista liceu-fios">{ordem.map((id, indice) => <li key={id} className="listas-ordem"><span>{nomeDoCorredor(id)}</span>
      <button type="button" className="ds-botao" data-tipo="fantasma" data-icone aria-label={`Subir ${nomeDoCorredor(id)}`} disabled={indice === 0} onClick={() => mover(indice, -1)}><ArrowUp size={16} aria-hidden="true" /></button>
      <button type="button" className="ds-botao" data-tipo="fantasma" data-icone aria-label={`Descer ${nomeDoCorredor(id)}`} disabled={indice === ordem.length - 1} onClick={() => mover(indice, 1)}><ArrowDown size={16} aria-hidden="true" /></button>
    </li>)}</ol>
  </Folha>;
}

/** Depois de "Terminei as compras": o que faltou, e três saídas. Fechar já deixa para a próxima. */
function FolhaDaCompra({ lista, itens, fontes, compra, aoFechar }: { lista: Lista; itens: readonly ItemDeLista[]; fontes: FontesDasListas; compra: CompraTerminada; aoFechar: () => void }) {
  const [erro, setErro] = useState(''), hoje = dailyDateKey(new Date()), { faltaram } = compra;
  const tirar = () => {
    const daLista = new Set(itens.map(item => item.id));
    for (const item of faltaram) if (daLista.has(item.id)) useAppStore.getState().removerItemDaLista(item.id);
    aoFechar();
  };
  return <Folha titulo="Compras feitas" descricao={`${compra.comprados} ${compra.comprados === 1 ? 'item comprado' : 'itens comprados'}.${compra.concluiu ? ' O encargo do dia foi concluído.' : ''}`} aoFechar={aoFechar}>
    {faltaram.length === 0 ? <div className="liceu-acoes"><button type="button" className="ds-botao" data-tipo="primario" onClick={aoFechar}>Fechar</button></div> : <>
      <h3 className="listas-faltaram">{faltaram.length === 1 ? 'Faltou 1 item' : `Faltaram ${faltaram.length} itens`}</h3>
      <ul className="listas-nomes">{faltaram.map(item => <li key={item.id}>{item.nome}</li>)}</ul>
      <button type="button" className="ds-botao" data-tipo="primario" onClick={aoFechar}>Deixar para a próxima</button>
      <div className="ds-campo"><span>Voltar em outro dia</span>
        <CampoDeData rotulo="Voltar em outro dia" value="" min={hoje} vazio="Escolher o dia" onChange={dia => {
          if (!dia) return;
          const falha = tentar(() => useAppStore.getState().escolherDiaDaCompra(lista.id, dia));
          setErro(falha);
          if (!falha) aoFechar();
        }} /></div>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={tirar}><Trash2 size={16} aria-hidden="true" />Tirar da lista</button>
    </>}
    <ValidadeDaCompra itens={compra.deComer} />
    {compra.daBotica.map(({ itemId, nome }) => <SomarNaBotica key={itemId} itemId={itemId} nome={nome} fontes={fontes} />)}
  </Folha>;
}

/** O que veio da Botica pode somar ao estoque de lá. A caixa da lista não diz quantos comprimidos vieram, então a pessoa diz; pular é o padrão. */
function SomarNaBotica({ itemId, nome, fontes }: { itemId: string; nome: string; fontes: FontesDasListas }) {
  const [quanto, setQuanto] = useState(''), [erro, setErro] = useState(''), [somado, setSomado] = useState(false);
  const item = fontes.botica.itens.find(outro => outro.id === itemId);
  if (!item) return null;
  if (somado) return <p className="liceu-nota" role="status">{nome}: somado ao estoque {DA_BOTICA}.</p>;
  const somar = () => {
    const falha = tentar(() => {
      const lido = numero(quanto);
      if (!lido || Number.isNaN(lido)) throw new Error('Informe quanto veio.');
      useAppStore.getState().addBoticaPurchase(itemId, lido);
    });
    setErro(falha);
    if (!falha) setSomado(true);
  };
  return <form className="listas-somar" onSubmit={evento => { evento.preventDefault(); somar(); }}>
    <label className="ds-campo"><span>{nome}: quanto veio ({formaDe(item.forma).plural})</span><input value={quanto} inputMode="decimal" placeholder="30" onChange={evento => setQuanto(evento.target.value)} /></label>
    <button type="submit" className="ds-botao" data-tipo="secundario">Somar ao estoque</button>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
  </form>;
}
