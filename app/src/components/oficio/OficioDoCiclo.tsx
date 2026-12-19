import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { chaveDoDia, janelaDosTurnos, previstoDoDia } from '@/lib/oficio/jornada';
import { oficioEmFolga } from '@/stores/app/oficio';
import { useAppStore } from '@/stores/appStore';
import { useCalendarioLocal } from './useCalendarioLocal';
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
  useCalendarioLocal();
  if (!oficio) return null;
  const dia = chaveDoDia(date), previsto = previstoDoDia(oficio, excecoes, dia), hoje = dia === chaveDoDia(new Date());
  const folga = oficioEmFolga(useAppStore.getState(), habit, date);
  // "Eu trabalho hoje" num feriado vira um dia comum; enquanto nada foi registrado, dá para voltar a folga.
  const trabalhoNoFeriado = excecoes.filter(item => item.oficioId === oficio.id && item.tipo === 'feriado' && item.trabalha && item.de <= dia && dia <= item.ate);
  const jaTrabalhou = habit.completions.some(item => item.dateKey === dia) || useAppStore.getState().workShifts.some(item => item.oficioId === oficio.id && item.dia === dia);
  if (folga) return <div className="oficio oficio-ciclo oficio-folga">
    <p className="oficio-janela">{previsto.feriado ? `Feriado: ${previsto.feriado}. Folga.` : `${MOTIVOS[previsto.motivo ?? 'folga']}. Folga.`}</p>
    <p className="oficio-dica">Sem trabalho previsto: nada para marcar e nada conta como falta. Se for trabalhar, é só avisar.</p>
    {previsto.motivo === 'feriado' && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => {
      try { useAppStore.getState().addExcecao(oficio.id, { tipo: 'feriado', de: dia, ate: dia, trabalha: true, ...(previsto.feriado ? { nome: previsto.feriado } : {}) }); } catch { /* o dia já tem a exceção */ }
    }}>Eu trabalho hoje</button>}
    <Link className="ds-elo" to={`/oficio?id=${oficio.id}`}>Abrir o Ofício<ArrowUpRight size={14} aria-hidden="true" /></Link>
  </div>;
  return <div className="oficio oficio-ciclo">
    <p className="oficio-janela">{previsto.turnos.length ? janelaDosTurnos(previsto.turnos) : (previsto.feriado ? `Feriado: ${previsto.feriado}` : MOTIVOS[previsto.motivo ?? 'sem-turno'])}</p>
    {previsto.turnos.length > 0 && <p className="oficio-dica">Sem bater ponto, marcar o ciclo conta a jornada prevista do dia.</p>}
    {hoje && <PontoDoOficio oficioId={oficio.id} />}
    {trabalhoNoFeriado.length > 0 && !jaTrabalhou && <button type="button" className="ds-elo" onClick={() => trabalhoNoFeriado.forEach(item => useAppStore.getState().removeExcecao(item.id))}>Voltar a folga</button>}
    <Link className="ds-elo" to={`/oficio?id=${oficio.id}`}>Abrir o Ofício<ArrowUpRight size={14} aria-hidden="true" /></Link>
  </div>;
}
