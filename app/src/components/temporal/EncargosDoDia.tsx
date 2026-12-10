import { useId, useMemo, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import type { Task } from '@/types';
import { operationalDateKey } from '@/lib/temporal/recurrence';
import { keyOf } from '@/lib/temporal/periodo';
import './lista-do-periodo.css';

/** How many late encargos the Ciclos page shows; the rest are in Encargos. */
export const MAX_ATRASADOS = 5;

const curto = (key: string) => `${key.slice(8, 10)}/${key.slice(5, 7)}`;
const diaDe = (task: Pick<Task, 'dueDate' | 'dueScope'>): string | null => {
  // An encargo of a week, month or year has no day (ADR-009): it is in the period lists.
  if (task.dueScope === 'week' || task.dueScope === 'month' || task.dueScope === 'year') return null;
  try { return operationalDateKey(task.dueDate as Date | string | null | undefined); } catch { return null; }
};

export interface LinhaDoDia { id: string; titulo: string; feito: boolean; dia: string; atrasado: boolean }

/**
 * The encargos of a day for the Ciclos page (Matheus, 10/12/2026): the ones with that day as deadline, done or not, the
 * same the day close counts as due. On today also the undone ones of earlier days, the latest first, up to
 * `MAX_ATRASADOS`; `outros` counts the rest. Pure.
 */
export function encargosDoDia(tasks: readonly Task[], dia: string, hoje: string): { linhas: LinhaDoDia[]; outros: number } {
  const doDia: LinhaDoDia[] = [], atrasados: LinhaDoDia[] = [];
  for (const task of tasks) {
    const key = diaDe(task);
    if (!key) continue;
    if (key === dia) doDia.push({ id: task.id, titulo: task.title, feito: !!task.isCompleted, dia: key, atrasado: false });
    else if (dia === hoje && key < hoje && !task.isCompleted) atrasados.push({ id: task.id, titulo: task.title, feito: false, dia: key, atrasado: true });
  }
  doDia.sort((a, b) => Number(a.feito) - Number(b.feito) || a.titulo.localeCompare(b.titulo, 'pt-BR'));
  atrasados.sort((a, b) => b.dia.localeCompare(a.dia) || a.titulo.localeCompare(b.titulo, 'pt-BR'));
  return { linhas: [...doDia, ...atrasados.slice(0, MAX_ATRASADOS)], outros: Math.max(0, atrasados.length - MAX_ATRASADOS) };
}

/** The block on the Ciclos page: the encargos of the chosen day, apart from the ciclos. Nothing when there is none. */
export function EncargosDoDia({ data, hoje = new Date() }: { data: Date; hoje?: Date }) {
  const tasks = useAppStore(state => state.tasks);
  const completeTask = useAppStore(state => state.completeTask);
  const uncompleteTask = useAppStore(state => state.uncompleteTask);
  const dia = keyOf(data), today = keyOf(hoje);
  const { linhas, outros } = useMemo(() => encargosDoDia(tasks, dia, today), [tasks, dia, today]);
  return <VistaEncargosDoDia dia={dia} hoje={today} linhas={linhas} outros={outros}
    onAlternar={(linha) => { if (linha.feito) uncompleteTask(linha.id); else completeTask(linha.id); }} />;
}

/** What the block draws. Pure: the store stays with `EncargosDoDia`. */
export function VistaEncargosDoDia({ dia, hoje, linhas, outros, onAlternar }: {
  dia: string; hoje: string; linhas: readonly LinhaDoDia[]; outros: number; onAlternar: (linha: LinhaDoDia) => void;
}) {
  const id = useId();
  if (!linhas.length) return null;
  const pendentes = linhas.filter(linha => !linha.feito).length;
  return <section className="lista-periodo encargos-do-dia ds-glass-float" data-compacta aria-labelledby={`${id}-titulo`}>
    <header>
      <h3 id={`${id}-titulo`}>{dia === hoje ? 'Encargos de hoje' : `Encargos de ${curto(dia)}`}</h3>
      <span>{pendentes ? `${pendentes} ${pendentes === 1 ? 'pendente' : 'pendentes'}` : 'tudo feito'}</span>
    </header>
    <ul>{linhas.map((linha, index) => <li key={linha.id} data-feito={linha.feito || undefined} style={{ '--i': Math.min(index, 8) } as CSSProperties}>
      <button type="button" className="lista-periodo-check" aria-pressed={linha.feito}
        aria-label={`${linha.feito ? 'Desmarcar' : 'Concluir'} ${linha.titulo}`} onClick={() => onAlternar(linha)}>
        {linha.feito && <Check size={16} aria-hidden="true" />}
      </button>
      <span><strong>{linha.titulo}</strong><small>{linha.atrasado ? `Encargo · era para ${curto(linha.dia)}` : 'Encargo · feito uma vez só'}</small></span>
    </li>)}</ul>
    {outros > 0 && <Link className="lista-periodo-novo" to="/rituais">Mais {outros} {outros === 1 ? 'atrasado' : 'atrasados'} em Encargos</Link>}
  </section>;
}
