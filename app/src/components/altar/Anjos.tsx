/** Anjos (ADR-031, seção 21): quem as tradições nomeiam, as ordens, os 72 nomes e os selos. Mora em `/altar?compendio=anjos`. Só leitura, sem pontos. */
import { useDeferredValue, useEffect, useState, type ReactNode } from 'react';
import { ExternalLink } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { Abas } from '@/components/ui/Abas';
import { AMESHA_SPENTA, ARCANJOS, COROS, DE_ONDE_VEM, DEZ_ORDENS, DOS_DIAS, FONTES_DOS_ANJOS, LISTAS_DE_SETE, NO_ISLA, OLIMPICOS, OS_72, buscarNosSetentaEDois, desenhoDoAnjo, doGrauDoSol, type Anjo, type AnjoComSelo } from '@/lib/altar/anjos';
import { marcaDoSelo } from '@/lib/altar/simbolos';
import { longitudeDoSol } from '@/lib/temporal/ciclo-do-ano';
import { UsarSelo } from './UsarSelo';

const ABAS = [{ id: 'arcanjos', rotulo: 'Arcanjos' }, { id: 'ordens', rotulo: 'Ordens' }, { id: 'setenta', rotulo: 'Os 72' }, { id: 'selos', rotulo: 'Selos' }] as const;
type Aba = (typeof ABAS)[number]['id'];

export function Anjos() {
  const [params, setParams] = useSearchParams(), pedido = params.get('item'), aba: Aba = ABAS.find(item => item.id === params.get('parte'))?.id ?? 'arcanjos';
  useEffect(() => { if (pedido) document.getElementById(`anjo-${pedido}`)?.scrollIntoView({ block: 'start' }); }, [pedido, aba]);
  return <article className="compendio-ficha anjos">
    <header className="ds-topo-guia"><h1>Anjos</h1><p>Quem cada tradição nomeia, e de onde vêm os nomes.</p></header>
    <Abas abas={ABAS} ativa={aba} aoMudar={parte => setParams({ compendio: 'anjos', parte }, { replace: true, preventScrollReset: true })} rotulo="Partes da página" base="anjos" />
    <div role="tabpanel" id="anjos-painel" className="anjos-painel" aria-labelledby={`anjos-aba-${aba}`}>
      {aba === 'arcanjos' ? <Arcanjos /> : aba === 'ordens' ? <Ordens /> : aba === 'setenta' ? <OsSetentaEDois /> : <Selos />}
      <nav className="compendio-fontes" aria-label="Fontes">{FONTES_DOS_ANJOS[aba].map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer noopener">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /><span className="sr-only"> (abre em outra aba)</span></a>)}</nav>
    </div>
    <nav className="compendio-ligacoes" aria-label="No app"><Link className="ds-elo" to="/altar?angelica=">Magia angelical e um pedido</Link><Link className="ds-elo" to="/altar?compendio=espiritos">Espíritos e selos</Link><Link className="ds-elo" to="/altar?compendio=planetas">Planetas</Link><Link className="ds-elo" to="/altar?compendio=tema-anjos">Anjos e espíritos com selo</Link></nav>
  </article>;
}

function Moldura({ id, titulo, children }: { id: string; titulo: string; children: ReactNode }) {
  return <section className="ds-moldura" aria-labelledby={`anjos-${id}`}><h2 id={`anjos-${id}`} className="ds-titulo-ornado">{titulo}</h2>{children}</section>;
}
const Fichas = ({ de }: { de: readonly Anjo[] }) => <dl>{de.map(item => <div key={item.id} id={`anjo-${item.id}`}><dt>{item.nome}{item.sentido && <small> {item.sentido}</small>}</dt><dd>{item.texto}</dd><dd className="anjos-onde">{item.onde}</dd></div>)}</dl>;

function Arcanjos() {
  return <>
    <Moldura id="origem" titulo="De onde vêm"><dl>{DE_ONDE_VEM.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd><dd><Link className="ds-elo" to={`/altar?compendio=${item.para}`}>{item.elo}</Link></dd></div>)}</dl></Moldura>
    <Moldura id="nomes" titulo="Os nomes"><Fichas de={ARCANJOS} /></Moldura>
    <Moldura id="sete" titulo="Quem são os sete?"><p>Várias tradições falam em sete, mas cada uma dá a sua lista.</p>
      <dl>{LISTAS_DE_SETE.map(lista => <div key={lista.quem}><dt>{lista.quem}</dt><dd>{lista.nomes}.</dd>{lista.nota && <dd className="anjos-onde">{lista.nota}</dd>}</div>)}</dl></Moldura>
    <Moldura id="isla" titulo="No islã"><Fichas de={NO_ISLA} /></Moldura>
    <Moldura id="amesha" titulo="Amesha Spenta"><p>No zoroastrismo, são seis forças de Ahura Mazda, cada uma com uma parte do mundo. Não são bem anjos, mas a ideia é parente.</p><Fichas de={AMESHA_SPENTA} /></Moldura>
  </>;
}

function Ordens() {
  return <>
    <Moldura id="coros" titulo="Os nove coros"><p>A ordem cristã mais conhecida, escrita por volta do ano 500. Vai do mais perto de Deus ao mais perto das pessoas.</p>
      <ol className="anjos-coros">{COROS.map(coro => <li key={coro.nome}><strong>{coro.nome}</strong><p>{coro.texto}</p></li>)}</ol></Moldura>
    <Moldura id="dez" titulo="As dez ordens judaicas"><p>Na lista de Maimônides, do século XII, os mais altos são os Chayot e os últimos são os Ishim, os que falam com os profetas.</p>
      <ol className="anjos-dez">{DEZ_ORDENS.map(ordem => <li key={ordem}>{ordem}</li>)}</ol></Moldura>
    <Moldura id="guarda" titulo="O anjo da guarda"><p>A ideia de um anjo que acompanha cada pessoa aparece no judaísmo, no cristianismo e no islã. Na Igreja Católica, o dia dele é 2 de outubro, e a orientação é não dar nome a ele.</p>
      <Link className="ds-elo selo-usar" to="/altar?compendio=guarda&item=anjo-da-guarda">Daimon, gênio e anjo da guarda</Link></Moldura>
  </>;
}

function OsSetentaEDois() {
  const [busca, setBusca] = useState(''), achados = buscarNosSetentaEDois(useDeferredValue(busca));
  return <>
    <Moldura id="exodo" titulo="De onde saem os nomes"><p>Três versículos do Êxodo (14:19 a 21) têm 72 letras cada um, em hebraico. Escritos um embaixo do outro, com o do meio de trás para a frente, eles formam 72 trios de letras.</p>
      <p>Para virar nome de anjo, o trio ganha "el" ou "iah" no fim, dois jeitos de dizer Deus.</p></Moldura>
    <DoSol />
    <label className="ds-campo"><span>Buscar</span><input type="search" value={busca} onChange={evento => setBusca(evento.target.value)} placeholder="Nome, número ou coro" /></label>
    <p className="liceu-nota altar-quieto" role="status">{achados.length === OS_72.length ? 'Os 72, na ordem do Êxodo.' : achados.length ? `${achados.length} de ${OS_72.length}` : 'Não achei. Tente outra palavra.'}</p>
    {achados.length > 0 && <ul className="ds-moldura anjos-72">{achados.map(item => <li key={item.numero} id={`anjo-${item.numero}`}><span lang="he" dir="rtl">{item.letras}</span><strong>{item.numero}. {item.nome}</strong><small>{[item.coro, item.versiculo].filter(Boolean).join(', ')}</small></li>)}</ul>}
    <p className="liceu-nota altar-quieto">Coros segundo Reuchlin, 1517. Versículos segundo Thomas Rudd, século XVII. Em algumas Bíblias o número muda.</p>
  </>;
}

/** O zodíaco tem 360 graus: cinco para cada nome. A data não sai desta tela. */
function DoSol() {
  const [data, setData] = useState(''), instante = data ? Date.parse(`${data}T12:00:00Z`) : NaN, nome = Number.isFinite(instante) ? doGrauDoSol(longitudeDoSol(instante)) : null;
  return <Moldura id="sol" titulo="O nome de uma data"><p>Um costume moderno dá a cada nome cinco graus do caminho do Sol, uns cinco dias por ano. As tabelas prontas variam, e perto da troca o resultado pode mudar.</p>
    <label className="ds-campo"><span>Data</span><input type="date" value={data} onChange={evento => setData(evento.target.value)} /></label>
    <p role="status" className="anjos-resposta">{nome && <><span lang="he" dir="rtl">{nome.letras}</span><strong>{nome.nome}</strong><small>{nome.numero} de 72, {nome.coro}</small></>}</p>
    <p className="anjos-onde">A data não é guardada.</p></Moldura>;
}

function Selos() {
  return <>
    <p className="altar-nota altar-aviso">Aqui estão a história e os símbolos. Um selo pode marcar um ritual seu, mas o app não ensina evocação.</p>
    <Moldura id="dias" titulo="Os anjos dos sete dias"><p>Do Heptameron, livro de magia atribuído a Pedro de Abano. Cada dia tem um anjo, um planeta e um selo.</p><Vitrine de={DOS_DIAS} grupo="anjo" /></Moldura>
    <Moldura id="olimpicos" titulo="Os sete espíritos olímpicos"><p>Do Arbatel, impresso em Basileia em 1575. Dividem entre si 196 províncias do mundo, uma parte para cada planeta.</p><Vitrine de={OLIMPICOS} grupo="olimpico" /></Moldura>
    <p className="liceu-nota altar-quieto">Selos copiados da edição inglesa de 1655.</p>
  </>;
}
const Vitrine = ({ de, grupo }: { de: readonly AnjoComSelo[]; grupo: 'anjo' | 'olimpico' }) => <ul className="anjos-selos">{de.map(item => <li key={item.id} id={`anjo-selo-${item.id}`}><span><img src={desenhoDoAnjo(item.id)} alt="" loading="lazy" decoding="async" /></span><strong>{item.nome}</strong><small>{item.de}</small><p>{item.texto}</p><UsarSelo marca={marcaDoSelo(`${grupo}:${item.id}`)} de={`o selo de ${item.nome}`} /></li>)}</ul>;

export default Anjos;
