/** Os opostos (ADR-031, seção 60): dois triângulos que a pessoa aproxima, sete símbolos para tocar, uma balança e cinco jeitos de lidar com dois lados. Mora em `/altar?opostos=…`, com o nome de um símbolo, de um par ou de um jeito. Nada daqui dá pontos ou fica guardado. */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ExternalLink, Sparkles } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { ESTRELA_PELO_MUNDO, JEITOS, PARES, SIMBOLOS, TEXTOS_DOS_OPOSTOS as TEXTOS, jeitoDosOpostos, lerBalanca, lugarDosOpostos, momentoDoEncontro, parDeOpostos, simboloDosOpostos, type LugarDosOpostos, type SimboloDosOpostos } from '@/lib/altar/guias/opostos';
import type { Cena } from '@/lib/altar/guias/tipos';
import { UsarNaVida } from './UsarNaVida';
import { VoltaDaPagina } from './VoltaDaPagina';
import './opostos.css';

const cena = (id: string) => `/compendio/opostos/cenas/${id}.webp`;
type ParaUsar = Pick<Cena, 'nome' | 'observe' | 'gestos'>;
type Usar = (cena: ParaUsar) => void;

export default function PaginaDosOpostos({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<ParaUsar | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), lugares = useRef<Partial<Record<LugarDosOpostos, HTMLElement | null>>>({});
  const abrir = (id: string) => setParams({ opostos: id }, { replace: true, state: MESMO_LUGAR }), lugar = lugarDosOpostos(aberta);
  useEffect(() => { if (state?.mesmoLugar) return; const alvo = lugar && lugares.current[lugar]; if (alvo) alvo.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const secao = (id: LugarDosOpostos, titulo: string, dentro: ReactNode) => <section ref={no => { lugares.current[id] = no; }} className="ds-moldura opostos-secao" aria-labelledby={`opostos-${id}`}><h2 id={`opostos-${id}`} className="ds-titulo-ornado">{titulo}</h2>{dentro}</section>;

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação dos opostos"><VoltaDaPagina pagina="opostos" /></nav>
    <header className="ds-topo-guia"><h1>Os opostos</h1><p>{TEXTOS.abertura}</p></header>
    <Estrela />
    {secao('simbolos', 'Dois lados numa figura', <Simbolos aberto={simboloDosOpostos(aberta) ?? SIMBOLOS[0]} aoAbrir={abrir} />)}
    {secao('balanca', 'A sua balança', <Balanca aberto={parDeOpostos(aberta) ?? PARES[0]} aoAbrir={abrir} aoUsar={setUsar} />)}
    {secao('jeitos', 'O que fazer com dois lados', <Jeitos aberto={jeitoDosOpostos(aberta) ?? JEITOS[0]} aoAbrir={abrir} aoUsar={setUsar} />)}
    <section className="ds-moldura opostos-secao" aria-labelledby="opostos-cuidado">
      <h2 id="opostos-cuidado" className="ds-titulo-ornado">Com cuidado</h2>
      <p>{TEXTOS.aviso}</p>
      <nav className="compendio-ligacoes" aria-label="No Altar"><Link className="ds-elo" to="/altar?compendio=hermetismo">A lei da polaridade, no Hermetismo</Link><Link className="ds-elo" to="/altar?ponte=opostos">Quem mais fala de opostos</Link><Link className="ds-elo" to="/altar?jung=">Jung e o inconsciente</Link></nav>
      <details className="altar-grupo"><summary>Fontes <small>{TEXTOS.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
      <p className="liceu-nota">{TEXTOS.deOnde}</p>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

const RAIO = 300, ALTURA = RAIO * 1.5, LARGURA = RAIO * Math.sqrt(3) / 2, LONGE = 200;
const triangulo = (sinal: 1 | -1) => `600,${550 - sinal * RAIO} ${600 + LARGURA},${550 + sinal * (ALTURA - RAIO)} ${600 - LARGURA},${550 + sinal * (ALTURA - RAIO)}`;
/** O fogo que sobe e a água que desce, com a régua que os aproxima. */
function Estrela() {
  const [quanto, setQuanto] = useState(0), momento = momentoDoEncontro(quanto), falta = LONGE * (1 - quanto / 100);
  return <section className="ds-moldura opostos-secao" aria-labelledby="opostos-estrela">
    <h2 id="opostos-estrela" className="ds-titulo-ornado">Dois triângulos</h2>
    <div className="opostos-estrela" data-juntos={quanto > 92 || undefined}>
      <img src={cena('estrela')} alt="" width={960} height={880} decoding="async" />
      <svg viewBox="0 0 1200 1100" aria-hidden="true"><circle className="opostos-centro" cx={600} cy={550} r={170} /><polygon className="opostos-agua" points={triangulo(-1)} transform={`translate(0 ${falta})`} /><polygon className="opostos-fogo" points={triangulo(1)} transform={`translate(0 ${-falta})`} /></svg>
    </div>
    <label className="ds-campo"><span>{TEXTOS.estrela}</span><input type="range" min={0} max={100} value={quanto} onChange={evento => setQuanto(Number(evento.target.value))} aria-valuetext={momento.nome} /></label>
    <div role="status" className="elemental-hoje"><p className="altar-frase">{momento.nome}</p><p>{momento.texto}</p></div>
    <details className="altar-grupo"><summary>{TEXTOS.estrelaMundo} <small>{ESTRELA_PELO_MUNDO.length}</small></summary><dl>{ESTRELA_PELO_MUNDO.map(item => <div key={item.id}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl></details>
  </section>;
}

function Simbolos({ aberto, aoAbrir }: { aberto: SimboloDosOpostos; aoAbrir: (id: string) => void }) {
  return <>
    <p>{TEXTOS.simbolos}</p>
    <div className="som-prateleira opostos-prateleira" role="group" aria-label="Escolher o símbolo">{SIMBOLOS.map(item => <button key={item.id} type="button" aria-pressed={item.id === aberto.id} onClick={() => aoAbrir(item.id)}><img src={cena(item.id)} alt="" width={960} height={960} loading="lazy" decoding="async" /><span>{item.curto}</span></button>)}</div>
    <Figura key={aberto.id} simbolo={aberto} />
  </>;
}

/** O desenho grande, com um ponto em cada parte. */
function Figura({ simbolo }: { simbolo: SimboloDosOpostos }) {
  const [parte, setParte] = useState(simbolo.partes[0]);
  return <article className="opostos-simbolo">
    <header><h3>{simbolo.nome}</h3><p>{simbolo.lados[0]} <span aria-hidden="true">✦</span><span className="sr-only">e</span> {simbolo.lados[1]}</p></header>
    <p>{simbolo.abertura}</p>
    <div className="opostos-figura" role="group" aria-label={`As partes: ${simbolo.nome}`}>
      <img src={cena(simbolo.id)} alt="" width={960} height={960} loading="lazy" decoding="async" />
      {simbolo.partes.map(item => <button key={item.id} type="button" aria-pressed={item === parte} aria-label={item.nome} style={{ insetInlineStart: `${item.x}%`, insetBlockStart: `${item.y}%` } as CSSProperties} onClick={() => setParte(item)}><i aria-hidden="true" /></button>)}
    </div>
    <div role="status" className="opostos-parte"><strong>{parte.nome}</strong><p>{parte.texto}</p></div>
    <dl><div><dt>Não confunda</dt><dd>{simbolo.confunda}</dd></div><div><dt>Na vida real</dt><dd>{simbolo.naVida}</dd></div></dl>
    {simbolo.atalho && <nav className="compendio-ligacoes" aria-label={`Mais sobre ${simbolo.nome}`}><Link className="ds-elo" to={simbolo.atalho.para}>{simbolo.atalho.rotulo}</Link></nav>}
  </article>;
}

const BRACO = 112, GRAUS = 7;
/** Dois pratos e uma trave que pende para o lado mais cheio. */
function DesenhoDaBalanca({ peso }: { peso: number }) {
  const giro = peso * GRAUS, rad = giro * Math.PI / 180, dy = Math.sin(rad) * BRACO, dx = Math.cos(rad) * BRACO;
  return <svg className="opostos-balanca" viewBox="0 0 320 190" aria-hidden="true">
    <path className="cheio" d="M154 44h12l5 118h-22z" /><path className="cheio" d="M112 176c4-12 24-16 48-16s44 4 48 16z" />
    {([-1, 1] as const).map(lado => <g key={lado} style={{ transform: `translate(${160 + lado * dx}px, ${40 + lado * dy}px)` }}><path d="M0 0-34 62M0 0 34 62" /><path className="cheio" d="M-40 62h80c-4 18-22 24-40 24s-36-6-40-24z" /><circle className={lado < 0 ? 'opostos-peso-a' : 'opostos-peso-b'} cx={0} cy={52} r={9 + Math.max(0, peso * lado) * 4} /></g>)}
    <path className="opostos-trave" d={`M${160 - BRACO} 40h${BRACO * 2}`} style={{ transform: `rotate(${giro}deg)` }} /><circle className="cheio" cx={160} cy={40} r={9} />
  </svg>;
}

function Balanca({ aberto, aoAbrir, aoUsar }: { aberto: typeof PARES[number]; aoAbrir: (id: string) => void; aoUsar: Usar }) {
  const [peso, setPeso] = useState(0), leitura = lerBalanca(aberto, peso), { passos } = leitura;
  return <>
    <p>{TEXTOS.balanca}</p>
    <div className="ds-fichas" data-colunas="2" role="group" aria-label="Escolher o par">{PARES.map(par => <button key={par.id} type="button" aria-pressed={par === aberto} onClick={() => { if (par !== aberto) { setPeso(0); aoAbrir(par.id); } }}>{par.a.nome} e {par.b.nome.toLowerCase()}</button>)}</div>
    <DesenhoDaBalanca peso={peso} />
    <div className="opostos-regua"><div aria-hidden="true"><span>{aberto.a.nome}</span><span>{aberto.b.nome}</span></div><input type="range" min={-2} max={2} step={1} value={peso} onChange={evento => setPeso(Number(evento.target.value))} aria-label={`Entre ${aberto.a.nome.toLowerCase()} e ${aberto.b.nome.toLowerCase()}`} aria-valuetext={leitura.titulo} /></div>
    <div role="status" className="elemental-hoje"><p className="altar-frase">{leitura.titulo}</p><p>{leitura.texto}</p></div>
    {passos && <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => aoUsar({ nome: 'Um passo para o outro lado', observe: leitura.titulo, gestos: passos })}><Sparkles size={16} aria-hidden="true" />Dar um passo para o outro lado</button></div>}
    <p className="liceu-nota altar-quieto">{TEXTOS.naoGuarda}</p>
  </>;
}

/** Cada jeito num traço: os dois lados são as duas bolas. */
const TRACOS: Readonly<Record<typeof JEITOS[number]['id'], ReactNode>> = {
  'juntar-os-dois': <><circle cx={24} cy={24} r={14} /><circle cx={40} cy={24} r={14} /><path className="cheio" d="M32 12.5a14 14 0 0 1 0 23 14 14 0 0 1 0-23z" /></>,
  alternar: <><circle cx={14} cy={24} r={8} /><circle className="cheio" cx={50} cy={24} r={8} /><path d="M20 12c8-7 16-7 24 0M44 12l-1-7M44 12h-7M44 36c-8 7-16 7-24 0M20 36l1 7M20 36h7" /></>,
  'achar-a-medida': <><path d="M8 24h48M8 17v14M56 17v14" /><circle className="cheio" cx={36} cy={24} r={7} /></>,
  'sair-dos-dois': <><circle cx={12} cy={34} r={8} /><circle cx={52} cy={34} r={8} /><path d="M32 42V7M32 7l-6 7M32 7l6 7" /></>,
  'escolher-um': <><path d="M32 43V28L14 10M14 10v9M14 10h9" /><path opacity={.4} d="M32 28 48 12" /><circle opacity={.4} cx={51} cy={9} r={4} /></>,
};
function Jeitos({ aberto, aoAbrir, aoUsar }: { aberto: typeof JEITOS[number]; aoAbrir: (id: string) => void; aoUsar: Usar }) {
  return <>
    <p>{TEXTOS.jeitos}</p>
    <div className="opostos-jeitos" role="group" aria-label="Escolher o jeito">{JEITOS.map(item => <button key={item.id} type="button" aria-pressed={item === aberto} onClick={() => aoAbrir(item.id)}><svg viewBox="0 0 64 48" aria-hidden="true">{TRACOS[item.id]}</svg><span>{item.nome}</span></button>)}</div>
    <div role="status" className="opostos-jeito"><h3>{aberto.nome}</h3><small>{aberto.de}</small><p>{aberto.diz}</p><dl><div><dt>Quando serve</dt><dd>{aberto.serve}</dd></div><div><dt>Na vida real</dt><dd>{aberto.exemplo}</dd></div></dl></div>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoUsar({ nome: aberto.nome, observe: aberto.serve, gestos: aberto.gestos })}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>
  </>;
}
