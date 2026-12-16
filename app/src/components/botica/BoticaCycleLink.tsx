import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import type { Habit } from '@/types';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { UNIDADE_DOSE } from '@/lib/botica/itens';
import '@/pages/botica.css';
import { NOME_DA_BOTICA } from '@/lib/botica/nome';

/** In Ciclos, the Botica cycle shows "1/2" doses and opens the module (the doses are marked there). */
export function BoticaCycleLink({ habit, date }: { habit: Habit; date: Date }) {
  const key = dailyDateKey(date);
  const target = habit.dailyTracking?.target ?? 0;
  const taken = (habit.dailyEntries ?? []).filter(entry => entry.dateKey === key && entry.unit === UNIDADE_DOSE).length;
  return <div className="botica-ciclo botica">
    <span><strong>{taken}/{target}</strong> {target === 1 ? 'dose' : 'doses'}</span>
    <Link className="ds-elo" to="/botica">Abrir {NOME_DA_BOTICA}<ArrowUpRight size={16} aria-hidden="true" /></Link>
  </div>;
}
