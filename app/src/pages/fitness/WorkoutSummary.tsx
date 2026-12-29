import { ConviteDoSopro } from '@/components/sopro/Convite';
import { NativeSessionDetails } from '@/components/workout/NativeSessionDetails';
import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { FitnessPageShell, WorkoutSummaryView } from '@/components/fitness-kit';
import { formatLongClock, formatTimeRange } from '@/lib/fitness-kit/format';
import { CATEGORY_ICONS } from '@/lib/workout';
import { useWorkoutStore } from '@/stores/workoutStore';
import { useAppStore } from '@/stores/appStore';
import { resolveNativeSessionXp } from '@/lib/workout/native-session-reward';
import { partesDoTreino } from '@/lib/altar/lutas';
import { NotaDaPratica } from '@/components/workout/NotaDaPratica';
import { formatEarthXp } from '@/lib/workout/native-reward-preview';
import '@/components/fitness-kit/treino-uau.css';
import '@/components/fitness-kit/treino-resumo-uau.css';
import '@/components/rewards/recompensa-uau.css';
import '@/components/fitness-kit/progressao-uau.css';
import { ProgressaoEstreias, ProgressaoRecordes } from '@/components/fitness-kit/progressao-recordes';
import { recordesQuebradosNaSessao } from '@/lib/workout/progressao';

export const WorkoutSummary: React.FC = () => {
  const navigate = useNavigate();
  const { sessionId } = useParams<{ sessionId: string }>();

  const session = useWorkoutStore((state) => sessionId ? state.nativeHistory.find((item) => item.id === sessionId) : undefined);
  const nativeHistory = useWorkoutStore((state) => state.nativeHistory);
  const nativeTemplates = useWorkoutStore((state) => state.templates);
  const coreState = {
    executionLogs: useAppStore((state) => state.executionLogs),
    actions: useAppStore((state) => state.actions),
    tasks: useAppStore((state) => state.tasks),
    habits: useAppStore((state) => state.habits),
  };
  const rating = useWorkoutStore((state) => (sessionId ? state.getSessionRating(sessionId) : undefined));
  const rateWorkout = useWorkoutStore((state) => state.rateWorkout);

  // A summary opened right after finishing celebrates; one opened later from the history only shows the seal.
  const [abertoEm] = useState(() => Date.now());
  const foiAgora = (concluidaEm?: string) => Boolean(concluidaEm) && abertoEm - new Date(concluidaEm as string).getTime() < 3 * 60 * 1000;

  // Records compare this session with the completed native sessions dated before it.
  const eventosDeRecorde = useMemo(() => {
    if (!session || session.status !== 'completed') return [];
    const quando = Date.parse(session.completedAt ?? session.startedAt);
    const anteriores = nativeHistory.filter((item) => item.id !== session.id && item.status === 'completed' && Date.parse(item.completedAt ?? item.startedAt) < quando);
    return recordesQuebradosNaSessao(session, anteriores);
  }, [session, nativeHistory]);

  if (!session) {
    return (
      <FitnessPageShell>
        <div className="ds-convite mt-24">
          <p>Esta sessão não existe mais.</p>
          <button type="button" className="ds-botao" data-tipo="primario" onClick={() => navigate('/treinos')}>Voltar para Treinos</button>
        </div>
      </FitnessPageShell>
    );
  }

  const Icon = CATEGORY_ICONS[session.exerciseResults[0]?.modality ?? nativeTemplates.find((template) => template.id === session.templateId)?.modality ?? 'mixed'] ?? CATEGORY_ICONS.mixed;
  const xp = resolveNativeSessionXp(session, coreState);
  const completedSets = session.exerciseResults.flatMap((exercise) => exercise.sets).filter((set) => set.completed && !set.skipped);
  const coreLog = coreState.executionLogs.find((log) => log.id === session.coreExecutionLogId);
  const partes = coreLog && partesDoTreino(coreLog);
  const timeRange = formatTimeRange(session.startedAt, session.completedAt);
  const distance = completedSets.reduce((sum, set) => sum + (set.distanceMeters ?? 0), 0);
  const distanceSets = completedSets.filter(set => set.measureMode === 'duration' && (set.distanceMeters ?? 0) > 0);
  const distanceSeconds = distanceSets.reduce((sum, set) => sum + (set.durationSeconds ?? 0), 0);
  const nativeMetrics = [
    { id: 'duration', label: 'Tempo cronometrado', value: formatLongClock(session.durationSeconds) },
    ...(session.activeDurationSeconds != null ? [{ id: 'active', label: coreLog?.durationSource === 'ESTIMATED_ACTIVE' ? 'Tempo ativo estimado' : coreLog?.durationSource === 'MIXED_ACTIVE' ? 'Tempo ativo misto' : 'Tempo ativo informado', value: formatLongClock(session.activeDurationSeconds) }] : []),
    { id: 'blocks', label: 'Blocos concluídos', value: String(completedSets.length) },
    ...(distance > 0 ? [{ id: 'distance', label: 'Distância informada', value: (distance / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 2 }), unit: 'km' }] : []),
    ...(distance > 0 && distanceSeconds > 0 && session.exerciseResults.every(exercise => exercise.modality === 'running') ? [{ id: 'pace', label: 'Ritmo dos blocos com distância', value: formatLongClock(distanceSeconds / (distance / 1000)), unit: '/km' }] : []),
  ];
  const share = async () => {
    const text = `${session.nameSnapshot} · ${new Date(session.completedAt ?? session.startedAt).toLocaleString('pt-BR')} · ${formatLongClock(session.durationSeconds)}${xp == null ? '' : ` · +${formatEarthXp(xp)} XP${partes ? '' : ' Terra'}`}`;
    try { if (typeof navigator.share === 'function') await navigator.share({ title: session.nameSnapshot, text }); else { await navigator.clipboard.writeText(text); toast.success('Resumo copiado'); } }
    catch (error) { if (!(error instanceof DOMException && error.name === 'AbortError')) toast.error('Não foi possível compartilhar o resumo'); }
  };
  return <WorkoutSummaryView celebracao={{ partes, xp: xp ?? null, fresca: foiAgora(session.completedAt), formatarXp: formatEarthXp, recordes: eventosDeRecorde.filter((e) => e.tipo !== 'estreia').length, detalhe: coreLog?.ruleVersion?.startsWith('core-native-workout-block-') ? `${completedSets.length} blocos concluídos · ${formatLongClock(coreLog.actualTimeMinutes * 60)} ativos · esforço ${coreLog.actualEffortLevel}/5` : undefined }} name={session.nameSnapshot} icon={Icon} timeRange={timeRange} metrics={nativeMetrics} onBack={() => navigate('/treinos/historico')} onShare={() => void share()} onSave={() => navigate('/treinos/historico')}>
    <ProgressaoRecordes eventos={eventosDeRecorde} fresca={foiAgora(session.completedAt)} />
    <ProgressaoEstreias eventos={eventosDeRecorde} />
    {session.pratica && <NotaDaPratica key={session.id} sessionId={session.id} pratica={session.pratica} />}
    {foiAgora(session.completedAt) && <ConviteDoSopro id="treino" />}
    <NativeSessionDetails session={session} history={nativeHistory} stars={rating?.stars ?? 0} onRate={(stars) => rateWorkout(session.id, stars)} />
  </WorkoutSummaryView>;
};
