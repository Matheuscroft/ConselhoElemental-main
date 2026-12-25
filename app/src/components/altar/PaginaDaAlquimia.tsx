/** A Alquimia (ADR-031, seção 20): o laboratório é o desenho e o índice, e cada parte dele abre uma sala, uma por vez. Mora em `/altar?alquimia=…`, com o nome de uma sala ou de uma cena. Ler não dá pontos. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ExternalLink, Sparkles } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { useTrilhoDeCenas } from '@/components/ui/useTrilhoDeCenas';
import { ELEMENTOS_DA_ALQUIMIA, PERGUNTAS_DA_FASE, SALAS, SITUACOES_DA_ALQUIMIA, TEXTOS_DA_ALQUIMIA, TROCA_DOS_ELEMENTOS, VASOS, emQueFase, metalDoDia, salaDe, type CenaDaAlquimia, type Sala, type SalaId } from '@/lib/altar/guias/alquimia';
import { UsarNaVida } from './UsarNaVida';

const cena = (id: string) => `/compendio/alquimia/cenas/${id}.webp`;
const OPUS = '/altar?aba=diario';
/** A cor de cada elemento no desenho; o quinto não tem pilar no app. */
const COR: Readonly<Record<string, string>> = { fogo: 'var(--element-fogo)', ar: 'var(--element-ar)', agua: 'var(--element-agua)', terra: 'var(--element-terra)' };

export default function PaginaDaAlquimia({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<CenaDaAlquimia | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), lugar = useRef<HTMLDivElement>(null);
  const sala = salaDe(aberta) ?? SALAS[0], abrir = (id: string) => setParams({ alquimia: id }, { replace: true, state: MESMO_LUGAR });
  const entrar = (id: SalaId) => { if (id !== sala.id) abrir(id); lugar.current?.scrollIntoView({ block: 'start' }); };
  // Quem chega de fora com uma sala ou uma cena pedida cai nela; sem pedido, começa no laboratório.
  useEffect(() => { if (state?.mesmoLugar) return; if (salaDe(aberta)) lugar.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação da Alquimia"><Link className="ds-elo" to="/altar"><ArrowLeft size={16} aria-hidden="true" />Altar</Link></nav>
    <header className="ds-topo-guia"><h1>Alquimia</h1><p>{TEXTOS_DA_ALQUIMIA.abertura}</p></header>

    <section aria-labelledby="alquimia-laboratorio">
      <h2 id="alquimia-laboratorio" className="ds-titulo-ornado">O laboratório</h2>
      <nav className="casa-bruxa" aria-label="Escolher a parte do laboratório">
        <img src={cena('laboratorio')} alt="" width={960} height={1120} decoding="async" />
        {SALAS.map(item => <button key={item.id} type="button" aria-current={item.id === sala.id || undefined} aria-label={`${item.lugar}: ${item.nome}`} style={{ insetInlineStart: `${item.x}%`, insetBlockStart: `${item.y}%` } as CSSProperties} onClick={() => entrar(item.id)}><i aria-hidden="true" /><span aria-hidden="true">{item.curto}</span></button>)}
      </nav>
      <p className="liceu-nota altar-quieto">{TEXTOS_DA_ALQUIMIA.laboratorio}</p>
    </section>

    <div ref={lugar} className="alquimia-sala">
      {sala.id === 'historia' ? <Historia /> : sala.id === 'elementos' ? <Elementos sala={sala} /> : <Cenas key={sala.id} sala={sala} aberta={aberta} aoAbrir={abrir} aoUsar={setUsar} />}
    </div>

    <section className="ds-moldura" aria-labelledby="alquimia-cuidado">
      <h2 id="alquimia-cuidado" className="ds-titulo-ornado">Só como símbolo</h2>
      <p>{TEXTOS_DA_ALQUIMIA.aviso}</p>
      <div className="liceu-acoes liceu-acoes-centro"><Link className="ds-botao" data-tipo="secundario" to={`/altar?aba=rituais&modelo=${TEXTOS_DA_ALQUIMIA.modelo}`}>Dissolver e juntar, como ritual</Link></div>
      <nav className="compendio-ligacoes" aria-label="No Altar"><Link className="ds-elo" to={OPUS}>Magnum Opus</Link><Link className="ds-elo" to="/altar?compendio=hermetismo">Hermetismo</Link><Link className="ds-elo" to="/altar?compendio=alquimia-ocidental">A ficha da alquimia</Link></nav>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

/** Uma sala de cenas que passam de lado. Sem cena pedida, a dos metais começa no metal do dia. */
function Cenas({ sala, aberta, aoAbrir, aoUsar }: { sala: Sala; aberta: string; aoAbrir: (id: string) => void; aoUsar: (cena: CenaDaAlquimia) => void }) {
  const ids = sala.cenas.map(item => item.id), [doDia] = useState(() => metalDoDia(new Date())), topo = useRef<HTMLElement>(null);
  const { trilho, atual, rolou, irPara } = useTrilhoDeCenas(ids, sala.id === 'metais' && !ids.includes(aberta) ? doDia.id : aberta, aoAbrir);
  const mostrar = (id: string) => { irPara(ids.indexOf(id)); topo.current?.scrollIntoView({ block: 'start' }); };
  return <>
    <section className="ds-moldura" aria-labelledby="alquimia-sala">
      <h2 id="alquimia-sala" className="ds-titulo-ornado">{sala.nome}</h2>
      <p>{sala.abertura}</p>
      {sala.id === 'operacoes' && <div className="ds-campo"><span>{TEXTOS_DA_ALQUIMIA.precisa}</span><div className="cenas-gestos" role="group" aria-label={TEXTOS_DA_ALQUIMIA.precisa}>{SITUACOES_DA_ALQUIMIA.map(item => <button key={item.cena} type="button" onClick={() => mostrar(item.cena)}>{item.frase}</button>)}</div></div>}
      {sala.id === 'metais' && <p className="altar-frase">Hoje é dia de {doDia.nome.toLowerCase()}.</p>}
    </section>
    <section ref={topo} className="cenas" aria-label={sala.nome}>
      <div ref={trilho} className="cenas-trilho" onScroll={rolou}>{sala.cenas.map((item, i) => <article key={item.id} inert={i !== atual} data-atual={i === atual || undefined}>
        <img className="bruxaria-cena" src={cena(item.id)} alt="" width={960} height={720} loading="lazy" decoding="async" />
        <header><small>{i + 1} de {ids.length}{sala.id === 'metais' && item.id === doDia.id ? ', o de hoje' : ''}</small><h3>{item.nome}</h3><p>{item.tema}</p></header>
        <dl>
          {item.linhas.map(([nome, texto]) => <div key={nome}><dt>{nome}</dt><dd>{texto}</dd></div>)}
          <div><dt>Observe em você</dt><dd>{item.observe}</dd></div>
          {item.cuidado && <div><dt>Cuidado</dt><dd>{item.cuidado}</dd></div>}
        </dl>
        <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => aoUsar(item)}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>
        {item.atalho && <nav className="compendio-ligacoes" aria-label={`Mais sobre ${item.nome}`}><Link className="ds-elo" to={item.atalho.para}>{item.atalho.rotulo}</Link></nav>}
      </article>)}</div>
      <nav className="bruxaria-indice alquimia-indice" style={{ '--n': ids.length } as CSSProperties} aria-label={`Passar de ${sala.uma}`}>{sala.cenas.map((item, i) => <button key={item.id} type="button" aria-current={i === atual || undefined} aria-label={item.nome} onClick={() => mostrar(item.id)}><img src={cena(item.id)} alt="" width={960} height={720} loading="lazy" decoding="async" /></button>)}</nav>
      <p className="liceu-nota">{sala.deOnde}</p>
    </section>
    {sala.id === 'fases' && <EmQueFase aoAbrir={mostrar} />}
    {sala.id === 'operacoes' && <section className="ds-moldura" aria-labelledby="alquimia-vasos">
      <h2 id="alquimia-vasos" className="ds-titulo-ornado">{TEXTOS_DA_ALQUIMIA.vasos}</h2>
      <ul className="bruxaria-usa">{VASOS.map(vaso => <li key={vaso.nome}><img src={`/compendio/alquimia/${vaso.desenho}.webp`} alt="" width={96} height={96} loading="lazy" decoding="async" /><strong>{vaso.nome}</strong><small>{vaso.texto}</small></li>)}</ul>
    </section>}
  </>;
}

/** Nada é guardado: fechou a página, acabou. Quem quiser acompanhar de verdade abre uma Magnum Opus. */
function EmQueFase({ aoAbrir }: { aoAbrir: (id: string) => void }) {
  const [respostas, setRespostas] = useState<readonly (number | undefined)[]>([]), pronto = PERGUNTAS_DA_FASE.every((_, i) => respostas[i] !== undefined), fase = pronto ? salaDe('fases')!.cenas.find(item => item.id === emQueFase(respostas)) : undefined;
  return <section className="ds-moldura" aria-labelledby="alquimia-fase">
    <h2 id="alquimia-fase" className="ds-titulo-ornado">Em que fase estou?</h2>
    <p>{TEXTOS_DA_ALQUIMIA.fase}</p>
    <div className="bruxaria-perguntas">{PERGUNTAS_DA_FASE.map(({ pergunta, respostas: opcoes }, i) => <div key={pergunta} role="group" aria-labelledby={`alquimia-p${i}`}>
      <h3 id={`alquimia-p${i}`}>{pergunta}</h3>
      <div className="ds-fichas">{opcoes.map((opcao, n) => <button key={opcao.texto} type="button" aria-pressed={respostas[i] === n} onClick={() => setRespostas(antes => PERGUNTAS_DA_FASE.map((_, j) => j === i ? n : antes[j]))}>{opcao.texto}</button>)}</div>
    </div>)}</div>
    <div role="status">{fase && <><p className="altar-frase">Parece a fase desta cor. Você pode estar em duas ao mesmo tempo.</p><ul className="bruxaria-achados"><li><button type="button" onClick={() => aoAbrir(fase.id)}><img src={cena(fase.id)} alt="" width={960} height={720} loading="lazy" decoding="async" /><strong>{fase.nome}</strong><small>{fase.tema}</small></button></li></ul><nav className="compendio-ligacoes" aria-label="Acompanhar a mudança"><Link className="ds-elo" to={OPUS}>Acompanhar numa Magnum Opus</Link></nav></>}</div>
  </section>;
}

/** A roda dos quatro, com o quinto no meio. */
function Elementos({ sala }: { sala: Sala }) {
  const [id, setId] = useState<string>('fogo'), aberto = ELEMENTOS_DA_ALQUIMIA.find(item => item.id === id)!;
  return <section className="ds-moldura" aria-labelledby="alquimia-sala">
    <h2 id="alquimia-sala" className="ds-titulo-ornado">{sala.nome}</h2>
    <p>{sala.abertura}</p>
    <div className="wicca-circulo" role="group" aria-label="Escolher o elemento">
      <img src={cena('elementos')} alt="" width={960} height={960} loading="lazy" decoding="async" />
      {ELEMENTOS_DA_ALQUIMIA.map(item => <button key={item.id} type="button" aria-pressed={item.id === id} aria-label={item.nome} style={{ insetInlineStart: `${item.x}%`, insetBlockStart: `${item.y}%`, '--cor': COR[item.id] ?? 'rgb(var(--el-gold))' } as CSSProperties} onClick={() => setId(item.id)}><i aria-hidden="true" /><span aria-hidden="true">{item.curto}</span></button>)}
    </div>
    <div className="wicca-lado alquimia-elemento" role="status"><strong>{aberto.nome}</strong><small>{aberto.natureza}</small><p>{aberto.texto}</p><p>{aberto.app}</p></div>
    <nav className="compendio-ligacoes" aria-label="No app"><Link className="ds-elo" to={aberto.para}>{aberto.id === 'quinta' ? 'Ver os quatro pilares' : `Abrir o pilar ${aberto.nome}`}</Link><Link className="ds-elo" to="/altar?aba=rituais&modelo=quatro-elementos">Ritual dos quatro elementos</Link></nav>
    <p className="liceu-nota">{TROCA_DOS_ELEMENTOS}</p>
  </section>;
}

function Historia() {
  return <section className="ds-moldura" aria-labelledby="alquimia-sala">
    <h2 id="alquimia-sala" className="ds-titulo-ornado">A história, sem mito</h2>
    <dl>{TEXTOS_DA_ALQUIMIA.historia.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
    <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_DA_ALQUIMIA.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DA_ALQUIMIA.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
    <p className="liceu-nota">{TEXTOS_DA_ALQUIMIA.deOnde}</p>
  </section>;
}
