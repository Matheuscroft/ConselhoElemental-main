import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ChevronDown, RotateCw } from 'lucide-react';
import { CenaCassino } from '@/components/cassino/CenaCassino';
import { FaiscasSorteio } from '@/components/cassino/FaiscasSorteio';
import { RunasVaziasCassino } from '@/components/cassino/RunasVaziasCassino';
import { REVELACAO_MS } from '@/components/cassino/tempos-cassino';
import { useMotionPreference, readMotionPreference } from '@/components/motion/useMotionPreference';
import { createDestinyReveal } from '@/components/destiny/destiny-reveal';
import { CapaDeAba } from '@/components/ui/CapaDeAba';
import { APP_ROUTES } from '@/lib/app-routes';
import { AppLayout } from '@/components/layout';
import { ArcaneIcon, ElementIcon } from '@/components/elemental/ArcaneIcon';
import { useAppStore } from '@/stores/appStore';
import { ELEMENTS } from '@/constants';
import type { ElementId } from '@/types';
import { DestinyWheel } from '@/components/destiny/DestinyWheel';
import { chooseDestiny, destinyOptions, destinyRotation, filterDestinyOptions, DESTINY_LABELS, type DestinyKind, type DestinyOption } from '@/components/destiny/destiny-options';
import '@/styles/elemental-design-system.css';
import '@/components/destiny/destiny.css';
import '@/components/cassino/cassino-uau.css';
import { Seletor } from '@/components/ui/Seletor';
import { Abas } from '@/components/ui/Abas';

const rota = APP_ROUTES.find(r => r.id === 'cassino')!;

export function CassinoArcano() {
  return <AppLayout><DestinyWorkspace /></AppLayout>;
}

function DestinyWorkspace() {
  const { tasks, quests, getHabitsForDate } = useAppStore();
  const reduced = useMotionPreference();
  const [kind, setKind] = useState<DestinyKind | 'all'>('all');
  const [element, setElement] = useState<ElementId | 'all'>('all');
  const [days, setDays] = useState<1 | 7>(1);
  const [now, setNow] = useState(() => new Date());
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [snapshot, setSnapshot] = useState<DestinyOption[]>([]);
  const [result, setResult] = useState<DestinyOption | null>(null);
  const [reveal] = useState(() => createDestinyReveal<DestinyOption>(chosen => {
    setSpinning(false);
    setNow(new Date());
    setResult(chosen);
  }));
  const resultRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const refresh = () => { if (document.visibilityState !== 'hidden') setNow(new Date()); };
    const interval = setInterval(refresh, 60_000);
    document.addEventListener('visibilitychange', refresh);
    return () => { clearInterval(interval); document.removeEventListener('visibilitychange', refresh); reveal.dispose(); };
  }, [reveal]);
  useEffect(() => {
    if (!result) return;
    const frame = requestAnimationFrame(() => {
      resultRef.current?.focus({ preventScroll: true });
      resultRef.current?.scrollIntoView({ block: 'nearest', behavior: readMotionPreference() ? 'instant' : 'smooth' });
    });
    return () => cancelAnimationFrame(frame);
  }, [result]);
  useEffect(() => {
    if (!reduced) return;
    const timer = setTimeout(reveal.finish, 0);
    return () => clearTimeout(timer);
  }, [reduced, reveal]);

  const allOptions = destinyOptions(tasks, quests, getHabitsForDate, now, days);
  const options = filterDestinyOptions(allOptions, kind, element);
  const currentResult = result ? options.find(item => item.key === result.key && item.href === result.href) : null;
  const displayedOptions = spinning || result ? snapshot : options;
  const spin = () => {
    if (reveal.pending) return;
    const fresh = filterDestinyOptions(destinyOptions(tasks, quests, getHabitsForDate, new Date(), days), kind, element);
    const chosen = chooseDestiny(fresh, Math.random());
    if (!chosen) { setNow(new Date()); return; }
    setSnapshot(fresh);
    setSpinning(true);
    setResult(null);
    setRotation(previous => destinyRotation(previous, fresh.findIndex(item => item.key === chosen.key), fresh.length));
    reveal.start(chosen, reduced ? 0 : REVELACAO_MS);
  };

  // Only a wheel with its sectors named can point at the winner; past twelve the ring is symbolic.
  const winnerIndex = result && !spinning && displayedOptions.length <= 12 ? displayedOptions.findIndex(item => item.key === result.key) : -1;
  return <>
  <CapaDeAba capa="cassino" variante="difusa" titulo={rota.label} subtitulo="Um próximo passo para você" />
  <CenaCassino sorteado={result && !spinning ? result.element : null}>
    {/* The wheel sits in a guide frame (.ds-moldura, no glass), lit from behind by the week's element and then by the chosen one. */}
    <div className="cas-palco" data-giro={spinning} data-revelado={result && !spinning ? '' : undefined}>
    <span className="cas-palco-luz" aria-hidden="true" />
    <section className="destiny-arena cas-painel ds-moldura" data-luz aria-label="Escolha aleatória de atividade">
      <div className="destiny-free"><ArcaneIcon name="invocar" size={18} /><span>Sorteio gratuito. Você decide quando começar.</span></div>
      <div className="cas-roda">
        <DestinyWheel options={displayedOptions} rotation={rotation} spinning={spinning} reduced={reduced || !spinning} vencedor={winnerIndex >= 0 ? winnerIndex : null} />
        {result && !spinning && <FaiscasSorteio key={result.key} elemento={result.element} />}
      </div>
      <p className="destiny-count" role="status">{spinning ? 'Escolhendo entre suas atividades…' : `${options.length} ${options.length === 1 ? 'opção participa' : 'opções participam'} do sorteio`}</p>
      <button type="button" className="ds-botao destiny-spin" data-tipo={result && !spinning ? 'secundario' : 'primario'} data-ocupado={spinning || undefined} onClick={spin} disabled={spinning || !options.length}><RotateCw size={20} aria-hidden="true" />{spinning ? 'Consultando o destino…' : result ? 'Escolher outra atividade' : 'Escolher minha próxima atividade'}</button>
      {spinning && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={reveal.finish}>Pular animação e ver atividade</button>}
      <p className="destiny-note">{displayedOptions.length > 12 ? 'O anel é simbólico. Todas as opções da lista participam com a mesma chance.' : 'Cada opção tem a mesma chance. Nenhuma atividade é iniciada automaticamente.'}</p>
    </section>
    </div>
    {result && <div ref={resultRef} tabIndex={-1} className="destiny-result ds-moldura" data-element={result.element} style={{ '--destiny-accent': `var(--element-${result.element})` } as CSSProperties}>
      <div className="destiny-result-cover"><img src={`/sanctuary/elements/${result.element}-v1.webp`} width={100} height={100} alt="" /><div><p className="ds-titulo-ornado">{currentResult ? 'Seu próximo passo' : 'Opção indisponível agora'}</p><h2>{currentResult?.title ?? result.title}</h2><span>{DESTINY_LABELS[result.kind]} · {currentResult?.when ?? result.when}</span></div></div>
      {currentResult ? <><p className="destiny-result-description">{currentResult.description || 'Abra a atividade para ver seus detalhes e começar no seu ritmo.'}</p><Link className="ds-botao destiny-open" data-tipo="primario" to={currentResult.href}>Abrir {DESTINY_LABELS[result.kind].toLocaleLowerCase('pt-BR')}<ArrowUpRight size={20} aria-hidden="true" /></Link><small>XP e recompensas seguem as regras normais de conclusão.</small></> : <p className="destiny-result-description">A atividade foi alterada, concluída ou saiu dos filtros. Faça uma nova escolha.</p>}
    </div>}
    <section className="destiny-settings ds-moldura" aria-labelledby="destiny-settings-title"><h2 id="destiny-settings-title" className="ds-titulo-ornado">O que o destino pode escolher?</h2>
      <fieldset disabled={spinning} className="destiny-types ds-campo"><legend>Tipo de atividade</legend><div className="destiny-casas">{(['all', 'task', 'habit', 'quest'] as const).map(value => <label key={value}><input type="radio" name="destiny-kind" value={value} checked={kind === value} onChange={() => setKind(value)} /><span><b className="ds-slot" aria-hidden="true"><ArcaneIcon name={value === 'task' ? 'ritual' : value === 'habit' ? 'ciclo' : value === 'quest' ? 'jornada' : 'explorar'} size={24} /></b>{value === 'all' ? 'Todas' : value === 'task' ? 'Tarefas' : value === 'habit' ? 'Ciclos' : 'Jornadas'}</span></label>)}</div></fieldset>
      <fieldset disabled={spinning} className="destiny-selects"><legend className="sr-only">Filtros do sorteio</legend><div className="destiny-campo ds-campo"><span>Elemento</span><Seletor rotulo="Elemento" opcoes={[{ valor: 'all', rotulo: 'Todos os elementos' }, ...(['terra', 'fogo', 'agua', 'ar'] as const).map(id => ({ valor: id, rotulo: ELEMENTS[id].name }))]} value={element} onChange={valor => setElement(valor as ElementId | 'all')} /></div><div className="destiny-campo ds-campo"><span>Recorrência dos ciclos</span><Abas rotulo="Recorrência dos ciclos" base="destiny-dias" abas={[{ id: '1', rotulo: 'Hoje' }, { id: '7', rotulo: 'Próximos 7 dias' }]} ativa={String(days) as '1' | '7'} aoMudar={valor => setDays(Number(valor) as 1 | 7)} /></div></fieldset>
      <p className="destiny-note">Tarefas pendentes e jornadas em andamento. Ciclos seguem sua recorrência e entram uma vez, na primeira data disponível do período.</p>
    </section>
    {!options.length && <div className="destiny-empty cas-vazio ds-convite"><RunasVaziasCassino /><h2>Nenhuma atividade nestes filtros</h2><p>Experimente outro tipo, elemento ou período. Você também pode criar uma nova atividade.</p><Link to="/invocar" className="ds-botao" data-tipo="primario">Criar atividade<ArrowUpRight size={18} aria-hidden="true" /></Link></div>}
    {!!displayedOptions.length && <details className="destiny-options ds-moldura"><summary><span className="destiny-options-cabeca"><span className="ds-titulo-ornado">{result ? 'Opções da última escolha' : 'Ver opções do sorteio'}</span><small>{displayedOptions.length} participantes</small></span><ChevronDown size={19} aria-hidden="true" /></summary><ol>{displayedOptions.map((item, index) => <li key={item.key}><span className="destiny-option-number">{index + 1}</span><ElementIcon element={item.element} size={19} /><div><strong>{item.title}</strong><small>{DESTINY_LABELS[item.kind]} · {item.when}{item.minutes && item.minutes > 0 ? ` · ${item.minutes} min previstos` : ''}</small></div></li>)}</ol></details>}
  </CenaCassino>
  </>;
}
