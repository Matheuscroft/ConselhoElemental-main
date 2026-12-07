import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import type { Habit } from '@/types';
import { dailyDateKey, dailyQuantity } from '@/lib/cycles/daily-tracking';
import { UNIDADE_AGUA, metaDoDia } from '@/lib/hidratacao/meta';
import '@/pages/hidratacao.css';

const ml = (value: number) => `${value.toLocaleString('pt-BR')} ml`;

/** In Ciclos, the Hidratação cycle shows the day's water and opens the module (its records live there). */
export function HydrationCycleLink({ habit, date }: { habit: Habit; date: Date }) {
  // A past day is compared with the goal that held on it, not with today's.
  const target = metaDoDia(habit.dailyEntries ?? [], dailyDateKey(date)) ?? habit.dailyTracking?.target ?? 0;
  const { total } = dailyQuantity(habit.dailyEntries ?? [], date, UNIDADE_AGUA);
  return <div className="hidra-ciclo hidratacao">
    <span><strong>{ml(total)}</strong> de {ml(target)}</span>
    <Link className="ds-elo" to="/hidratacao">Abrir Hidratação<ArrowUpRight size={16} aria-hidden="true" /></Link>
  </div>;
}
