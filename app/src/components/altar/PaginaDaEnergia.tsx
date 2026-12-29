/** A energia do mundo (ADR-031, seção 61): uma paisagem com nove nomes, cinco perguntas que acendem quem responde sim, o fio de quem tentou medir e o caminho da luz do Sol. Mora em `/altar?energia=…`, com o nome de uma das partes. Nada daqui dá pontos, fica guardado ou mexe no Prana do app. */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ExternalLink, Sparkles } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { CAMINHO, FIO, NOMES, PERGUNTAS, TEXTOS_DA_ENERGIA as TEXTOS, lugarDaEnergia, nomeDaEnergia, passoDoFio, type LugarDaEnergia, type NomeDaEnergia, type PassoDoFio } from '@/lib/altar/guias/energia';
import type { Cena } from '@/lib/altar/guias/tipos';
import { UsarNaVida } from './UsarNaVida';
import { VoltaDaPagina } from './VoltaDaPagina';
import './opostos.css';
import './energia.css';

const cena = (id: string) => `/compendio/energia/cenas/${id}.webp`;
type ParaUsar = Pick<Cena, 'nome' | 'observe' | 'gestos'>;
type Abrir = (id: string) => void;
const lugarNoDesenho = ({ x, y }: { x: number; y: number }) => ({ insetInlineStart: `${x}%`, insetBlockStart: `${y}%` }) as CSSProperties;

export default function PaginaDaEnergia({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<ParaUsar | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), lugares = useRef<Partial<Record<LugarDaEnergia, HTMLElement | null>>>({});
  const abrir = (id: string) => setParams({ energia: id }, { replace: true, state: MESMO_LUGAR }), lugar = lugarDaEnergia(aberta);
  useEffect(() => { if (state?.mesmoLugar) return; const alvo = lugar && lugares.current[lugar]; if (alvo) alvo.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const secao = (id: LugarDaEnergia, titulo: string, dentro: ReactNode) => <section ref={no => { lugares.current[id] = no; }} className="ds-moldura opostos-secao" aria-labelledby={`energia-${id}`}><h2 id={`energia-${id}`} className="ds-titulo-ornado">{titulo}</h2>{dentro}</section>;

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação da energia"><VoltaDaPagina pagina="energia" /></nav>
    <header className="ds-topo-guia"><h1>A energia do mundo</h1><p>{TEXTOS.abertura}</p></header>
    {secao('nomes', 'Nove nomes', <Paisagem aberto={nomeDaEnergia(aberta) ?? NOMES[0]} aoAbrir={abrir} aoUsar={setUsar} />)}
    {secao('perguntas', 'É tudo a mesma coisa?', <Perguntas aberta={PERGUNTAS.find(item => item.id === aberta) ?? PERGUNTAS[0]} aoAbrir={abrir} />)}
    {secao('fio', 'Quem tentou medir', <Fio aberto={passoDoFio(aberta) ?? FIO[0]} aoAbrir={abrir} />)}
    {secao('caminho', 'A luz que dá para seguir', <CaminhoDaLuz aberta={Math.max(0, CAMINHO.findIndex(item => item.id === aberta))} aoAbrir={abrir} />)}
    <section className="ds-moldura opostos-secao" aria-labelledby="energia-cuidado">
      <h2 id="energia-cuidado" className="ds-titulo-ornado">Com cuidado</h2>
      <p>{TEXTOS.aviso}</p>
      <p>{TEXTOS.prana}</p>
      <nav className="compendio-ligacoes" aria-label="No app"><Link className="ds-elo" to="/altar?ponte=energia">Quem mais fala dessa força</Link><Link className="ds-elo" to="/sopro">Respirar, no Sopro</Link></nav>
      <details className="altar-grupo"><summary>Fontes <small>{TEXTOS.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
      <p className="liceu-nota">{TEXTOS.deOnde}</p>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

/** Cada nome mora no que se sente: o vapor, a carpa, o sopro, a vela, a árvore, o trovão, o tambor, os planetas e a aurora. */
function Paisagem({ aberto, aoAbrir, aoUsar }: { aberto: NomeDaEnergia; aoAbrir: Abrir; aoUsar: (cena: ParaUsar) => void }) {
  return <>
    <p>{TEXTOS.nomes}</p>
    <div className="energia-paisagem" role="group" aria-label="Escolher o nome na paisagem">
      <img src={cena('paisagem')} alt="" width={960} height={1200} decoding="async" />
      {NOMES.map(item => <button key={item.id} type="button" aria-pressed={item === aberto} style={lugarNoDesenho(item.rotulo)} onClick={() => aoAbrir(item.id)}><span>{item.nome}</span></button>)}
    </div>
    <div role="status" className="opostos-simbolo">
      <header><h3>{aberto.nome}</h3><p>{aberto.lugar}</p></header>
      <dl><div><dt>De onde veio a palavra</dt><dd>{aberto.veio}.</dd></div><div><dt>O que dizem</dt><dd>{aberto.diz}</dd></div><div><dt>Sinta agora</dt><dd>{aberto.sinta}</dd></div></dl>
    </div>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoUsar({ nome: aberto.nome, observe: aberto.sinta, gestos: aberto.gestos })}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>
    <nav className="compendio-ligacoes" aria-label={`Mais sobre ${aberto.nome}`}><Link className="ds-elo" to={aberto.atalho.para}>{aberto.atalho.rotulo}</Link></nav>
  </>;
}

const PERTO = 4.4, PROPORCAO = 1.25, preso = (n: number) => `${Math.min(100, Math.max(0, n))}%`;
/** O pedaço da paisagem em que o nome mora, dentro da medalha. */
const pedaco = ({ x, y }: NomeDaEnergia): CSSProperties => ({ backgroundImage: `url(${cena('paisagem')})`, backgroundSize: `${PERTO * 100}% auto`, backgroundPosition: `${preso((x * PERTO - 50) / (PERTO - 1))} ${preso((y * PERTO * PROPORCAO - 50) / (PERTO * PROPORCAO - 1))}` });
function Perguntas({ aberta, aoAbrir }: { aberta: typeof PERGUNTAS[number]; aoAbrir: Abrir }) {
  return <>
    <p>{TEXTOS.perguntas}</p>
    <div className="cenas-gestos" role="group" aria-label="Escolher a pergunta">{PERGUNTAS.map(item => <button key={item.id} type="button" aria-pressed={item === aberta} onClick={() => aoAbrir(item.id)}>{item.pergunta}</button>)}</div>
    <ul className="energia-medalhas">{NOMES.map(item => { const acende = aberta.sim.includes(item.id); return <li key={item.id} data-acesa={acende || undefined}><i style={pedaco(item)} aria-hidden="true" /><span>{item.nome}</span><span className="sr-only">{acende ? ': sim' : ': não achamos'}</span></li>; })}</ul>
    <div role="status" className="elemental-hoje"><p className="altar-frase">{aberta.sim.length} de {NOMES.length}</p><p>{aberta.conclui}</p></div>
    <p className="liceu-nota altar-quieto">{TEXTOS.apagado}</p>
    <p>{TEXTOS.parecidas}</p>
  </>;
}

/** O que cada um procurou, num traço. */
const TRACOS: Readonly<Record<string, ReactNode>> = {
  magnetismo: <><path d="M18 8v18a14 14 0 0 0 28 0V8h-9v18a5 5 0 0 1-10 0V8z" /><path className="cheio" d="M18 8h9v7h-9zM37 8h9v7h-9z" /></>,
  od: <><path className="cheio" d="M32 10l9 12-9 18-9-18z" /><path d="M23 22h18M12 14l4 3M52 14l-4 3M10 30h6M54 30h-6M16 43l4-4M48 43l-4-4" /></>,
  'luz-de-levi': <><path d="M32 6l15 26H17zM32 42 17 16h30z" /><circle className="cheio" cx={32} cy={24} r={5} /></>,
  eter: <><path d="M6 24c4-12 9-12 13 0s9 12 13 0 9-12 13 0 9 12 13 0" /><path d="M6 40h52" opacity={.4} strokeDasharray="1 7" /></>,
  reiki: <><path d="M10 14c8-6 14-4 20 2M54 14c-8-6-14-4-20 2" /><path d="M22 25v6M32 23v10M42 25v6" /><path className="cheio" d="M14 40h36l-4 4H18z" /></>,
  orgonio: <><path d="M16 8h32v34H16z" /><path className="cheio" d="M22 14h20v22H22z" /><path d="M37 25h1" /></>,
};
function Fio({ aberto, aoAbrir }: { aberto: PassoDoFio; aoAbrir: Abrir }) {
  return <>
    <p>{TEXTOS.fio}</p>
    <div className="opostos-jeitos" role="group" aria-label="Escolher a época">{FIO.map(item => <button key={item.id} type="button" aria-pressed={item === aberto} aria-label={`${item.ano}: ${item.nome}`} onClick={() => aoAbrir(item.id)}><svg viewBox="0 0 64 48" aria-hidden="true">{TRACOS[item.id]}</svg><span>{item.ano}</span></button>)}</div>
    <div role="status" className="opostos-jeito"><h3>{aberto.nome}</h3><small>{aberto.ano}</small><dl><div><dt>O que disse</dt><dd>{aberto.disse}</dd></div><div><dt>O que deu</dt><dd>{aberto.deu}</dd></div></dl></div>
    <p>{TEXTOS.fioConclui}</p>
  </>;
}

const pontos = (ate: number) => CAMINHO.slice(0, ate + 1).map(item => `${item.x},${item.y * .75}`).join(' ');
/** O fio de luz cresce até a parada escolhida. */
function CaminhoDaLuz({ aberta, aoAbrir }: { aberta: number; aoAbrir: Abrir }) {
  const parada = CAMINHO[aberta];
  return <>
    <p>{TEXTOS.caminho}</p>
    <div className="opostos-figura energia-caminho" role="group" aria-label="As paradas da luz">
      <img src={cena('caminho')} alt="" width={960} height={720} loading="lazy" decoding="async" />
      <svg viewBox="0 0 100 75" aria-hidden="true"><polyline className="energia-trilho" points={pontos(CAMINHO.length - 1)} /><polyline className="energia-luz" points={pontos(aberta)} /></svg>
      {CAMINHO.map((item, i) => <button key={item.id} type="button" aria-pressed={i === aberta} aria-label={item.nome} style={lugarNoDesenho(item)} onClick={() => aoAbrir(item.id)}><i aria-hidden="true" /></button>)}
    </div>
    <div role="status" className="opostos-parte"><strong>{parada.nome}</strong><p>{parada.texto}</p></div>
    <p>{TEXTOS.caminhoConclui}</p>
  </>;
}
