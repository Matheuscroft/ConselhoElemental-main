/** O Compêndio (ADR-031, fase 8): fichas das tradições e temas. Mora em `/altar?compendio=…`; vazio é a lista. Ler não dá pontos. */
import { Suspense, lazy, useDeferredValue, useEffect, useState, type ComponentType } from 'react';
import { ArrowLeft, Check, ExternalLink, Flame, Plus } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { GRUPOS_DE_CAMINHO } from '@/lib/altar/caminhos';
import { GUIAS, SEQUENCIAS } from '@/lib/altar/guias';
import { VERTENTES, paiDaVertente, semVertentes } from '@/lib/altar/vertentes';
import { ACERVOS, NIVEIS, acervoPorId, buscarNoAcervo, buscarNoCompendio, desenhoDoNatural, enderecoAtual, fichaPorId, nomeDoGrupo, temaPorId, type Acervo, type Ficha, type Fonte, type Ligacao, type Natural, type Tema } from '@/lib/altar/compendio';
import { buscarAnjos } from '@/lib/altar/anjos';
import { buscarQuemAcompanha, desenhoDaGuarda } from '@/lib/altar/guarda';
import { buscarEspiritos, desenhoDoSelo } from '@/lib/altar/espiritos';
import { ehMaterial, temEmCasa } from '@/lib/altar/materiais';
import { caminhosDe, idDoCaminho } from '@/lib/altar/tipos';
import { useAppStore } from '@/stores/appStore';
import { Cenas } from './Cenas';
import { DesenhoSagrado } from './DesenhoSagrado';
import { fazer } from './fazer';
import { FolhaDoRitual } from './FolhaDoRitual';
import { GuiaDaTradicao } from './GuiaDaTradicao';
import { PalavrasDoCorpus } from './PalavrasDoCorpus';

const Runas = lazy(() => import('./Runas')), Espiritos = lazy(() => import('./Espiritos')), Anjos = lazy(() => import('./Anjos')), Planetas = lazy(() => import('./Planetas')), Guarda = lazy(() => import('./Guarda'));
const PAGINAS: Readonly<Record<string, ComponentType>> = { runas: Runas, espiritos: Espiritos, anjos: Anjos, planetas: Planetas, guarda: Guarda };
const para = (id: string) => `/altar?compendio=${id}`;

export function Compendio({ aberto: pedido }: { aberto: string }) {
  const aberto = enderecoAtual(pedido), ficha = fichaPorId(aberto), pai = fichaPorId(paiDaVertente(aberto)), tema = aberto.startsWith('tema-') ? temaPorId(aberto.slice(5)) : undefined, acervo = acervoPorId(aberto), Pagina = Object.hasOwn(PAGINAS, aberto) ? PAGINAS[aberto] : undefined, dentro = ficha || tema || acervo || Pagina, [busca, setBusca] = useState(''), comItem = useSearchParams()[0].has('item');
  // Quem vem para uma pedra, uma erva ou uma lei vai direto a ela (`AcervoAberto`, `Cenas`).
  useEffect(() => { if (!comItem) window.scrollTo({ top: 0 }); }, [aberto, comItem]);
  return <>
    <nav className="ds-trilha" aria-label="Navegação do Compêndio"><Link className="ds-elo" to={pai ? para(pai.id) : dentro ? '/altar?compendio' : '/altar?aba=caminhos'}><ArrowLeft size={16} aria-hidden="true" />{pai ? pai.nome : dentro ? 'Compêndio' : 'Altar'}</Link></nav>
    {ficha ? <FichaAberta key={ficha.id} ficha={ficha} /> : tema ? <TemaAberto tema={tema} /> : acervo ? <AcervoAberto key={acervo.id} acervo={acervo} /> : Pagina ? <Suspense fallback={<p className="liceu-nota altar-quieto">Abrindo a página…</p>}><Pagina /></Suspense> : <Indice busca={busca} aoBuscar={setBusca} />}
  </>;
}

function Indice({ busca, aoBuscar }: { busca: string; aoBuscar: (texto: string) => void }) {
  const alvo = useDeferredValue(busca), buscando = !!alvo.trim(), { fichas, temas, naturais } = buscarNoCompendio(alvo), espiritos = buscando ? buscarEspiritos(alvo, null, true) : [], anjos = buscarAnjos(alvo), companhias = buscarQuemAcompanha(alvo);
  return <>
    <header className="ds-topo-guia"><h1>Compêndio</h1><p>De onde vem cada tradição e no que ela acredita.</p></header>
    <label className="ds-campo"><span>Buscar</span><input type="search" value={busca} onChange={evento => aoBuscar(evento.target.value)} placeholder="Candomblé, runas, lua" /></label>
    {!buscando && <nav className="compendio-listas" aria-label="Listas">{ACERVOS.map(acervo => <Link key={acervo.id} className="ds-botao" data-tipo="secundario" to={para(acervo.id)}>{acervo.nome}</Link>)}<Link className="ds-botao" data-tipo="secundario" to={para('runas')}>Runas</Link><Link className="ds-botao" data-tipo="secundario" to={para('espiritos')}>Espíritos e selos</Link><Link className="ds-botao" data-tipo="secundario" to={para('anjos')}>Anjos</Link><Link className="ds-botao" data-tipo="secundario" to={para('planetas')}>Planetas</Link><Link className="ds-botao" data-tipo="secundario" to={para('guarda')}>Anjo da guarda</Link></nav>}
    {naturais.length > 0 && <section className="ds-moldura" aria-labelledby="compendio-naturais"><h2 id="compendio-naturais" className="ds-titulo-ornado">Pedras e ervas</h2>
      <ul className="liceu-lista liceu-fios">{naturais.map(({ acervo, item }) => <li key={`${acervo.id}-${item.id}`}><Link className="altar-pratica compendio-achado" to={`${para(acervo.id)}&item=${item.id}`}><Desenho acervo={acervo} item={item} /><strong>{item.nome}</strong><small>{acervo.nome}</small></Link></li>)}</ul></section>}
    {espiritos.length > 0 && <section className="ds-moldura" aria-labelledby="compendio-espiritos"><h2 id="compendio-espiritos" className="ds-titulo-ornado">Espíritos e selos</h2>
      <ul className="liceu-lista liceu-fios">{espiritos.map(item => <li key={item.id}><Link className="altar-pratica compendio-achado" to={`${para('espiritos')}&item=${item.id}`}><img src={desenhoDoSelo(item.selos[0])} alt="" width={360} height={360} loading="lazy" decoding="async" /><strong>{item.nome}</strong><small>Ars Goetia</small></Link></li>)}</ul></section>}
    {companhias.length > 0 && <section className="ds-moldura" aria-labelledby="compendio-guarda"><h2 id="compendio-guarda" className="ds-titulo-ornado">Quem acompanha</h2>
      <ul className="liceu-lista liceu-fios">{companhias.map(item => <li key={item.id}><Link className="altar-pratica compendio-achado" to={`${para('guarda')}&item=${item.id}`}><img src={desenhoDaGuarda(item.id)} alt="" width={960} height={720} loading="lazy" decoding="async" /><strong>{item.nome}</strong><small>{item.de}</small></Link></li>)}</ul></section>}
    {anjos.length > 0 && <section className="ds-moldura" aria-labelledby="compendio-anjos"><h2 id="compendio-anjos" className="ds-titulo-ornado">Anjos</h2>
      <ul className="liceu-lista liceu-fios">{anjos.map(item => <li key={item.id}><Link className="altar-pratica" to={`${para('anjos')}&parte=${item.parte}&item=${item.item}`}><strong>{item.nome}</strong><small>{item.onde}</small></Link></li>)}</ul></section>}
    {temas.length > 0 && <section className="ds-moldura" aria-labelledby="compendio-temas"><h2 id="compendio-temas" className="ds-titulo-ornado">Temas</h2>
      <ul className="liceu-lista liceu-fios">{temas.map(tema => <li key={tema.id}><Link className="altar-pratica" to={para(`tema-${tema.id}`)}><strong>{tema.nome}</strong></Link></li>)}</ul></section>}
    {fichas.length > 0 && <section className="ds-moldura" aria-labelledby="compendio-tradicoes"><h2 id="compendio-tradicoes" className="ds-titulo-ornado">Tradições</h2>
      {buscando ? <Lista fichas={fichas} comGrupo /> : GRUPOS_DE_CAMINHO.map(grupo => { const daqui = semVertentes(fichas).filter(item => item.grupo === grupo.id); return <details key={grupo.id} className="altar-grupo"><summary>{grupo.nome} <small>{daqui.length}</small></summary><Lista fichas={daqui} /></details>; })}</section>}
    {!fichas.length && !temas.length && !naturais.length && !espiritos.length && !companhias.length && !anjos.length && <p className="liceu-nota altar-quieto" role="status">Não achei. Tente outra palavra.</p>}
    <p className="liceu-nota altar-quieto">Religião não é tipo de magia: aqui ela aparece como religião. Nada disto substitui tratamento de saúde.</p>
  </>;
}
const Lista = ({ fichas, comGrupo }: { fichas: readonly Ficha[]; comGrupo?: boolean }) => <ul className="liceu-lista liceu-fios">{fichas.map(ficha => <li key={ficha.id}><Link className="altar-pratica" to={para(ficha.id)}><strong>{ficha.nome}</strong>{comGrupo ? <small>{fichaPorId(paiDaVertente(ficha.id))?.nome ?? nomeDoGrupo(ficha.grupo)}</small> : VERTENTES[ficha.id] && <small>Com {VERTENTES[ficha.id].length} vertentes</small>}</Link></li>)}</ul>;

function FichaAberta({ ficha }: { ficha: Ficha }) {
  const escolhido = caminhosDe(useAppStore(state => state.altarItens)).some(caminho => caminho.id === idDoCaminho(ficha.id));
  return <article className="compendio-ficha">
    <header className="ds-topo-guia"><h1>{ficha.nome}</h1><p>{nomeDoGrupo(ficha.grupo)}</p></header>
    {GUIAS[ficha.id] && <GuiaDaTradicao id={ficha.id} />}
    {!GUIAS[ficha.id] && SEQUENCIAS[ficha.id] && <Cenas ficha={ficha.id} sequencia={SEQUENCIAS[ficha.id]} />}
    {ficha.id === 'corpus-hermeticum' && <PalavrasDoCorpus />}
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
