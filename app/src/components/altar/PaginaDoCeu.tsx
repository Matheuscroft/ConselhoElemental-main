/** O céu dos povos daqui (ADR-031, seção 69): o céu que gira com as quatro figuras, o Cruzeiro que diz a estação, as histórias, o ano do rio e outros três jeitos de olhar. Mora em `/altar?ceu=…`, com o nome de uma das partes. Nada daqui dá pontos nem fica guardado. */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ExternalLink, Sparkles, ZoomIn, ZoomOut } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { CRUZ, FIGURAS, HISTORIAS, OUTROS, RIO, SINAIS, TEXTOS_DO_CEU as TEXTOS, figuraDaVez, figuraDoCeu, historiaDoCeu, lugarDoCeu, outroCeu, passoDoRio, posicaoDaCruz, type FiguraDoCeu, type HistoriaDoCeu, type LugarDoCeu, type OutroCeu, type PassoDoRio, type PosicaoDaCruz } from '@/lib/altar/guias/ceu';
import { LATITUDE, QUINZENAS, horaDoCeu, noDesenho, nomeDaQuinzena, quinzenaDe, type Lugar, type Ponto } from '@/lib/altar/guias/ceu-estrelas';
import { RISCOS, emPe, macia } from '@/lib/altar/guias/ceu-figuras';
import type { Cena } from '@/lib/altar/guias/tipos';
import { CeuQueGira } from './CeuQueGira';
import { UsarNaVida } from './UsarNaVida';
import { VoltaDaPagina } from './VoltaDaPagina';
import './opostos.css';
import './ceu.css';

type ParaUsar = Pick<Cena, 'nome' | 'observe' | 'gestos'>;
type Abrir = (id: string) => void;

export default function PaginaDoCeu({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<ParaUsar | null>(null), [hoje] = useState(() => quinzenaDe(new Date())), [, setParams] = useSearchParams(), { key, state } = useLocation(), lugares = useRef<Partial<Record<LugarDoCeu, HTMLElement | null>>>({});
  const abrir = (id: string) => setParams({ ceu: id }, { replace: true, state: MESMO_LUGAR }), lugar = lugarDoCeu(aberta);
  useEffect(() => { if (state?.mesmoLugar) return; const alvo = lugar && lugares.current[lugar]; if (alvo) alvo.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const secao = (id: LugarDoCeu, titulo: string, dentro: ReactNode) => <section ref={no => { lugares.current[id] = no; }} className="ds-moldura opostos-secao" aria-labelledby={`ceu-${id}`}><h2 id={`ceu-${id}`} className="ds-titulo-ornado">{titulo}</h2>{dentro}</section>;

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação do céu"><VoltaDaPagina pagina="ceu" /></nav>
    <header className="ds-topo-guia"><h1>O céu dos povos daqui</h1><p>{TEXTOS.abertura}</p></header>
    {secao('figuras', 'O céu que gira', <Figuras hoje={hoje} pedida={figuraDoCeu(aberta)} aoAbrir={abrir} aoUsar={setUsar} />)}
    {secao('cruz', 'A cruz das estações', <Cruz aberta={posicaoDaCruz(aberta) ?? CRUZ[hoje >= 23 || hoje < 5 ? 3 : hoje < 11 ? 0 : hoje < 17 ? 1 : 2]} aoAbrir={abrir} />)}
    {secao('historias', 'Histórias do alto', <Historias aberta={historiaDoCeu(aberta) ?? HISTORIAS[0]} aoAbrir={abrir} aoUsar={setUsar} />)}
    {secao('rio', 'As estrelas e o rio', <Rio aberto={passoDoRio(aberta) ?? RIO[0]} aoAbrir={abrir} />)}
    {secao('outros', 'Outros céus daqui', <Outros aberto={outroCeu(aberta) ?? OUTROS[0]} aoAbrir={abrir} />)}
    <section className="ds-moldura opostos-secao" aria-labelledby="ceu-cuidado">
      <h2 id="ceu-cuidado" className="ds-titulo-ornado">Com respeito</h2>
      <p>{TEXTOS.reserva}</p>
      <p>{TEXTOS.vivos}</p>
      <nav className="compendio-ligacoes" aria-label="No app"><Link className="ds-elo" to="/altar?ponte=ceu">O céu, em outras tradições</Link><Link className="ds-elo" to="/estacoes">As estações</Link><Link className="ds-elo" to="/lua">A Lua de hoje</Link></nav>
      <details className="altar-grupo"><summary>Fontes <small>{TEXTOS.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
      <p className="liceu-nota">{TEXTOS.deOnde}</p>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

const NOMES_DO_LUGAR: Readonly<Record<Lugar, string>> = { sul: 'No sul', norte: 'No norte' };
function Figuras({ hoje, pedida, aoAbrir, aoUsar }: { hoje: number; pedida?: FiguraDoCeu; aoAbrir: Abrir; aoUsar: (cena: ParaUsar) => void }) {
  const daVez = figuraDaVez(hoje), [quinzena, setQuinzena] = useState(pedida && pedida !== daVez ? pedida.quinzena : hoje), [lugar, setLugar] = useState<Lugar>(pedida?.id === 'anta' ? 'norte' : 'sul'), figura = pedida ?? figuraDaVez(quinzena), [perto, setPerto] = useState(false);
  const mudar = (q: number) => { setQuinzena(q); const nova = figuraDaVez(q); if (nova !== figura) aoAbrir(nova.id); };
  const escolher = (item: FiguraDoCeu) => { if (figuraDaVez(quinzena) !== item) setQuinzena(item.quinzena); if (item.id === 'anta') setLugar('norte'); aoAbrir(item.id); };
  const [hora, grau] = RISCOS[figura.id].centro, { altura } = noDesenho(hora, grau, horaDoCeu(quinzena), LATITUDE[lugar]);
  return <>
    <p>{TEXTOS.figuras}</p>
    <CeuQueGira quinzena={quinzena} lugar={lugar} figura={figura.id} perto={perto} />
    <div className="povos-comandos">
      <div className="povos-lugar"><button type="button" className="ds-botao" aria-pressed={perto} onClick={() => setPerto(!perto)}>{perto ? <ZoomOut size={16} aria-hidden="true" /> : <ZoomIn size={16} aria-hidden="true" />}Chegar perto</button></div>
      <label className="ds-campo"><span>{quinzena === hoje ? `Agora: ${nomeDaQuinzena(quinzena)}` : `No ${nomeDaQuinzena(quinzena)}`}</span><input type="range" min={0} max={QUINZENAS - 1} step={1} value={quinzena} onChange={evento => mudar(Number(evento.target.value))} aria-label="A época do ano" aria-valuetext={nomeDaQuinzena(quinzena)} /></label>
      <div className="povos-lugar" role="group" aria-label="De onde se olha">{(Object.keys(NOMES_DO_LUGAR) as Lugar[]).map(id => <button key={id} type="button" className="ds-botao" aria-pressed={id === lugar} onClick={() => setLugar(id)}>{NOMES_DO_LUGAR[id]}</button>)}{quinzena !== hoje && <button type="button" className="ds-botao" onClick={() => mudar(hoje)}>Ir para hoje</button>}</div>
    </div>
    <div className="povos-escolha" role="group" aria-label="Escolher a figura">{FIGURAS.map(item => <button key={item.id} type="button" aria-pressed={item === figura} onClick={() => escolher(item)}><DePe id={item.id} /><span>{item.nome}</span></button>)}</div>
    <div role="status" className="opostos-simbolo">
      <header><h3>{figura.nome}</h3><p>{figura.guarani}, em guarani</p></header>
      {altura < 14 && <p className="liceu-nota altar-quieto">{figura.id === 'anta' && lugar === 'sul' ? 'Do sul, ela quase não sai do chão. Toque em "No norte" para vê-la subir.' : `Nesta época, às oito da noite, ela está baixa demais. Procure perto do ${figura.aviso.toLowerCase()}.`}</p>}
      <Retrato figura={figura} />
      <dl><div><dt>{figura.aviso}</dt><dd>É quando ela aparece inteira no começo da noite. <strong>No sul:</strong> {figura.sul} <strong>No norte:</strong> {figura.norte}</dd></div><div><dt>A história</dt><dd>{figura.historia}</dd></div><div><dt>Quem conta</dt><dd>{figura.quem}</dd></div><div><dt>Procure assim</dt><dd>{figura.procure}</dd></div></dl>
    </div>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoUsar({ nome: figura.nome, observe: figura.procure, gestos: figura.gestos })}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>
    <p className="liceu-nota altar-quieto">{TEXTOS.manchas}</p>
  </>;
}

const linha = (pontos: readonly Ponto[], fecha: boolean) => `M${macia(pontos, fecha).map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}${fecha ? 'Z' : ''}`;
/** A figura em pé, sem emenda entre o corpo e as pernas. */
function Forma({ id }: { id: FiguraDoCeu['id'] }) {
  const { corpo, partes, tracos } = RISCOS[id], cheias = [...partes, corpo].map(parte => linha(parte, true));
  return <><g className="povos-contorno">{cheias.map(d => <path key={d} d={d} />)}</g><g className="povos-cheio">{cheias.map(d => <path key={d} d={d} />)}</g><g className="povos-traco">{tracos.map(traco => <path key={linha(traco, false)} d={linha(traco, false)} />)}</g></>;
}
const DePe = ({ id }: { id: FiguraDoCeu['id'] }) => <svg viewBox={RISCOS[id].quadro.join(' ')} aria-hidden="true"><Forma id={id} /></svg>;
/** De perto, com as estrelas que têm nome numeradas. */
function Retrato({ figura }: { figura: FiguraDoCeu }) {
  const risco = RISCOS[figura.id], marcos = figura.marcos.map(marco => ({ ...marco, onde: emPe(risco, marco.hora, marco.grau) }));
  return <div className="povos-retrato">
    <svg viewBox={risco.quadro.join(' ')} aria-hidden="true"><Forma id={figura.id} />{marcos.map(({ nome, onde: [x, y] }, i) => <g key={nome} className="povos-marco"><circle cx={x} cy={y} r={2.1} /><text x={x} y={y + .95}>{i + 1}</text></g>)}</svg>
    <ol>{marcos.map(({ nome, parte }) => <li key={nome}><strong>{nome}</strong>, {parte}</li>)}</ol>
  </div>;
}

/** O Cruzeiro em volta do polo, para quem olha para o sul. */
function Cruz({ aberta, aoAbrir }: { aberta: PosicaoDaCruz; aoAbrir: Abrir }) {
  const [gira, setGira] = useState(aberta.gira), falta = ((aberta.gira - gira) % 360 + 540) % 360 - 180;
  // Gira sempre pelo lado mais curto.
  if (falta) setGira(gira + Math.abs(falta) * (falta === -180 ? 1 : Math.sign(falta)));
  return <>
    <p>{TEXTOS.cruz}</p>
    <svg className="povos-cruz" viewBox="0 0 320 236" aria-hidden="true">
      <defs><linearGradient id="ceu-noite" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0a1038" /><stop offset="1" stopColor="#4a3f86" /></linearGradient></defs>
      <rect width="320" height="236" rx="18" fill="url(#ceu-noite)" />
      {Array.from({ length: 40 }, (_, i) => <circle key={i} cx={(Math.sin(i * 12.9) * .5 + .5) * 312 + 4} cy={(Math.sin(i * 78.2 + 1) * .5 + .5) * 172 + 6} r={i % 5 ? .8 : 1.4} fill="#fff" opacity={i % 3 ? .4 : .8} />)}
      <circle className="povos-volta" cx="160" cy="128" r="82" /><circle cx="160" cy="128" r="3" fill="#ffe6a8" />
      <g className="povos-gira" style={{ transform: `rotate(${gira}deg)` } as CSSProperties}><path d="M160 26v44M143 43l34 6" />{([[160, 70, 5], [143, 43, 4.4], [160, 26, 4], [177, 49, 3]] as const).map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} />)}</g>
      <path className="povos-mata" d="M0 240V190q10-9 20-2 8-14 20-4 12-10 22 1 10-12 24-2 10-8 20 1 10-14 24-3 12-8 22 0 10-12 22-2 12-9 22 1 10-13 24-2 10-8 20 1 12-12 24-1 10-9 20 1 10-10 20-2 8-8 16-1L330 192V240z" />
      <text x="20" y="224">Leste</text><text x="160" y="224" textAnchor="middle">Sul</text><text x="300" y="224" textAnchor="end">Oeste</text>
    </svg>
    <div className="povos-estacoes" role="group" aria-label="Escolher a estação">{CRUZ.map(item => <button key={item.id} type="button" aria-pressed={item === aberta} onClick={() => aoAbrir(item.id)}>{item.nome}</button>)}</div>
    <div role="status" className="opostos-parte"><strong>{aberta.onde}</strong><p>{aberta.texto}</p></div>
    <p>{TEXTOS.vara}</p>
  </>;
}

const DAS_HISTORIAS: Readonly<Record<string, ReactNode>> = {
  'caminho-da-anta': <><path d="M8 40C20 30 24 18 56 8" opacity=".5" strokeWidth="9" /><path className="cheio" d="M20 32c4-8 18-8 24-3l5 2-2 3-6 1v5h-4v-5H27v5h-4z" /></>,
  onca: <><circle className="cheio" cx="50" cy="14" r="7" /><path d="M8 36c4-12 18-14 28-12l6-4 4 6-5 6-8 1 5 7M18 34l-4 8M28 33l3 8M8 36c-4 0-4-6 0-8" /><path d="M18 28h.1M24 27h.1M30 28h.1" strokeWidth="4" /></>,
  'mulher-da-lua': <><path className="cheio" d="M24 6a18 18 0 1 0 12 32A20 20 0 0 1 24 6z" /><path d="M50 12v12M44 18h12M46 14l8 8M54 14l-8 8" /></>,
  enxame: <>{([[22, 14], [32, 9], [41, 15], [28, 23], [38, 26], [47, 25], [33, 35]] as const).map(([x, y]) => <circle key={`${x}${y}`} className="cheio" cx={x} cy={y} r={3} />)}<path d="M14 24c0-26 40-26 40 0 0 14-12 20-20 20s-20-6-20-20z" opacity=".5" /></>,
};
function Historias({ aberta, aoAbrir, aoUsar }: { aberta: HistoriaDoCeu; aoAbrir: Abrir; aoUsar: (cena: ParaUsar) => void }) {
  return <>
    <p>{TEXTOS.historias}</p>
    <div className="opostos-jeitos povos-historias" role="group" aria-label="Escolher a história">{HISTORIAS.map(item => <button key={item.id} type="button" aria-pressed={item === aberta} onClick={() => aoAbrir(item.id)}><svg viewBox="0 0 64 48" aria-hidden="true">{DAS_HISTORIAS[item.id]}</svg><span>{item.nome}</span></button>)}</div>
    <div role="status" className="opostos-simbolo">
      <img className="povos-cena" src={`/compendio/ceu/cenas/${aberta.id}.webp`} alt="" width={960} height={640} loading="lazy" decoding="async" />
      <header><h3>{aberta.nome}</h3><p>{aberta.quem}</p></header>
      <dl><div><dt>O que contam</dt><dd>{aberta.texto}</dd></div><div><dt>O que se vê</dt><dd>{aberta.noCeu}</dd></div><div><dt>Para pensar</dt><dd>{aberta.sinta}</dd></div></dl>
    </div>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoUsar({ nome: aberta.nome, observe: aberta.sinta, gestos: aberta.gestos })}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>
  </>;
}

/** Cada constelação do rio, em pontos e um fio. */
const DO_RIO: Readonly<Record<string, ReactNode>> = {
  jararaca: <><path d="M6 12l7-4 6 5-5 5zM19 13c10 0 8 12 0 12s-10 12 2 12 14-6 21-4" /><circle cx="12" cy="12" r="1.4" /></>,
  'rabo-da-jararaca': <><path d="M4 18c8-8 14 8 22 0s12 4 10 10-10 4-8-1 6-2 4 2" /><circle cx="40" cy="12" r="1.4" /></>,
  'osso-de-tatu': <path d="M13 31a4 4 0 1 1-4-6 4 4 0 1 1 6-3l15-10a4 4 0 1 1 6-3 4 4 0 1 1 1 7 4 4 0 0 1-7 2L16 27a4 4 0 0 1-3 4z" />,
  tatu: <><path d="M8 30c0-16 26-18 28-2l6 3-7 2H11zM15 33v4M29 33v4M8 30l-5 4" /><path d="M16 19l1 13M23 17v15M29 19l-1 13" /></>,
  camarao: <><path d="M36 14c-14-8-28 2-26 14 1 7 8 10 14 7l-4-4 6-1M36 14l6-6M36 14l7 0M18 30l-4 5M14 24l-6 2M17 17l-5-3" /><circle cx="31" cy="14" r="1.4" /></>,
  'onca-do-rio': <><path d="M10 16l2-8 7 4h8l7-4 2 8c3 12-5 20-13 20S7 28 10 16z" /><path d="M18 27l5 3 5-3M4 24l8 1M42 24l-8 1M5 31l8-2M41 31l-8-2" /><circle cx="18" cy="20" r="1.4" /><circle cx="28" cy="20" r="1.4" /></>,
  moquem: <><path d="M6 24h34M10 24v14M36 24v14M12 19c6-8 16-8 20 0-4 6-14 6-20 0zM32 19l6-4v8z" /><circle cx="17" cy="18" r="1.2" /></>,
  enxo: <path d="M12 38L30 10M22 8l16 8-3 5-16-8zM12 38c-4 1-6-1-6-4M15 34c-4 0-7-2-7-5" />,
  lontra: <><path d="M6 28c6-12 14-4 20-8 4-8 14-6 14 0 0 4-6 5-10 5-4 8-14 9-24 3zM16 31l-2 6M24 30l2 6" /><circle cx="35" cy="17" r="1.3" /><path d="M4 40c6-3 10 3 16 0s10 3 20 0" /></>,
  garca: <><path d="M40 11l-9 1c-6 0-4 7-8 11-4 5-12 5-17 11 10 0 20 0 22-8 1-4 3-6 4-14M20 33v8M25 31v10M20 41h-4M25 41h-4" /><circle cx="32" cy="10" r="1.2" /></>,
};
const naVolta = (i: number): CSSProperties => { const a = -Math.PI / 2 + i / RIO.length * Math.PI * 2; return { insetInlineStart: `${50 + Math.cos(a) * 41}%`, insetBlockStart: `${50 + Math.sin(a) * 41}%` }; };
function Rio({ aberto, aoAbrir }: { aberto: PassoDoRio; aoAbrir: Abrir }) {
  return <>
    <p>{TEXTOS.rio}</p>
    <div className="povos-rio" role="group" aria-label="O ano pelas constelações">
      <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="41" /><circle cx="50" cy="50" r="41" /><circle cx="50" cy="50" r="41" /></svg>
      {RIO.map((item, i) => <button key={item.id} type="button" aria-pressed={item === aberto} aria-label={`${item.meses}: ${item.nome}`} style={naVolta(i)} onClick={() => aoAbrir(item.id)}><svg viewBox="0 0 46 46" aria-hidden="true">{DO_RIO[item.id]}</svg></button>)}
      <p aria-hidden="true"><strong>{aberto.meses}</strong><span>{aberto.nome}</span></p>
    </div>
    <div role="status" className="opostos-simbolo"><header><h3>{aberto.nome}</h3><p>{aberto.meses}</p></header><ul className="povos-sinais" aria-label="O que vem junto">{aberto.sinais.map(sinal => <li key={sinal}>{SINAIS[sinal]}</li>)}</ul><p>{aberto.texto}</p></div>
    <p>{TEXTOS.rioConclui}</p>
  </>;
}

function Outros({ aberto, aoAbrir }: { aberto: OutroCeu; aoAbrir: Abrir }) {
  return <>
    <p>{TEXTOS.outros}</p>
    <div className="povos-estacoes" role="group" aria-label="Escolher o povo">{OUTROS.map(item => <button key={item.id} type="button" aria-pressed={item === aberto} onClick={() => aoAbrir(item.id)}>{item.povo}</button>)}</div>
    <div role="status" className="opostos-simbolo"><header><h3>{aberto.povo}</h3><p>{aberto.onde}</p></header><p className="altar-frase">{aberto.frase}</p><p>{aberto.texto}</p></div>
    <nav className="compendio-ligacoes" aria-label={`Mais sobre ${aberto.povo}`}>{aberto.para && <Link className="ds-elo" to={aberto.para.para}>{aberto.para.rotulo}</Link>}<a className="ds-elo" href={aberto.fonte} target="_blank" rel="noreferrer">De onde veio<ExternalLink size={14} aria-hidden="true" /></a></nav>
  </>;
}
