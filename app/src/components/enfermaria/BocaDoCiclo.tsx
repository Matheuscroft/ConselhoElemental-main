import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cuidadoDoCiclo } from '@/lib/enfermaria/rotina-da-boca';
import type { Habit } from '@/types';
import { Vezes } from './Vezes';
import '@/pages/boca.css';

/** No cartão do ciclo: as vezes do dia, para marcar uma a uma, e o caminho para a boca. */
export function BocaDoCiclo({ habit, date }: { habit: Habit; date: Date }) {
  const cuidado = cuidadoDoCiclo(habit);
  if (!cuidado) return null;
  return <div className="boca-no-ciclo elemental-system">
    <Vezes habit={habit} cuidado={cuidado} dia={date} />
    <Link className="ds-elo" to="/enfermaria/boca">Abrir a Boca<ArrowUpRight size={16} aria-hidden="true" /></Link>
  </div>;
}
