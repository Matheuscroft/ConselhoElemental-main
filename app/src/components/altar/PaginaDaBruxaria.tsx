/** A Bruxaria (ADR-031, seção 17): a casa da bruxa é o desenho e o índice, cada parte dela é um jeito, e cada jeito é uma cena que passa de lado. Mora em `/altar?bruxaria=…`. Ler não dá pontos. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ExternalLink, Sparkles } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { useTrilhoDeCenas } from '@/components/ui/useTrilhoDeCenas';
import { feiticoPorId } from '@/lib/altar/feiticos';
import { JEITOS, PERGUNTAS, TEXTOS_DA_BRUXARIA, VERBOS, jeitoPorId, qualCombina, type JeitoDeBruxaria, type JeitoId } from '@/lib/altar/guias/bruxaria';
import { modeloPorId } from '@/lib/altar/modelos';
import { UsarNaVida } from './UsarNaVida';

const IDS = JEITOS.map(jeito => jeito.id);
const cena = (id: string) => `/compendio/bruxaria/cenas/${id}.webp`;
/** "Bruxaria do mar" vira "Mar": na casa, só o que muda. */
const curto = (jeito: JeitoDeBruxaria) => { const nome = jeito.nome.replace(/^Bruxaria (d[aeo] )?/, ''); return nome[0].toUpperCase() + nome.slice(1); };

export default function PaginaDaBruxaria({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<JeitoDeBruxaria | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), jeitos = useRef<HTMLElement>(null);
  const { trilho, atual, rolou, irPara } = useTrilhoDeCenas(IDS, aberta, id => setParams({ bruxaria: id }, { replace: true, state: MESMO_LUGAR }));
  const mostrar = (id: JeitoId) => { irPara(IDS.indexOf(id)); jeitos.current?.scrollIntoView({ block: 'start' }); };
  // Quem chega de fora por uma ficha cai no jeito dela; sem jeito pedido, começa na casa.
  useEffect(() => { if (state?.mesmoLugar) return; if (jeitoPorId(aberta)) jeitos.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação da Bruxaria"><Link className="ds-elo" to="/altar"><ArrowLeft size={16} aria-hidden="true" />Altar</Link></nav>
    <header className="ds-topo-guia"><h1>Bruxaria</h1><p>{TEXTOS_DA_BRUXARIA.abertura}</p></header>

    <section aria-labelledby="bruxaria-casa">
      <h2 id="bruxaria-casa" className="ds-titulo-ornado">A casa da bruxa</h2>
      <nav className="casa-bruxa" aria-label="Escolher o jeito de bruxaria">
        <img src={cena('casa')} alt="" width={960} height={1120} decoding="async" />
        {JEITOS.map((jeito, i) => <button key={jeito.id} type="button" aria-current={i === atual || undefined} aria-label={`${jeito.lugar}: ${jeito.nome}`} style={{ insetInlineStart: `${jeito.x}%`, insetBlockStart: `${jeito.y}%` } as CSSProperties} onClick={() => mostrar(jeito.id)}><i aria-hidden="true" /><span aria-hidden="true">{curto(jeito)}</span></button>)}
      </nav>
      <p className="liceu-nota altar-quieto">{TEXTOS_DA_BRUXARIA.casa}</p>
    </section>

    <section ref={jeitos} className="cenas" aria-labelledby="bruxaria-jeitos">
      <h2 id="bruxaria-jeitos" className="ds-titulo-ornado">Os sete jeitos</h2>
      <div ref={trilho} className="cenas-trilho" onScroll={rolou}>{JEITOS.map((jeito, i) => <article key={jeito.id} inert={i !== atual} data-atual={i === atual || undefined}>
        <img className="bruxaria-cena" src={cena(jeito.id)} alt="" width={960} height={720} loading="lazy" decoding="async" />
        <header><small>{jeito.lugar}, {i + 1} de {JEITOS.length}</small><h3>{jeito.nome}</h3><p>{jeito.tema}</p></header>
        <dl>
          <div><dt>O que é</dt><dd>{jeito.oQueE}</dd></div>
          <div><dt>Para quem</dt><dd>{jeito.paraQuem}</dd></div>
          <div><dt>Um dia assim</dt><dd>{jeito.umDia}</dd></div>
          <div><dt>O que se usa</dt><dd><ul className="bruxaria-usa">{jeito.usa.map(coisa => <li key={coisa.nome}><img src={`${coisa.desenho}.webp`} alt="" width={96} height={96} loading="lazy" decoding="async" /><strong>{coisa.nome}</strong><small>{coisa.texto}</small></li>)}</ul></dd></div>
          <div><dt>Como praticar</dt><dd><ul className="roda-fazer">{jeito.fazer.map(item => <li key={item}>{item}</li>)}</ul></dd></div>
          <div><dt>Observe em você</dt><dd>{jeito.observe}</dd></div>
          <div><dt>De onde vem</dt><dd>{jeito.deOnde}</dd></div>
          {jeito.cuidado && <div><dt>Cuidado</dt><dd>{jeito.cuidado}</dd></div>}
        </dl>
        <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => setUsar(jeito)}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>
        <div className="bruxaria-fazer"><h4>Para fazer no Altar</h4><ul className="liceu-lista liceu-fios">
          {jeito.feiticos.map(feiticoPorId).map(feitico => feitico && <li key={feitico.id}><Link className="altar-pratica" to={`/altar?livro=${feitico.id}`}><strong>{feitico.nome}</strong><small>Feitiço. {feitico.resumo}</small></Link></li>)}
          <li><Link className="altar-pratica" to={`/altar?aba=rituais&modelo=${jeito.modelo}`}><strong>{modeloPorId(jeito.modelo)?.nome}</strong><small>Ritual. {modeloPorId(jeito.modelo)?.resumo}</small></Link></li>
        </ul></div>
        <nav className="compendio-ligacoes" aria-label={`Mais sobre ${jeito.nome}`}><Link className="ds-elo" to={`/altar?compendio=${jeito.id}`}>Ler a ficha</Link>{jeito.atalho && <Link className="ds-elo" to={jeito.atalho.para}>{jeito.atalho.rotulo}</Link>}</nav>
      </article>)}</div>
      <nav className="bruxaria-indice" aria-label="Passar de jeito">{JEITOS.map((jeito, i) => <button key={jeito.id} type="button" aria-current={i === atual || undefined} aria-label={jeito.nome} onClick={() => mostrar(jeito.id)}><img src={cena(jeito.id)} alt="" width={960} height={720} loading="lazy" decoding="async" /></button>)}</nav>
    </section>

    <QualCombina aoAbrir={mostrar} />

    <section className="ds-moldura" aria-labelledby="bruxaria-verbos">
      <h2 id="bruxaria-verbos" className="ds-titulo-ornado">Os quatro verbos</h2>
      <p>{VERBOS.abertura}</p>
      <dl>{VERBOS.itens.map(verbo => <div key={verbo.nome}><dt>{verbo.nome}</dt><dd>{verbo.texto}</dd></div>)}</dl>
      <div className="liceu-acoes liceu-acoes-centro"><Link className="ds-botao" data-tipo="secundario" to={`/altar?aba=rituais&modelo=${VERBOS.modelo}`}>Fazer como ritual</Link></div>
      <p className="liceu-nota">{VERBOS.deOnde}</p>
    </section>

    <section className="ds-moldura" aria-labelledby="bruxaria-historia">
      <h2 id="bruxaria-historia" className="ds-titulo-ornado">A história, sem mito</h2>
      <dl>{TEXTOS_DA_BRUXARIA.historia.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
      <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_DA_BRUXARIA.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DA_BRUXARIA.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
      <p className="liceu-nota">{TEXTOS_DA_BRUXARIA.deOnde}</p>
      <nav className="compendio-ligacoes" aria-label="No Compêndio"><Link className="ds-elo" to="/altar?compendio=wicca">Wicca</Link><Link className="ds-elo" to="/altar?compendio=bruxaria-tradicional">Bruxaria tradicional</Link><Link className="ds-elo" to="/altar?compendio=feiticaria">Feitiçaria</Link></nav>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

/** Nada é guardado: fechou a página, acabou. */
function QualCombina({ aoAbrir }: { aoAbrir: (id: JeitoId) => void }) {
  const [respostas, setRespostas] = useState<readonly (number | undefined)[]>([]), pronto = PERGUNTAS.every((_, i) => respostas[i] !== undefined);
  const responder = (i: number, escolha: number) => setRespostas(antes => PERGUNTAS.map((_, n) => n === i ? escolha : antes[n]));
  return <section className="ds-moldura" aria-labelledby="bruxaria-combina">
    <h2 id="bruxaria-combina" className="ds-titulo-ornado">Qual combina comigo?</h2>
    <p>{TEXTOS_DA_BRUXARIA.combina}</p>
    <div className="bruxaria-perguntas">{PERGUNTAS.map(({ pergunta, respostas: opcoes }, i) => <div key={pergunta} role="group" aria-labelledby={`bruxaria-p${i}`}>
      <h3 id={`bruxaria-p${i}`}>{pergunta}</h3>
      <div className="ds-fichas">{opcoes.map((opcao, n) => <button key={opcao.texto} type="button" aria-pressed={respostas[i] === n} onClick={() => responder(i, n)}>{opcao.texto}</button>)}</div>
    </div>)}</div>
    <div role="status">{pronto && <><p className="altar-frase">Comece por aqui, e troque quando quiser.</p><ul className="bruxaria-achados">{qualCombina(respostas).map(id => { const jeito = jeitoPorId(id)!; return <li key={id}><button type="button" onClick={() => aoAbrir(id)}><img src={cena(id)} alt="" width={960} height={720} loading="lazy" decoding="async" /><strong>{jeito.nome}</strong><small>{jeito.tema}</small></button></li>; })}</ul></>}</div>
  </section>;
}
