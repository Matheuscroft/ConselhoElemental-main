/** Quem caminha comigo (ADR-031, seções 21 e 54): a roda de vinte luzes, as cenas de cada grupo, dois lado a lado e o que fazer quando algo pesa. Mora em `/altar?compendio=guarda`. Só leitura, sem pontos, e nada se guarda. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowRight, ArrowUp, ExternalLink, Sparkles } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useTrilhoDeCenas } from '@/components/ui/useTrilhoDeCenas';
import { DE_DAIMON_A_DEMONIO, FONTES_DA_GUARDA, GRUPOS_DA_RODA, LUZES, PARES, PERGUNTAS_DO_LADO, QUEM_ACOMPANHA, SE_PESA, TEXTOS_DA_GUARDA, companhia, desenhoDaGuarda, doGrupo, type GrupoDaRoda, type QuemAcompanha } from '@/lib/altar/guarda';
import { LadoALado, Respostas } from './DesenhosDosTerreiros';
import { UsarNaVida } from './UsarNaVida';

const grupoDe = (id: GrupoDaRoda) => GRUPOS_DA_RODA.find(item => item.id === id)!;

/** Vinte luzes em volta de quem está sentado. A que se toca mostra o desenho dela. */
function Roda({ aoConhecer }: { aoConhecer: (id: string) => void }) {
  const [vistas, setVistas] = useState<readonly string[]>([]), [grupo, setGrupo] = useState<GrupoDaRoda | null>(null), [tocada, setTocada] = useState<string | null>(null), item = companhia(tocada);
  const tocar = (id: string) => { setTocada(id); setGrupo(null); setVistas(atuais => atuais.includes(id) ? atuais : [...atuais, id]); };
  const acender = (id: GrupoDaRoda) => { setGrupo(id); setTocada(null); setVistas(atuais => [...new Set([...atuais, ...doGrupo(id).map(outra => outra.id)])]); };
  return <div className="goe-abertura">
    <div className="cenas-gestos goe-fichas comp-grupos" role="group" aria-label="Acender um grupo">{GRUPOS_DA_RODA.map(({ id, nome }) => <button key={id} type="button" aria-pressed={id === grupo} onClick={() => acender(id)}>{nome}</button>)}</div>
    <div className="terr-paisagem comp-roda" role="group" aria-label="Vinte luzes em volta de você" data-acesa={grupo ? '' : undefined}><img src={desenhoDaGuarda('roda')} alt="" width={960} height={1280} decoding="async" />
      {QUEM_ACOMPANHA.map(luz => <button key={luz.id} type="button" aria-label={luz.nome} aria-pressed={luz.id === tocada} data-grupo={luz.grupo} data-junto={luz.grupo === grupo || undefined} style={{ insetInlineStart: `${LUZES[luz.id][0]}%`, insetBlockStart: `${LUZES[luz.id][1]}%` }} onClick={() => tocar(luz.id)}>
        <i aria-hidden="true">{vistas.includes(luz.id) && <img src={desenhoDaGuarda(luz.id)} alt="" width={960} height={720} decoding="async" />}</i></button>)}
    </div>
    <div className="goe-conta terr-lugar" aria-live="polite">{item ? <><h3>{item.nome}</h3><p className="goe-tema">{item.de}</p><p>{item.frase}</p></> : grupo ? <><h3>{grupoDe(grupo).nome}</h3><p>{grupoDe(grupo).texto}</p></> : <p>{TEXTOS_DA_GUARDA.convite}</p>}</div>
    {item && <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => aoConhecer(item.id)}>Conhecer<ArrowRight size={16} aria-hidden="true" /></button></div>}
    {grupo && <nav className="cenas-gestos goe-fichas" aria-label={`Conhecer: ${grupoDe(grupo).nome}`}>{doGrupo(grupo).map(({ id, nome }) => <button key={id} type="button" onClick={() => aoConhecer(id)}>{nome}</button>)}</nav>}
  </div>;
}

/** As cenas de um grupo, que passam de lado. */
function CenasDoGrupo({ grupo, aberta, aoAbrir, aoUsar }: { grupo: GrupoDaRoda; aberta: string; aoAbrir: (id: string) => void; aoUsar: (item: QuemAcompanha) => void }) {
  const cenas = doGrupo(grupo), { trilho, atual, rolou, irPara } = useTrilhoDeCenas(cenas.map(item => item.id), aberta, aoAbrir), topo = useRef<HTMLDivElement>(null);
  const mostrar = (i: number) => { irPara(i); topo.current?.scrollIntoView({ block: 'start' }); };
  return <>
    <h2 id="guarda-quem" className="ds-titulo-ornado">{grupoDe(grupo).nome}</h2>
    <div ref={topo} className="comp-cenas"><div ref={trilho} className="cenas-trilho" onScroll={rolou}>{cenas.map((item, i) => <article key={item.id} inert={i !== atual} data-atual={i === atual || undefined}>
      <img className="bruxaria-cena" src={desenhoDaGuarda(item.id)} alt="" width={960} height={720} loading={i ? 'lazy' : undefined} decoding="async" />
      <header><small>{i + 1} de {cenas.length}</small><h3>{item.nome}</h3><p>{item.de}</p></header>
      <dl>
        <div><dt>Quem é</dt><dd>{item.quem}</dd></div>
        <div><dt>O que se conta</dt><dd>{item.conta}</dd></div>
        <div><dt>Para não confundir</dt><dd>{item.naoE}</dd></div>
        <div><dt>Na vida real</dt><dd>{item.naVida}</dd></div>
        <div><dt>Observe em você</dt><dd>{item.observe}</dd></div>
      </dl>
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoUsar(item)}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>
      <nav className="compendio-ligacoes" aria-label={`Mais sobre ${item.nome}`}><Link className="ds-elo" to={item.atalho.para}>{item.atalho.rotulo}</Link></nav>
    </article>)}</div></div>
    <nav className="bruxaria-indice alquimia-indice" style={{ '--n': Math.max(4, cenas.length) } as CSSProperties} aria-label="Escolher quem acompanha">{cenas.map((item, i) => <button key={item.id} type="button" aria-current={i === atual || undefined} aria-label={item.nome} onClick={() => mostrar(i)}><img src={desenhoDaGuarda(item.id)} alt="" width={960} height={720} loading="lazy" decoding="async" /></button>)}</nav>
  </>;
}

/** Dois quaisquer, com as mesmas perguntas. */
function DoisLadoALado() {
  const [dois, setDois] = useState<readonly [string, string]>(PARES[0].par), [um, outro] = dois.map(id => companhia(id)!);
  const escolher = (i: 0 | 1, rotulo: string) => <label className="ds-campo"><span>{rotulo}</span><select value={dois[i]} onChange={evento => setDois(i ? [dois[0], evento.target.value] : [evento.target.value, dois[1]])}>{GRUPOS_DA_RODA.map(grupo => <optgroup key={grupo.id} label={grupo.nome}>{doGrupo(grupo.id).map(item => <option key={item.id} value={item.id} disabled={item.id === dois[i ? 0 : 1]}>{item.nome}</option>)}</optgroup>)}</select></label>;
  return <>
    <div className="cenas-gestos goe-fichas" role="group" aria-label="Pares que confundem">{PARES.map(({ nome, par }) => <button key={nome} type="button" aria-pressed={par[0] === dois[0] && par[1] === dois[1]} onClick={() => setDois(par)}>{nome}</button>)}</div>
    <div className="comp-dois">{escolher(0, 'Um')}{escolher(1, 'Outro')}</div>
    <LadoALado titulos={[um.nome, outro.nome]} linhas={[['De onde', um.de, outro.de], ...PERGUNTAS_DO_LADO.map((pergunta, i) => [pergunta, um.ficha[i], outro.ficha[i]] as const)]} />
  </>;
}

export function Guarda() {
  const [params, setParams] = useSearchParams(), pedido = companhia(params.get('item')), { key, state } = useLocation(), [usar, setUsar] = useState<QuemAcompanha | null>(null), [pesa, setPesa] = useState(''), cenas = useRef<HTMLElement>(null), roda = useRef<HTMLElement>(null);
  const grupo = pedido?.grupo ?? 'nasce', vez = (state?.vez as string | undefined) ?? 'chegada';
  // Quem vem da busca com um nome pedido, ou da roda, cai na cena dele.
  useEffect(() => { if (!state?.mesmoLugar && pedido) cenas.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return <article className="compendio-ficha guarda">
    <header className="ds-topo-guia"><h1>Quem caminha comigo</h1><p>{TEXTOS_DA_GUARDA.abertura}</p></header>

    <section ref={roda} className="ds-moldura" aria-labelledby="guarda-roda">
      <h2 id="guarda-roda" className="ds-titulo-ornado">A roda</h2>
      <p>{TEXTOS_DA_GUARDA.roda}</p>
      <Roda aoConhecer={id => setParams({ compendio: 'guarda', item: id }, { replace: true, state: { vez: `${id}-${key}` } })} />
    </section>

    <section ref={cenas} className="cenas" aria-labelledby="guarda-quem">
      {/* A chave refaz o trilho só quando a roda escolhe alguém. */}
      <CenasDoGrupo key={`${grupo}-${vez}`} grupo={grupo} aberta={pedido?.id ?? ''} aoAbrir={id => setParams({ compendio: 'guarda', item: id }, { replace: true, state: { mesmoLugar: true, vez: state?.vez } })} aoUsar={setUsar} />
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => roda.current?.scrollIntoView({ block: 'start' })}><ArrowUp size={16} aria-hidden="true" />Voltar à roda</button></div>
      <p className="liceu-nota altar-quieto">{TEXTOS_DA_GUARDA.parentes}</p>
    </section>

    <section className="ds-moldura comp-lado" aria-labelledby="guarda-lado"><h2 id="guarda-lado" className="ds-titulo-ornado">Lado a lado</h2>
      <p>{TEXTOS_DA_GUARDA.lado}</p>
      <DoisLadoALado /></section>

    <section className="ds-moldura" aria-labelledby="guarda-pesa"><h2 id="guarda-pesa" className="ds-titulo-ornado">Se algo pesa</h2>
      <p>{TEXTOS_DA_GUARDA.pesa}</p>
      <Respostas itens={SE_PESA} rotulo="O que está acontecendo" frases aberta={pesa} aoAbrir={setPesa} /></section>

    <section className="ds-moldura" aria-labelledby="guarda-poema"><h2 id="guarda-poema" className="ds-titulo-ornado">O outro olho</h2>
      <p>{TEXTOS_DA_GUARDA.poema}</p>
      <p className="liceu-nota">{TEXTOS_DA_GUARDA.poemaDeOnde}</p></section>

    <section className="ds-moldura" aria-labelledby="guarda-palavra"><h2 id="guarda-palavra" className="ds-titulo-ornado">Daimon e demônio</h2>
      <ol className="guarda-tempo">{DE_DAIMON_A_DEMONIO.map(item => <li key={item.quando}><strong>{item.quando}</strong><p>{item.texto}</p></li>)}</ol></section>

    <section className="ds-moldura" aria-label="Cuidado e fontes">
      <p className="altar-nota altar-aviso">{TEXTOS_DA_GUARDA.aviso}</p>
      <details className="altar-grupo"><summary>Fontes <small>{FONTES_DA_GUARDA.length}</small></summary><p className="compendio-fontes">{FONTES_DA_GUARDA.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer noopener">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /><span className="sr-only"> (abre em outra aba)</span></a>)}</p></details>
      <p className="liceu-nota">{TEXTOS_DA_GUARDA.deOnde}</p>
      <nav className="compendio-ligacoes" aria-label="No app"><Link className="ds-elo" to="/altar?compendio=anjos">Anjos</Link><Link className="ds-elo" to="/altar?umbanda=">Umbanda</Link><Link className="ds-elo" to="/altar?compendio=espiritos">Os 72 da Goécia</Link><Link className="ds-elo" to="/altar?aba=caminhos">Presenças, em Caminhos</Link></nav>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </article>;
}

export default Guarda;
