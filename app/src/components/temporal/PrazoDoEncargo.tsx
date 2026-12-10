import { useId, type CSSProperties } from 'react';
import type { PeriodScope } from '@/types';
import { keyOf, periodLabel, periodOf, shiftPeriod, SCOPE_LABEL } from '@/lib/temporal/periodo';
import '@/components/cycles/recurrence-editor.css';

/**
 * The deadline of an encargo (ADR-009): a day, or a whole week, month or year ("entregar o relatório
 * esta semana"). A period is chosen as "this" or "next"; the store saves its last day.
 */
export interface PrazoValue { scope: 'day' | PeriodScope; /** YYYY-MM-DD: the day, or any day inside the period. Empty: no deadline. */ date: string }

const ESCOPOS: ReadonlyArray<{ scope: PrazoValue['scope']; rotulo: string }> = [
  { scope: 'day', rotulo: 'Dia' }, { scope: 'week', rotulo: 'Semana' }, { scope: 'month', rotulo: 'Mês' }, { scope: 'year', rotulo: 'Ano' },
];
const control = 'min-h-12 w-full rounded-xl border border-white/20 bg-void p-3 text-base text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-mystic-gold';

/** The fields the store takes: `dueScope` only for a period. */
export function prazoParaTarefa(value: PrazoValue): { dueDate: string | null; dueScope: PeriodScope | null } {
  if (!value.date) return { dueDate: null, dueScope: null };
  return value.scope === 'day' ? { dueDate: value.date, dueScope: null } : { dueDate: value.date, dueScope: value.scope };
}
export function prazoDaTarefa(task: { dueDate?: string | null; dueScope?: PeriodScope | null }): PrazoValue {
  return { scope: task.dueScope ?? 'day', date: task.dueDate ?? '' };
}

export function PrazoDoEncargo({ value, onChange, rotulo = 'Prazo (opcional)', hoje = new Date(), idDoDia }: {
  value: PrazoValue;
  /** The id of the day input, when a page already names it. */
  idDoDia?: string;
  onChange: (next: PrazoValue) => void;
  rotulo?: string;
  hoje?: Date;
}) {
  const id = useId();
  const today = keyOf(hoje);
  const period = value.scope === 'day' ? null : value.scope;
  const atual = period ? periodOf(period, today) : null;
  const proximo = atual ? shiftPeriod(atual, 1) : null;
  const escolhido = period && value.date ? periodOf(period, value.date) : null;
  return <div className="space-y-2 min-w-0">
    <span id={`${id}-tipo`} className="rec-rotulo">{rotulo}</span>
    <div role="radiogroup" aria-labelledby={`${id}-tipo`} className="rec-segmentos" style={{ '--rec-i': Math.max(0, ESCOPOS.findIndex(item => item.scope === value.scope)), '--rec-n': ESCOPOS.length } as CSSProperties}>
      <span className="rec-pilula" aria-hidden="true" />
      {ESCOPOS.map(item => <button key={item.scope} type="button" role="radio" aria-checked={value.scope === item.scope} className="rec-segmento"
        onClick={() => item.scope !== value.scope && onChange({ scope: item.scope, date: item.scope === 'day' ? '' : today })}>{item.rotulo}</button>)}
    </div>
    {period && atual && proximo ? <div className="grid grid-cols-2 gap-2" role="group" aria-label={`Qual ${SCOPE_LABEL[period].nome}`}>
      {[{ rotulo: `Est${period === 'week' ? 'a' : 'e'} ${SCOPE_LABEL[period].nome}`, range: atual }, { rotulo: `Próxim${period === 'week' ? 'a' : 'o'} ${SCOPE_LABEL[period].nome}`, range: proximo }].map(item =>
        <button key={item.range.start} type="button" aria-pressed={escolhido?.start === item.range.start} onClick={() => onChange({ scope: period, date: item.range.start < today ? today : item.range.start })}
          className="min-h-12 rounded-xl border px-3 text-left text-sm aria-pressed:border-mystic-gold aria-pressed:text-mystic-gold border-white/20 text-white/80">
          <span className="block font-semibold">{item.rotulo}</span><small className="text-white/60">{periodLabel(item.range)}</small>
        </button>)}
    </div> : <input id={idDoDia ?? `${id}-dia`} type="date" aria-labelledby={`${id}-tipo`} className={control} value={value.date} onChange={event => onChange({ scope: 'day', date: event.target.value })} />}
    {period && <p className="text-sm text-white/60">Sem dia certo: fica na lista {SCOPE_LABEL[period].deste} até você fazer, fora do dia impecável. Se sobrar, passa para o próximo período.</p>}
  </div>;
}
