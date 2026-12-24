import { useId, type CSSProperties } from 'react';
import type { DayPeriod, RecurrenceConfig, RecurrenceType } from '@/types';
import { CarrosselDeHora } from '@/components/ui/CarrosselDeHora';
import { Seletor } from '@/components/ui/Seletor';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { DAY_PERIODS, cyclePeriod, cycleTimeLabel, isValidCycleTime } from './cycle-time';
import { defaultRecurrenceConfig } from '@/lib/temporal/recurrence';
import { timesOf, windowLabel } from '@/lib/temporal/periodo';
import type { PeriodScope } from '@/types';
import './recurrence-editor.css';

export interface RecurrenceEditorValue { type: RecurrenceType; config: RecurrenceConfig }
const names = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const TIPOS: ReadonlyArray<{ type: RecurrenceType; rotulo: string }> = [
  { type: 'DAILY', rotulo: 'Diário' }, { type: 'WEEKLY', rotulo: 'Semanal' }, { type: 'MONTHLY', rotulo: 'Mensal' }, { type: 'YEARLY', rotulo: 'Anual' }, { type: 'INTERVAL', rotulo: 'A cada N' },
  { type: 'PERIOD', rotulo: 'Por período' },
];
const opcoesPeriodo = [{ valor: '', rotulo: 'Sem horário' }, ...DAY_PERIODS.map(period => ({ valor: String(period.id), rotulo: period.label }))];
const PERIODOS: ReadonlyArray<{ per: PeriodScope; rotulo: string }> = [{ per: 'week', rotulo: 'Semana' }, { per: 'month', rotulo: 'Mês' }, { per: 'year', rotulo: 'Ano' }];
/** Up to five choices in one row; six become two rows of three (a phone has no room for six). */
const grade = (index: number, total: number): CSSProperties => {
  const cols = total > 5 ? 3 : total;
  return { '--rec-i': index, '--rec-n': total, '--rec-cols': cols, '--rec-rows': Math.ceil(total / cols), '--rec-x': index % cols, '--rec-y': Math.floor(index / cols) } as CSSProperties;
};
const months = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const opcoesMes = months.map((name, index) => ({ valor: String(index + 1), rotulo: name }));

/** One line in the user's words for what the schedule does ("Seg · Qua · Sex", "Todo dia 15"), for previews. Pure: reads the value only. */
export function resumoDaAgenda(value: RecurrenceEditorValue, referenceDate: Date = new Date()): string {
  const { type, config } = value;
  const hora = cycleTimeLabel(config);
  const pausa = config.onDays && config.restDays ? `, ${config.onDays} ${config.onDays === 1 ? 'dia' : 'dias'} com e ${config.restDays} sem` : '';
  const ate = `${type === 'DAILY' || type === 'WEEKLY' ? pausa : ''}${hora ? ` · ${hora}` : ''}${config.until ? ` · até ${config.until.split('-').reverse().join('/')}` : ''}`;
  if (type === 'DAILY') return `Todos os dias${ate}`;
  if (type === 'WEEKLY') {
    const dias = config.daysOfWeek;
    if (!dias || dias.length === 0 || dias.length === 7) return `Todos os dias${ate}`;
    return `${[...dias].sort((a, b) => a - b).map(item => names[item].slice(0, 3)).join(' · ')}${ate}`;
  }
  if (type === 'MONTHLY') {
    const dias = config.daysOfMonth;
    return `${dias && dias.length ? `Todo mês, dia ${[...dias].sort((a, b) => a - b).join(', ')}` : 'Todo mês'}${ate}`;
  }
  if (type === 'INTERVAL') return `A cada ${config.everyDays ?? 2} dias${config.fromLast ? ', da última vez' : ''}${ate}`;
  if (type === 'PERIOD') {
    const vez = `${timesOf(config)}× por ${config.per === 'week' ? 'semana' : config.per === 'year' ? 'ano' : 'mês'}`;
    return `${vez}, ${windowLabel(config)}${ate}`;
  }
  return `Todo ano, ${config.day ?? referenceDate.getDate()}/${config.month ?? referenceDate.getMonth() + 1}${ate}`;
}

const control = 'min-h-12 w-full rounded-xl border border-white/20 bg-void p-3 text-base text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-mystic-gold';

/** Edits only when the user acts. Opening a legacy record does not normalize it. */
export function RecurrenceEditor({ value, onChange, referenceDate = new Date(), disabled = false, semHorario = false, comPeriodo = false }: {
  value: RecurrenceEditorValue;
  onChange: (next: RecurrenceEditorValue) => void;
  referenceDate?: Date;
  disabled?: boolean;
  /** Quem guarda o próprio horário e a data final (a Botica) esconde esses campos. */
  semHorario?: boolean;
  /** Oferece "1× por semana, mês ou ano, em qualquer dia" (ADR-009): só os ciclos comuns. */
  comPeriodo?: boolean;
}) {
  const id = useId();
  const monthly = value.type === 'MONTHLY';
  const yearly = value.type === 'YEARLY';
  const interval = value.type === 'INTERVAL';
  const period = value.type === 'PERIOD';
  const tipos = TIPOS.filter(item => item.type !== 'PERIOD' || comPeriodo || period);
  const per = value.config.per ?? 'month';
  const janela = value.config.windowFrom !== undefined && value.config.windowTo !== undefined;
  const vezes = timesOf(value.config);
  const maxVezes = per === 'week' ? 7 : per === 'month' ? (janela ? Math.max(1, value.config.windowTo! - value.config.windowFrom! + 1) : 31) : 52;
  const setPeriodo = (next: Partial<Pick<RecurrenceConfig, 'per' | 'windowFrom' | 'windowTo' | 'times'>> | 'sem-janela') => {
    const config = { ...value.config };
    if (next === 'sem-janela') { delete config.windowFrom; delete config.windowTo; }
    else {
      Object.assign(config, next);
      if (next.per) { delete config.windowFrom; delete config.windowTo; if ((config.times ?? 1) > (next.per === 'week' ? 7 : 52)) config.times = next.per === 'week' ? 7 : 52; }
    }
    if ((config.times ?? 1) <= 1) delete config.times;
    onChange({ ...value, config });
  };
  const days = monthly ? value.config.daysOfMonth : value.config.daysOfWeek;
  const changeDays = (day: number) => {
    const next = days?.includes(day) ? days.filter(item => item !== day) : [...(days ?? []), day].sort((a, b) => a - b);
    onChange({ ...value, config: { ...value.config, [monthly ? 'daysOfMonth' : 'daysOfWeek']: next } });
  };
  const setTime = (time: string, period: DayPeriod | '') => {
    const config = { ...value.config };
    if (isValidCycleTime(time)) config.time = time; else delete config.time;
    // A hora marcada já diz a parte do dia; a parte escolhida só vale sem hora.
    if (period && !isValidCycleTime(time)) config.period = period; else delete config.period;
    onChange({ ...value, config });
  };
  const day = value.config.day ?? referenceDate.getDate();
  const month = value.config.month ?? referenceDate.getMonth() + 1;
  return <fieldset disabled={disabled} className="space-y-3 min-w-0">
    <legend className="rec-titulo">Agenda do ciclo</legend>
    <div className="rec-campo">
      <span id={`${id}-type`} className="rec-rotulo">Quando repetir</span>
      <div role="radiogroup" aria-labelledby={`${id}-type`} className="rec-segmentos" style={grade(Math.max(0, tipos.findIndex(item => item.type === value.type)), tipos.length)}>
        <span className="rec-pilula" aria-hidden="true" />
        {tipos.map(item => <button key={item.type} type="button" role="radio" aria-checked={value.type === item.type} className="rec-segmento" onClick={() => {
          if (item.type === value.type) return;
          onChange({ type: item.type, config: { ...defaultRecurrenceConfig(item.type, referenceDate), ...(value.config.until ? { until: value.config.until } : {}), ...(value.config.time ? { time: value.config.time } : {}), ...(value.config.period ? { period: value.config.period } : {}) } });
        }}>{item.rotulo}</button>)}
      </div>
    </div>
    {period ? <div className="space-y-3">
      <div className="rec-campo">
        <span id={`${id}-vezes`} className="rec-rotulo">Quantas vezes, em dias diferentes</span>
        <div className="rec-vezes" role="group" aria-labelledby={`${id}-vezes`}>
          <button type="button" className="rec-vezes-botao" aria-label="Uma vez a menos" disabled={vezes <= 1} onClick={() => setPeriodo({ times: vezes - 1 })}>−</button>
          <output aria-live="polite"><strong>{vezes}×</strong> por {per === 'week' ? 'semana' : per === 'month' ? 'mês' : 'ano'}</output>
          <button type="button" className="rec-vezes-botao" aria-label="Uma vez a mais" disabled={vezes >= maxVezes} onClick={() => setPeriodo({ times: vezes + 1 })}>+</button>
        </div>
      </div>
      <div className="rec-campo">
        <span id={`${id}-per`} className="rec-rotulo">Por</span>
        <div role="radiogroup" aria-labelledby={`${id}-per`} className="rec-segmentos" style={{ '--rec-i': Math.max(0, PERIODOS.findIndex(item => item.per === per)), '--rec-n': PERIODOS.length } as CSSProperties}>
          <span className="rec-pilula" aria-hidden="true" />
          {PERIODOS.map(item => <button key={item.per} type="button" role="radio" aria-checked={per === item.per} className="rec-segmento"
            onClick={() => item.per !== per && setPeriodo({ per: item.per })}>{item.rotulo}</button>)}
        </div>
      </div>
      {per !== 'week' && <label className="flex min-h-12 items-center gap-3 text-sm text-white/80" htmlFor={`${id}-janela`}>
        <input id={`${id}-janela`} type="checkbox" className="h-5 w-5 accent-mystic-gold" checked={janela}
          onChange={event => setPeriodo(event.target.checked ? (per === 'month' ? { windowFrom: 1, windowTo: 10 } : { windowFrom: referenceDate.getMonth() + 1, windowTo: referenceDate.getMonth() + 1 }) : 'sem-janela')} />
        {per === 'month' ? 'Tem prazo dentro do mês' : 'Só numa época do ano'}
      </label>}
      {janela && per === 'month' && <div className="grid grid-cols-2 gap-3">
        <label className="space-y-2" htmlFor={`${id}-de`}><span className="rec-rotulo">Do dia</span>
          <input id={`${id}-de`} className={control} type="number" inputMode="numeric" min={1} max={31} value={value.config.windowFrom ?? ''} onChange={event => setPeriodo({ windowFrom: Number(event.target.value) })} /></label>
        <label className="space-y-2" htmlFor={`${id}-ate`}><span className="rec-rotulo">Até o dia</span>
          <input id={`${id}-ate`} className={control} type="number" inputMode="numeric" min={1} max={31} value={value.config.windowTo ?? ''} onChange={event => setPeriodo({ windowTo: Number(event.target.value) })} /></label>
      </div>}
      {janela && per === 'year' && <div className="grid grid-cols-2 gap-3">
        <label className="space-y-2" htmlFor={`${id}-de`}><span className="rec-rotulo">De</span><Seletor id={`${id}-de`} rotulo="De" opcoes={opcoesMes} value={String(value.config.windowFrom ?? '')} onChange={v => setPeriodo({ windowFrom: Number(v) })} /></label>
        <label className="space-y-2" htmlFor={`${id}-ate`}><span className="rec-rotulo">Até</span><Seletor id={`${id}-ate`} rotulo="Até" opcoes={opcoesMes} value={String(value.config.windowTo ?? '')} onChange={v => setPeriodo({ windowTo: Number(v) })} /></label>
      </div>}
    </div> : interval ? <div className="grid grid-cols-2 gap-3">
      <label className="space-y-2" htmlFor={`${id}-every`}><span className="rec-rotulo">A cada quantos dias</span>
        <input id={`${id}-every`} className={control} type="number" inputMode="numeric" min={2} max={365} value={value.config.everyDays ?? ''}
          onChange={event => { const config = { ...value.config }; if (event.target.value === '') delete config.everyDays; else config.everyDays = Number(event.target.value); onChange({ ...value, config }); }} /></label>
      <label className="space-y-2" htmlFor={`${id}-anchor`}><span className="rec-rotulo">{value.config.fromLast ? 'Primeira vez em' : 'Contar a partir de'}</span>
        <CampoDeData id={`${id}-anchor`} rotulo={value.config.fromLast ? 'Primeira vez em' : 'Contar a partir de'} value={value.config.anchor ?? ''}
          onChange={v => { const config = { ...value.config }; if (v) config.anchor = v; else delete config.anchor; onChange({ ...value, config }); }} /></label>
      {(comPeriodo || value.config.fromLast) && <label className="col-span-2 flex min-h-12 items-center gap-3 text-sm text-white/80" htmlFor={`${id}-ultima`}>
        <input id={`${id}-ultima`} type="checkbox" className="h-5 w-5 accent-mystic-gold" checked={value.config.fromLast === true}
          onChange={event => { const config = { ...value.config }; if (event.target.checked) config.fromLast = true; else delete config.fromLast; onChange({ ...value, config }); }} />
        Contar da última vez que fiz
      </label>}
    </div> : yearly ? <div className="grid grid-cols-2 gap-3">
      <label className="space-y-2" htmlFor={`${id}-month`}><span className="rec-rotulo">Mês</span><Seletor id={`${id}-month`} rotulo="Mês" opcoes={opcoesMes} value={String(month)} onChange={v => onChange({ ...value, config: { ...value.config, month: Number(v), day } })} /></label>
      <label className="space-y-2" htmlFor={`${id}-day`}><span className="rec-rotulo">Dia</span><input id={`${id}-day`} className={control} type="number" inputMode="numeric" min={1} max={31} value={day} onChange={event => onChange({ ...value, config: { ...value.config, month, day: Number(event.target.value) } })} /></label>
    </div> : <fieldset className="rec-dias"><legend className="rec-rotulo">{monthly ? 'Dias do mês' : 'Dias da semana'}</legend>
      <div className="rec-dias-grade" data-modo={monthly ? 'mes' : 'semana'}>
        {(monthly ? Array.from({ length: 31 }, (_, index) => index + 1) : [0, 1, 2, 3, 4, 5, 6]).map(day => <button
          key={day} type="button" aria-label={monthly ? `Dia ${day}` : names[day]} aria-pressed={days?.includes(day) ?? false}
          onClick={() => changeDays(day)} className="rec-dia">
          {monthly ? day : names[day].slice(0, 3)}
        </button>)}
      </div>
    </fieldset>}
    {!semHorario && <div className="rec-hora">
      <div className="space-y-2"><span className="rec-rotulo">Horário (opcional)</span>
        <CarrosselDeHora rotulo="Horário" opcional value={value.config.time ?? ''} onChange={time => setTime(time, '')} />
      </div>
      <label className="space-y-2" htmlFor={`${id}-period`}><span className="rec-rotulo">Ou só a parte do dia</span>
        <Seletor id={`${id}-period`} rotulo="Parte do dia" opcoes={opcoesPeriodo} value={cyclePeriod(value.config) ?? ''} disabled={Boolean(value.config.time)} onChange={v => setTime('', v as DayPeriod | '')} />
      </label>
    </div>}
    {!semHorario && <details className="rec-final" open={Boolean(value.config.until)}><summary>{value.config.until ? 'Data final definida' : 'Definir data final (opcional)'}</summary>
    <label htmlFor={`${id}-until`} className="block space-y-2"><span className="rec-rotulo">Repetir até (opcional)</span>
      <CampoDeData id={`${id}-until`} rotulo="Repetir até" value={value.config.until ?? ''}
        onChange={v => { const config = { ...value.config }; if (v) config.until = v; else delete config.until; onChange({ ...value, config }); }} />
    </label>
    </details>}
    {disabled ? <p className="text-sm text-white/60">A agenda é definida no ciclo principal.</p>
      : <p className="text-sm text-white/60">{period ? `${vezes === 1 ? 'Uma vez' : `${vezes} vezes, em dias diferentes,`} ${per === 'week' ? 'por semana (segunda a domingo)' : per === 'month' ? 'por mês' : 'por ano'}, ${windowLabel(value.config)}. Fica na lista do período até você fazer, sem perder ponto e sem contar no dia impecável. ` : interval ? value.config.fromLast ? 'Volta N dias depois da última vez que você fez (a creatina que dura um mês). Se atrasar, espera na lista da semana sem perder ponto e sem contar no dia impecável; a próxima conta da nova data. ' : 'Repete a cada N dias contados a partir da data de referência; mudar o início do ciclo não desloca a contagem. ' : yearly ? `Uma vez por ano, em ${day}/${month}. ` : monthly ? 'Repete nos dias do mês escolhidos. ' : 'Repete nos dias da semana escolhidos. '}{(monthly || yearly) && 'Datas inexistentes são puladas, sem antecipação. '}O histórico de conclusões é preservado.</p>}
    {!yearly && !interval && !period && !days && <p className="text-sm text-mystic-gold">Agenda anterior sem dias definidos: aparece todos os dias. Escolha os dias para ajustar.</p>}
    {yearly && (value.config.month == null || value.config.day == null) && <p className="text-sm text-mystic-gold">Agenda anterior: mês e dia seguem a data de início. Altere os campos para definir outra data.</p>}
  </fieldset>;
}
