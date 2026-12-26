/** Daimon, gênio e anjo da guarda (ADR-031, seção 21): oito cenas que passam de lado, os três lado a lado e a história da palavra. Mora em `/altar?compendio=guarda`. Só leitura, sem pontos. */
import { useEffect, useRef, useState } from 'react';
import { ExternalLink, Sparkles } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { useTrilhoDeCenas } from '@/components/ui/useTrilhoDeCenas';
import { COLUNAS, DE_DAIMON_A_DEMONIO, FONTES_DA_GUARDA, LADO_A_LADO, QUEM_ACOMPANHA, TEXTOS_DA_GUARDA, desenhoDaGuarda, type QuemAcompanha } from '@/lib/altar/guarda';
import { UsarNaVida } from './UsarNaVida';

const IDS = QUEM_ACOMPANHA.map(item => item.id);

export function Guarda() {
  const [params, setParams] = useSearchParams(), pedido = params.get('item') ?? '', { key, state } = useLocation(), [usar, setUsar] = useState<QuemAcompanha | null>(null), cenas = useRef<HTMLElement>(null);
  const { trilho, atual, rolou, irPara } = useTrilhoDeCenas(IDS, pedido, id => setParams({ compendio: 'guarda', item: id }, { replace: true, state: MESMO_LUGAR }));
  const mostrar = (i: number) => { irPara(i); cenas.current?.scrollIntoView({ block: 'start' }); };
  // Quem vem da busca com um nome pedido cai na cena dele.
  useEffect(() => { if (!state?.mesmoLugar && IDS.includes(pedido)) cenas.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return <article className="compendio-ficha guarda">
    <header className="ds-topo-guia"><h1>Daimon, gênio e anjo da guarda</h1><p>{TEXTOS_DA_GUARDA.abertura}</p></header>
    <section ref={cenas} className="cenas" aria-labelledby="guarda-quem">
      <h2 id="guarda-quem" className="ds-titulo-ornado">Quem acompanha</h2>
      <div ref={trilho} className="cenas-trilho" onScroll={rolou}>{QUEM_ACOMPANHA.map((item, i) => <article key={item.id} inert={i !== atual} data-atual={i === atual || undefined}>
        <img className="bruxaria-cena" src={desenhoDaGuarda(item.id)} alt="" width={960} height={720} loading={i ? 'lazy' : undefined} decoding="async" />
        <header><small>{i + 1} de {IDS.length}</small><h3>{item.nome}</h3><p>{item.de}</p></header>
        <dl>
          <div><dt>Quem é</dt><dd>{item.quem}</dd></div>
          <div><dt>O que se conta</dt><dd>{item.conta}</dd></div>
          <div><dt>Para não confundir</dt><dd>{item.naoE}</dd></div>
          <div><dt>Na vida real</dt><dd>{item.naVida}</dd></div>
          <div><dt>Observe em você</dt><dd>{item.observe}</dd></div>
        </dl>
        <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => setUsar(item)}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>
        <nav className="compendio-ligacoes" aria-label={`Mais sobre ${item.nome}`}><Link className="ds-elo" to={item.atalho.para}>{item.atalho.rotulo}</Link></nav>
      </article>)}</div>
      <nav className="bruxaria-indice taoismo-indice" aria-label="Escolher quem acompanha">{QUEM_ACOMPANHA.map((item, i) => <button key={item.id} type="button" aria-current={i === atual || undefined} aria-label={item.nome} onClick={() => mostrar(i)}><img src={desenhoDaGuarda(item.id)} alt="" width={960} height={720} loading="lazy" decoding="async" /></button>)}</nav>
      <p className="liceu-nota altar-quieto">{TEXTOS_DA_GUARDA.parentes}</p>
    </section>

    <section className="ds-moldura" aria-labelledby="guarda-lado"><h2 id="guarda-lado" className="ds-titulo-ornado">Os três lado a lado</h2>
      <dl className="guarda-lado">{LADO_A_LADO.map(({ pergunta, respostas }) => <div key={pergunta}><dt>{pergunta}</dt>{respostas.map((resposta, i) => <dd key={COLUNAS[i]}><small>{COLUNAS[i]}</small>{resposta}</dd>)}</div>)}</dl></section>

    <section className="ds-moldura" aria-labelledby="guarda-palavra"><h2 id="guarda-palavra" className="ds-titulo-ornado">Como daimon virou demônio</h2>
      <ol className="guarda-tempo">{DE_DAIMON_A_DEMONIO.map(item => <li key={item.quando}><strong>{item.quando}</strong><p>{item.texto}</p></li>)}</ol></section>

    <p className="altar-nota altar-aviso">{TEXTOS_DA_GUARDA.aviso}</p>
    <section className="ds-moldura" aria-label="Fontes"><dl><div><dt>Fontes</dt><dd className="compendio-fontes">{FONTES_DA_GUARDA.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer noopener">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /><span className="sr-only"> (abre em outra aba)</span></a>)}</dd></div></dl></section>
    <nav className="compendio-ligacoes" aria-label="No app"><Link className="ds-elo" to="/altar?compendio=anjos">Anjos</Link><Link className="ds-elo" to="/altar?compendio=espiritos">Espíritos e selos</Link><Link className="ds-elo" to="/altar?aba=caminhos">Presenças, em Caminhos</Link></nav>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </article>;
}

export default Guarda;
