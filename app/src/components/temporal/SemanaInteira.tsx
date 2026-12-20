import { useId, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import type { TemporalCommitment, TemporalEvent } from '@/lib/temporal/selectors';
import { temporalActivityHref } from '@/components/temporal/TemporalDayAgenda';
import { doDiaNoLacos } from '@/components/lacos/LacosDoDia';
import { useAppStore } from '@/stores/appStore';
import './lista-do-periodo.css';

/**
 * The whole week at a glance (ADR-009): each day with what is on its agenda and what was done, like the
 * week written on paper. Completion comes from the records, never inferred.
 */
export function SemanaInteira({ days, commitments, events, today, onEscolher, returnTo }: {
  days: { date: Date; dayStamp: number }[];
  commitments: TemporalCommitment[];
  events: TemporalEvent[];
  today: number | null;
  onEscolher: (dayStamp: number) => void;
  returnTo: string;
}) {
  const id = useId();
  const lacosItens = useAppStore(state => state.lacosItens), lacosMomentos = useAppStore(state => state.lacosMomentos);
  return <section className="lista-periodo semana-inteira ds-moldura" data-guia aria-labelledby={`${id}-titulo`}>
    <h2 id={`${id}-titulo`} className="ds-titulo-ornado">A semana inteira</h2>
    <p className="lista-periodo-periodo">toque no dia para abrir</p>
    <ol>{days.map((day, index) => {
      const previstos = commitments.filter(item => item.dayStamp === day.dayStamp);
      const doDiaFeito = events.filter(event => event.dayStamp === day.dayStamp);
      const feitos = new Set(doDiaFeito.map(event => `${event.sourceType}:${event.sourceId}`));
      // What was done that day without being on its agenda (an encargo of the week, a ciclo of the month) shows too.
      const naAgenda = new Set(previstos.map(item => `${item.sourceType}:${item.sourceId}`));
      const doDia: TemporalCommitment[] = [...previstos, ...doDiaFeito.filter(event => !naAgenda.has(`${event.sourceType}:${event.sourceId}`))
        .map(event => ({ id: `feito:${event.id}`, sourceType: event.sourceType, sourceId: event.sourceId, title: event.title, date: event.occurredAt, dayStamp: event.dayStamp, kind: 'due' as const }))];
      // Rolês combinados e datas do Laços: não contam como item da agenda, mas o dia não está livre.
      const doLacos = doDiaNoLacos(lacosItens ?? [], lacosMomentos ?? [], day.date);
      return <li key={day.dayStamp} data-hoje={day.dayStamp === today || undefined} style={{ '--i': index } as CSSProperties}>
        <button type="button" className="semana-inteira-dia" onClick={() => onEscolher(day.dayStamp)} aria-label={`Abrir ${day.date.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}`}>
          <strong>{day.date.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</strong><small>{day.date.getDate()}</small>
        </button>
        {doDia.length || doLacos.length ? <ul>{doDia.map(item => {
          const feito = feitos.has(`${item.sourceType}:${item.sourceId}`);
          const href = temporalActivityHref(item);
          const texto = <>{feito && <Check size={14} aria-label="feito" />}{item.title}</>;
          return <li key={item.id} data-feito={feito || undefined}>{href ? <Link to={href} state={{ temporalReturn: returnTo }}>{texto}</Link> : <span>{texto}</span>}</li>;
        })}{doLacos.map(item => <li key={`lacos:${item.id}`}><Link to={item.href} state={{ temporalReturn: returnTo }}>{item.titulo}</Link></li>)}</ul> : <p className="semana-inteira-livre">livre</p>}
      </li>;
    })}</ol>
  </section>;
}
