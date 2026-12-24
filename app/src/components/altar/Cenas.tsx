/** As sete leis e as sete esferas, uma por tela, como nos Chakras, e a folha que leva a ideia para a vida real. Ler não dá pontos. */
import { useEffect, useRef, useState } from 'react';
import { CalendarPlus, Sparkles } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { tentar } from '@/components/liceu/comum';
import { Folha } from '@/components/ui/Folha';
import { useTrilhoDeCenas } from '@/components/ui/useTrilhoDeCenas';
import { RITUAL_DO_DIA, cenaPorId } from '@/lib/altar/guias/hermetismo';
import type { Cena, Sequencia } from '@/lib/altar/guias/tipos';
import { LIMITES } from '@/lib/altar/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { somarDias } from '@/lib/temporal/ultima-vez';
import { useAppStore } from '@/stores/appStore';
import { DesenhoDaCena, SinalDaCena } from './DesenhoDaCena';

export function Cenas({ ficha, sequencia }: { ficha: string; sequencia: Sequencia }) {
  const [params, setParams] = useSearchParams(), pedida = cenaPorId(ficha, params.get('item'))?.id, secao = useRef<HTMLElement>(null), [usar, setUsar] = useState<Cena | null>(null);
  const { trilho, atual, rolou, irPara } = useTrilhoDeCenas(sequencia.cenas.map(cena => cena.id), pedida, id => setParams({ compendio: ficha, item: id }, { replace: true }));
  // Quem vem do Hermetismo ou da busca para uma lei cai direto nela.
  useEffect(() => { if (pedida) secao.current?.scrollIntoView({ block: 'start' }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <section ref={secao} className="cenas" aria-labelledby="cenas-titulo">
    <h2 id="cenas-titulo" className="ds-titulo-ornado">{sequencia.nome}</h2>
    <p className="cenas-abertura">{sequencia.abertura}</p>
    <nav className="cenas-indice" aria-label={`Escolher a ${sequencia.uma}`}>{sequencia.cenas.map((cena, i) => <button key={cena.id} type="button" aria-label={cena.nome} aria-current={i === atual || undefined} onClick={() => irPara(i)}><SinalDaCena tipo={sequencia.tipo} id={cena.id} /></button>)}</nav>
    <div ref={trilho} className="cenas-trilho" onScroll={rolou}>{sequencia.cenas.map((cena, i) => <article key={cena.id} inert={i !== atual} data-atual={i === atual || undefined}>
      <DesenhoDaCena tipo={sequencia.tipo} id={cena.id} indice={i} />
      <header><small>{i + 1} de {sequencia.cenas.length}</small><h3>{cena.nome}</h3><p>{cena.tema}</p></header>
      <dl>
        <div><dt>O que diz</dt><dd>{cena.diz}</dd></div>
        <div><dt>No dia a dia</dt><dd>{cena.exemplo}</dd></div>
        <div><dt>Observe em você</dt><dd>{cena.observe}</dd></div>
        {cena.cuidado && <div><dt>Até onde vai</dt><dd>{cena.cuidado}</dd></div>}
      </dl>
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => setUsar(cena)}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>
    </article>)}</div>
    <p className="liceu-nota altar-quieto">{sequencia.deOnde}</p>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </section>;
}

const QUANDO = [{ id: 'hoje', nome: 'Hoje' }, { id: 'amanha', nome: 'Amanhã' }, { id: 'livre', nome: 'Sem data' }] as const;

/** Um gesto pequeno que vira encargo. Vai só o texto do gesto: crença é assunto do Altar, e não dos Encargos. */
function UsarNaVida({ cena, aoFechar }: { cena: Cena; aoFechar: () => void }) {
  const [gesto, setGesto] = useState(''), [quando, setQuando] = useState<typeof QUANDO[number]['id']>('hoje'), [erro, setErro] = useState('');
  const levar = () => {
    const hoje = dailyDateKey(new Date()), title = gesto.trim();
    const falha = tentar(() => { if (!title) throw new Error('Escolha ou escreva um gesto.'); useAppStore.getState().addTask({ title, dueDate: quando === 'livre' ? null : quando === 'hoje' ? hoje : somarDias(hoje, 1) }); });
    setErro(falha);
    if (!falha) { toast('O gesto está nos Encargos.'); aoFechar(); }
  };
  return <Folha titulo={cena.nome} descricao="Um gesto pequeno já basta." aoFechar={aoFechar} className="liceu modulo-altar">
    <form className="liceu-form altar-folha-corpo" noValidate onSubmit={evento => { evento.preventDefault(); levar(); }}>
      <p className="altar-frase">{cena.observe}</p>
      <div className="ds-campo"><span>Ideias de gesto</span><div className="cenas-gestos" role="group" aria-label="Ideias de gesto">{cena.gestos.map(item => <button key={item} type="button" aria-pressed={gesto === item} onClick={() => setGesto(item)}>{item}</button>)}</div></div>
      <label className="ds-campo"><span>O seu gesto</span><input value={gesto} maxLength={LIMITES.nome} onChange={e => setGesto(e.target.value)} placeholder="Escreva o seu ou toque numa ideia" /></label>
      <div className="ds-campo"><span>Quando</span><div className="ds-fichas ds-fichas--linha" role="group" aria-label="Quando">{QUANDO.map(item => <button key={item.id} type="button" aria-pressed={quando === item.id} onClick={() => setQuando(item.id)}>{item.nome}</button>)}</div></div>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario"><CalendarPlus size={16} aria-hidden="true" />Levar para os Encargos</button></div>
      <p className="liceu-nota">Vai só o texto do gesto. Nada diz que veio do Altar.</p>
      <nav className="compendio-ligacoes" aria-label="Outros jeitos">
        <Link className="ds-elo" to={`/altar?aba=rituais&modelo=${cena.modelo ?? RITUAL_DO_DIA}`}>Fazer como ritual</Link>
        {cena.atalho && <Link className="ds-elo" to={cena.atalho.para}>{cena.atalho.rotulo}</Link>}
      </nav>
    </form>
  </Folha>;
}
