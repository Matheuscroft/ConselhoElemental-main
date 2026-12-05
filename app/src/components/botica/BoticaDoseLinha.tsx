import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import type { Habit } from '@/types';
import { useAppStore } from '@/stores/appStore';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { readBoticaSettings, unidadeDe, type HorarioBotica, type ItemBotica } from '@/lib/botica/itens';
import { ACENTO, AURA, TINTA } from '@/lib/design/palette';
import { CorpoDaConta, FitaDaConta } from '@/components/cycles/ContaDoFio';
import { semanaDoCiclo } from '@/components/cycles/conta-do-fio';
import '@/pages/botica.css';

export interface LinhaDeDose { habit: Habit; item: ItemBotica; horario: HorarioBotica }

/** Visão Horário dos Ciclos: o ciclo de um item vira uma linha por dose, cada uma no seu horário. */
export function linhasDeDose(habit: Habit, botica: unknown): LinhaDeDose[] {
  const item = readBoticaSettings(botica).itens.find(entry => entry.id === habit.sourceRefId);
  return item ? item.horarios.map(horario => ({ habit, item, horario })) : [];
}

export const doseTomada = (linha: LinhaDeDose, date: Date) =>
  (linha.habit.dailyEntries ?? []).some(entry => entry.dateKey === dailyDateKey(date) && entry.doseId === linha.horario.id);

/** A dose com o formato de um ciclo comum: o mesmo cartão (selo de segurar, semana, ofensiva), que abre para os detalhes. */
export function BoticaDoseLinha({ linha, date }: { linha: LinhaDeDose; date: Date }) {
  const take = useAppStore(state => state.takeBoticaDose), undo = useAppStore(state => state.undoBoticaDose);
  const [aberta, setAberta] = useState(false);
  const { habit, item, horario } = linha, tomada = doseTomada(linha, date);
  const element = habit.elementId, idCorpo = `dose-${item.id}-${horario.id}`;
  const agir = (acao: () => void) => { try { acao(); } catch { /* a dose não está mais na agenda */ } };
  return <div className="cycle-routine-card cyc-conta ds-pane material-pedra relative" data-completed={tomada} data-element={element}
    data-aberta={aberta ? '' : undefined} data-luz
    style={{ '--cyc-acento': ACENTO[element], '--cyc-tinta': TINTA[element], '--cyc-aura': AURA[element], '--cycle-accent': 'var(--cyc-acento)' } as React.CSSProperties}>
    <span className="cycle-luz" aria-hidden="true" />
    <FitaDaConta element={element} titulo={`${item.nome} · ${horario.hora}`} concluido={tomada} aberta={aberta} idDoCorpo={idCorpo}
      semana={semanaDoCiclo(habit.completions, date)} ofensiva={habit.streak || 0}
      onAlternar={() => setAberta(valor => !valor)}
      onConcluir={() => agir(() => { take(item.id, horario.id, date); })} onDesfazer={() => agir(() => undo(item.id, horario.id, date))} />
    {aberta && <CorpoDaConta id={idCorpo}>
      <p className="cyc-aberta-descricao">{horario.dose.toLocaleString('pt-BR')} {unidadeDe(item.forma, horario.dose)}{item.concentracao ? ` · ${item.concentracao}` : ''}
        {item.instrucoes ? ` · ${item.instrucoes}` : ''}</p>
      <div className="botica-ciclo botica"><span>Cada dose marcada conta para o ciclo do dia.</span>
        <Link className="ds-elo" to="/botica">Abrir Botica<ArrowUpRight size={16} aria-hidden="true" /></Link></div>
    </CorpoDaConta>}
  </div>;
}
