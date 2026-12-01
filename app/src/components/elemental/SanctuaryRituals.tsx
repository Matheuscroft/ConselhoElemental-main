import { useState, type CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SeloElemental } from './SeloElemental';
import { ELEMENTS } from '@/constants';
import type { ElementId } from '@/types';
import { ELEMENT_ORDER } from './navigation';
import '@/components/sanctuary/altar.css';
import { ArcaneIcon } from './ArcaneIcon';
import { useAppStore } from '@/stores/appStore';
import { formatTime } from '@/constants';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ElementalTimer } from './ElementalTimer';
import { canUseSimpleRitualTimer, ritualListHref, completeRitualTimer, openRitualTimer, ownsRitualTimer, toggleRitualTimer } from './sanctuary-timer';

const diaDe = (valor: unknown) => { const d = valor ? new Date(valor as string) : null; return d && !Number.isNaN(d.getTime()) ? d.toDateString() : null; };
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/**
 * A mesa do altar: quatro nichos, um por elemento, com o que está pendente ali. O nicho aceso cresce e mostra os próximos rituais
 * e o próximo ciclo daquele elemento. Só lê o que a conta já tem; nada é gravado ao escolher um nicho.
 */
export function SanctuaryRituals({ elementoDoDia }: { elementoDoDia?: ElementId | null } = {}) {
  const navigate = useNavigate();
  const state = useAppStore();
  const { tasks, habits, timer, currentAccountId } = state;
  const [escolhido, setEscolhido] = useState<ElementId | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const todosPendentes = tasks.filter((task) => !task.isCompleted);
  const ciclos = habits.filter((habit) => !habit.parentId && habit.sourceModule !== 'modulo_treino');
  const hoje = new Date().toDateString();
  const ativo: ElementId = escolhido ?? todosPendentes[0]?.elementId ?? ELEMENT_ORDER.find((id) => ciclos.some((c) => c.elementId === id)) ?? elementoDoDia ?? ELEMENT_ORDER[0];
  const pending = todosPendentes.filter((task) => task.elementId === ativo).slice(0, 3);
  const proximoCiclo = ciclos.find((c) => c.elementId === ativo && diaDe(c.lastCompletedAt) !== hoje) ?? ciclos.find((c) => c.elementId === ativo);
  const primeiroPendente = todosPendentes[0];
  const context = { accountId: currentAccountId, taskId: selected ?? '' };
  const selectedTask = tasks.find((task) => task.id === selected);
  const open = !!selectedTask && ownsRitualTimer(state, context);
  const activeTask = timer.entityType === 'TASK' ? tasks.find((task) => task.id === timer.entityId && !task.isCompleted) : undefined;
  const begin = (taskId: string) => {
    const task = useAppStore.getState().tasks.find(item => item.id === taskId);
    if (task && !canUseSimpleRitualTimer(task)) {
      navigate(task.sourceModule === 'modulo_treino' ? '/treinos' : ritualListHref);
      return;
    }
    const result = openRitualTimer(useAppStore.getState, { accountId: currentAccountId, taskId });
    if (result === 'busy') setMessage('Há um cronômetro em aberto. Retome ou conclua essa atividade antes de iniciar outra.');
    else if (result === 'unavailable') setMessage('Este encargo não está mais disponível. Escolha outro ritual.');
    else { setSelected(taskId); setMessage(''); }
  };
  return <div className="ep-pending alt-tabuleiro" style={{ '--alt-cor': `var(--element-${ativo})` } as CSSProperties}>
    {timer.entityId && <div className="ds-medidor-afundado ep-active-session">
      <div><span>{timer.isRunning ? 'Em andamento' : 'Cronômetro pausado'}</span><strong>{activeTask?.title ?? 'Sua atividade atual'}</strong><span role="timer" aria-label="Tempo da atividade atual">{formatTime(timer.elapsedSeconds)}</span></div>
      {activeTask ? <button type="button" className="ds-botao" data-tipo="primario" onClick={() => begin(activeTask.id)}>Abrir cronômetro</button> : <Link className="ds-botao" data-tipo="secundario" to={timer.entityType === 'HABIT' ? '/ciclos' : ritualListHref}>Ver atividade</Link>}
    </div>}
    <div className="alt-nichos" role="group" aria-label="Elementos do altar">
      {ELEMENT_ORDER.map((id) => {
        const rituais = todosPendentes.filter((task) => task.elementId === id).length;
        const quantosCiclos = ciclos.filter((c) => c.elementId === id).length;
        return <button key={id} type="button" className="alt-nicho" data-element={id} data-ativo={id === ativo ? '' : undefined} data-vazio={rituais + quantosCiclos === 0 ? '' : undefined} aria-pressed={id === ativo} style={{ '--alt-cor': `var(--element-${id})` } as CSSProperties} onClick={() => setEscolhido(id)}>
          <SeloElemental element={id} diametro={40} decorativo />
          <span className="alt-nicho-nome">{ELEMENTS[id].name}</span>
          <span className="alt-nicho-conta">{plural(rituais, 'encargo', 'encargos')}</span>
          <span className="alt-nicho-conta">{plural(quantosCiclos, 'ciclo', 'ciclos')}</span>
        </button>;
      })}
    </div>
    <div className="alt-painel" key={ativo}>
      <div className="ds-secao ep-section-line" data-nivel="2"><h3>Encargos pendentes</h3><Link className="ds-elo" to={ritualListHref}>Ver todos</Link></div>
      {pending.length ? <ul className="alt-fitas">{pending.map((task) => <li key={task.id} className="alt-fita" data-element={task.elementId}><Link className="ep-ritual-title" to={ritualListHref}>{task.title}</Link><button type="button" className="ds-botao ep-ritual-start" data-tipo={task.id === primeiroPendente?.id && !timer.entityId ? 'primario' : 'fantasma'} onClick={() => begin(task.id)} aria-label={`${!canUseSimpleRitualTimer(task) ? 'Abrir detalhes de' : activeTask?.id === task.id ? 'Abrir cronômetro de' : 'Iniciar'} ${task.title}`}><ArcaneIcon name="iniciar" size={14} /><span>{!canUseSimpleRitualTimer(task) || activeTask?.id === task.id ? 'Abrir' : 'Iniciar'}</span></button></li>)}</ul>
        : <p className="ds-nota alt-vazio">{todosPendentes.length ? `Nada de ${ELEMENTS[ativo].name} pendente. Escolha outro nicho.` : 'Nenhum encargo pendente. Comece com algo que você quer realizar.'}</p>}
      <hr className="ds-filete alt-filete" />
      <p className="alt-kicker">Próximo ciclo</p>
      {proximoCiclo ? <Link className="alt-ciclo" to="/ciclos"><span className="alt-ciclo-nome">{proximoCiclo.name || proximoCiclo.title}</span><span className="alt-ciclo-nota">{diaDe(proximoCiclo.lastCompletedAt) === hoje ? 'Feito hoje' : 'Ainda hoje'}</span></Link>
        : <p className="ds-nota alt-vazio">Nenhum ciclo de {ELEMENTS[ativo].name} ainda. <Link className="ds-elo" to="/ciclos">Abrir Ciclos</Link></p>}
    </div>
    <p className="ds-nota ep-session-message" role="status">{message}</p>
    <Dialog open={open} onOpenChange={(value) => { if (!value) setSelected(null); }}>
      <DialogContent className="foco-dialog" showCloseButton={false}>
        <DialogHeader className="sr-only"><DialogTitle>Cronômetro do encargo</DialogTitle><DialogDescription>Fechar esta janela mantém o estado do cronômetro. Use Pausar para interromper a contagem.</DialogDescription></DialogHeader>
        {selectedTask && <ElementalTimer title={selectedTask.title} element={selectedTask.elementId} time={formatTime(timer.elapsedSeconds)} running={timer.isRunning} elapsedSeconds={timer.elapsedSeconds} plannedMinutes={selectedTask.plannedTimeMinutes ?? undefined}
          onToggle={() => toggleRitualTimer(useAppStore.getState, context)}
          onMinimize={() => setSelected(null)}
          onComplete={() => {
            const recorded = completeRitualTimer(useAppStore.getState, context);
            if (recorded) setMessage('Encargo concluído. Seu progresso foi atualizado.');
            else setMessage('Não foi possível confirmar a conclusão. Confira a atividade em Rituais.');
            setSelected(null);
            return recorded;
          }} />}
      </DialogContent>
    </Dialog>
  </div>;
}
