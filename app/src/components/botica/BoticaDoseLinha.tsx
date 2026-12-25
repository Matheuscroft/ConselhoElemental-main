import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import type { Habit } from '@/types';
import { useAppStore } from '@/stores/appStore';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { readBoticaSettings, unidadeDe, type HorarioBotica, type ItemBotica } from '@/lib/botica/itens';
import { horariosNoDia } from '@/lib/botica/fases';
import { ACENTO, AURA, TINTA } from '@/lib/design/palette';
import { CorpoDaConta, FitaDaConta } from '@/components/cycles/ContaDoFio';
import { CartaoDetalhado, CartaoLinha, estiloDoElemento } from '@/components/cycles/CartaoDoCiclo';
import { modeloDaDose, type AreaDoModelo } from '@/components/cycles/cycle-card-model';
import type { CycleDensity } from '@/components/cycles/cycle-density';
import { semanaDoCiclo } from '@/components/cycles/conta-do-fio';
import '@/pages/botica.css';
import { NOME_DA_BOTICA } from '@/lib/botica/nome';

export interface LinhaDeDose { habit: Habit; item: ItemBotica; horario: HorarioBotica }

/** Visão Horário dos Ciclos: o ciclo de um item vira uma linha por dose, cada uma no seu horário. */
export function linhasDeDose(habit: Habit, botica: unknown, date: Date): LinhaDeDose[] {
  const item = readBoticaSettings(botica).itens.find(entry => entry.id === habit.sourceRefId);
  return item ? horariosNoDia(item, dailyDateKey(date)).map(horario => ({ habit, item, horario })) : [];
}

export const doseTomada = (linha: LinhaDeDose, date: Date) =>
  (linha.habit.dailyEntries ?? []).some(entry => entry.dateKey === dailyDateKey(date) && entry.doseId === linha.horario.id);

/** "1 comprimido · 500 mg · em jejum": o que a dose é, para o corpo do cartão. */
export const textoDaDose = ({ item, horario }: LinhaDeDose) =>
  `${horario.dose.toLocaleString('pt-BR')} ${unidadeDe(item.forma, horario.dose)}${item.concentracao ? ` · ${item.concentracao}` : ''}${item.instrucoes ? ` · ${item.instrucoes}` : ''}`;

/** A dose na densidade escolhida: na Conta, a fita de sempre; no Detalhado e na Linha, um cartão com checkbox. */
export function BoticaDoseCartao({ densidade, areaDe, ...props }: { linha: LinhaDeDose; date: Date; densidade: CycleDensity; areaDe: (id: string | null | undefined) => AreaDoModelo | undefined }) {
  return densidade === 'conta' ? <BoticaDoseLinha {...props} /> : <DoseComCheckbox {...props} densidade={densidade} areaDe={areaDe} />;
}

function DoseComCheckbox({ linha, date, densidade, areaDe }: { linha: LinhaDeDose; date: Date; densidade: 'detalhado' | 'linha'; areaDe: (id: string | null | undefined) => AreaDoModelo | undefined }) {
  const take = useAppStore(state => state.takeBoticaDose), undo = useAppStore(state => state.undoBoticaDose);
  const [aberta, setAberta] = useState(false);
  const { habit, item, horario } = linha;
  const modelo = modeloDaDose({ habit, nome: item.nome, hora: horario.hora, quantidade: `${horario.dose.toLocaleString('pt-BR')} ${unidadeDe(item.forma, horario.dose)}`, detalhe: textoDaDose(linha), tomada: doseTomada(linha, date) }, { areaDe });
  const agir = (acao: () => void) => { try { acao(); } catch { /* a dose não está mais na agenda */ } };
  const acoes = { onMarcar: () => agir(() => { take(item.id, horario.id, date); }), onDesmarcar: () => agir(() => undo(item.id, horario.id, date)) };
  const pecas = { contador: <div className="botica-ciclo botica"><span>Cada dose marcada conta para o ciclo do dia.</span>
    <Link className="ds-elo" to="/botica">Abrir {NOME_DA_BOTICA}<ArrowUpRight size={16} aria-hidden="true" /></Link></div> };
  const idCorpo = `dose-${item.id}-${horario.id}`;
  return <div className={`cycle-routine-card ${densidade === 'linha' ? 'cyc-linha' : 'cyc-detalhado ds-runa'} ds-pane material-pedra relative`}
    data-completed={modelo.concluido} data-element={modelo.elemento} data-densidade={densidade} data-aberta={aberta && densidade === 'linha' ? '' : undefined} data-luz
    style={estiloDoElemento(modelo.elemento)}>
    <span className="cycle-luz" aria-hidden="true" />
    {densidade === 'linha'
      ? <CartaoLinha modelo={modelo} pecas={pecas} acoes={acoes} aberta={aberta} idCorpo={idCorpo} onAlternar={() => setAberta(valor => !valor)} />
      : <CartaoDetalhado modelo={modelo} pecas={pecas} acoes={acoes} />}
  </div>;
}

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
      <p className="cyc-aberta-descricao">{textoDaDose(linha)}</p>
      <div className="botica-ciclo botica"><span>Cada dose marcada conta para o ciclo do dia.</span>
        <Link className="ds-elo" to="/botica">Abrir {NOME_DA_BOTICA}<ArrowUpRight size={16} aria-hidden="true" /></Link></div>
    </CorpoDaConta>}
  </div>;
}
