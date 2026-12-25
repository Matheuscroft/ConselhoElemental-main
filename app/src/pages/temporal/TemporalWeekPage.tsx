import { useMemo, type CSSProperties } from 'react';
import { Abas } from '@/components/ui/Abas';
import { ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { addDays, buildTemporalCommitments, buildTemporalEvents, endOfWeek, getWeekMetrics, startOfWeek, toDayStamp, useWeekStartsOnPreference } from '@/lib/temporal';
import { TemporalLayout } from '@/pages/temporal/TemporalLayout';
import { TemporalDayAgenda } from '@/components/temporal/TemporalDayAgenda';
import { useTemporalView } from '@/components/temporal/useTemporalView';
import { useDirecao } from '@/components/temporal/useDirecao';
import { useElementosDosDias } from '@/components/temporal/useElementosDosDias';
import { elementoDominante } from '@/components/temporal/elementos-dos-dias';
import { Contagem } from '@/components/motion/Contagem';
import { dateToInput } from '@/lib/temporal/recurrence';
import { ListaDoPeriodo } from '@/components/temporal/ListaDoPeriodo';
import { SemanaInteira } from '@/components/temporal/SemanaInteira';
import { VoltaAoAgora } from '@/components/temporal/VoltaAoAgora';
import { periodOf } from '@/lib/temporal/periodo';

const formatDate = (date: Date) => date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });

export const TemporalWeekPage = () => {
  const { anchorDate, selectedDayStamp, setAnchorDate, setSelectedDayStamp, returnTo } = useTemporalView('week', true);
  const { weekStartsOn, setWeekStartsOn } = useWeekStartsOnPreference();
  const tasks = useAppStore((state) => state.tasks);
  const commitments = useAppStore((state) => state.commitments);
  const habits = useAppStore((state) => state.habits);
  const preservados = useAppStore(state => state.user.pontosPreservados);
  const cycleSequences = useAppStore((state) => state.cycleSequences);
  const projects = useAppStore((state) => state.projects);
  const quests = useAppStore((state) => state.quests);
  const streak = useAppStore((state) => state.user.streak);
  const snapshot = useMemo(() => ({ tasks, habits, cycleSequences, projects, quests, commitments, preservados }), [tasks, habits, cycleSequences, projects, quests, commitments, preservados]);
  const events = useMemo(() => buildTemporalEvents(snapshot), [snapshot]);
  const weekCommitments = useMemo(() => buildTemporalCommitments(snapshot, startOfWeek(anchorDate, weekStartsOn), endOfWeek(anchorDate, weekStartsOn)), [anchorDate, snapshot, weekStartsOn]);
  const interval = useMemo(() => getWeekMetrics(events, weekCommitments, anchorDate, weekStartsOn), [anchorDate, events, weekCommitments, weekStartsOn]);
  const selected = interval.days.find(day => day.dayStamp === selectedDayStamp) ?? interval.days.find(day => day.dayStamp === toDayStamp(anchorDate)) ?? interval.days[0];
  const today = toDayStamp(new Date());
  const anoDaSemana = interval.start.getFullYear() === interval.end.getFullYear() ? String(interval.start.getFullYear()) : `${interval.start.getFullYear()} / ${interval.end.getFullYear()}`;
  const elementos = useElementosDosDias();
  const direcao = useDirecao(dateToInput(interval.start));
  const dayEvents = events.filter(event => event.dayStamp === selected?.dayStamp);
  const dayCommitments = weekCommitments.filter(item => item.dayStamp === selected?.dayStamp);
  // The list of the week (ADR-009) is Monday to Sunday: the one holding the middle of the week on screen.
  const semana = useMemo(() => periodOf('week', addDays(interval.start, 3)), [interval.start]);

  return <TemporalLayout className="temporal-week-view" title="Temporal - Semana" subtitle="Escolha um dia e encontre seu próximo passo.">
    <section className="temporal-semana-fios ds-moldura" aria-label="A semana">
    <div className="temporal-period-controls" aria-label="Escolher semana">
      <button type="button" className="ds-botao" data-tipo="secundario" data-icone="" aria-label="Semana anterior" onClick={() => setAnchorDate(addDays(anchorDate, -7))}><ChevronLeft size={20} aria-hidden="true" /></button>
      <div><strong>{formatDate(interval.start)} a {formatDate(interval.end)}</strong><VoltaAoAgora agora={selected?.dayStamp === today} texto="Esta semana" antes={interval.days.some(day => day.dayStamp === today) ? 'Esta semana' : anoDaSemana} aoVoltar={() => setSelectedDayStamp(Date.now())} /></div>
      <button type="button" className="ds-botao" data-tipo="secundario" data-icone="" aria-label="Próxima semana" onClick={() => setAnchorDate(addDays(anchorDate, 7))}><ChevronRight size={20} aria-hidden="true" /></button>
    </div>
    <div className="temporal-week-options">
      <div className="temporal-filtro"><span id="temporal-inicio-semana">Semana começa em</span><Abas rotulo="Semana começa em" base="temporal-inicio-semana" abas={[{ id: '0', rotulo: 'Domingo' }, { id: '1', rotulo: 'Segunda' }]} ativa={String(weekStartsOn)} aoMudar={v => setWeekStartsOn(Number(v) as 0 | 1)} /></div>
    </div>
    <div className="temporal-week-days" key={dateToInput(interval.start)} data-direcao={direcao} data-tear role="group" aria-label="Dias da semana">
      {interval.days.map((day, index) => {
        const total = Math.max(day.commitmentsCount, day.totalCompleted);
        const dominante = elementoDominante(elementos.get(day.dayStamp));
        return <button key={day.dayStamp} type="button" aria-pressed={selected?.dayStamp === day.dayStamp} aria-current={day.dayStamp === today ? 'date' : undefined}
          aria-controls="temporal-selected-day" aria-label={`${day.date.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}, ${day.commitmentsCount} na agenda, ${day.totalCompleted} registros de conclusão`}
          data-tempo={day.dayStamp === today ? 'hoje' : (day.dayStamp ?? 0) < (today ?? 0) ? 'passado' : 'futuro'} style={{ '--parte': total > 0 ? (day.totalCompleted / total).toFixed(3) : '0', '--i': index } as CSSProperties}
          onClick={() => setSelectedDayStamp(day.dayStamp)}>
          <span className="temporal-fio-dia">{day.date.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</span>
          <span className="temporal-fio" aria-hidden="true"><i className="temporal-fio-tinta" data-element={dominante} /></span>
          <span className="temporal-fio-base" aria-hidden="true" />
          <strong className="temporal-fio-numero">{day.date.getDate()}</strong>
          <small aria-hidden="true">{day.commitmentsCount > 0 ? day.commitmentsCount : '\u00a0'}</small>
        </button>;
      })}
    </div>
    <p className="temporal-legenda">A altura do fio mostra o que foi concluído do que estava na agenda; o número abaixo é a agenda do dia.</p>
    </section>
    <div className="temporal-semana-planejada">
      <ListaDoPeriodo range={semana} guia />
      <SemanaInteira days={interval.days.filter((day): day is typeof day & { dayStamp: number } => day.dayStamp != null)} commitments={weekCommitments} events={events}
        today={today} onEscolher={setSelectedDayStamp} returnTo={returnTo} />
    </div>
    {selected && <section id="temporal-selected-day" className="temporal-selected-day ds-moldura" aria-labelledby="temporal-selected-heading">
      <div className="temporal-troca" key={selected.dayStamp}>
        <header><h2 id="temporal-selected-heading" className="ds-titulo-ornado" aria-live="polite">{selected.date.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</h2><p>{selected.dayStamp === today ? 'Hoje' : 'Seu dia em foco'}</p></header>
        <TemporalDayAgenda date={selected.date} events={dayEvents} commitments={dayCommitments} returnTo={returnTo} />
      </div>
    </section>}
    <details className="temporal-week-summary ds-moldura"><summary><h2 className="ds-titulo-ornado">Resumo da semana</h2><ChevronDown size={18} aria-hidden="true" /></summary>
      <dl><div><dt>Encargos concluídos</dt><dd><Contagem valor={interval.totals.completedTasks} /></dd></div><div><dt>Ciclos concluídos</dt><dd><Contagem valor={interval.totals.completedHabits} /></dd></div><div><dt>Pontos registrados</dt><dd><Contagem valor={interval.totals.score} formatar={(valor) => valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} /></dd></div><div><dt>Constância do personagem</dt><dd><Contagem valor={streak} /></dd></div></dl>
    </details>
  </TemporalLayout>;
};
