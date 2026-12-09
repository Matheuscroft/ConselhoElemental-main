import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { chaveDoDia, janelaDosTurnos, previstoDoDia } from '@/lib/oficio/jornada';
import { useAppStore } from '@/stores/appStore';
import type { Habit } from '@/types';
import { PontoDoOficio } from './PontoDoOficio';
import '@/pages/oficio.css';

const MOTIVOS: Record<string, string> = {
  folga: 'Folga', feriado: 'Feriado', ferias: 'Férias', afastamento: 'Afastamento',
  'antes-do-cadastro': 'Antes do cadastro', encerrado: 'Ofício encerrado', 'sem-turno': 'Sem turno neste dia',
};

/** Em Ciclos, o ciclo do ofício mostra a janela do dia (09:00–12:00 · 13:00–18:00) e o ponto. Marcar o ciclo sem bater ponto credita a jornada prevista. */
export function OficioDoCiclo({ habit, date }: { habit: Habit; date: Date }) {
  const oficio = useAppStore(state => state.workJobs.find(item => item.id === habit.sourceRefId));
  const excecoes = useAppStore(state => state.workExceptions);
  if (!oficio) return null;
  const dia = chaveDoDia(date), previsto = previstoDoDia(oficio, excecoes, dia), hoje = dia === chaveDoDia(new Date());
  return <div className="oficio oficio-ciclo">
    <p className="oficio-janela">{previsto.turnos.length ? janelaDosTurnos(previsto.turnos) : (previsto.feriado ? `Feriado: ${previsto.feriado}` : MOTIVOS[previsto.motivo ?? 'sem-turno'])}</p>
    {previsto.turnos.length > 0 && <p className="oficio-dica">Sem bater ponto, marcar o ciclo conta a jornada prevista do dia.</p>}
    {hoje && <PontoDoOficio oficioId={oficio.id} />}
    <Link className="ds-elo" to={`/oficio?id=${oficio.id}`}>Abrir o Ofício<ArrowUpRight size={14} aria-hidden="true" /></Link>
  </div>;
}
