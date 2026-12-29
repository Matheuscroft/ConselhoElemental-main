/** O Compêndio (ADR-031, fase 8): fichas das tradições e temas. Mora em `/altar?compendio=…`; vazio é a lista. Ler não dá pontos. */
import { Suspense, lazy, useDeferredValue, useEffect, useState, type ComponentType } from 'react';
import { ArrowLeft, Check, ExternalLink, Flame, Plus } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { GUIAS, SEQUENCIAS } from '@/lib/altar/guias';
import { PORTAS, portaDaPagina, portaPorId, type PaginaId } from '@/lib/altar/explorar';
import { paiDaVertente } from '@/lib/altar/vertentes';
import { FICHAS, NIVEIS, TEMAS, acervoPorId, buscarNoAcervo, desenhoDoNatural, enderecoAtual, fichaPorId, nomeDoGrupo, temaPorId, type Acervo, type Ficha, type Fonte, type Ligacao, type Natural, type Tema } from '@/lib/altar/compendio';
import { ehMaterial, temEmCasa } from '@/lib/altar/materiais';
import { caminhosDe, idDoCaminho } from '@/lib/altar/tipos';
import { useAppStore } from '@/stores/appStore';
import Achados from './Achados';
import { AsCascas } from './AsCascas';
import { CantoDaDaath } from './CantoDaDaath';
import { Cenas } from './Cenas';
import { DesenhoSagrado } from './DesenhoSagrado';
import { EscadaDasCoisas } from './EscadaDasCoisas';
import { fazer } from './fazer';
import { FolhaDoRitual } from './FolhaDoRitual';
import { GuiaDaTradicao } from './GuiaDaTradicao';
import { Mudras } from './Mudras';
import { PalavrasDoCorpus } from './PalavrasDoCorpus';
import { Medalha } from './PecasDoExplorar';

const Runas = lazy(() => import('./Runas')), Espiritos = lazy(() => import('./Espiritos')), Anjos = lazy(() => import('./Anjos')), Planetas = lazy(() => import('./Planetas')), Guarda = lazy(() => import('./Guarda'));
const PAGINAS: Readonly<Record<string, ComponentType>> = { runas: Runas, espiritos: Espiritos, anjos: Anjos, planetas: Planetas, guarda: Guarda };
/** As páginas do Compêndio, com o nome delas em Explorar: é por ele que se acha a porta. */
const EM_EXPLORAR: Readonly<Record<string, PaginaId>> = { runas: 'runas', espiritos: 'espiritos', anjos: 'anjos', planetas: 'planetas', guarda: 'guarda' };
const para = (id: string) => `/altar?compendio=${id}`;

export function Compendio({ aberto: pedido }: { aberto: string }) {
  const aberto = enderecoAtual(pedido), ficha = fichaPorId(aberto), pai = fichaPorId(paiDaVertente(aberto)), tema = aberto.startsWith('tema-') ? temaPorId(aberto.slice(5)) : undefined, acervo = acervoPorId(aberto), Pagina = Object.hasOwn(PAGINAS, aberto) ? PAGINAS[aberto] : undefined, porta = ficha ? portaPorId(ficha.grupo) : Pagina && portaDaPagina(EM_EXPLORAR[aberto]), [busca, setBusca] = useState(''), comItem = useSearchParams()[0].has('item');
  // Quem vem para uma pedra, uma erva ou uma lei vai direto a ela (`AcervoAberto`, `Cenas`).
  useEffect(() => { if (!comItem) window.scrollTo({ top: 0 }); }, [aberto, comItem]);
  return <>
    <nav className="ds-trilha" aria-label="Navegação do Compêndio"><Link className="ds-elo" to={pai ? para(pai.id) : porta ? `/altar?porta=${porta.id}` : tema ? '/altar?compendio' : '/altar?aba=explorar'}><ArrowLeft size={16} aria-hidden="true" />{pai ? pai.nome : porta ? porta.nome : tema ? 'Compêndio' : 'Explorar'}</Link></nav>
    {ficha ? <FichaAberta key={ficha.id} ficha={ficha} /> : tema ? <TemaAberto tema={tema} /> : acervo ? <AcervoAberto key={acervo.id} acervo={acervo} /> : Pagina ? <Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo a página…</p>}><Pagina /></Suspense> : <Indice busca={busca} aoBuscar={setBusca} />}
  </>;
}

function Indice({ busca, aoBuscar }: { busca: string; aoBuscar: (texto: string) => void }) {
  const alvo = useDeferredValue(busca).trim();
  return <>
    <header className="ds-topo-guia"><h1>Compêndio</h1><p>De onde vem cada tradição e no que ela acredita.</p></header>
    <label className="ds-campo"><span>Buscar</span><input type="search" value={busca} onChange={evento => aoBuscar(evento.target.value)} placeholder="Candomblé, runas, lua" /></label>
    {alvo ? <Achados busca={alvo} /> : <>
      <section className="ds-moldura" aria-labelledby="compendio-temas"><h2 id="compendio-temas" className="ds-titulo-ornado">Temas</h2>
        <ul className="liceu-lista liceu-fios">{TEMAS.map(tema => <li key={tema.id}><Link className="altar-pratica" to={para(`tema-${tema.id}`)}><strong>{tema.nome}</strong></Link></li>)}</ul></section>
      <section className="ds-moldura" aria-labelledby="compendio-tradicoes"><h2 id="compendio-tradicoes" className="ds-titulo-ornado">Tradições</h2>
        <p className="liceu-nota altar-quieto">Cada porta guarda as suas.</p>
        <div className="portas">{PORTAS.map(porta => <Medalha key={porta.id} porta={porta} conta={FICHAS.filter(ficha => ficha.grupo === porta.id).length} />)}</div></section></>}
    <p className="liceu-nota altar-quieto">Religião não é tipo de magia: aqui ela aparece como religião. Nada disto substitui tratamento de saúde.</p>
  </>;
}

function FichaAberta({ ficha }: { ficha: Ficha }) {
  const escolhido = caminhosDe(useAppStore(state => state.altarItens)).some(caminho => caminho.id === idDoCaminho(ficha.id));
  return <article className="compendio-ficha">
    <header className="ds-topo-guia"><h1>{ficha.nome}</h1><p>{nomeDoGrupo(ficha.grupo)}</p></header>
    {GUIAS[ficha.id] && <GuiaDaTradicao id={ficha.id} />}
    {!GUIAS[ficha.id] && SEQUENCIAS[ficha.id] && <Cenas ficha={ficha.id} sequencia={SEQUENCIAS[ficha.id]} />}
    {ficha.id === 'corpus-hermeticum' && <PalavrasDoCorpus />}
    {ficha.id === 'hermetismo' && <EscadaDasCoisas />}
    {ficha.id === 'cabala-hermetica' && <CantoDaDaath />}
    {ficha.id === 'cabala-hermetica' && <AsCascas cenas={SEQUENCIAS[ficha.id].cenas} />}
    {ficha.id === 'mudra' && <Mudras />}
    <div className="ds-moldura">
      <p>{ponto(ficha.texto)}</p>
      <dl>
        {ficha.longa && <><div><dt>História</dt><dd>{ficha.longa.historia}</dd></div><div><dt>No que acredita</dt><dd>{ficha.longa.crencas}</dd></div></>}
        {ficha.praticas && <div><dt>Práticas e objetos</dt><dd>{ponto(ficha.praticas)}</dd></div>}
        <div><dt>{NIVEIS[ficha.nivel].nome}</dt><dd>{NIVEIS[ficha.nivel].oQue}</dd></div>
        <Fontes fontes={[...ficha.fontes, ...(ficha.longa?.fontes ?? []), ...(GUIAS[ficha.id]?.fontes ?? [])]} />
      </dl>
      {ficha.emRevisao && <p className="altar-nota altar-aviso">Ficha em revisão: {ficha.nivel === 'R' ? 'falta o olhar de quem vive esta tradição.' : 'falta uma fonte melhor.'}</p>}
    </div>
    <Ligacoes ligacoes={ficha.ligacoes} />
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" aria-pressed={escolhido} onClick={() => fazer(() => useAppStore.getState().alternarCaminho(ficha.id))}>{escolhido ? <Check size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}{escolhido ? 'Está nos seus caminhos' : 'Pôr nos meus caminhos'}</button></div>
  </article>;
}

function TemaAberto({ tema }: { tema: Tema }) {
  return <article className="compendio-ficha">
    <header className="ds-topo-guia"><h1>{tema.nome}</h1><p>{tema.abertura}</p></header>
    {tema.aviso && <p className="altar-nota altar-aviso">{tema.aviso}</p>}
    <div className="ds-moldura"><ul className="liceu-lista liceu-fios compendio-itens">{tema.itens.map(item => <li key={item.nome}>
      <h2>{item.nome}</h2><DesenhoSagrado nome={item.nome} /><p>{ponto(item.texto)}</p>
      <dl><Fontes fontes={item.fontes} /></dl>{item.duvida && <p className="altar-nota">Em revisão: falta uma fonte melhor.</p>}
    </li>)}</ul></div>
    <Ligacoes ligacoes={tema.ligacoes ?? []} />
  </article>;
}

function AcervoAberto({ acervo }: { acervo: Acervo }) {
  const [params] = useSearchParams(), escolhido = params.get('item'), [busca, setBusca] = useState(''), achados = buscarNoAcervo(acervo, useDeferredValue(busca));
  const tem = temEmCasa(useAppStore(state => state.altarItens)), minhas = acervo.itens.filter(item => tem.has(item.id)).length, [soMinhas, setSoMinhas] = useState(false), [usando, setUsando] = useState<Natural | null>(null), itens = soMinhas && minhas ? achados.filter(item => tem.has(item.id)) : achados;
  useEffect(() => { if (escolhido) document.getElementById(`natural-${escolhido}`)?.scrollIntoView({ block: 'center' }); }, [escolhido]);
  return <article className="compendio-ficha">
    <header className="ds-topo-guia"><h1>{acervo.nome}</h1><p>{acervo.abertura}</p></header>
    <p className="altar-nota altar-aviso">{acervo.aviso}</p>
    <label className="ds-campo"><span>Buscar</span><input type="search" value={busca} onChange={evento => setBusca(evento.target.value)} placeholder={acervo.id === 'pedras' ? 'Ametista, proteção' : 'Arruda, banho'} /></label>
    {minhas > 0 && <div className="ds-fichas ds-fichas--linha altar-filtro" role="group" aria-label="Mostrar"><button type="button" aria-pressed={!soMinhas} onClick={() => setSoMinhas(false)}>Todas</button><button type="button" aria-pressed={soMinhas} onClick={() => setSoMinhas(true)}>Tenho ({minhas})</button></div>}
    {itens.length > 0 ? <div className="ds-moldura compendio-vitrine">{itens.map(item => <details key={item.id} id={`natural-${item.id}`} open={item.id === escolhido || undefined}>
      <summary><Desenho acervo={acervo} item={item} /><strong>{item.nome}</strong> {tem.has(item.id) && <small className="compendio-tenho"><Check size={14} aria-hidden="true" />você tem</small>} {(item.cuidado || item.bichos) && <small>pede cuidado</small>}</summary>
      <div><p>{ponto(item.texto)}</p>
      <dl>{item.cuidado && <div><dt>Cuidado</dt><dd>{ponto(item.cuidado)}</dd></div>}{item.bichos && <div><dt>Cães, gatos e outros bichos de casa</dt><dd>{item.bichos}</dd></div>}<Fontes fontes={item.fontes} /></dl>
      {item.duvida && <p className="altar-nota">Em revisão: falta uma fonte melhor.</p>}
      {ehMaterial(item.id) && <div className="liceu-acoes">
        <button type="button" className="ds-botao" data-tipo="secundario" aria-pressed={tem.has(item.id)} aria-label={`Tenho esta: ${item.nome}`} onClick={() => fazer(() => useAppStore.getState().terMaterial(item.id, !tem.has(item.id)))}>{tem.has(item.id) ? <Check size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}Tenho esta</button>
        <button type="button" className="ds-botao" data-tipo="secundario" aria-label={`Usar num ritual: ${item.nome}`} onClick={() => setUsando(item)}><Flame size={16} aria-hidden="true" />Usar num ritual</button>
      </div>}</div>
    </details>)}</div> : <p className="liceu-nota altar-quieto" role="status">Não achei. Tente outra palavra.</p>}
    <Ligacoes ligacoes={acervo.ligacoes} />
    {usando && <FolhaDoRitual rascunho={{ materiais: [usando.id] }} aoCriar={() => toast('Ritual guardado. Está na aba Rituais.')} aoFechar={() => setUsando(null)} />}
  </article>;
}

/** O nome vem sempre ao lado: a imagem não precisa ser lida em voz alta. */
const Desenho = ({ acervo, item }: { acervo: Acervo; item: Natural }) => <img src={desenhoDoNatural(acervo, item)} alt="" width={320} height={320} loading="lazy" decoding="async" />;
const ponto = (texto: string) => /[.!?]$/.test(texto) ? texto : `${texto}.`;
const Fontes = ({ fontes }: { fontes: readonly Fonte[] }) => fontes.length > 0 && <div><dt>Fontes</dt><dd className="compendio-fontes">{fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer noopener">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /><span className="sr-only"> (abre em outra aba)</span></a>)}</dd></div>;
const Ligacoes = ({ ligacoes }: { ligacoes: readonly Ligacao[] }) => ligacoes.length > 0 && <nav className="compendio-ligacoes" aria-label="No app">{ligacoes.map(item => <Link key={item.rotulo} className="ds-elo" to={item.para}>{item.rotulo}</Link>)}</nav>;

export default Compendio;
