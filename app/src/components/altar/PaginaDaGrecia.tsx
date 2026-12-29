/** A Grécia e Roma (ADR-031, seção 30): uma paisagem com dez lugares é o desenho e o índice, cada lugar é uma cena que passa de lado, e depois vêm os doze do Olimpo com os dois nomes, a máxima do dia, o fio das Moiras, a data à romana com as festas, as quatro raízes, os rios, os valores, as contas, as práticas e a história. Mora em `/altar?grecia=…`. Ler não dá pontos e nada do que se toca aqui é guardado. */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ExternalLink, Sparkles } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { useTrilhoDeCenas } from '@/components/ui/useTrilhoDeCenas';
import { CONTAS_DA_GRECIA, DA_PORTA, dataRomana, FESTAS, FORCAS, LUGARES, marcosDoMes, MAXIMAS, maximaDoDia, MESES, MOIRAS, OLIMPICOS, PALAVRAS, PRATICAS_DA_GRECIA, proximaFesta, RAIZES, RIOS, TEXTOS_DA_GRECIA, VALORES, type FioId, type LugarId } from '@/lib/altar/guias/grecia';
import type { Cena } from '@/lib/altar/guias/tipos';
import { UsarNaVida } from './UsarNaVida';
import { VoltaDaPagina } from './VoltaDaPagina';

const IDS = LUGARES.map(lugar => lugar.id);
const cena = (id: string) => `/compendio/grecia/cenas/${id}.webp`;
type ParaUsar = Pick<Cena, 'nome' | 'observe' | 'gestos' | 'atalho'>;
const no = (x: number, y: number) => ({ insetInlineStart: `${x}%`, insetBlockStart: `${y}%` }) as CSSProperties;
const minuscula = (texto: string) => texto[0].toLowerCase() + texto.slice(1);

export default function PaginaDaGrecia({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<ParaUsar | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), lugares = useRef<HTMLElement>(null);
  const { trilho, atual, rolou, irPara } = useTrilhoDeCenas(IDS, aberta, id => setParams({ grecia: id }, { replace: true, state: MESMO_LUGAR }));
  const mostrar = (id: LugarId) => { irPara(IDS.indexOf(id)); lugares.current?.scrollIntoView({ block: 'start' }); };
  // Quem chega de fora com um lugar pedido cai nele; sem lugar, começa no desenho.
  useEffect(() => { if (state?.mesmoLugar) return; if (IDS.some(id => id === aberta)) lugares.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação da Grécia e de Roma"><VoltaDaPagina pagina="grecia" /></nav>
    <header className="ds-topo-guia"><h1>Grécia e Roma</h1><p>{TEXTOS_DA_GRECIA.abertura}</p></header>

    <section aria-labelledby="grecia-mapa">
      <h2 id="grecia-mapa" className="ds-titulo-ornado">Os lugares</h2>
      <nav className="casa-bruxa egito-noite" aria-label="Escolher o lugar">
        <img src={cena('mapa')} alt="" width={960} height={1120} decoding="async" />
        {LUGARES.map((lugar, i) => <button key={lugar.id} type="button" aria-current={i === atual || undefined} aria-label={lugar.nome} style={no(lugar.x, lugar.y)} onClick={() => mostrar(lugar.id)}><i aria-hidden="true">{i + 1}</i><span aria-hidden="true">{lugar.rotulo}</span></button>)}
      </nav>
      <p className="liceu-nota altar-quieto">{TEXTOS_DA_GRECIA.mapa}</p>
    </section>

    <section ref={lugares} className="cenas" aria-labelledby="grecia-lugares">
      <h2 id="grecia-lugares" className="ds-titulo-ornado">De casa ao Olimpo</h2>
      <div ref={trilho} className="cenas-trilho" onScroll={rolou}>{LUGARES.map((lugar, i) => <article key={lugar.id} inert={i !== atual} data-atual={i === atual || undefined}>
        <img className="bruxaria-cena" src={cena(lugar.id)} alt="" width={960} height={720} loading="lazy" decoding="async" />
        <header><small>{i + 1} de {IDS.length}</small><h3>{lugar.nome}</h3><p>{lugar.tema}</p></header>
        <dl>
          <div><dt>O que é</dt><dd>{lugar.oQueE}</dd></div>
          <div><dt>Na vida real</dt><dd>{lugar.naVida}</dd></div>
          <div><dt>Observe em você</dt><dd>{lugar.observe}</dd></div>
          {lugar.cuidado && <div><dt>Cuidado</dt><dd>{lugar.cuidado}</dd></div>}
        </dl>
        <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setUsar(lugar)}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>
        <nav className="compendio-ligacoes" aria-label={`Mais sobre ${lugar.nome}`}><Link className="ds-elo" to={lugar.atalho.para}>{lugar.atalho.rotulo}</Link></nav>
      </article>)}</div>
      <nav className="bruxaria-indice taoismo-indice" aria-label="Passar de lugar">{LUGARES.map((lugar, i) => <button key={lugar.id} type="button" aria-current={i === atual || undefined} aria-label={lugar.nome} onClick={() => mostrar(lugar.id)}><img src={cena(lugar.id)} alt="" width={960} height={720} loading="lazy" decoding="async" /></button>)}</nav>
      <p className="liceu-nota altar-quieto">{TEXTOS_DA_GRECIA.mapaDeOnde}</p>
    </section>

    <Olimpo />
    <Maximas aoUsar={setUsar} />
    <Fio aoUsar={setUsar} />
    <Hoje />
    <Raizes />
    <Rios />

    <section className="ds-moldura" aria-labelledby="grecia-valores">
      <h2 id="grecia-valores" className="ds-titulo-ornado">Os valores</h2>
      <dl>{VALORES.map(item => <div key={item.nome}><dt><span lang={item.lingua}>{item.nome}</span>: {minuscula(item.diz)}</dt><dd>{item.texto}</dd></div>)}</dl>
    </section>

    <section className="ds-moldura" aria-labelledby="grecia-contas">
      <h2 id="grecia-contas" className="ds-titulo-ornado">Em números</h2>
      <dl className="taoismo-contas">{CONTAS_DA_GRECIA.map(item => <div key={item.nome}><dt><b>{item.numero}</b>{item.nome}</dt><dd>{item.texto}{item.atalho && <><br /><Link className="ds-elo" to={item.atalho.para}>{item.atalho.rotulo}</Link></>}</dd></div>)}</dl>
      <h3 className="wicca-sub">Ficou na nossa língua</h3>
      <dl className="grecia-palavras">{PALAVRAS.map(item => <div key={item.palavra}><dt>{item.palavra}</dt><dd>{item.texto}</dd></div>)}</dl>
    </section>

    <section className="ds-moldura" aria-labelledby="grecia-praticas">
      <h2 id="grecia-praticas" className="ds-titulo-ornado">Para praticar</h2>
      <p>{PRATICAS_DA_GRECIA.abertura}</p>
      <dl>{PRATICAS_DA_GRECIA.itens.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}{item.atalho && <><br /><Link className="ds-elo" to={item.atalho.para}>{item.atalho.rotulo}</Link></>}</dd></div>)}</dl>
      <div className="liceu-acoes liceu-acoes-centro">{PRATICAS_DA_GRECIA.modelos.map(modelo => <Link key={modelo.id} className="ds-botao" data-tipo="secundario" to={`/altar?aba=rituais&modelo=${modelo.id}`}>{modelo.nome}</Link>)}</div>
    </section>

    <section className="ds-moldura" aria-labelledby="grecia-historia">
      <h2 id="grecia-historia" className="ds-titulo-ornado">A história, sem mito</h2>
      <dl>{TEXTOS_DA_GRECIA.historia.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
      <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_DA_GRECIA.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DA_GRECIA.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
      <p className="liceu-nota">{TEXTOS_DA_GRECIA.deOnde}</p>
      <nav className="compendio-ligacoes" aria-label="No Altar"><Link className="ds-elo" to="/altar?compendio=greco-romana">A magia greco-romana</Link><Link className="ds-elo" to="/altar?compendio=helenismo">A ficha do Helenismo</Link><Link className="ds-elo" to="/altar?compendio=paganismo-romano">A do Paganismo romano</Link><Link className="ds-elo" to="/altar?compendio=guarda">Quem caminha comigo</Link></nav>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

/** Os doze pelos seus sinais. O lado troca o nome e o que muda quando o deus atravessa o mar. */
function Olimpo() {
  const [id, setId] = useState(OLIMPICOS[0].id), [emRoma, setEmRoma] = useState(false), deus = OLIMPICOS.find(item => item.id === id)!, nome = (item: typeof deus) => emRoma ? item.romano : item.grego;
  return <section className="cenas wicca-faces" aria-labelledby="grecia-olimpo">
    <h2 id="grecia-olimpo" className="ds-titulo-ornado">Os doze do Olimpo</h2>
    <p className="cenas-abertura">{TEXTOS_DA_GRECIA.olimpicos}</p>
    <div className="taoismo-passos grecia-lado" role="group" aria-label="Escolher o lado"><button type="button" aria-pressed={!emRoma} onClick={() => setEmRoma(false)}>Grécia</button><button type="button" aria-pressed={emRoma} onClick={() => setEmRoma(true)}>Roma</button></div>
    <div className="wicca-cinco taoismo-oito" role="group" aria-label="Escolher o deus">{OLIMPICOS.map(item => <button key={item.id} type="button" aria-pressed={item.id === id} aria-label={nome(item)} onClick={() => setId(item.id)}><img src={cena(`deus-${item.id}`)} alt="" width={600} height={600} loading="lazy" decoding="async" /><span aria-hidden="true">{nome(item)}</span></button>)}</div>
    <article aria-live="polite">
      <img className="bruxaria-cena" src={cena(`deus-${deus.id}`)} alt="" width={600} height={600} loading="lazy" decoding="async" />
      <header><h3>{nome(deus)}</h3><p>{deus.objeto}</p></header>
      <dl>
        <div><dt>Cuida de</dt><dd>{deus.quem}</dd></div>
        <div><dt>{emRoma ? 'Em Roma' : 'A história'}</dt><dd>{emRoma ? deus.emRoma : deus.historia}</dd></div>
        <div><dt>{emRoma ? 'Na Grécia' : 'Em Roma'}</dt><dd>{emRoma ? deus.grego : deus.romano}</dd></div>
        <div><dt>Na vida real</dt><dd>{deus.naVida}</dd></div>
      </dl>
    </article>
    <p className="liceu-nota altar-quieto">{TEXTOS_DA_GRECIA.olimpicosDeOnde}</p>
  </section>;
}

/** Começa na máxima do dia. "Outra" passa para a seguinte. */
function Maximas({ aoUsar }: { aoUsar: (cena: ParaUsar) => void }) {
  const [hoje] = useState(() => maximaDoDia(new Date())), [i, setI] = useState(hoje), maxima = MAXIMAS[i];
  return <section className="ds-moldura" aria-labelledby="grecia-maximas">
    <h2 id="grecia-maximas" className="ds-titulo-ornado">As máximas de Delfos</h2>
    <p>{TEXTOS_DA_GRECIA.maximas}</p>
    <div className="grecia-pedra" role="status"><small>{i === hoje ? 'A de hoje' : `A ${maxima.n}ª das 147`}</small><b lang="grc">{maxima.grego}</b><strong>{maxima.texto}</strong></div>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setI(antes => (antes + 1) % MAXIMAS.length)}>Outra</button><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoUsar({ nome: maxima.texto, observe: 'Onde isso cabe no seu dia?', gestos: [maxima.gesto], atalho: { rotulo: 'Meu diário', para: '/diario' } })}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>
    <h3 className="wicca-sub">As três da porta</h3>
    <dl>{DA_PORTA.map(item => <div key={item.texto}><dt>{item.texto}</dt><dd><span lang="grc" className="grecia-grego">{item.grego}</span>{item.explica}</dd></div>)}</dl>
    <p className="liceu-nota">{TEXTOS_DA_GRECIA.maximasDeOnde}</p>
  </section>;
}

const MAO: Readonly<Record<FioId, ReactNode>> = {
  cloto: <><path className="grecia-madeira" d="M-79 -90H-71V56H-79Z" /><path className="grecia-la" d="M-75 -82C-50 -66-46 -32-75 -12C-104 -32-100 -66-75 -82Z" /><path className="grecia-fita" d="M-93 -56Q-75 -44-57 -56M-95 -42Q-75 -28-55 -42" /></>,
  laquesis: <><path className="grecia-madeira" d="M-34 -10H34V6H-34Z" /><path className="egito-corda" d="M-24 -10V-3M-12 -10V0M0 -10V-3M12 -10V0M24 -10V-3" /></>,
  atropos: <><path className="grecia-ferro" d="M44 -26L86 -7L103 7L99 13L78 3Z" /><path className="grecia-ferro" d="M44 22L78 -7L99 -17L103 -11L86 3Z" /><circle className="grecia-anel" cx="109" cy="16" r="9" /><circle className="grecia-anel" cx="109" cy="-20" r="9" /><circle className="grecia-fita" cx="84" cy="-2" r="2" /></>,
};
/** Um fio só, com as três mãos. A que está escolhida acende. */
function Fio({ aoUsar }: { aoUsar: (cena: ParaUsar) => void }) {
  const [id, setId] = useState<FioId>('cloto'), moira = MOIRAS.find(item => item.id === id)!;
  return <section className="ds-moldura" aria-labelledby="grecia-fio">
    <h2 id="grecia-fio" className="ds-titulo-ornado">O fio das Moiras</h2>
    <p>{TEXTOS_DA_GRECIA.fio}</p>
    <svg className="grecia-fio" viewBox="-130 -96 260 160" aria-hidden="true"><path className="grecia-linha" d="M-56 -34C-34 -40-24 24 0 -4S40 -20 60 -2" /><path className="grecia-linha" data-solta d="M66 4C64 18 82 26 74 40S84 52 96 50" />{MOIRAS.map(item => <g key={item.id} data-atual={item.id === id || undefined}>{MAO[item.id]}</g>)}</svg>
    <div className="taoismo-passos" role="group" aria-label="Escolher a mão">{MOIRAS.map(item => <button key={item.id} type="button" aria-pressed={item.id === id} onClick={() => setId(item.id)}>{item.verbo}</button>)}</div>
    <div className="wicca-lado teosofia-lado" role="status"><strong>{moira.nome}</strong><p>{moira.texto}</p><p>{moira.naVida}</p><small>{moira.cuidado ?? moira.observe}</small></div>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoUsar(moira)}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>
  </section>;
}

const quando = (faltam: number) => !faltam ? 'Hoje' : faltam === 1 ? 'Amanhã' : `Daqui a ${faltam} dias`;
/** O dia à romana, o mês em semanas de oito e a festa mais perto. */
function Hoje() {
  const [data] = useState(() => new Date()), romana = dataRomana(data), { festa, faltam } = proximaFesta(data), mes = data.getMonth(), { nonas, idos } = marcosDoMes(mes), dias = new Date(data.getFullYear(), mes + 1, 0).getDate(), nome = (dia: number) => dia === 1 ? 'K' : dia === nonas ? 'N' : dia === idos ? 'I' : null;
  return <section className="ds-moldura" aria-labelledby="grecia-hoje">
    <h2 id="grecia-hoje" className="ds-titulo-ornado">O dia à romana</h2>
    <div className="grecia-pedra"><small>{data.getDate()} de {MESES[mes]}</small><b lang="la">{romana.latim}</b><strong>{romana.portugues[0].toUpperCase() + romana.portugues.slice(1)}</strong></div>
    <p>{TEXTOS_DA_GRECIA.hoje}</p>
    <div className="grecia-mes" aria-hidden="true">{Array.from({ length: dias }, (_, i) => i + 1).map(dia => <span key={dia} data-marco={nome(dia) ? '' : undefined} data-hoje={dia === data.getDate() ? '' : undefined}>{nome(dia) ?? dia}</span>)}</div>
    <p className="liceu-nota altar-quieto">K, N e I são as calendas, as nonas e os idos. Cada fileira é uma semana de oito dias.</p>
    <div className="wicca-lado teosofia-lado"><strong>{quando(faltam)}: {festa.nome}</strong><p>{festa.texto}</p><small>Na vida real: {minuscula(festa.naVida)}</small></div>
    <details className="altar-grupo"><summary>As festas do ano <small>{FESTAS.length}</small></summary><dl>{FESTAS.map(item => <div key={item.id}><dt>{item.nome}</dt><dd><span className="grecia-grego">{item.dia}{item.ate ? ` a ${item.ate}` : ''} de {MESES[item.mes]}</span>{item.texto}</dd></div>)}</dl></details>
    <p className="liceu-nota">{TEXTOS_DA_GRECIA.hojeDeOnde}</p>
  </section>;
}

/** As quatro se juntam quando o Amor puxa e se afastam quando puxa a Discórdia. */
function Raizes() {
  const [id, setId] = useState(FORCAS[0].id), forca = FORCAS.find(item => item.id === id)!;
  return <section className="ds-moldura" aria-labelledby="grecia-raizes">
    <h2 id="grecia-raizes" className="ds-titulo-ornado">As quatro raízes</h2>
    <p>{TEXTOS_DA_GRECIA.raizes}</p>
    <svg className="grecia-raizes" viewBox="-124 -124 248 248" aria-hidden="true"><circle className="grecia-esfera" data-inteira={id === 'amor' || undefined} r="82" />{RAIZES.map(raiz => { const [x, y] = id === 'amor' ? raiz.junto : raiz.longe; return <g key={raiz.id} data-raiz={raiz.id} style={{ translate: `${x}px ${y}px` }}><circle r="38" /><text y="5">{raiz.nome}</text></g>; })}</svg>
    <div className="taoismo-passos" role="group" aria-label="Escolher a força">{FORCAS.map(item => <button key={item.id} type="button" aria-pressed={item.id === id} onClick={() => setId(item.id)}>{item.nome}</button>)}</div>
    <div className="wicca-lado teosofia-lado" role="status"><strong>{forca.nome} <span lang="grc-Latn">({forca.grego})</span></strong><p>{forca.texto}</p><small>Na vida real: {minuscula(forca.naVida)}</small></div>
    <dl>{RAIZES.map(raiz => <div key={raiz.id}><dt>{raiz.nome}</dt><dd>{raiz.texto}</dd></div>)}</dl>
    <p className="liceu-nota">{TEXTOS_DA_GRECIA.raizesDeOnde}</p>
  </section>;
}

/** Cinco águas, uma debaixo da outra. */
function Rios() {
  const [id, setId] = useState(RIOS[0].id), rio = RIOS.find(item => item.id === id)!;
  return <section className="ds-moldura" aria-labelledby="grecia-rios">
    <h2 id="grecia-rios" className="ds-titulo-ornado">Os cinco rios</h2>
    <p>{TEXTOS_DA_GRECIA.rios}</p>
    <svg className="grecia-rios" viewBox="0 0 300 130" aria-hidden="true">{RIOS.map((item, i) => <path key={item.id} data-rio={item.id} data-atual={item.id === id || undefined} d={`M0 ${17 + i * 24}${`q12.5 ${i % 2 ? 11 : -11} 25 0t25 0`.repeat(6)}`} />)}</svg>
    <div className="taoismo-passos" role="group" aria-label="Escolher o rio">{RIOS.map(item => <button key={item.id} type="button" aria-pressed={item.id === id} onClick={() => setId(item.id)}>{item.nome}</button>)}</div>
    <div className="wicca-lado teosofia-lado" role="status"><strong>{rio.diz}</strong><p>{rio.texto}</p><small>Na vida real: {minuscula(rio.naVida)}</small></div>
  </section>;
}
