import { Check, Undo2 } from 'lucide-react';
import type { Habit } from '@/types';
import { useAppStore } from '@/stores/appStore';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { formaDe, readBoticaSettings, type HorarioBotica, type ItemBotica } from '@/lib/botica/itens';
import '@/pages/botica.css';

export interface LinhaDeDose { habit: Habit; item: ItemBotica; horario: HorarioBotica }

/** Visão Horário dos Ciclos: o ciclo de um item vira uma linha por dose, cada uma no seu horário. */
export function linhasDeDose(habit: Habit, botica: unknown): LinhaDeDose[] {
  const item = readBoticaSettings(botica).itens.find(entry => entry.id === habit.sourceRefId);
  return item ? item.horarios.map(horario => ({ habit, item, horario })) : [];
}

export const doseTomada = (linha: LinhaDeDose, date: Date) =>
  (linha.habit.dailyEntries ?? []).some(entry => entry.dateKey === dailyDateKey(date) && entry.doseId === linha.horario.id);

export function BoticaDoseLinha({ linha, date }: { linha: LinhaDeDose; date: Date }) {
  const take = useAppStore(state => state.takeBoticaDose), undo = useAppStore(state => state.undoBoticaDose);
  const { item, horario } = linha, tomada = doseTomada(linha, date);
  return <div className="botica-ciclo botica" data-estado={tomada ? 'tomada' : 'pendente'}>
    <span><strong>{item.nome}</strong> <small>{horario.hora} · {horario.dose.toLocaleString('pt-BR')} {formaDe(item.forma).unidade}</small></span>
    <button type="button" className="ds-elo" aria-label={`${tomada ? 'Desfazer' : 'Marcar'} ${item.nome} das ${horario.hora}`}
      onClick={() => { try { if (tomada) undo(item.id, horario.id, date); else take(item.id, horario.id, date); } catch { /* a dose não está mais na agenda */ } }}>
      {tomada ? <Undo2 size={16} aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}{tomada ? 'Desfazer' : 'Tomei'}
    </button>
  </div>;
}
