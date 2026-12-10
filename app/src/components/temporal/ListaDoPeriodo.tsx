import { useId, useMemo, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { Check, Plus } from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import type { Habit, PeriodScope, Task } from '@/types';
import {
  dateOf, isPeriodHabit, keyOf, periodHabitStatus, periodLabel, periodTaskStatus, SCOPE_LABEL, tasksOfPeriod, windowLabel,
  type PeriodHabitStatus, type PeriodRange,
} from '@/lib/temporal/periodo';
import './lista-do-periodo.css';

const curto = (key: string) => `${key.slice(8, 10)}/${key.slice(5, 7)}`;
const TITULO: Record<PeriodScope, string> = { week: 'Desta semana', month: 'Deste mês', year: 'Deste ano' };
const VAZIO: Record<PeriodScope, string> = { week: 'Nada para esta semana ainda.', month: 'Nada para este mês ainda.', year: 'Nada para este ano ainda.' };
const ESTADO: Record<PeriodHabitStatus['state'], string> = { antes: 'ainda não abriu', aberto: 'aberto', 'vence-hoje': 'vence hoje', atrasado: 'atrasado, sem custo' };

export type Linha =
  | { tipo: 'task'; id: string; titulo: string; feito: boolean; meta: string; task: Task }
  | { tipo: 'habit'; id: string; titulo: string; feito: boolean; meta: string; habit: Habit; status: PeriodHabitStatus };

/** The lines of a period list: its encargos (and carried-over ones) and its ciclos of 1× per period, pending first. Pure. */
export function linhasDoPeriodo(tasks: readonly Task[], habits: readonly Habit[], range: PeriodRange, today: string): Linha[] {
  const atual = range.start <= today && today <= range.end;
  const out: Linha[] = [];
  for (const task of tasksOfPeriod(tasks, range, today)) {
    const status = periodTaskStatus(task, today);
    out.push({ tipo: 'task', id: task.id, titulo: task.title, feito: task.isCompleted, task,
      meta: `Encargo${status?.when === 'anterior' && !task.isCompleted ? ` · veio de ${periodLabel(status.period)}` : ''}` });
  }
  for (const habit of habits) {
    if (!isPeriodHabit(habit) || habit.recurrenceConfig.per !== range.scope || habit.sourceModule) continue;
    const status = periodHabitStatus(habit, today, range.start);
    if (!status) continue;
    out.push({ tipo: 'habit', id: habit.id, titulo: habit.title, feito: !!status.doneOn, habit, status,
      meta: `Ciclo · ${windowLabel(habit.recurrenceConfig)}${status.doneOn ? ` · feito em ${curto(status.doneOn)}` : atual ? ` · ${ESTADO[status.state]}` : ''}` });
  }
  return out.sort((a, b) => Number(a.feito) - Number(b.feito) || a.titulo.localeCompare(b.titulo, 'pt-BR'));
}

/**
 * The list of a week, month or year (ADR-009): the encargos with that period as deadline (and, in the
 * current period, the unfinished ones of earlier periods) and the ciclos of 1× per period. Outside the
 * day's list and the Harmonia; checking here pays like anywhere else. Only the current period can be checked.
 */
export function ListaDoPeriodo({ range, hoje = new Date(), compacta = false, soPendentes = false }: {
  range: PeriodRange; hoje?: Date; compacta?: boolean;
  /** Only what is still to do, and nothing when there is none (the Ciclos page). */
  soPendentes?: boolean;
}) {
  const tasks = useAppStore(state => state.tasks);
  const habits = useAppStore(state => state.habits);
  const completeTask = useAppStore(state => state.completeTask);
  const uncompleteTask = useAppStore(state => state.uncompleteTask);
  const completeHabit = useAppStore(state => state.completeHabit);
  const uncompleteHabit = useAppStore(state => state.uncompleteHabit);
  const today = keyOf(hoje);
  const linhas = useMemo(() => linhasDoPeriodo(tasks, habits, range, today), [tasks, habits, range, today]);

  const alternar = (linha: Linha) => {
    if (linha.tipo === 'task') {
      if (linha.feito) uncompleteTask(linha.id); else completeTask(linha.id);
      return;
    }
    if (linha.status.doneOn) uncompleteHabit(linha.id, dateOf(linha.status.doneOn));
    else completeHabit(linha.id, linha.habit.plannedTimeMinutes ?? 0, hoje);
  };
  return <VistaDoPeriodo range={range} today={today} linhas={linhas} compacta={compacta} soPendentes={soPendentes} onAlternar={alternar} />;
}

/** What the list draws, from its lines. Pure: the store stays with `ListaDoPeriodo`. */
export function VistaDoPeriodo({ range, today, linhas, compacta = false, soPendentes = false, onAlternar }: {
  range: PeriodRange; today: string; linhas: readonly Linha[]; compacta?: boolean; soPendentes?: boolean; onAlternar: (linha: Linha) => void;
}) {
  const id = useId();
  const atual = range.start <= today && today <= range.end;
  const pendentes = linhas.filter(linha => !linha.feito).length;
  // Pending now: not done, and not a ciclo whose window has not opened yet (the PSN in March).
  const mostradas = soPendentes ? linhas.filter(linha => !linha.feito && !(linha.tipo === 'habit' && linha.status.state === 'antes')) : linhas;
  if (soPendentes && !mostradas.length) return null;

  return <section className="lista-periodo ds-glass-float" data-compacta={compacta || undefined} aria-labelledby={`${id}-titulo`}>
    <header>
      <h3 id={`${id}-titulo`}>{atual ? TITULO[range.scope] : `Lista do ${SCOPE_LABEL[range.scope].nome}`}</h3>
      <span>{periodLabel(range)}{linhas.length ? ` · ${pendentes} ${pendentes === 1 ? 'pendente' : 'pendentes'}` : ''}</span>
    </header>
    {mostradas.length ? <ul>{mostradas.map((linha, index) => <li key={`${linha.tipo}:${linha.id}`} data-feito={linha.feito || undefined} style={{ '--i': Math.min(index, 8) } as CSSProperties}>
      <button type="button" className="lista-periodo-check" aria-pressed={linha.feito} disabled={!atual}
        aria-label={`${linha.feito ? 'Desmarcar' : 'Concluir'} ${linha.titulo}`} onClick={() => onAlternar(linha)}>
        {linha.feito && <Check size={16} aria-hidden="true" />}
      </button>
      <span><strong>{linha.titulo}</strong><small>{linha.meta}</small></span>
    </li>)}</ul> : <p className="lista-periodo-vazia">{VAZIO[range.scope]}</p>}
    {atual && <Link className="lista-periodo-novo" to="/invocar"><Plus size={16} aria-hidden="true" />Planejar {range.scope === 'week' ? 'a semana' : range.scope === 'month' ? 'o mês' : 'o ano'}</Link>}
    {!compacta && <p className="lista-periodo-nota">Fora do dia impecável. Encargo planejado com antecedência rende Ar (Clareza do Planejamento).</p>}
  </section>;
}
