/** Guarani (ADR-031, seção 71): a noite que se acende, as quatro moradas, o espírito e o nome, o ano com o milho, as histórias, os bichinhos de madeira, a aldeia em camadas e os três povos. Mora em `/altar?guarani=…`, com o nome de uma das partes. Nada daqui dá pontos nem fica guardado. */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ExternalLink, Sparkles } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { ANO, HISTORIAS, MADEIRA, MILHOS, MORADAS, NOITE, NOMES, O_NOME_CHEGA, PESSOA, POVOS, TEKOA, TEXTOS_GUARANIS as TEXTOS, USAR_A_MADEIRA, USAR_A_PESSOA, USAR_O_ANO, historiaGuarani, lugarGuarani, morada, parteDaPessoa, passoDaNoite, passoDoAno, passoDoMes, povoGuarani, type HistoriaGuarani, type LugarGuarani, type Morada, type ParteDaPessoa, type PassoDaNoite, type PassoDoAno, type PovoGuarani } from '@/lib/altar/guias/guarani';
import type { Cena } from '@/lib/altar/guias/tipos';
import { UsarNaVida } from './UsarNaVida';
import { VoltaDaPagina } from './VoltaDaPagina';
import './opostos.css';
import './guarani.css';

type ParaUsar = Pick<Cena, 'nome' | 'observe' | 'gestos'>;
type Abrir = (id: string) => void;
type Usar = (cena: ParaUsar) => void;
const cena = (id: string) => `/compendio/guarani/cenas/${id}.webp`;

export default function PaginaGuarani({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<ParaUsar | null>(null), [mes] = useState(() => new Date().getMonth()), [, setParams] = useSearchParams(), { key, state } = useLocation(), lugares = useRef<Partial<Record<LugarGuarani, HTMLElement | null>>>({});
  const abrir = (id: string) => setParams({ guarani: id }, { replace: true, state: MESMO_LUGAR }), lugar = lugarGuarani(aberta);
  useEffect(() => { if (state?.mesmoLugar) return; const alvo = lugar && lugares.current[lugar]; if (alvo) alvo.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const secao = (id: LugarGuarani, titulo: string, dentro: ReactNode) => <section ref={no => { lugares.current[id] = no; }} className="ds-moldura opostos-secao" aria-labelledby={`guarani-${id}`}><h2 id={`guarani-${id}`} className="ds-titulo-ornado">{titulo}</h2>{dentro}</section>;

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação da página Guarani"><VoltaDaPagina pagina="guarani" /></nav>
    <header className="ds-topo-guia"><h1>Guarani</h1><p>{TEXTOS.abertura}</p></header>
    {secao('noite', 'A noite que se acende', <Noite aberto={passoDaNoite(aberta) ?? NOITE[0]} aoAbrir={abrir} />)}
    {secao('moradas', 'As quatro moradas', <Moradas aberta={morada(aberta) ?? MORADAS[0]} aoAbrir={abrir} aoUsar={setUsar} />)}
    {secao('pessoa', 'O espírito e o nome', <Pessoa aberta={parteDaPessoa(aberta) ?? PESSOA[0]} aoAbrir={abrir} aoUsar={setUsar} />)}
    {secao('ano', 'O ano em dois tempos', <Ano agora={passoDoMes(mes)} aberto={passoDoAno(aberta) ?? passoDoMes(mes)} aoAbrir={abrir} aoUsar={setUsar} />)}
    {secao('historias', 'Histórias dos mais velhos', <Historias aberta={historiaGuarani(aberta) ?? HISTORIAS[0]} aoAbrir={abrir} aoUsar={setUsar} />)}
    {secao('madeira', 'Os bichinhos de madeira', <>
      <p>{TEXTOS.madeira}</p>
      <img className="guarani-cena" src={cena('madeira')} alt="" width={960} height={576} loading="lazy" decoding="async" />
      <Passos itens={MADEIRA} />
      <BotaoUsar cena={USAR_A_MADEIRA} aoUsar={setUsar} />
    </>)}
    {secao('tekoa', 'A aldeia e o jeito de ser', <Tekoa />)}
    {secao('povos', 'Três povos, uma terra', <Povos aberto={povoGuarani(aberta) ?? POVOS[0]} aoAbrir={abrir} />)}
    <section className="ds-moldura opostos-secao" aria-labelledby="guarani-respeito">
      <h2 id="guarani-respeito" className="ds-titulo-ornado">Com respeito</h2>
      <p>{TEXTOS.reserva}</p>
      <p>{TEXTOS.vivos}</p>
      <nav className="compendio-ligacoes" aria-label="No app"><Link className="ds-elo" to="/altar?ceu=ema">A Ema e o céu guarani</Link><Link className="ds-elo" to="/altar?compendio=guarda">Quem caminha comigo</Link><Link className="ds-elo" to="/jardim">O Jardim</Link></nav>
      <details className="altar-grupo"><summary>Fontes <small>{TEXTOS.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
      <p className="liceu-nota">{TEXTOS.deOnde}</p>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

const BotaoUsar = ({ cena: qual, aoUsar }: { cena: ParaUsar; aoUsar: Usar }) => <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoUsar(qual)}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>;
const Passos = ({ itens }: { itens: readonly { nome: string; texto: string }[] }) => <ol className="guarani-passos">{itens.map(item => <li key={item.nome}><strong>{item.nome}</strong><span>{item.texto}</span></li>)}</ol>;

/** Os seis desenhos ficam um em cima do outro: cada passo acende o seu, e o seguinte já vem pronto. */
function Noite({ aberto, aoAbrir }: { aberto: PassoDaNoite; aoAbrir: Abrir }) {
  const i = NOITE.indexOf(aberto), fim = i === NOITE.length - 1, [visto, setVisto] = useState(i);
  if (i > visto) setVisto(i);
  return <>
    <p>{TEXTOS.noite}</p>
    <div className="guarani-pilha guarani-noite">{NOITE.slice(0, Math.min(visto + 2, NOITE.length)).map((item, n) => <img key={item.id} src={cena(`noite-${item.id}`)} alt="" width={960} height={640} data-acesa={n <= i || undefined} decoding="async" />)}</div>
    <div className="guarani-luzes" role="group" aria-label="Os seis passos">{NOITE.map((item, n) => <button key={item.id} type="button" aria-pressed={item === aberto} aria-label={`${n + 1}. ${item.nome}`} data-acesa={n <= i || undefined} onClick={() => aoAbrir(item.id)}><i /></button>)}</div>
    <div role="status" className="opostos-simbolo guarani-passo"><header><h3>{aberto.nome}</h3><p>{aberto.guarani}</p></header><p>{aberto.texto}</p></div>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo={fim ? undefined : 'primario'} onClick={() => aoAbrir(NOITE[fim ? 0 : i + 1].id)}>{fim ? 'Ver de novo, do escuro' : `Acender: ${NOITE[i + 1].nome.toLowerCase()}`}</button></div>
    <p className="altar-frase">{TEXTOS.palavra}</p>
    <p className="liceu-nota">{TEXTOS.noiteQuem}</p>
  </>;
}

/** O desenho com pontos que se tocam. */
function ComPontos({ src, alto, itens, aberto, rotulo, aoAbrir }: { src: string; alto: number; itens: readonly { id: string; nome: string; x: number; y: number }[]; aberto: string; rotulo: string; aoAbrir: Abrir }) {
  return <div className="opostos-figura guarani-figura" role="group" aria-label={rotulo}>
    <img src={src} alt="" width={960} height={alto} loading="lazy" decoding="async" />
    {itens.map(item => <button key={item.id} type="button" aria-pressed={item.id === aberto} aria-label={item.nome} style={{ insetInlineStart: `${item.x}%`, insetBlockStart: `${item.y}%` } as CSSProperties} onClick={() => aoAbrir(item.id)}><i /></button>)}
  </div>;
}
const Escolha = <T extends { id: string; nome: string }>({ itens, aberto, rotulo, aoAbrir }: { itens: readonly T[]; aberto: T; rotulo: string; aoAbrir: Abrir }) => <div className="guarani-escolha" role="group" aria-label={rotulo}>{itens.map(item => <button key={item.id} type="button" aria-pressed={item === aberto} onClick={() => aoAbrir(item.id)}>{item.nome}</button>)}</div>;

function Moradas({ aberta, aoAbrir, aoUsar }: { aberta: Morada; aoAbrir: Abrir; aoUsar: Usar }) {
  return <>
    <p>{TEXTOS.moradas}</p>
    <ComPontos src={cena('moradas')} alto={640} itens={MORADAS} aberto={aberta.id} rotulo="As moradas, do poente ao nascente" aoAbrir={aoAbrir} />
    <Escolha itens={MORADAS} aberto={aberta} rotulo="Escolher a morada" aoAbrir={aoAbrir} />
    <div role="status" className="opostos-simbolo"><header><h3>{aberta.nome}</h3><p>{aberta.o}</p></header><dl><div><dt>{aberta.onde}</dt><dd>{aberta.texto}</dd></div><div><dt>Para pensar</dt><dd>{aberta.pense}</dd></div></dl></div>
    <BotaoUsar cena={{ nome: aberta.nome, observe: aberta.pense, gestos: aberta.gestos }} aoUsar={aoUsar} />
  </>;
}

function Pessoa({ aberta, aoAbrir, aoUsar }: { aberta: ParteDaPessoa; aoAbrir: Abrir; aoUsar: Usar }) {
  return <>
    <p>{TEXTOS.pessoa}</p>
    <ComPontos src={cena('pessoa')} alto={720} itens={PESSOA} aberto={aberta.id} rotulo="As três palavras, no desenho" aoAbrir={aoAbrir} />
    <Escolha itens={PESSOA} aberto={aberta} rotulo="Escolher a palavra" aoAbrir={aoAbrir} />
    <div role="status" className="opostos-parte guarani-parte"><strong>{aberta.o}</strong><p>{aberta.texto}</p></div>
    <BotaoUsar cena={USAR_A_PESSOA} aoUsar={aoUsar} />
    <h3 className="guarani-meio">{TEXTOS.nomeChega}</h3>
    <Passos itens={O_NOME_CHEGA} />
    <h3 className="guarani-meio">{TEXTOS.nomes}</h3>
    <dl className="guarani-nomes">{NOMES.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
    <p className="liceu-nota">{TEXTOS.nomesNota}</p>
  </>;
}

const DO_ANO: Readonly<Record<string, ReactNode>> = {
  'vento-novo': <><path d="M4 15l12 3c4-5 12-4 14 1 3 6 8 9 13 17-8-3-16-3-20-9-2-3-4-6-7-9" /><path d="M22 17c0-6 4-11 13-13 0 8-3 13-8 16" /><circle cx="19" cy="18" r="1.3" /></>,
  plantio: <><path d="M23 40V20M23 26c-8 1-13-4-13-12 8 0 13 4 13 12zM23 22c0-8 5-13 13-13 0 8-5 13-13 13z" /><path d="M8 40c6-3 24-3 30 0" /></>,
  'verao-guarani': <><path d="M23 6v5M9 12l4 4M37 12l-4 4M5 25h5M36 25h5" /><path d="M14 28a9 9 0 0 1 18 0" /><path d="M14 34l-3 6M23 34l-3 6M32 34l-3 6" /></>,
  'milho-verde': <><path d="M23 5c7 4 8 16 5 27-1 4-9 4-10 0C15 21 16 9 23 5z" /><path d="M18 14h10M17 21h12M18 28h10M23 7v27" /><path d="M17 20C9 24 9 34 19 41M29 20c8 4 8 14-2 21" /></>,
  semente: <><path d="M6 7h34M13 7v5M23 7v5M33 7v5" /><path d="M13 12c4 2 4 9 0 13-4-4-4-11 0-13zM23 12c4 2 4 9 0 13-4-4-4-11 0-13zM33 12c4 2 4 9 0 13-4-4-4-11 0-13z" /><path d="M23 42c-6 0-7-6-2-11 1 3 3 3 3-1 6 4 5 12-1 12z" /></>,
  'tempo-velho': <><path d="M23 42V22M23 30l-9-9M23 26l9-10M23 22l-3-12M14 21l-6 1M32 16l6-1" /><path d="M7 38h.1M13 42h.1M34 38h.1M39 42h.1" strokeWidth="4" /></>,
};
const naRoda = (mes: number): CSSProperties => { const a = -Math.PI / 2 + mes / 12 * Math.PI * 2; return { insetInlineStart: `${50 + Math.cos(a) * 41}%`, insetBlockStart: `${50 + Math.sin(a) * 41}%` }; };
/** Um pedaço do anel, do começo de um mês ao fim de outro. */
const arco = (de: number, ate: number) => { const em = (m: number) => { const a = -Math.PI / 2 + m / 12 * Math.PI * 2; return `${(50 + Math.cos(a) * 41).toFixed(2)} ${(50 + Math.sin(a) * 41).toFixed(2)}`; }; return `M${em(de)}A41 41 0 ${ate - de > 6 ? 1 : 0} 1 ${em(ate)}`; };
function Ano({ agora, aberto, aoAbrir, aoUsar }: { agora: PassoDoAno; aberto: PassoDoAno; aoAbrir: Abrir; aoUsar: Usar }) {
  return <>
    <p>{TEXTOS.ano}</p>
    <div className="guarani-roda" role="group" aria-label="O ano, passo a passo">
      <svg viewBox="0 0 100 100" aria-hidden="true"><path className="novo" d={arco(6.6, 13.4)} /><path className="velho" d={arco(1.6, 6.4)} /></svg>
      {ANO.map(item => <button key={item.id} type="button" data-tempo={item.tempo} aria-pressed={item === aberto} aria-label={`${item.quando}: ${item.nome}`} style={naRoda(item.mes)} onClick={() => aoAbrir(item.id)}><svg viewBox="0 0 46 46" aria-hidden="true">{DO_ANO[item.id]}</svg></button>)}
      <p aria-hidden="true"><strong>{aberto.tempo === 'novo' ? 'Ara pyau' : 'Ara ymã'}</strong><span>{aberto.quando}</span>{aberto === agora && <small>É agora</small>}</p>
    </div>
    <div role="status" className="opostos-simbolo"><header><h3>{aberto.nome}</h3><p>{aberto.quando}</p></header><p>{aberto.texto}</p></div>
    {aberto !== agora && <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" onClick={() => aoAbrir(agora.id)}>Ir para hoje</button></div>}
    <h3 className="guarani-meio">{TEXTOS.milho}</h3>
    <ul className="guarani-milhos">{MILHOS.map(item => <li key={item.id}><Espiga cores={item.cores} altura={item.altura} /><strong>{item.nome}</strong><em>{item.o}</em><span>{item.texto}</span></li>)}</ul>
    <p className="liceu-nota altar-quieto">{TEXTOS.milhoNota}</p>
    <BotaoUsar cena={USAR_O_ANO} aoUsar={aoUsar} />
  </>;
}
/** A espiga, grão por grão, e atrás dela o pé, na altura que ele tem. */
function Espiga({ cores, altura }: { cores: readonly string[]; altura: number }) {
  const topo = 146 - altura * 1.4;
  return <svg viewBox="0 0 100 150" aria-hidden="true">
    <path className="guarani-pe" d={`M22 146V${topo}M22 ${topo + (146 - topo) * .35}q-10-14-18-2M22 ${topo + (146 - topo) * .55}q12-14 20 0M22 ${topo}l-6-10M22 ${topo}v-12M22 ${topo}l6-10`} />
    <path className="guarani-palha" d="M62 146C34 138 34 96 46 70c0 34 6 58 16 76zM62 146c28-8 28-50 16-76 0 34-6 58-16 76z" />
    {Array.from({ length: 13 }, (_, r) => { const larg = 17 * Math.sqrt(Math.max(.08, 1 - ((r - 7.5) / 9) ** 2)), n = r < 1 ? 3 : 5; return Array.from({ length: n }, (_, k) => <rect key={`${r}-${k}`} x={62 - larg + k * larg * 2 / n + .5} y={36 + r * 7} width={larg * 2 / n - 1} height={6.2} rx={2.4} fill={cores[(r * 5 + k * 3 + (r * k) % 4) % cores.length]} />); })}
    <path className="guarani-palha frente" d="M62 148C46 140 40 122 44 100c4 16 10 24 18 28 8-4 14-12 18-28 4 22-2 40-18 48z" />
  </svg>;
}

function Historias({ aberta, aoAbrir, aoUsar }: { aberta: HistoriaGuarani; aoAbrir: Abrir; aoUsar: Usar }) {
  return <>
    <p>{TEXTOS.historias}</p>
    <div className="guarani-capas" role="group" aria-label="Escolher a história">{HISTORIAS.map(item => <button key={item.id} type="button" aria-pressed={item === aberta} onClick={() => aoAbrir(item.id)}><img src={cena(item.id)} alt="" width={960} height={640} loading="lazy" decoding="async" /><span>{item.nome}</span></button>)}</div>
    <div role="status" className="opostos-simbolo">
      <img className="guarani-cena" src={cena(aberta.id)} alt="" width={960} height={640} loading="lazy" decoding="async" />
      <header><h3>{aberta.nome}</h3></header>
      <p>{aberta.texto}</p><p>{aberta.fim}</p>
      <p className="altar-frase">{aberta.pense}</p>
      <p className="liceu-nota">Quem conta: {aberta.quem}.</p>
    </div>
    <BotaoUsar cena={{ nome: aberta.nome, observe: aberta.pense, gestos: aberta.gestos }} aoUsar={aoUsar} />
  </>;
}

const CAMADAS = ['mata', 'rio', 'casa-de-reza', 'roca', 'velhos'] as const;
/** A aldeia em camadas: tocar tira ou devolve uma parte. */
function Tekoa() {
  const [fora, setFora] = useState<readonly string[]>([]), [tocada, setTocada] = useState(TEKOA[0]), falta = fora.includes(tocada.id), nada = fora.length === TEKOA.length;
  const mudar = (item: typeof tocada) => { setTocada(item); setFora(fora.includes(item.id) ? fora.filter(id => id !== item.id) : [...fora, item.id]); };
  return <>
    <p>{TEXTOS.tekoa}</p>
    <div className="guarani-pilha guarani-aldeia" data-vazia={nada || undefined}><img src={cena('tekoa-chao')} alt="" width={960} height={720} data-acesa loading="lazy" decoding="async" />{CAMADAS.map(id => <img key={id} src={cena(`tekoa-${id}`)} alt="" width={960} height={720} data-acesa={!fora.includes(id) || undefined} loading="lazy" decoding="async" />)}</div>
    <div className="guarani-escolha guarani-partes" role="group" aria-label="O que a aldeia tem">{TEKOA.map(item => <button key={item.id} type="button" aria-pressed={!fora.includes(item.id)} onClick={() => mudar(item)}>{item.nome}</button>)}</div>
    <div role="status" className="opostos-parte guarani-parte"><strong>{falta ? `Sem ${tocada.nome.toLowerCase()}` : `${tocada.nome} (${tocada.guarani})`}</strong><p>{falta ? tocada.falta : tocada.traz}</p>{nada && <p>{TEXTOS.tekoaVazio}</p>}</div>
    {fora.length > 0 && <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" onClick={() => setFora([])}>Devolver tudo</button></div>}
    <p className="altar-frase">{TEXTOS.tekoaFrase}</p>
    <p className="liceu-nota">{TEXTOS.tekoaQuem}</p>
  </>;
}

function Povos({ aberto, aoAbrir }: { aberto: PovoGuarani; aoAbrir: Abrir }) {
  return <>
    <p>{TEXTOS.povos}</p>
    <Escolha itens={POVOS} aberto={aberto} rotulo="Escolher o povo" aoAbrir={aoAbrir} />
    <div role="status" className="opostos-simbolo"><header><h3>{aberto.nome}</h3><p>{aberto.onde}</p></header><p>{aberto.texto}</p></div>
    <nav className="compendio-ligacoes" aria-label={`Mais sobre ${aberto.nome}`}><a className="ds-elo" href={aberto.fonte} target="_blank" rel="noreferrer">De onde veio<ExternalLink size={14} aria-hidden="true" /></a></nav>
  </>;
}
