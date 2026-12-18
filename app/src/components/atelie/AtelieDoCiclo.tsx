import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import type { Habit } from '@/types';
import { SessoesDoDia } from './SessoesDoDia';

/** Em Ciclos: o cartão da arte, com as sessões do dia. */
export function AtelieDoCiclo({ habit, date }: { habit: Habit; date: Date }) {
  const arteId = habit.sourceRefId ?? '';
  return <div className="liceu atelie">
    <SessoesDoDia arteId={arteId} date={date} />
    <Link className="ds-elo" to={`/atelie/${arteId}`}>Abrir a arte<ArrowUpRight size={14} aria-hidden="true" /></Link>
  </div>;
}
