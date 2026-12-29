/** Yanomami (ADR-031, seção 72): o céu que se segura, a terra como corpo, a roça chamada pelo nome, os xapiri, as histórias de Davi Kopenawa, a floresta em círculos, o cesto, o olhar dele sobre nós e a luta. Mora em `/altar?yanomami=…`, com o nome de uma das partes. Nada daqui dá pontos nem fica guardado. */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ExternalLink, Sparkles } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { CESTO, CEU, CIRCULOS, CORPO, HISTORIAS, LUTA, OLHAR, ROCA, TEXTOS_YANOMAMIS as TEXTOS, USAR_A_ROCA, USAR_O_CESTO, USAR_O_CEU, USAR_O_CORPO, USAR_OS_CIRCULOS, XAPIRI, circulo, historiaYanomami, lugarYanomami, olharDeDavi, parteDoCorpo, parteDosXapiri, passoDoCeu, type Circulo, type HistoriaYanomami, type LugarYanomami, type OlharDeDavi, type ParteDoCorpo, type ParteDosXapiri, type PassoDoCeu } from '@/lib/altar/guias/yanomami';
import type { Cena } from '@/lib/altar/guias/tipos';
import { UsarNaVida } from './UsarNaVida';
import { VoltaDaPagina } from './VoltaDaPagina';
import './opostos.css';
import './yanomami.css';

type ParaUsar = Pick<Cena, 'nome' | 'observe' | 'gestos'>;
type Abrir = (id: string) => void;
type Usar = (cena: ParaUsar) => void;
const cena = (id: string) => `/compendio/yanomami/cenas/${id}.webp`;

export default function PaginaYanomami({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<ParaUsar | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), lugares = useRef<Partial<Record<LugarYanomami, HTMLElement | null>>>({});
  const abrir = (id: string) => setParams({ yanomami: id }, { replace: true, state: MESMO_LUGAR }), lugar = lugarYanomami(aberta);
  useEffect(() => { if (state?.mesmoLugar) return; const alvo = lugar && lugares.current[lugar]; if (alvo) alvo.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const secao = (id: LugarYanomami, titulo: string, dentro: ReactNode) => <section ref={no => { lugares.current[id] = no; }} className="ds-moldura opostos-secao" aria-labelledby={`yanomami-${id}`}><h2 id={`yanomami-${id}`} className="ds-titulo-ornado">{titulo}</h2>{dentro}</section>;

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação da página Yanomami"><VoltaDaPagina pagina="yanomami" /></nav>
    <header className="ds-topo-guia"><h1>Yanomami</h1><p>{TEXTOS.abertura}</p></header>
    {secao('ceu', 'O céu que se segura', <Ceu aberto={passoDoCeu(aberta) ?? CEU[0]} aoAbrir={abrir} aoUsar={setUsar} />)}
    {secao('corpo', 'A terra é um corpo', <Corpo aberta={parteDoCorpo(aberta) ?? CORPO[0]} aoAbrir={abrir} aoUsar={setUsar} />)}
    {secao('roca', 'A roça chamada pelo nome', <Roca aoUsar={setUsar} />)}
    {secao('xapiri', 'Os xapiri', <Xapiri aberta={parteDosXapiri(aberta) ?? XAPIRI[0]} aoAbrir={abrir} />)}
    {secao('historias', 'Histórias de Davi Kopenawa', <Historias aberta={historiaYanomami(aberta) ?? HISTORIAS[0]} aoAbrir={abrir} aoUsar={setUsar} />)}
    {secao('circulos', 'A floresta em círculos', <Circulos aberto={circulo(aberta) ?? CIRCULOS[0]} aoAbrir={abrir} aoUsar={setUsar} />)}
    {secao('cesto', 'O fio preto dos cestos', <>
      <p>{TEXTOS.cesto}</p>
      <img className="yanomami-cena" src={cena('cesto')} alt="" width={960} height={576} loading="lazy" decoding="async" />
      <ol className="yanomami-passos">{CESTO.map(item => <li key={item.nome}><strong>{item.nome}</strong><span>{item.texto}</span></li>)}</ol>
      <p className="liceu-nota">{TEXTOS.cestoQuem}</p>
      <BotaoUsar cena={USAR_O_CESTO} aoUsar={setUsar} />
    </>)}
    {secao('olhar', 'O que ele vê em nós', <Olhar aberto={olharDeDavi(aberta) ?? OLHAR[0]} aoAbrir={abrir} aoUsar={setUsar} />)}
    {secao('luta', 'A terra e a luta', <>
      <p>{TEXTOS.luta}</p>
      <ol className="yanomami-luta">{LUTA.map(item => <li key={item.quando}><strong>{item.quando}</strong><span>{item.texto}</span></li>)}</ol>
    </>)}
    <section className="ds-moldura opostos-secao" aria-labelledby="yanomami-respeito">
      <h2 id="yanomami-respeito" className="ds-titulo-ornado">Com respeito</h2>
      <p>{TEXTOS.reserva}</p>
      <p>{TEXTOS.vivos}</p>
      <nav className="compendio-ligacoes" aria-label="No app"><Link className="ds-elo" to="/altar?sonhos=yanomami">O sonho entre os Yanomami</Link><Link className="ds-elo" to="/altar?guarani=">Guarani</Link><Link className="ds-elo" to="/altar?ceu=">O céu dos povos daqui</Link><Link className="ds-elo" to="/jardim">O Jardim</Link></nav>
      <details className="altar-grupo"><summary>Fontes <small>{TEXTOS.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
      <p className="liceu-nota">{TEXTOS.deOnde}</p>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

const BotaoUsar = ({ cena: qual, aoUsar }: { cena: ParaUsar; aoUsar: Usar }) => <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoUsar(qual)}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>;
const Escolha = <T extends { id: string; nome: string }>({ itens, aberto, rotulo, aoAbrir }: { itens: readonly T[]; aberto: T; rotulo: string; aoAbrir: Abrir }) => <div className="yanomami-escolha" role="group" aria-label={rotulo}>{itens.map(item => <button key={item.id} type="button" aria-pressed={item === aberto} onClick={() => aoAbrir(item.id)}>{item.nome}</button>)}</div>;

/** O desenho com pontos que se tocam. */
function ComPontos({ src, alto, itens, aberto, rotulo, aoAbrir }: { src: string; alto: number; itens: readonly { id: string; nome: string; x: number; y: number }[]; aberto: string; rotulo: string; aoAbrir: Abrir }) {
  return <div className="opostos-figura yanomami-figura" role="group" aria-label={rotulo}>
    <img src={src} alt="" width={960} height={alto} loading="lazy" decoding="async" />
    {itens.map(item => <button key={item.id} type="button" aria-pressed={item.id === aberto} aria-label={item.nome} style={{ insetInlineStart: `${item.x}%`, insetBlockStart: `${item.y}%` } as CSSProperties} onClick={() => aoAbrir(item.id)}><i /></button>)}
  </div>;
}

/** Os cinco desenhos ficam um em cima do outro: o seguinte já vem pronto, e o céu adoece e sara sem piscar. */
function Ceu({ aberto, aoAbrir, aoUsar }: { aberto: PassoDoCeu; aoAbrir: Abrir; aoUsar: Usar }) {
  const i = CEU.indexOf(aberto), fim = i === CEU.length - 1, [visto, setVisto] = useState(i);
  if (i > visto) setVisto(i);
  return <>
    <p>{TEXTOS.ceu}</p>
    <div className="yanomami-pilha yanomami-ceu" data-treme={aberto.id === 'rachadura' || undefined}>{CEU.slice(0, Math.min(visto + 2, CEU.length)).map((item, n) => <img key={item.id} src={cena(`ceu-${item.id}`)} alt="" width={960} height={880} data-acesa={n <= i || undefined} decoding="async" />)}</div>
    <div className="yanomami-luzes" role="group" aria-label="Os cinco passos">{CEU.map((item, n) => <button key={item.id} type="button" aria-pressed={item === aberto} aria-label={`${n + 1}. ${item.nome}`} data-acesa={n <= i || undefined} onClick={() => aoAbrir(item.id)}><i /></button>)}</div>
    <div role="status" className="opostos-simbolo yanomami-passo"><header><h3>{aberto.nome}</h3><p>{aberto.yanomami}</p></header><p>{aberto.texto}</p></div>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo={fim ? undefined : 'primario'} onClick={() => aoAbrir(CEU[fim ? 0 : i + 1].id)}>{aberto.seguir}</button></div>
    {fim && <BotaoUsar cena={USAR_O_CEU} aoUsar={aoUsar} />}
    <p className="liceu-nota">{TEXTOS.ceuQuem}</p>
  </>;
}

function Corpo({ aberta, aoAbrir, aoUsar }: { aberta: ParteDoCorpo; aoAbrir: Abrir; aoUsar: Usar }) {
  return <>
    <p>{TEXTOS.corpo}</p>
    <ComPontos src={cena('corpo')} alto={640} itens={CORPO} aberto={aberta.id} rotulo="As partes do corpo da terra" aoAbrir={aoAbrir} />
    <Escolha itens={CORPO} aberto={aberta} rotulo="Escolher a parte" aoAbrir={aoAbrir} />
    <div role="status" className="opostos-parte yanomami-parte"><strong>{aberta.o}</strong><p>{aberta.texto}</p></div>
    <BotaoUsar cena={USAR_O_CORPO} aoUsar={aoUsar} />
  </>;
}

/** De trás para a frente, na ordem em que as camadas se sobrepõem. */
const CAMADAS = ['flecha', 'maniva', 'banana', 'cara', 'batata-doce', 'mamao', 'pupunha', 'cana'] as const;
/** Chamar pelo nome faz nascer. Tocar de novo só relê: o que nasceu fica, até recomeçar. */
function Roca({ aoUsar }: { aoUsar: Usar }) {
  const [chamadas, setChamadas] = useState<readonly string[]>([]), [ultima, setUltima] = useState<(typeof ROCA)[number] | null>(null), cheia = chamadas.length === ROCA.length;
  const chamar = (item: (typeof ROCA)[number]) => { setUltima(item); if (!chamadas.includes(item.id)) setChamadas([...chamadas, item.id]); };
  return <>
    <p>{TEXTOS.roca}</p>
    <div className="yanomami-pilha yanomami-roca"><img src={cena('roca-chao')} alt="" width={960} height={640} data-acesa loading="lazy" decoding="async" />{CAMADAS.map(id => <img key={id} src={cena(`roca-${id}`)} alt="" width={960} height={640} data-acesa={chamadas.includes(id) || undefined} loading="lazy" decoding="async" />)}</div>
    <div className="yanomami-escolha" role="group" aria-label="Chamar as plantas">{ROCA.map(item => <button key={item.id} type="button" aria-pressed={chamadas.includes(item.id)} onClick={() => chamar(item)}>{chamadas.includes(item.id) ? item.nome : `${item.nome}!`}</button>)}</div>
    <div role="status" className="opostos-parte yanomami-parte"><strong>{ultima ? ultima.nome : 'A terra está limpa'}</strong><p>{ultima ? ultima.texto : 'Toque num nome para a planta nascer.'}</p>{cheia && <p>{TEXTOS.rocaCheia}</p>}</div>
    {chamadas.length > 0 && <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" onClick={() => { setChamadas([]); setUltima(null); }}>Limpar a roça</button></div>}
    <dl className="yanomami-forcas"><div><dt>{TEXTOS.neRope}</dt><dd>{TEXTOS.neRopeTexto}</dd></div><div><dt>{TEXTOS.ohinari}</dt><dd>{TEXTOS.ohinariTexto}</dd></div></dl>
    <BotaoUsar cena={USAR_A_ROCA} aoUsar={aoUsar} />
  </>;
}

/** Só para conhecer: aqui não há "usar na minha vida", e isso é de propósito. */
function Xapiri({ aberta, aoAbrir }: { aberta: ParteDosXapiri; aoAbrir: Abrir }) {
  return <>
    <p>{TEXTOS.xapiri}</p>
    <ComPontos src={cena('xapiri')} alto={720} itens={XAPIRI} aberto={aberta.id} rotulo="O que Davi conta deles" aoAbrir={aoAbrir} />
    <Escolha itens={XAPIRI} aberto={aberta} rotulo="Escolher o que ler" aoAbrir={aoAbrir} />
    <div role="status" className="opostos-parte yanomami-parte"><strong>{aberta.o}</strong><p>{aberta.texto}</p></div>
    <p className="liceu-nota">{TEXTOS.xapiriReserva}</p>
  </>;
}

function Historias({ aberta, aoAbrir, aoUsar }: { aberta: HistoriaYanomami; aoAbrir: Abrir; aoUsar: Usar }) {
  return <>
    <p>{TEXTOS.historias}</p>
    <div className="yanomami-capas" role="group" aria-label="Escolher a história">{HISTORIAS.map(item => <button key={item.id} type="button" aria-pressed={item === aberta} onClick={() => aoAbrir(item.id)}><img src={cena(item.id)} alt="" width={960} height={640} loading="lazy" decoding="async" /><span>{item.nome}</span></button>)}</div>
    <div role="status" className="opostos-simbolo">
      <img className="yanomami-cena" src={cena(aberta.id)} alt="" width={960} height={640} loading="lazy" decoding="async" />
      <header><h3>{aberta.nome}</h3></header>
      <p>{aberta.texto}</p><p>{aberta.fim}</p>
      <p className="altar-frase">{aberta.pense}</p>
      <p className="liceu-nota">Quem conta: {aberta.quem}.</p>
    </div>
    <BotaoUsar cena={{ nome: aberta.nome, observe: aberta.pense, gestos: aberta.gestos }} aoUsar={aoUsar} />
  </>;
}

/** A floresta vista de cima: o círculo escolhido fica claro, e o que está fora dele escurece. */
function Circulos({ aberto, aoAbrir, aoUsar }: { aberto: Circulo; aoAbrir: Abrir; aoUsar: Usar }) {
  const dentro = CIRCULOS[CIRCULOS.indexOf(aberto) - 1]?.raio ?? 0;
  return <>
    <p>{TEXTOS.circulos}</p>
    <div className="yanomami-mapa">
      <img src={cena('circulos')} alt="" width={960} height={960} loading="lazy" decoding="async" />
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <path className="fora" fillRule="evenodd" d={`M0 0H100V100H0Z${anel(aberto.raio)}${dentro ? anel(dentro) : ''}`} />
        {[...CIRCULOS].reverse().map(item => <circle key={item.id} cx="50" cy="50" r={item.raio} data-aberto={item === aberto || undefined} onClick={() => aoAbrir(item.id)} />)}
      </svg>
    </div>
    <Escolha itens={CIRCULOS} aberto={aberto} rotulo="Escolher o círculo" aoAbrir={aoAbrir} />
    <div role="status" className="opostos-parte yanomami-parte"><strong>{aberto.longe}</strong><p>{aberto.texto}</p></div>
    <BotaoUsar cena={USAR_OS_CIRCULOS} aoUsar={aoUsar} />
  </>;
}
const anel = (r: number) => `M${50 - r} 50a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;

const DO_OLHAR: Readonly<Record<string, ReactNode>> = {
  mercadoria: <><path d="M8 17h30l-3 23H11z" /><path d="M16 17c0-15 14-15 14 0" /><path d="M23 34c-9-5-6-11-3-10 2 0 3 2 3 3 0-1 1-3 3-3 3-1 6 5-3 10z" /></>,
  'agua-embrulhada': <><path d="M18 4h10v6c0 4 5 5 5 11v18c0 2-1 3-3 3H16c-2 0-3-1-3-3V21c0-6 5-7 5-11z" /><path d="M18 9h10M13 27c4-3 6 3 10 0s6 3 10 0M13 34c4-3 6 3 10 0s6 3 10 0" /></>,
  papel: <><path d="M11 5h17l8 8v28H11z" /><path d="M28 5v8h8M16 20h15M16 26h12M16 32h7" /><path d="M30 31h.1M34 36h.1" strokeWidth="4" /></>,
  descobrimento: <><path d="M23 6v24M23 8c9 2 12 9 12 15-5-2-8-2-12 0M23 11c-6 2-9 7-9 13 3-2 6-2 9-1" /><path d="M7 30h32c-2 6-5 8-9 8H16c-4 0-7-2-9-8z" /><path d="M4 42c4-3 6 2 10 0s6 2 10 0 6 2 10 0 5 1 8 0" /></>,
};
function Olhar({ aberto, aoAbrir, aoUsar }: { aberto: OlharDeDavi; aoAbrir: Abrir; aoUsar: Usar }) {
  return <>
    <p>{TEXTOS.olhar}</p>
    <div className="yanomami-olhar" role="group" aria-label="O que ele viu">{OLHAR.map(item => <button key={item.id} type="button" aria-pressed={item === aberto} onClick={() => aoAbrir(item.id)}><svg viewBox="0 0 46 46" aria-hidden="true">{DO_OLHAR[item.id]}</svg>{item.nome}</button>)}</div>
    <div role="status" className="opostos-simbolo yanomami-visto"><header><h3>{aberto.nome}</h3></header><p>{aberto.texto}</p><p className="altar-frase">{aberto.pense}</p></div>
    <BotaoUsar cena={{ nome: aberto.nome, observe: aberto.pense, gestos: aberto.gestos }} aoUsar={aoUsar} />
    <blockquote className="yanomami-pergunta"><p>{TEXTOS.frase}</p><footer>{TEXTOS.fraseQuem}</footer></blockquote>
  </>;
}
