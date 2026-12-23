import { useId, useMemo, useState, type CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Check, Plus } from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import type { Habit, PeriodScope, Task } from '@/types';
import {
  afterHabitStatus, dateOf, isAfterHabit, isPeriodHabit, keyOf, periodHabitStatus, toKey, periodLabel, periodTaskStatus, SCOPE_LABEL, tasksOfPeriod, windowLabel,
  type AfterHabitStatus, type PeriodHabitStatus, type PeriodRange,
} from '@/lib/temporal/periodo';
import { avisarPagamento, enderecoDoPagamento, mensagemDe } from '@/components/cofre/avisos';
import { JanelaValorEDia } from '@/components/cofre/Janelas';
import { MODULO_DO_COFRE, REVISAO, periodoDoCiclo } from '@/lib/cofre/ciclos';
import { ocorrencias } from '@/lib/cofre/datas';
import type { ItemDoCofre } from '@/lib/cofre/tipos';
import type { ItemDoEspelho } from '@/lib/espelho/tipos';
import { alternarCuidadoDoModulo, cuidadoDoModulo, type CuidadoDoModulo } from './cuidados-dos-modulos';
import { toast } from 'sonner';
import { completionDay } from '@/lib/cycles/completion-day';
import './lista-do-periodo.css';

const curto = (key: string) => `${key.slice(8, 10)}/${key.slice(5, 7)}`;
const TITULO: Record<PeriodScope, string> = { week: 'Desta semana', month: 'Deste mês', year: 'Deste ano' };
const VAZIO: Record<PeriodScope, string> = { week: 'Nada para esta semana ainda.', month: 'Nada para este mês ainda.', year: 'Nada para este ano ainda.' };
const ESTADO: Record<PeriodHabitStatus['state'], string> = { antes: 'ainda não abriu', aberto: 'aberto', 'vence-hoje': 'vence hoje', atrasado: 'atrasado, sem custo' };

export type Linha =
  | { tipo: 'task'; id: string; titulo: string; feito: boolean; meta: string; task: Task }
  | { tipo: 'habit'; id: string; titulo: string; feito: boolean; meta: string; habit: Habit; status: PeriodHabitStatus }
  /** "A cada N dias, contando da última vez" (ADR-009): in the week it is due, until done. `feitoEm`: done inside this week. `modulo`: whose it is. */
  | { tipo: 'after'; id: string; titulo: string; feito: boolean; meta: string; habit: Habit; after: AfterHabitStatus; feitoEm: string | null; modulo?: CuidadoDoModulo };

/** The lines of a period list: its encargos (and carried-over ones) and its ciclos of 1× per period, pending first. Pure. */
export function linhasDoPeriodo(tasks: readonly Task[], habits: readonly Habit[], range: PeriodRange, today: string, espelhoItens: readonly ItemDoEspelho[] = []): Linha[] {
  const atual = range.start <= today && today <= range.end;
  const out: Linha[] = [];
  for (const task of tasksOfPeriod(tasks, range, today)) {
    const status = periodTaskStatus(task, today);
    out.push({ tipo: 'task', id: task.id, titulo: task.title, feito: task.isCompleted, task,
      meta: `Encargo${status?.when === 'anterior' && !task.isCompleted ? ` · veio de ${periodLabel(status.period)}` : ''}` });
  }
  for (const habit of habits) {
    if (!isPeriodHabit(habit) || habit.recurrenceConfig.per !== range.scope || (habit.sourceModule && habit.sourceModule !== MODULO_DO_COFRE && habit.sourceModule !== 'modulo_lacos' && habit.sourceModule !== 'modulo_arcadia')) continue;
    const status = periodHabitStatus(habit, today, range.start);
    if (!status) continue;
    const conta = status.times > 1 ? ` · ${Math.min(status.days.length, status.times)} de ${status.times}` : '';
    out.push({ tipo: 'habit', id: habit.id, titulo: habit.title, feito: !!status.doneOn, habit, status,
      meta: `${habit.sourceModule === MODULO_DO_COFRE ? 'Cofre' : habit.sourceModule === 'modulo_lacos' ? 'Laços' : habit.sourceModule === 'modulo_arcadia' ? 'Arcádia' : 'Ciclo'} · ${status.times > 1 ? `${status.times}× · ` : ''}${windowLabel(habit.recurrenceConfig)}${conta}${status.doneOn ? ` · feito em ${curto(status.doneOn)}` : atual ? ` · ${ESTADO[status.state]}` : ''}` });
  }
  if (range.scope === 'week') for (const habit of habits) {
    if (!isAfterHabit(habit)) continue;
    const modulo = habit.sourceModule ? cuidadoDoModulo(habit, espelhoItens) ?? undefined : undefined, { until, dueBy } = habit.recurrenceConfig;
    // Of a module: only the ones it lists here, and not after it was archived (its agenda ended, even if it was late).
    if (habit.sourceModule && (!modulo || until && until < today)) continue;
    let after = afterHabitStatus(habit, today);
    if (!after) continue;
    // Jardim (ADR-029): regar uma parte já conclui o dia, mas a linha fica enquanto faltar planta; `anchor` é o dia da primeira.
    const doJardim = modulo?.tipo === 'jardim', primeira = doJardim && habit.recurrenceConfig.anchor;
    if (primeira) after = { ...after, due: primeira, state: today < primeira ? 'antes' : today === primeira ? 'vence-hoje' : 'atrasado' };
    const feitoEm = (habit.completions ?? []).map(item => item.dateKey ?? toKey(item.completionDate)).filter((key): key is string => !!key && key >= range.start && key <= range.end && key <= today).sort().at(-1) ?? null;
    // This week: pending when due by Sunday; done when done this week and the next one is later. Another week: what falls in it.
    const pendente = atual ? after.due <= range.end : range.start > today && after.due >= range.start && after.due <= range.end;
    const feito = !!feitoEm && after.due > range.end;
    if (!pendente && !feito) continue;
    const quando = feito ? `feito em ${curto(feitoEm!)} · próxima ${curto(after.due)}` : !atual || after.state === 'antes' ? `vence ${curto(after.due)}` : after.state === 'vence-hoje' ? 'vence hoje' : `desde ${curto(after.due)}, sem custo`;
    out.push({ tipo: 'after', id: habit.id, titulo: habit.title, feito, habit, after, feitoEm, modulo,
      meta: doJardim ? `Jardim · ${!feito && atual && after.state !== 'antes' ? 'há plantas para cuidar hoje' : quando}` : `${modulo?.nome ?? 'Ciclo'} · ${!feito && dueBy && after.due === dueBy ? 'pelo uso' : `a cada ${after.every} dias, da última vez`} · ${quando}` });
  }
  return out.sort((a, b) => Number(a.feito) - Number(b.feito) || a.titulo.localeCompare(b.titulo, 'pt-BR'));
}

/**
 * The list of a week, month or year (ADR-009): the encargos with that period as deadline (and, in the
 * current period, the unfinished ones of earlier periods) and the ciclos of 1× per period. Outside the
 * day's list and the Harmonia; checking here pays like anywhere else. Only the current period can be checked.
 */
export function ListaDoPeriodo({ range, hoje = new Date(), compacta = false, soPendentes = false, guia = false }: {
  range: PeriodRange; hoje?: Date; compacta?: boolean;
  /** Corpo no estilo do guia (moldura e título ornado), para as telas do Temporal. */
  guia?: boolean;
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
  const cofreItens = useAppStore(state => state.cofreItens), espelhoItens = useAppStore(state => state.espelhoItens);
  const navigate = useNavigate();
  /** A conta de valor estimado (a luz) confirma o valor antes de marcar. */
  const [aConfirmar, setAConfirmar] = useState<{ conta: ItemDoCofre; periodo: string; valor: number } | null>(null);
  const linhas = useMemo(() => linhasDoPeriodo(tasks, habits, range, today, espelhoItens), [tasks, habits, range, today, espelhoItens]);

  const alternar = (linha: Linha) => {
    if (linha.tipo === 'task') {
      if (linha.feito) uncompleteTask(linha.id); else completeTask(linha.id);
      return;
    }
    if (linha.tipo === 'after' && linha.modulo) {
      try {
        const ida = alternarCuidadoDoModulo(linha, today, useAppStore.getState());
        if (ida?.aviso) toast(ida.aviso, { action: { label: 'Abrir', onClick: () => navigate(ida.rota) } });
        else if (ida) navigate(ida.rota);
      } catch (erro) { toast.error(mensagemDe(erro)); }
      return;
    }
    if (linha.tipo === 'after') {
      // Today's check is undone; a done line undoes its day this week; otherwise it is done today.
      if (linha.feitoEm && (linha.feitoEm === today || linha.feito)) uncompleteHabit(linha.id, dateOf(linha.feitoEm));
      else completeHabit(linha.id, linha.habit.plannedTimeMinutes ?? 0, hoje);
      return;
    }
    // Cofre: the check is the payment of that due date; unchecking gives the money back.
    const conta = linha.habit.sourceModule === MODULO_DO_COFRE && linha.habit.sourceRefId !== REVISAO ? cofreItens.find(item => item.id === linha.habit.sourceRefId) : undefined;
    if (conta) {
      const periodo = periodoDoCiclo(conta, dateOf(linha.status.window.start));
      const acoes = useAppStore.getState();
      try {
        if (linha.feito) { acoes.desfazerPagamento(conta.id, periodo); return; }
        const valor = ocorrencias(conta, linha.status.window.period.start, linha.status.window.period.end).at(0)?.valor ?? conta.valor;
        if (conta.estimado) setAConfirmar({ conta, periodo, valor });
        else pagarConta(conta, periodo, valor, today);
      } catch (erro) { toast.error(mensagemDe(erro)); }
      return;
    }
    // One check per day: today's is undone if there is one; otherwise it adds today, or (all done) undoes the last.
    const { days, doneOn } = linha.status;
    if (days.includes(today)) uncompleteHabit(linha.id, dateOf(today));
    else if (!doneOn) {
      completeHabit(linha.id, linha.habit.plannedTimeMinutes ?? 0, hoje);
      // Laços and Arcádia: the week only counts with a recorded moment.
      const [nome, rota] = linha.habit.sourceModule === 'modulo_lacos' ? ['no Laços', '/lacos'] : linha.habit.sourceModule === 'modulo_arcadia' ? ['na Arcádia', '/arcadia'] : [];
      if (rota && !useAppStore.getState().habits.find(item => item.id === linha.id)?.completions.some(item => keyOf(completionDay(item)) === today)) {
        toast(`Registre um momento ${nome} para concluir.`, { action: { label: 'Abrir', onClick: () => navigate(rota) } });
      }
    }
    else uncompleteHabit(linha.id, dateOf(days.at(-1)!));
  };
  function pagarConta(conta: ItemDoCofre, periodo: string, valor: number, dia: string) {
    const feito = useAppStore.getState().pagarNoCofre(conta.id, periodo, { valor, dia });
    avisarPagamento(conta.nome, feito.valor, () => navigate(enderecoDoPagamento(conta.id, periodo)));
  }
  return <>
    <VistaDoPeriodo range={range} today={today} linhas={linhas} compacta={compacta} soPendentes={soPendentes} guia={guia} onAlternar={alternar} />
    {aConfirmar && <JanelaValorEDia titulo={`Paguei ${aConfirmar.conta.nome}`} descricao="O valor muda todo mês: confirme quanto veio." acao="Paguei"
      valorInicial={aConfirmar.valor} diaInicial={today} aoFechar={() => setAConfirmar(null)}
      aoSalvar={(valor, dia) => pagarConta(aConfirmar.conta, aConfirmar.periodo, valor, dia)} />}
  </>;
}

/** What the list draws, from its lines. Pure: the store stays with `ListaDoPeriodo`. */
export function VistaDoPeriodo({ range, today, linhas, compacta = false, soPendentes = false, guia = false, onAlternar }: {
  range: PeriodRange; today: string; linhas: readonly Linha[]; compacta?: boolean; soPendentes?: boolean; guia?: boolean; onAlternar: (linha: Linha) => void;
}) {
  const id = useId();
  const atual = range.start <= today && today <= range.end;
  const pendentes = linhas.filter(linha => !linha.feito).length;
  // Pending now: not done, and not a ciclo whose window has not opened yet (the PSN in March).
  const mostradas = soPendentes ? linhas.filter(linha => !linha.feito && !(linha.tipo === 'habit' && linha.status.state === 'antes') && !(linha.tipo === 'after' && linha.after.state === 'antes')) : linhas;
  if (soPendentes && !mostradas.length) return null;

  const titulo = atual ? TITULO[range.scope] : `Lista do ${SCOPE_LABEL[range.scope].nome}`;
  const resumo = `${periodLabel(range)}${linhas.length ? ` · ${pendentes} ${pendentes === 1 ? 'pendente' : 'pendentes'}` : ''}`;
  const planejar = atual && <Link className={guia ? 'ds-botao' : 'lista-periodo-novo'} to="/invocar"><Plus size={16} aria-hidden="true" />Planejar {range.scope === 'week' ? 'a semana' : range.scope === 'month' ? 'o mês' : 'o ano'}</Link>;
  return <section className={guia ? 'lista-periodo ds-moldura' : 'lista-periodo ds-glass-float'} data-guia={guia || undefined} data-compacta={compacta || undefined} aria-labelledby={`${id}-titulo`}>
    {guia ? <>
      <h2 id={`${id}-titulo`} className="ds-titulo-ornado">{titulo}</h2>
      <p className="lista-periodo-periodo">{resumo}</p>
    </> : <header>
      <h3 id={`${id}-titulo`}>{titulo}</h3>
      <span>{resumo}</span>
    </header>}
    {mostradas.length ? <ul>{mostradas.map((linha, index) => { const soAbre = linha.tipo === 'after' ? linha.modulo?.soAbre : undefined; return <li key={`${linha.tipo}:${linha.id}`} data-feito={linha.feito || undefined} style={{ '--i': Math.min(index, 8) } as CSSProperties}>
      <button type="button" className="lista-periodo-check" aria-pressed={soAbre ? undefined : linha.feito} disabled={!atual}
        data-parcial={!linha.feito && linha.tipo === 'habit' && linha.status.days.length > 0 || undefined}
        aria-label={soAbre ? `${soAbre}: ${linha.titulo}` : `${linha.tipo === 'habit' && linha.status.days.includes(today) ? 'Desmarcar hoje em' : linha.feito ? 'Desmarcar' : linha.tipo === 'habit' && linha.status.times > 1 ? 'Marcar hoje em' : 'Concluir'} ${linha.titulo}`} onClick={() => onAlternar(linha)}>
        {linha.feito ? <Check size={16} aria-hidden="true" /> : soAbre ? <ArrowUpRight size={16} aria-hidden="true" /> : linha.tipo === 'habit' && linha.status.days.length > 0 && <span aria-hidden="true">{linha.status.days.length}</span>}
      </button>
      <span><strong>{linha.titulo}</strong><small>{linha.meta}</small></span>
    </li>; })}</ul> : guia ? <div className="ds-convite"><p className="lista-periodo-vazia">{VAZIO[range.scope]}</p></div> : <p className="lista-periodo-vazia">{VAZIO[range.scope]}</p>}
    {planejar}
    {!compacta && <p className="lista-periodo-nota">Fora do dia impecável. Encargo planejado com antecedência rende Ar (Clareza do Planejamento).</p>}
  </section>;
}
