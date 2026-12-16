import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { CICLO_DE_AULAS } from '@/stores/app/liceu';
import type { Habit } from '@/types';
import { AulasDoDia } from './AulasDoDia';
import { EstudoDoDia } from './EstudoDoDia';

/** Em Ciclos: o cartão único das aulas do dia, ou o da sessão de estudo. */
export function LiceuDoCiclo({ habit, date }: { habit: Habit; date: Date }) {
  return <div className="liceu">
    {habit.sourceRefId === CICLO_DE_AULAS ? <AulasDoDia date={date} /> : <EstudoDoDia date={date} />}
    <Link className="ds-elo" to="/liceu">Abrir o Liceu<ArrowUpRight size={14} aria-hidden="true" /></Link>
  </div>;
}
