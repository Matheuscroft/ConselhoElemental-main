import { ElementalXpBadge } from '@/components/rewards/ElementalXpBadge';
import React, { useContext, useMemo, useRef, useState, type CSSProperties } from 'react';
import { History as HistoryIcon } from 'lucide-react';
import { FitnessEmbeddedContext } from '@/components/fitness-kit/FitnessEmbeddedContext';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FitnessTopTabs, FitnessPageShell, WorkoutHistoryCard } from '@/components/fitness-kit';
import '@/components/fitness-kit/saude-uau.css';
import { SaudeCena } from '@/components/fitness-kit/saude-cena';
import { useChegadaSaude } from '@/components/fitness-kit/saude-chegada';
import { elementoDaModalidade } from '@/components/fitness-kit/saude-luz';
import { SaudeCabeca, SaudeNumeroVivo } from '@/components/fitness-kit/saude-painel';
import { RecordesDaAba } from '@/components/fitness-kit/historico-recordes';
import { SaudeVazio } from '@/components/fitness-kit/saude-vazio';
import { FITNESS_COPY } from '@/lib/fitness-kit/copy';
import { formatDayLabel, formatMonthLabel } from '@/lib/fitness-kit/format';
import { CATEGORY_ICONS, CATEGORY_LABELS } from '@/lib/workout';
import { useWorkoutStore } from '@/stores/workoutStore';
import { formatEarthXp } from '@/lib/workout/native-reward-preview';
import { resolveNativeSessionXp } from '@/lib/workout/native-session-reward';
import { partesDoTreino } from '@/lib/altar/lutas';
import { useAppStore } from '@/stores/appStore';

/** The one pane of glass of this tab: how many sessions the period holds, counted when it is first seen. */
const ResumoHistorico: React.FC<{ total: number; periodLabel: string }> = ({ total, periodLabel }) => {
  const ref = useRef<HTMLElement>(null);
  const arrived = useChegadaSaude(ref, 'historico-resumo');
  return (
    <section ref={ref} className="saude-resumo" aria-label="Resumo do período">
      <span className="saude-resumo-sigilo" aria-hidden="true"><HistoryIcon strokeWidth={1.75} /></span>
      <div>
        <strong><SaudeNumeroVivo number={{ value: total, format: (value) => String(Math.round(value)) }} arrived={arrived} /></strong>
        <p>{total === 1 ? 'treino registrado' : 'treinos registrados'}</p>
      </div>
      <small>{periodLabel}</small>
    </section>
  );
};

export const WorkoutHistory: React.FC = () => {
  const embedded = useContext(FitnessEmbeddedContext);
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const day = /^\d{4}-\d{2}-\d{2}$/.test(params.get('day') ?? '') ? params.get('day') : null;
  const clearDay = () => { const next = new URLSearchParams(params); next.delete('day'); setParams(next); };
  const [showAll, setShowAll] = useState(false);

  const nativeHistory = useWorkoutStore((state) => state.nativeHistory);
  const templates = useWorkoutStore((state) => state.templates);
  const executionLogs = useAppStore((state) => state.executionLogs);
  const actions = useAppStore((state) => state.actions);
  const tasks = useAppStore((state) => state.tasks);
  const habits = useAppStore((state) => state.habits);
  const coreState = useMemo(() => ({ executionLogs, actions, tasks, habits }), [executionLogs, actions, tasks, habits]);

  const items = useMemo(() => {
    const now = new Date();
    return nativeHistory.filter((session) => session.status === 'completed').map((session) => {
      const date = session.completedAt ?? session.startedAt;
      const template = templates.find((item) => item.id === session.templateId);
      return {
        id: session.id,
        name: session.nameSnapshot,
        dateLabel: formatDayLabel(date),
        sortDate: date,
        reward: resolveNativeSessionXp(session, coreState),
        // Luta praticada com o elemento (ADR-031): os pontos não foram só para a Terra.
        dividido: coreState.executionLogs.some((log) => log.id === session.coreExecutionLogId && !!partesDoTreino(log)),
        category: session.exerciseResults[0]?.modality ?? template?.modality ?? 'mixed',
      };
    })
      .filter((item) => day ? (() => { const date = new Date(item.sortDate); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}` === day; })() : showAll || (() => { const date = new Date(item.sortDate); return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth(); })())
      .sort((a, b) => Date.parse(b.sortDate) - Date.parse(a.sortDate));
  }, [nativeHistory, templates, coreState, showAll, day]);

  const hasAnyCompleted = nativeHistory.some((session) => session.status === 'completed');
  const isMonthEmpty = items.length === 0 && hasAnyCompleted && !showAll;

  const periodLabel = day ? new Date(`${day}T12:00:00`).toLocaleDateString('pt-BR') : showAll ? 'Todo o histórico' : formatMonthLabel();
  const actionLabel = day ? 'Limpar filtro' : hasAnyCompleted ? (showAll ? 'Este mês' : isMonthEmpty ? 'Ver tudo' : FITNESS_COPY.showAll) : undefined;
  const startPath = embedded ? '/fitness' : '/treinos';

  return (
    <FitnessPageShell withNav>
      <FitnessTopTabs />
      <SaudeCena chave="historico">
        <SaudeCabeca
          tituloNaCapa={embedded}
          level={embedded ? 'section' : 'page'}
          title="Histórico de treinos"
          actionLabel={actionLabel}
          onAction={() => day ? clearDay() : setShowAll((current) => !current)}
        />

        <div className="saude-pilha">
         <section className="ds-moldura saude-entra" style={{ '--ordem': 1 } as CSSProperties} aria-label="Treinos do período">
          <h2 className="ds-titulo-ornado">{periodLabel}</h2>
          {!hasAnyCompleted ? (
            <div className="saude-vazio-painel">
              <SaudeVazio
                element="fogo"
                title="Seu histórico começa no primeiro treino"
                text={FITNESS_COPY.empty.history}
                action={<button type="button" data-tipo="primario" className="ds-botao" onClick={() => navigate(startPath)}>Iniciar treino</button>}
              />
            </div>
          ) : (
            <ResumoHistorico total={items.length} periodLabel={periodLabel} />
          )}

          {items.length === 0 ? (hasAnyCompleted && (
            <div className="saude-vazio-painel">
              <SaudeVazio
                element="agua"
                title={isMonthEmpty ? 'Este mês ainda está em branco' : 'Nada por aqui'}
                text="Nenhum treino registrado neste período."
                action={isMonthEmpty ? (
                  <button type="button" data-tipo="primario" className="ds-botao" onClick={() => setShowAll(true)}>
                    Ver todo o histórico
                  </button>
                ) : undefined}
              />
            </div>
          )) : (
            <div className="saude-lista">
              {items.map((item, index) => (
                <WorkoutHistoryCard
                  key={item.id}
                  order={Math.min(index + 2, 9)}
                  name={item.name}
                  dateLabel={`${item.dateLabel}, ${new Date(item.sortDate).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}`}
                  modalityLabel={CATEGORY_LABELS[item.category] ?? undefined}
                  element={elementoDaModalidade(item.category)}
                  metricValue={item.reward == null ? 'XP indisponível' : `+${formatEarthXp(item.reward)} XP`}
                  metricNode={item.reward == null || item.dividido ? undefined : <ElementalXpBadge value={`+${formatEarthXp(item.reward)}`} element="terra" size="sm" />}
                  metricUnit=""
                  icon={CATEGORY_ICONS[item.category] ?? CATEGORY_ICONS.mixed}
                  onClick={() => navigate(`/treinos/resumo/${item.id}`)}
                />
              ))}
            </div>
          )}
         </section>

          {hasAnyCompleted && <RecordesDaAba sessions={nativeHistory} templates={templates} />}
        </div>
      </SaudeCena>
    </FitnessPageShell>
  );
};
