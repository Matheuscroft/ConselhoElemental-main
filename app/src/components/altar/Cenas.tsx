/** As leis, as esferas, as sefirot ou as fases, uma por tela, como nos Chakras, e a folha que leva a ideia para a vida real. Ler não dá pontos. */
import { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { useTrilhoDeCenas } from '@/components/ui/useTrilhoDeCenas';
import { cenaPorId } from '@/lib/altar/guias';
import type { Cena, Sequencia } from '@/lib/altar/guias/tipos';
import { ARVORE, type SefiraId } from '@/lib/altar/guias/cabala';
import { ArvoreDaVida, CaminhosDaqui, corDaSefira } from './ArvoreDaVida';
import { CincoFases, DesenhoDaFase, LegendaDasFases, LigacoesDaFase, corDaFase } from './CincoFases';
import { DesenhoDaCena, SinalDaCena } from './DesenhoDaCena';
import { UsarNaVida } from './UsarNaVida';

export function Cenas({ ficha, sequencia }: { ficha: string; sequencia: Sequencia }) {
  const [params, setParams] = useSearchParams(), pedida = cenaPorId(ficha, params.get('item'))?.id, secao = useRef<HTMLElement>(null), [usar, setUsar] = useState<Cena | null>(null), { key, state } = useLocation(), { tipo, cenas } = sequencia;
  const { trilho, atual, rolou, irPara } = useTrilhoDeCenas(cenas.map(cena => cena.id), pedida, id => setParams({ compendio: ficha, item: id }, { replace: true, state: MESMO_LUGAR }));
  // Na Árvore e nas fases, o alto da tela é o desenho: assim ele e o nome da escolhida cabem juntos.
  const mostrar = () => (secao.current?.querySelector('.arvore, .fases') ?? secao.current)?.scrollIntoView({ block: 'start' });
  const irEMostrar = (indice: number) => { irPara(indice); mostrar(); };
  // Quem vem do Hermetismo ou da busca para uma lei cai direto nela.
  useEffect(() => { if (pedida) mostrar(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Um elo da própria página ("O que você está vivendo?") pede a cena com `state.cena`: a tela já está aberta, então ela anda até lá.
  useEffect(() => { if (state?.cena) irEMostrar(Math.max(0, cenas.findIndex(cena => cena.id === state.cena))); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return <section ref={secao} className="cenas" aria-labelledby="cenas-titulo">
    <h2 id="cenas-titulo" className="ds-titulo-ornado">{sequencia.nome}</h2>
    <p className="cenas-abertura">{sequencia.abertura}</p>
    {tipo === 'arvore' ? <ArvoreDaVida cenas={cenas} atual={atual} aoEscolher={irEMostrar} />
      : tipo === 'fases' ? <><CincoFases cenas={cenas} atual={atual} aoEscolher={irEMostrar} /><LegendaDasFases /></>
      : <nav className="cenas-indice" aria-label={`Escolher a ${sequencia.uma}`}>{cenas.map((cena, i) => <button key={cena.id} type="button" aria-label={cena.nome} aria-current={i === atual || undefined} onClick={() => irPara(i)}><SinalDaCena tipo={tipo} id={cena.id} /></button>)}</nav>}
    <div ref={trilho} className="cenas-trilho" onScroll={rolou}>{cenas.map((cena, i) => <article key={cena.id} style={tipo === 'arvore' ? corDaSefira(cena.id) : tipo === 'fases' ? corDaFase(cena.id) : undefined} inert={i !== atual} data-atual={i === atual || undefined}>
      {tipo === 'fases' ? <DesenhoDaFase id={cena.id} /> : tipo !== 'arvore' && <DesenhoDaCena tipo={tipo} id={cena.id} indice={i} />}
      <header><small>{tipo === 'arvore' ? selo(cena.id as SefiraId) : `${i + 1} de ${cenas.length}`}</small><h3>{cena.nome}</h3><p>{cena.tema}</p></header>
      <dl>
        <div><dt>O que diz</dt><dd>{cena.diz}</dd></div>
        {cena.falta && <div><dt>Quando falta</dt><dd>{cena.falta}</dd></div>}
        {cena.sobra && <div><dt>Quando sobra</dt><dd>{cena.sobra}</dd></div>}
        <div><dt>No dia a dia</dt><dd>{cena.exemplo}</dd></div>
        <div><dt>Observe em você</dt><dd>{cena.observe}</dd></div>
        {cena.cuidado && <div><dt>Até onde vai</dt><dd>{cena.cuidado}</dd></div>}
      </dl>
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setUsar(cena)}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>
      {tipo === 'fases' && <LigacoesDaFase id={cena.id} cenas={cenas} aoEscolher={irEMostrar} />}
      {tipo === 'arvore' && <CaminhosDaqui id={cena.id} cenas={cenas} aoEscolher={irEMostrar} />}
    </article>)}</div>
    <p className="liceu-nota altar-quieto">{sequencia.deOnde}</p>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </section>;
}

const selo = (id: SefiraId) => `${ARVORE[id].numero}ª sefirá · ${ARVORE[id].ceu} · ${ARVORE[id].pilar}`;
