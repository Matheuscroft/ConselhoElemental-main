import { useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, Check, History, ListOrdered, Minus, Plus, Share, ShoppingBasket, Trash2, Undo2 } from 'lucide-react';
import { ValidadeDaCompra } from '@/components/caldeirao/EmCasa';
import { numero, tentar } from '@/components/liceu/comum';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Seletor } from '@/components/ui/Seletor';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { formaDe } from '@/lib/botica/itens';
import { DA_BOTICA } from '@/lib/botica/nome';
import { basicoQueFalta, exemploDaLista, lousaDaLista } from '@/lib/listas/banca';
import { corredorSugerido } from '@/lib/listas/corredores';
import { itensComPedidos, nomeVemDaOrigem, seloDaOrigem, type FontesDasListas } from '@/lib/listas/origens';
import { diaDaCompra, diaFalado, ordemDosCorredores, osDeSempre } from '@/lib/listas/regras';
import { retratoDoCorredor, retratoDoItem } from '@/lib/listas/retratos';
import { CORREDORES, LIMITES, type CorredorId, type ItemDeLista, type Lista } from '@/lib/listas/tipos';
import type { CompraTerminada } from '@/stores/app/listas';
import { useAppStore } from '@/stores/appStore';
import { tirarComVolta } from './desfazer';
import { FeiraViva } from './FeiraViva';
import { useFontesDasListas } from './fontes';
import { Corredores, PeDaCesta } from './LinhaDoItem';
import { mandarLista } from './mandar';
import { ModoDeCompras } from './ModoDeCompras';
import { TotalNoCofre } from './NoCofre';
import { Acrescentar, Folha, LinhaDeMarcar } from './pecas';
import { Retrato } from './Retrato';

const nomeDoCorredor = (id: CorredorId) => CORREDORES.find(corredor => corredor.id === id)!.nome;
const UNIDADES = ['kg', 'g', 'L', 'pacote', 'caixa', 'dúzia'];

interface CompraNaMao extends CompraTerminada { vieram: readonly ItemDeLista[] }

/** Uma lista de compras (o mercado, a farmácia…): a banca, o dia da compra, o que falta, a cesta e "Terminei as compras". */
export function ListaDeCompras({ lista }: { lista: Lista }) {
  const registros = useAppStore(state => state.listasItens), tasks = useAppStore(state => state.tasks), hoje = dailyDateKey(new Date()), fontes = useFontesDasListas();
  const itens = useMemo(() => itensComPedidos(registros, lista.id, fontes), [registros, lista.id, fontes]);
  const trouxe = itens.filter(item => item.marcado).length, [novos, setNovos] = useState<string[]>([]);
  const sempre = useMemo(() => osDeSempre(registros, lista.id, itens), [registros, lista.id, itens]);
  const [editando, setEditando] = useState<ItemDeLista | null>(null), [folha, setFolha] = useState<'sempre' | 'ordem' | null>(null), [comprando, setComprando] = useState(false);
  const [terminada, setTerminada] = useState<CompraNaMao | null>(null), [erro, setErro] = useState(''), [rajadas, setRajadas] = useState(0), raiz = useRef<HTMLDivElement>(null);
  const loja = useAppStore.getState, placa = lousaDaLista(lista, diaDaCompra(lista, tasks), hoje);
  // O que veio é guardado antes de sair da lista, para a folha mostrar.
  const terminar = () => { const vieram = itens.filter(item => item.marcado), falha = tentar(() => setTerminada({ ...loja().terminarCompras(lista.id), vieram })); setErro(falha); if (!falha) { setComprando(false); setRajadas(n => n + 1); } };
  const irAte = (onde: string) => {
    if (!itens.length) return raiz.current?.querySelector<HTMLElement>('.listas-acrescentar input')?.focus();
    if (onde === 'cesta') return setComprando(true);
    if (onde === 'placa') return raiz.current?.querySelector<HTMLElement>('.li-dia button')?.click();
    const alvo = raiz.current?.querySelector<HTMLElement>(`[data-lugar="${onde.startsWith('caixote-') ? 'todos' : onde}"]`);
    alvo?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  const basico = sempre.length ? [] : basicoQueFalta(lista, itens), temDia = !!diaDaCompra(lista, tasks);
  const por = (nome: string) => setNovos(loja().addItensNaLista(lista.id, nome).novos.map(item => item.id));

  return <div ref={raiz} className="li-lista">
    {/* No modo de compras a banca de trás descansa: uma cena viva por vez. */}
    {comprando ? <div className="tp-palco li-palco" data-embutido="" /> : <FeiraViva lista={lista} itens={itens} placa={placa} rajadas={rajadas} aoTocar={irAte} />}
    {/* Escrever vem primeiro, logo abaixo da banca: é o que mais se faz aqui, e a peça cai no caixote à vista. */}
    <Acrescentar lista={lista} exemplo={exemploDaLista(lista)} sempre={sempre.map(item => item.nome)} aoEntrar={setNovos}>
      {sempre.length > 0 && <div className="li-sempre">
        <ul aria-label="Os de sempre: toque para pôr na lista">{sempre.slice(0, 8).map(item => <li key={item.id}><button type="button" aria-label={`Pôr ${item.nome} na lista`} onClick={() => por(item.nome)}>
          <Retrato qual={retratoDoItem({ nome: item.nome, corredor: item.corredor ?? corredorSugerido(item.nome) })} />{item.nome}</button></li>)}
          <li><button type="button" className="li-todos" onClick={() => setFolha('sempre')}><History size={18} aria-hidden="true" />Os de sempre</button></li></ul>
      </div>}
    </Acrescentar>
    {/* Sem nada para comprar, o dia só atrapalharia. */}
    {(itens.length > 0 || temDia) && <DiaDaCompra lista={lista}>
      {itens.length > 0 && <button type="button" className="ds-botao" data-tipo={trouxe > 0 ? 'secundario' : 'primario'} onClick={() => setComprando(true)}><ShoppingBasket size={18} aria-hidden="true" />Ir às compras</button>}
    </DiaDaCompra>}
    <section className="ds-moldura" aria-labelledby="listas-compras">
      <h2 id="listas-compras" className="ds-titulo-ornado">{lista.titulo}</h2>
      {!itens.length && <div className="ds-convite"><p>{basico.length ? 'Toque no que falta ou escreva tudo de uma vez, separando por vírgulas.' : 'Nada na lista. Escreva tudo de uma vez, separando por vírgulas.'}</p></div>}
      {basico.length > 0 && <ul className="li-basico" aria-label="O básico: toque para pôr na lista">{basico.map(nome => <li key={nome}><button type="button" aria-label={`Pôr ${nome} na lista`} onClick={() => por(nome)}><Retrato qual={retratoDoItem({ nome, corredor: corredorSugerido(nome) })} />{nome}</button></li>)}</ul>}
      <Corredores lista={lista} itens={itens} novos={novos} aoAjustar={setEditando} aoFechar={() => setRajadas(n => n + 1)} />
      {itens.length > 0 && <div className="li-elos">
        {trouxe < itens.length && <button type="button" className="ds-elo li-ordem" onClick={() => void mandarLista(lista, itens)}><Share size={16} aria-hidden="true" />Mandar a lista</button>}
        {lista.porCorredor && <button type="button" className="ds-elo li-ordem" onClick={() => setFolha('ordem')}><ListOrdered size={16} aria-hidden="true" />Ordenar corredores</button>}
      </div>}
    </section>
    {trouxe > 0 && !comprando && <PeDaCesta trouxe={trouxe} total={itens.length} erro={erro} aoTerminar={terminar} />}
    {comprando && <ModoDeCompras lista={lista} itens={itens} placa={placa} erro={erro} aoAjustar={setEditando} aoTerminar={terminar} aoFechar={() => { setComprando(false); setErro(''); }} />}
    {editando && <FolhaDoItem item={editando} fontes={fontes} comCorredor={!!lista.porCorredor} aoFechar={() => setEditando(null)} />}
    {folha === 'sempre' && <FolhaDosDeSempre lista={lista} itens={itens} aoFechar={() => setFolha(null)} />}
    {folha === 'ordem' && <FolhaDaOrdem lista={lista} aoFechar={() => setFolha(null)} />}
    {terminada && <FolhaDaCompra lista={lista} itens={itens} fontes={fontes} compra={terminada} aoFechar={() => setTerminada(null)} />}
  </div>;
}

/** O dia escolhido vira o encargo "Fazer compras", que aparece nos Ciclos. Sem dia, a lista só lembra. */
function DiaDaCompra({ lista, children }: { lista: Lista; children: ReactNode }) {
  const tasks = useAppStore(state => state.tasks), [erro, setErro] = useState(''), hoje = dailyDateKey(new Date());
  const compra = diaDaCompra(lista, tasks), aberta = compra && !compra.feito ? compra : null;
  const escolher = (dia: string) => setErro(tentar(() => useAppStore.getState().escolherDiaDaCompra(lista.id, dia || null)));
  return <div className="li-dia">
    <CampoDeData rotulo="Dia da compra" value={aberta?.dia ?? ''} min={hoje} vazio="Dia da compra" onChange={escolher} />
    {children}
    <p className="liceu-nota">{!aberta ? 'Escolha o dia e ele aparece nos seus Ciclos.' : !aberta.dia ? 'Compras sem dia nos seus Ciclos.' : aberta.dia < hoje ? `As compras eram para ${diaFalado(aberta.dia, hoje)}.` : '“Fazer compras” está nos seus Ciclos.'}</p>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
  </div>;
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
  const quanto = numero(quantidade), andar = (passo: number) => { const novo = Math.max(0, Math.min(LIMITES.quantidade, Math.round((Number.isNaN(quanto) ? 0 : quanto ?? 0) + passo))); setQuantidade(novo ? String(novo) : ''); };
  const deLa = nomeVemDaOrigem(fontes, item);
  return <Folha titulo={deLa ? item.nome : 'Ajustar o item'} descricao={deLa ? `${seloDaOrigem(fontes, item)}. O nome muda por lá.` : 'Só o nome é obrigatório.'} aoFechar={aoFechar}>
    <form className="liceu-form" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
      <div className="li-ajuste"><Retrato qual={retratoDoItem({ nome, corredor, origem: item.origem })} />
        <div className="li-contador" role="group" aria-label="Quantidade">
          <button type="button" className="ds-botao" data-tipo="secundario" data-icone="" aria-label="Menos" disabled={!quanto} onClick={() => andar(-1)}><Minus size={18} aria-hidden="true" /></button>
          <label><span className="sr-only">Quantidade</span><input value={quantidade} inputMode="decimal" placeholder="1" onChange={evento => setQuantidade(evento.target.value)} /></label>
          <button type="button" className="ds-botao" data-tipo="secundario" data-icone="" aria-label="Mais" onClick={() => andar(1)}><Plus size={18} aria-hidden="true" /></button>
        </div></div>
      {!deLa && <label className="ds-campo"><span>Nome</span><input value={nome} maxLength={LIMITES.nome} onChange={evento => setNome(evento.target.value)} /></label>}
      <div className="ds-campo"><span>Unidade (opcional)</span>
        <div className="ds-fichas ds-fichas--linha li-unidades" role="group" aria-label="Unidades comuns">{UNIDADES.map(nomeDela => <button key={nomeDela} type="button" aria-pressed={unidade.toLowerCase() === nomeDela.toLowerCase()} onClick={() => setUnidade(unidade.toLowerCase() === nomeDela.toLowerCase() ? '' : nomeDela)}>{nomeDela}</button>)}</div>
        <input value={UNIDADES.some(comum => comum.toLowerCase() === unidade.toLowerCase()) ? '' : unidade} maxLength={LIMITES.unidade} aria-label="Outra unidade" placeholder="Outra: lata, maço…" onChange={evento => setUnidade(evento.target.value)} /></div>
      {comCorredor && <label className="ds-campo"><span>Corredor</span><Seletor rotulo="Corredor" value={corredor} onChange={valor => setCorredor(valor as CorredorId)} opcoes={CORREDORES.map(opcao => ({ valor: opcao.id, rotulo: opcao.nome }))} /></label>}
      <label className="ds-campo"><span>Nota (opcional)</span><input value={nota} maxLength={LIMITES.nota} placeholder="Marca, tamanho…" onChange={evento => setNota(evento.target.value)} /></label>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes">
        <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { tirarComVolta([item]); aoFechar(); }}><Trash2 size={16} aria-hidden="true" />Tirar da lista</button>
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
    <ul className="liceu-lista liceu-fios">{sempre.map(item => <LinhaDeMarcar key={item.id} nome={item.nome} detalhe={`${item.vezes} ${item.vezes === 1 ? 'vez' : 'vezes'}`} figura={<Retrato qual={retratoDoItem({ nome: item.nome, corredor: item.corredor ?? corredorSugerido(item.nome) })} />} marcado={validos.includes(item.id)} aoMarcar={() => alternar(item.id)}>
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
    <ol className="liceu-lista liceu-fios">{ordem.map((id, indice) => <li key={id} className="listas-ordem"><Retrato qual={retratoDoCorredor(id)} /><span>{nomeDoCorredor(id)}</span>
      <button type="button" className="ds-botao" data-tipo="fantasma" data-icone aria-label={`Subir ${nomeDoCorredor(id)}`} disabled={indice === 0} onClick={() => mover(indice, -1)}><ArrowUp size={16} aria-hidden="true" /></button>
      <button type="button" className="ds-botao" data-tipo="fantasma" data-icone aria-label={`Descer ${nomeDoCorredor(id)}`} disabled={indice === ordem.length - 1} onClick={() => mover(indice, 1)}><ArrowDown size={16} aria-hidden="true" /></button>
    </li>)}</ol>
  </Folha>;
}

/** Depois de "Terminei as compras": o que faltou, e três saídas. Fechar já deixa para a próxima. */
function FolhaDaCompra({ lista, itens, fontes, compra, aoFechar }: { lista: Lista; itens: readonly ItemDeLista[]; fontes: FontesDasListas; compra: CompraNaMao; aoFechar: () => void }) {
  const [erro, setErro] = useState(''), hoje = dailyDateKey(new Date()), { faltaram } = compra, ainda = new Map(itens.map(item => [item.id, item]));
  const tirar = () => {
    tirarComVolta(faltaram.flatMap(item => ainda.get(item.id) ?? []));
    aoFechar();
  };
  return <Folha titulo="Compras feitas" descricao={`${compra.comprados} ${compra.comprados === 1 ? 'item comprado' : 'itens comprados'}.${faltaram.length ? '' : ' Veio tudo.'}${compra.concluiu ? ' O encargo do dia foi concluído.' : ''}`} aoFechar={aoFechar}>
    <div className="li-vieram" aria-hidden="true">{compra.vieram.slice(0, 7).map((item, i) => <span key={item.id} style={{ '--i': i } as CSSProperties}><Retrato qual={retratoDoItem(item)} /></span>)}{compra.vieram.length > 7 && <b>+{compra.vieram.length - 7}</b>}</div>
    {/* Antes das saídas: fechar a folha perderia a chance de somar, de anotar a validade ou o total. */}
    {compra.daBotica.length > 0 && <div className="li-somar">{compra.daBotica.map(({ itemId, nome }) => <SomarNaBotica key={itemId} itemId={itemId} nome={nome} fontes={fontes} />)}</div>}
    <ValidadeDaCompra itens={compra.deComer} />
    <TotalNoCofre lista={lista} />
    {faltaram.length === 0 ? <button type="button" className="ds-botao" data-tipo="primario" onClick={aoFechar}>Fechar</button> : <>
      <h3 className="listas-faltaram">{faltaram.length === 1 ? 'Faltou 1 item' : `Faltaram ${faltaram.length} itens`}</h3>
      <ul className="li-faltou">{faltaram.map(item => <li key={item.id}><Retrato qual={retratoDoItem(ainda.get(item.id) ?? { nome: item.nome, corredor: corredorSugerido(item.nome) })} />{item.nome}</li>)}</ul>
      <button type="button" className="ds-botao" data-tipo="primario" onClick={aoFechar}><Undo2 size={18} aria-hidden="true" />Deixar para a próxima</button>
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
  </Folha>;
}

/** O que veio da Botica pode somar ao estoque de lá. A caixa da lista não diz quantos comprimidos vieram, então a pessoa diz; pular é o padrão. */
function SomarNaBotica({ itemId, nome, fontes }: { itemId: string; nome: string; fontes: FontesDasListas }) {
  const [quanto, setQuanto] = useState(''), [erro, setErro] = useState(''), [somado, setSomado] = useState(false);
  const item = fontes.botica.itens.find(outro => outro.id === itemId);
  if (!item) return null;
  const forma = formaDe(item.forma).plural;
  if (somado) return <p className="li-somado" role="status"><Check size={18} aria-hidden="true" />{nome}: mais {quanto} {forma} no estoque {DA_BOTICA}.</p>;
  const somar = () => {
    const falha = tentar(() => {
      const lido = numero(quanto);
      if (!lido || Number.isNaN(lido)) throw new Error('Informe quanto veio.');
      useAppStore.getState().addBoticaPurchase(itemId, lido);
    });
    setErro(falha);
    if (!falha) setSomado(true);
  };
  return <form onSubmit={evento => { evento.preventDefault(); somar(); }}>
    <Retrato qual="remedio" />
    <label className="ds-campo"><span>{nome}: quanto veio?</span><input value={quanto} inputMode="decimal" autoComplete="off" placeholder={`30 ${forma}`} onChange={evento => { setQuanto(evento.target.value); setErro(''); }} /></label>
    <button type="submit" className="ds-botao" data-tipo="secundario" aria-label={`Somar ${nome} ao estoque ${DA_BOTICA}`}>Somar</button>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
  </form>;
}
