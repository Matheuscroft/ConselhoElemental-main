import { AchievementCompletion } from './AchievementCompletion';
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAppStore } from '@/stores/appStore';
import { formatTime } from '@/constants';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { ElementalTimer } from '@/components/elemental/ElementalTimer';
import { openRitualTimer, ownsRitualTimer, toggleRitualTimer } from '@/components/elemental/sanctuary-timer';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { buildQuestTrails, type QuestStep } from './quest-path';
import { appendQuestStep, finishQuestStep } from './quest-commands';
import { ActivityGuide } from './ActivityGuide';
import { QuestTrailMap } from './QuestTrailMap';
import { QuestRune } from './QuestRune';
import { VazioConquista } from './VazioConquista';
import { QuestCompletionBody, type QuestReceipt } from './QuestCompletionBody';
import { describeQuestMilestone } from './quest-milestone';
import './quests.css';

export function QuestHub({ onManageTask }: { onManageTask: (id: string) => void }) {
  const state = useAppStore(useShallow(s => ({
    tasks: s.tasks, habits: s.habits, quests: s.quests, projects: s.projects,
    timer: s.timer, currentAccountId: s.currentAccountId,
    startTimer: s.startTimer, pauseTimer: s.pauseTimer, resumeTimer: s.resumeTimer,
    stopTimer: s.stopTimer, completeTask: s.completeTask,
  })));
  const { tasks, habits, quests, projects, timer, currentAccountId } = state;
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const trails = useMemo(() => buildQuestTrails({ tasks, habits, quests, projects }), [tasks, habits, quests, projects]);
  const trail = trails.find(t => t.key === params.get('trilha')) ?? trails.find(t => !t.completed && !t.archived) ?? trails[0];
  const selected = trail?.steps.find(s => s.key === params.get('etapa')) ?? trail?.next ?? trail?.steps[0];
  const [timerId, setTimerId] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<QuestReceipt | null>(null);
  // The receipt stays in state while its sheet slides out; `reciboAberto` is what opens and closes it.
  const [reciboAberto, setReciboAberto] = useState(false);
  // The step that was just finished: its node celebrates only once the receipt is closed.
  const pendente = useRef<string | undefined>(undefined);
  const [celebrar, setCelebrar] = useState<string | undefined>();
  const focoNaFinal = useRef(false);
  const [message, setMessage] = useState('');
  const returnFocus = useRef<HTMLElement | null>(null);
  const hubTitle = useRef<HTMLHeadingElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const focusNext = useRef(false);
  const focoDoNo = useRef<string | undefined>(undefined);
  const explicitStep = params.get('etapa');
  // Tocar no nó abre o painel; tocar de novo recolhe e devolve a tela a onde estava antes da abertura.
  const [fechada, setFechada] = useState(false);
  const aberta = fechada ? undefined : selected?.key;
  const viaToque = useRef(false);
  const rolagemSalva = useRef<{ alvo: HTMLElement; topo: number } | null>(null);
  const rolagem = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  const rolador = (): HTMLElement => {
    for (let el = board.current?.parentElement ?? null; el; el = el.parentElement) {
      const { overflowY } = getComputedStyle(el);
      if ((overflowY === 'auto' || overflowY === 'scroll') && el.scrollHeight > el.clientHeight) return el;
    }
    return (document.scrollingElement ?? document.documentElement) as HTMLElement;
  };
  useEffect(() => {
    if (explicitStep && !viaToque.current) board.current?.querySelector<HTMLElement>('.quest-step[aria-expanded=true]')?.scrollIntoView({ block: 'nearest' });
  }, [explicitStep]);
  // Ao abrir, se o painel ficar fora da tela (a barra de baixo ocupa ~96 px), rola o mínimo para mostrá-lo.
  useEffect(() => {
    if (!aberta || !viaToque.current) return;
    viaToque.current = false;
    const quadro = requestAnimationFrame(() => {
      const painel = board.current?.querySelector<HTMLElement>('.quest-step-detail');
      if (!painel) return;
      const alvo = rolador();
      const rect = painel.getBoundingClientRect();
      const limite = window.innerHeight - 104;
      if (rect.bottom > limite) alvo.scrollBy({ top: Math.min(rect.bottom - limite, Math.max(0, rect.top - 120)), behavior: rolagem() });
    });
    return () => cancelAnimationFrame(quadro);
  }, [aberta]);
  const alternar = (key: string) => {
    if (!trail) return;
    if (aberta === key) {
      setFechada(true);
      const salvo = rolagemSalva.current; rolagemSalva.current = null;
      if (salvo?.alvo.isConnected) requestAnimationFrame(() => salvo.alvo.scrollTo({ top: salvo.topo, behavior: rolagem() }));
      return;
    }
    viaToque.current = true;
    if (!aberta || !rolagemSalva.current) { const alvo = rolador(); rolagemSalva.current = { alvo, topo: alvo.scrollTop }; }
    select(trail.key, key);
  };
  // Esc recolhe o painel (menos quando uma janela está aberta) e devolve o foco ao nó.
  useEffect(() => {
    if (!aberta) return;
    const aoTeclar = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || document.querySelector('[role=dialog]')) return;
      const no = board.current?.querySelector<HTMLElement>('.quest-step[aria-expanded=true]');
      alternar(aberta);
      no?.focus();
    };
    document.addEventListener('keydown', aoTeclar);
    return () => document.removeEventListener('keydown', aoTeclar);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberta, trail?.key]);
  const timerTask = tasks.find(t => t.id === timerId);
  const ownsTimer = !!timerId && ownsRitualTimer(state, { accountId: currentAccountId, taskId: timerId });
  const runningTask = timer.entityType === 'TASK' ? tasks.find(t => t.id === timer.entityId && !t.isCompleted) : undefined;
  const select = (key: string, step?: string) => {
    setParams(previous => { const next = new URLSearchParams(previous); next.delete('view'); next.set('trilha', key); if (step) next.set('etapa', step); else next.delete('etapa'); return next; }, { state: { questStepSelection: key === trail?.key && !!step } });
    setMessage(''); setFechada(false);
  };
  const begin = (id: string, trigger: HTMLElement) => {
    const task = useAppStore.getState().tasks.find(t => t.id === id);
    if (task?.sourceModule === 'modulo_treino') { navigate('/treinos'); return; }
    if (!task || task.childItems.length) { onManageTask(id); return; }
    const status = openRitualTimer(useAppStore.getState, { accountId: currentAccountId, taskId: id });
    if (status === 'busy') { setMessage('Você já tem uma atividade em andamento ou pausada. Retome-a antes de iniciar outra.'); return; }
    if (status === 'unavailable') { setMessage('Esta etapa não está mais disponível. Atualize sua seleção.'); return; }
    returnFocus.current = trigger; setTimerId(id); setMessage('');
  };
  const finish = () => {
    if (!timerId) return;
    const before = useAppStore.getState();
    const beforeTrails = buildQuestTrails(before);
    const belongs = (item: ReturnType<typeof buildQuestTrails>[number]) => item.steps.some(step => step.kind === 'task' && step.id === timerId);
    const sourceTrail = beforeTrails.find(item => item.key === trail?.key && belongs(item)) ?? beforeTrails.find(belongs);
    const levelBefore = before.getLevelProgress().level;
    const result = finishQuestStep(useAppStore.getState, currentAccountId, timerId);
    setTimerId(null);
    setCelebrar(undefined);
    pendente.current = result ? beforeTrails.flatMap(item => item.steps).find(step => step.kind === 'task' && step.id === timerId)?.key : undefined;
    focoDoNo.current = pendente.current;
    if (result) {
      const after = useAppStore.getState();
      const updatedTrail = buildQuestTrails(after).find(item => item.key === sourceTrail?.key);
      setReceipt({ ...result, milestone: describeQuestMilestone(sourceTrail, updatedTrail, timerId, levelBefore, after.getLevelProgress().level) });
      setReciboAberto(true);
    }
    else setMessage('A conclusão não foi registrada. Confira a atividade na lista de Rituais.');
  };
  const restoreFocus = (event: Event) => {
    event.preventDefault();
    if (focusNext.current) {
      focusNext.current = false;
      const next = board.current?.querySelector<HTMLElement>('.quest-step[aria-expanded=true]');
      if (next) { next.focus({ preventScroll: true }); return; }
    }
    if (focoNaFinal.current) {
      focoNaFinal.current = false;
      const altar = board.current?.querySelector<HTMLElement>('[data-altar-conclusao]') ?? document.querySelector<HTMLElement>('[data-altar-conclusao]');
      if (altar) { altar.focus({ preventScroll: true }); altar.scrollIntoView({ block: 'nearest', behavior: rolagem() }); return; }
    }
    // The map stays where it was: focus goes back to the node that was just finished, never up to the page title.
    const chave = focoDoNo.current; focoDoNo.current = undefined;
    const no = chave ? Array.from(board.current?.querySelectorAll<HTMLElement>('.quest-step[data-etapa]') ?? []).find(item => item.dataset.etapa === chave) : undefined;
    if (no) { no.focus({ preventScroll: true }); return; }
    if (returnFocus.current?.isConnected) returnFocus.current.focus({ preventScroll: true }); else hubTitle.current?.focus({ preventScroll: true });
  };
  // "Adicionar etapa" no vazio abre o mesmo formulário de AppendStep, logo abaixo, e põe o foco no nome.
  const abrirAdicionar = () => {
    const caixa = board.current?.querySelector<HTMLDetailsElement>('details.quest-append');
    if (!caixa) return;
    caixa.open = true;
    caixa.querySelector<HTMLInputElement>('input')?.focus();
  };
  const fecharRecibo = () => { setReciboAberto(false); setCelebrar(pendente.current); };
  const detail = (step: QuestStep) => {
    const indice = trail.steps.findIndex(item => item.key === step.key);
    const emCurso = timer.entityType === 'TASK' && timer.entityId === step.id && !step.completed;
    const estado = !step.available ? 'Indisponível' : step.completed ? 'Concluída' : step.kind === 'habit' ? 'Ciclo recorrente'
      : emCurso ? (timer.isRunning ? 'Em andamento' : 'Pausado') : trail.next?.key === step.key ? 'Próxima' : '';
    const kicker = [trail.kind === 'project' ? step.chapter : '', `Etapa ${indice + 1}`, estado].filter(Boolean).join(' · ');
    const xp = step.xp ? `+${Number.isInteger(step.xp) ? step.xp : step.xp.toFixed(1)} XP` : '';
    const painel = (caso: string, meta: ReactNode, acoes?: ReactNode) => <div className="tr-painel tr-moldura" data-caso={caso}>
      <span className="tr-painel-kicker">{kicker}</span>
      <strong className="tr-painel-titulo">{step.title}</strong>
      <hr className="ds-filete" />
      <p className="tr-painel-meta">{meta}</p>
      {acoes && <div className="tr-painel-acoes">{acoes}</div>}
    </div>;
    if (!step.available) return painel('indisponivel', <>Este encargo não está mais disponível. Você pode revisar a composição em {trail.kind === 'project' ? 'Grandes Obras' : 'Jornadas'}.</>);
    if (step.completed) return painel('feita', <><ArcaneIcon name="concluir" size={16} />{['Concluída', xp, 'Resultado no histórico'].filter(Boolean).join(' · ')}</>, <button className="ds-botao" data-tipo="secundario" onClick={() => onManageTask(step.id)}>Ver encargo e resultado</button>);
    if (trail.archived || trail.completed) return painel('encerrada', <>Esta trilha está {trail.archived ? 'arquivada' : 'concluída'}. Revise seu estado na página de origem para continuar.</>);
    if (step.native || step.kind === 'habit') return painel('ciclo', step.native ? 'Continue este treino no módulo de Treinos.' : 'Este ciclo se repete na sua rotina e tem seu próprio calendário.', <Link className="tr-iniciar" data-tipo="primario" to={step.native ? '/treinos' : '/ciclos'}><Placa icone="ciclo">{step.native ? 'Abrir treino' : 'Abrir ciclos'}</Placa></Link>);
    if (step.hasChildren) return painel('subetapas', 'Este encargo tem subetapas. Abra seus detalhes para acompanhar cada uma.', <button className="tr-iniciar" data-tipo="primario" onClick={() => onManageTask(step.id)}><Placa icone="ritual">Abrir subetapas</Placa></button>);
    return painel('padrao', step.plannedMinutes !== null ? `${step.plannedMinutes} min planejados` : 'Conclua quando terminar', <>
      <button className="tr-iniciar" data-tipo="primario" onClick={event => begin(step.id, event.currentTarget)}><Placa icone="iniciar">{emCurso ? 'Retomar etapa' : 'Iniciar etapa'}</Placa></button>
      <button className="ds-elo" onClick={() => onManageTask(step.id)}>Detalhes e edição</button>
    </>);
  };
  return <section className="quest-hub" aria-labelledby="quest-hub-title">
    <header className="quest-section-heading"><div><h1 id="quest-hub-title" ref={hubTitle} tabIndex={-1}>Trilhas de conquistas</h1><p>Execute os encargos das suas Jornadas e Grandes Obras. Ciclos seguem seu próprio calendário.</p></div></header>
    <ActivityGuide />
    {runningTask && <div className="quest-resume" role="status"><span><ArcaneIcon name="ritual" size={21} />{timer.isRunning ? 'Em andamento' : 'Pausado'}: {runningTask.title}</span><button className="quest-secondary" onClick={event => begin(runningTask.id, event.currentTarget)}>Retomar</button></div>}
    {timer.entityType === 'HABIT' && <div className="quest-resume"><span>Há um ciclo {timer.isRunning ? 'em andamento' : 'pausado'}.</span><Link className="quest-secondary" to="/ciclos">Retomar ciclo</Link></div>}
    {message && <p className="quest-notice" role="status">{message}</p>}
    {params.has('trilha') && !trails.some(item => item.key === params.get('trilha')) && <p className="quest-notice" role="status">A trilha deste link não está disponível nesta conta. {trails.length ? 'Escolha uma das suas trilhas abaixo.' : 'Organize uma conquista em Jornadas ou Grandes Obras.'}</p>}
    {trail ? <>
      <label className="quest-picker ds-campo"><span>Escolha sua trilha</span><select value={trail.key} onChange={event => select(event.target.value)}>{trails.map(t => <option value={t.key} key={t.key}>{t.kind === 'quest' ? 'Jornada' : 'Grande Obra'}: {t.title}{t.archived ? ' (arquivada)' : t.completed ? ' (concluída)' : ''}</option>)}</select></label>
      <div className="quest-board" data-element={trail.element} ref={board}>
        <header className="quest-banner"><span className="quest-banner-seal"><QuestRune element={trail.element} size={60} /></span><div><span className="quest-kicker">{trail.kind === 'quest' ? 'Jornada' : 'Grande Obra'}</span><h2>{trail.title}</h2>{trail.description && <p>{trail.description}</p>}</div></header>
        <div className="quest-board-body"><p className="quest-freedom">{trail.archived ? 'Trilha arquivada. Seu percurso continua disponível para consulta.' : trail.completed ? 'Trilha concluída. Explore o percurso e seus resultados.' : 'A próxima etapa é uma sugestão. Você pode escolher qualquer ritual.'}</p>
          {trail.steps.length ? <QuestTrailMap trail={trail} selectedKey={aberta} onSelect={alternar} detail={detail} emAndamento={timer.entityType === 'TASK' ? timer.entityId ?? undefined : undefined} pausado={!timer.isRunning} recemConcluida={celebrar} /> : <VazioConquista forma="corrente" titulo="O primeiro passo é seu" texto="Adicione um encargo para acender o primeiro nó." acao={!trail.archived && !trail.completed ? <button type="button" className="ds-elo" onClick={abrirAdicionar}>Adicionar etapa</button> : undefined} />}
          {!trail.archived && !trail.completed && <AppendStep key={trail.key} trail={trail} accountId={currentAccountId} />}
          <AchievementCompletion kind={trail.kind} id={trail.id} />
          <Link className="quest-origin" to={trail.kind === 'project' ? '/grandes-obras' : '/jornadas'}>Gerenciar {trail.kind === 'project' ? 'Grandes Obras e capítulos' : 'Jornadas'}</Link>
        </div>
      </div>
    </> : <VazioConquista forma="corrente" titulo="Nenhuma trilha traçada ainda" texto="Uma Jornada vira uma trilha de etapas. Cada etapa é um ritual." acao={<Link className="ds-botao" data-tipo="secundario" to="/jornadas">Criar uma Jornada</Link>} />}
    <nav className="quest-related" aria-label="Organização das conquistas"><Link to="/jornadas"><ArcaneIcon name="jornada" />Jornadas</Link><Link to="/grandes-obras"><ArcaneIcon name="obra" />Grandes Obras</Link><Link to="/grimorio#grimoire-history"><ArcaneIcon name="grimorio" />Meu histórico</Link></nav>
    <Dialog open={ownsTimer && !!timerTask} onOpenChange={open => { if (!open) setTimerId(null); }}><DialogContent className="foco-dialog" showCloseButton={false} onCloseAutoFocus={event => { if (reciboAberto) event.preventDefault(); else restoreFocus(event); }} aria-labelledby="quest-timer-title" aria-describedby="quest-timer-description"><DialogHeader className="sr-only"><DialogTitle id="quest-timer-title">Encargo em andamento</DialogTitle><DialogDescription id="quest-timer-description">Seu tempo continua registrado ao fechar esta janela.</DialogDescription></DialogHeader>{timerTask && <ElementalTimer title={timerTask.title} element={timerTask.elementId} time={formatTime(timer.elapsedSeconds)} running={timer.isRunning} elapsedSeconds={timer.elapsedSeconds} plannedMinutes={timerTask.plannedTimeMinutes ?? undefined} onToggle={() => toggleRitualTimer(useAppStore.getState, { accountId: currentAccountId, taskId: timerTask.id })} onComplete={finish} onMinimize={() => setTimerId(null)} celebrar={false} />}</DialogContent></Dialog>
    <Dialog open={reciboAberto && !!receipt} onOpenChange={open => { if (!open) fecharRecibo(); }}>
      <DialogContent className="tr-recibo tr-moldura" overlayClassName="tr-recibo-veu" showCloseButton={false} onCloseAutoFocus={restoreFocus}
        data-element={receipt?.element ?? trail?.element} data-final={receipt?.milestone.trail?.allRitualsDone ? '' : undefined}
        aria-labelledby="quest-receipt-title" aria-describedby="quest-receipt-description">
        {receipt && <QuestCompletionBody receipt={receipt}
          nextTitle={trails.find(item => item.key === receipt.milestone.trail?.key)?.next?.title}
          kind={trails.find(item => item.key === receipt.milestone.trail?.key)?.kind === 'project' ? 'project' : 'quest'}
          onDismiss={fecharRecibo}
          onContinue={() => {
            const destination = trails.find(item => item.key === receipt.milestone.trail?.key);
            // With a next step the map moves there; without one the sheet just closes (the URL already points at this trail,
            // so nothing is rewritten and the screen does not jump to the top).
            focusNext.current = Boolean(destination?.next);
            focoNaFinal.current = !destination?.next && Boolean(receipt.milestone.trail?.allRitualsDone);
            fecharRecibo();
            if (destination?.next) select(destination.key, destination.next.key);
          }} />}
      </DialogContent>
    </Dialog>
  </section>;
}

/** A placa dourada do botão principal do painel: o losango à esquerda guarda o glifo; o rótulo vai em Cinzel. */
function Placa({ icone, children }: { icone: 'iniciar' | 'ciclo' | 'ritual'; children: ReactNode }) {
  return <span className="tr-iniciar-placa"><span className="tr-iniciar-gema" aria-hidden="true"><ArcaneIcon name={icone} size={14} /></span>{children}</span>;
}

function AppendStep({ trail, accountId }: { trail: ReturnType<typeof buildQuestTrails>[number]; accountId: string | null }) {
  const [title, setTitle] = useState('');
  const [chapter, setChapter] = useState(trail.chapters[0]?.id ?? '');
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    try { appendQuestStep(useAppStore.getState, accountId, trail.key, title, chapter); setTitle(''); setError(''); setConfirmation('Etapa adicionada à trilha.'); }
    catch (reason) { setConfirmation(''); setError(reason instanceof Error ? reason.message : 'Não foi possível adicionar a etapa.'); }
  };
  return <details className="quest-append"><summary><ArcaneIcon name="criar" size={18} />Adicionar etapa</summary>{trail.kind === 'project' && !trail.chapters.length ? <p>Crie um capítulo em <Link to="/grandes-obras">Grandes Obras</Link> para organizar suas próximas etapas.</p> : <form className="quest-form" onSubmit={submit}><label className="ds-campo"><span>Nome do encargo</span><input required value={title} onChange={e => { setTitle(e.target.value); setConfirmation(''); }} placeholder="Um passo concreto para sua conquista" /></label>{trail.kind === 'project' && <label className="ds-campo"><span>Capítulo</span><select value={chapter} onChange={e => setChapter(e.target.value)}>{trail.chapters.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label>}<button className="ds-botao" data-tipo="secundario" type="submit">Adicionar encargo</button>{error && <p className="quest-error" role="alert">{error}</p>}{confirmation && <p role="status">{confirmation}</p>}</form>}</details>;
}
