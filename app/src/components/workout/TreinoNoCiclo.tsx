import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, ChevronDown, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import type { Habit } from '@/types';
import type { NativeWorkoutSession } from '@/types/workout';
import { completionDay } from '@/lib/cycles/completion-day';
import { useWorkoutStore } from '@/stores/workoutStore';
import { useAppStore } from '@/stores/appStore';
import { projectNativeLeafReward } from '@/lib/core/native-action-completion';
import { formatEarthXp, projectTemplateReward } from '@/lib/workout/native-reward-preview';
import { projectWorkoutProgress } from '@/lib/workout/native-progress-reward';
import { partesDoTreino, type ParteDoTreino } from '@/lib/altar/lutas';
import { IntencaoDoTreino } from './IntencaoDoTreino';
import { PraticarComElemento } from './PraticarComElemento';
import { getWorkoutPresentation, getExercisePresentation } from '@/lib/workout/workout-focus';
import { sessionClockSeconds } from '@/lib/workout/session-clock';
import { ElementalXpBadge } from '@/components/rewards/ElementalXpBadge';
import { FitnessGlyph } from '@/components/fitness-kit/FitnessGlyph';
import { CycleExecutionActions } from '@/components/cycles/CycleExecutionActions';
import type { ModeloDoCartao } from '@/components/cycles/cycle-card-model';
import { FitnessIntegerField } from './FitnessIntegerField';
import './treino-no-ciclo.css';
import { Seletor } from '@/components/ui/Seletor';

const FATORES_DE_CARGA = [{ valor: '0.8', rotulo: 'Leve ×0,8', detalhe: 'Leve (×0,8)' }, { valor: '1', rotulo: 'Manutenção ×1', detalhe: 'Manutenção (×1,0)' }, { valor: '1.5', rotulo: 'PR ×1,5', detalhe: 'Progressão / PR (×1,5)' }] as const;

/**
 * O ciclo que vem do módulo de Treinos. O cartão é o mesmo dos outros ciclos; daqui saem só o que é do treino:
 * o que o checkbox faz, o XP mostrado e o placar de séries (uma anilha por série) com o registro dentro.
 */
export interface TreinoDoCartao {
  /** Troca no modelo do cartão o que o treino sabe melhor: XP, estado do checkbox e o dado da Linha. */
  ajustar: (modelo: ModeloDoCartao) => ModeloDoCartao;
  /** `true` quando o treino foi mesmo concluído. */
  marcar: () => boolean;
  desmarcar: () => void;
  placar: ReactNode;
  /** O desenho da modalidade, para a Linha. */
  selo: ReactNode;
}

export function TreinoNoCiclo({ habit, date, children }: { habit: Habit; date: Date; children: (treino: TreinoDoCartao) => ReactNode }) {
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const [rewardPopup, setRewardPopup] = useState<{ partes: ParteDoTreino[]; id: number } | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [collapsedExercises, setCollapsedExercises] = useState<Record<number, boolean>>({});
  const [editingSets, setEditingSets] = useState<Record<string, boolean>>({});
  useEffect(() => {
    if (!rewardPopup) return;
    const timer = window.setTimeout(() => setRewardPopup(null), 2000);
    return () => window.clearTimeout(timer);
  }, [rewardPopup]);
  const template = useWorkoutStore((state) => state.templates.find((item) => item.id === habit.sourceRefId));
  const catalog = useWorkoutStore((state) => state.nativeCatalog);
  const active = useWorkoutStore((state) => state.activeNativeSession);
  const history = useWorkoutStore((state) => state.nativeHistory);
  const beginWorkout = useWorkoutStore((state) => state.beginHabitWorkout);
  const checkin = useWorkoutStore((state) => state.nativeCheckins[habit.id]);
  const updateCheckin = useWorkoutStore((state) => state.updateHabitCheckin);
  const finishCheckin = useWorkoutStore((state) => state.finishHabitCheckin);
  const undoWorkout = useWorkoutStore((state) => state.undoHabitWorkout);
  const logSet = useWorkoutStore((state) => state.logSet);
  const praticarComElemento = useWorkoutStore((state) => state.praticarComElemento);
  const finish = useWorkoutStore((state) => state.finishSession);
  const logs = useAppStore((state) => state.executionLogs);
  const today = new Date().toDateString();
  const completed = habit.completions.some((item) => completionDay(item).toDateString() === date.toDateString());
  const receipt = logs.find((item) => item.subjectId === habit.id && item.subjectType === 'HABIT' && new Date(item.timestamp).toDateString() === date.toDateString());
  const matching = !!active && active.executionMode === 'LIVE' && active.templateId === template?.id && active.coreHabitId === habit.id && new Date(active.startedAt).toDateString() === today;
  const disabled = completed || !template || date.toDateString() !== today || (!!active && !matching);
  const recorded = history.find((session) => (receipt ? session.coreExecutionLogId === receipt.id :
    session.coreHabitId === habit.id && new Date(session.completedAt ?? session.startedAt).toDateString() === date.toDateString()));
  const currentCheckin = checkin && new Date(checkin.startedAt).toDateString() === today ? checkin : undefined;
  const sessionExercises = recorded?.exerciseResults ?? (matching ? active!.exerciseResults : currentCheckin?.exerciseResults ?? template?.exercises ?? []);
  const focus = getWorkoutPresentation(template, catalog, recorded?.exerciseResults[0]?.modality ?? (matching ? active?.exerciseResults[0]?.modality : currentCheckin?.exerciseResults[0]?.modality));
  const minutes = habit.plannedTimeMinutes ?? 0;
  const plannedTemplate = template ? projectTemplateReward({ ...template, effortLevel: habit.effortLevel ?? 3,
    estimatedDurationMinutes: minutes, durationEstimateMode: 'manual' }) : undefined;
  const preview = projectNativeLeafReward(plannedTemplate?.baseValue ?? habit.baseValue ?? habit.plannedPoints ?? 0,
    minutes * 60, habit.effortLevel ?? 3, minutes > 0).executedValue;
  const progressSession = recorded ?? (matching ? active : currentCheckin);
  const progress = progressSession ? projectWorkoutProgress(progressSession.exerciseResults, minutes, progressSession.effortLevel ?? habit.effortLevel ?? 3,
    progressSession.executionMode !== 'CHECKIN' ? recorded?.durationSeconds ?? sessionClockSeconds(progressSession) : undefined) : undefined;
  const dayCompletion = habit.completions.find((item) => completionDay(item).toDateString() === date.toDateString());
  const earnedXp = receipt?.executedValue ?? dayCompletion?.executedScore ?? dayCompletion?.scoreEarned;
  const cumulativeXp = completed ? earnedXp : progress?.earthXp;
  const hasProgress = !completed && !!progressSession?.exerciseResults.some((exercise) => exercise.sets.some((series) => series.completed && !series.skipped));
  const displayedXp = completed ? earnedXp : hasProgress ? cumulativeXp : preview;
  const aboveTarget = displayedXp !== undefined && Math.round(displayedXp * 10) > Math.round(preview * 10);
  const belowTarget = completed && displayedXp !== undefined && Math.round(displayedXp * 10) < Math.round(preview * 10);
  const partial = completed && (receipt?.fullCompletion === false || recorded?.exerciseResults.some((exercise) => exercise.sets.some((series) => !series.completed || series.skipped)));
  const badgeTitle = aboveTarget ? 'Meta superada' : completed ? partial ? 'Treino concluído parcialmente' : belowTarget ? 'Resultado abaixo do planejado' : 'Treino concluído'
    : hasProgress ? 'XP acumulado / XP planejado' : 'XP planejado';
  const exerciseXp = progress?.exerciseER.map((volume) => progress.totalER > 0
    ? (completed ? earnedXp ?? progress.earthXp : progress.earthXp) * volume / progress.totalER : 0);
  const ensureSession = () => {
    if (disabled || !template) return undefined;
    return beginWorkout(habit.id);
  };
  const completeWorkout = () => {
    try {
      const result = matching ? finish(habit.id) : finishCheckin(habit.id);
      if (result) { celebrateCompletion(result); return true; }
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Não foi possível concluir.'); }
    return false;
  };
  const celebrateCompletion = (result: NativeWorkoutSession) => {
    setExpanded(false);
    const log = useAppStore.getState().executionLogs.find((item) => item.id === result.coreExecutionLogId);
    if (log) setRewardPopup({ partes: partesDoTreino(log) ?? [{ elementId: 'terra', xp: log.executedValue }], id: Date.now() });
  };
  /** Por que o treino não aceita registro agora, em palavras. */
  const bloqueio = () => !template ? 'Este treino não está mais na biblioteca.'
    : date.toDateString() !== today ? 'O treino só é registrado no dia de hoje.'
    : active && !matching ? 'Conclua ou cancele o outro treino em andamento.' : null;
  const marcar = () => {
    const motivo = bloqueio();
    if (motivo) { toast.error(motivo); return false; }
    return completeWorkout();
  };
  const desmarcar = () => {
    try { undoWorkout(habit.id, date); toast.success('Registro desfeito. Séries e valores preservados.'); }
    catch (error) { toast.error(error instanceof Error ? error.message : 'Não foi possível desfazer.'); }
  };
  const executar = () => {
    const motivo = bloqueio();
    if (motivo) { toast.error(motivo); return; }
    try {
      const session = ensureSession();
      if (session) navigate(`/fitness/ativo/${session.id}`);
      else toast.error('Não foi possível iniciar este treino.');
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Não foi possível abrir o treino.'); }
  };
  const toggleExercise = (exerciseIndex: number, checked: boolean) => {
    try {
      const exercise = sessionExercises[exerciseIndex];
      const hasMarkedSeries = exercise.sets.some((series) => series.completed && !series.skipped);
      let updated: NativeWorkoutSession | undefined;
      for (let index = 0; index < exercise.sets.length; index++) {
        const series = exercise.sets[index];
        const performed = checked && (!hasMarkedSeries || (series.completed && !series.skipped));
        const updates = { completed: performed, skipped: checked && !performed, loadKg: series.loadKg ?? series.targetLoadKg ?? 0,
          ...(series.measureMode === 'reps' ? { reps: series.reps ?? series.targetReps } : { durationSeconds: series.durationSeconds ?? series.targetDurationSeconds }) };
        if (matching && active) {
          const nativeExercise = active.exerciseResults[exerciseIndex];
          updated = logSet(nativeExercise.id, nativeExercise.sets[index].id, updates);
        } else updated = updateCheckin(habit.id, exerciseIndex, index, updates);
        if (!updated) throw new Error('Confira os valores das séries deste exercício.');
      }
      if (checked) setCollapsedExercises((current) => ({ ...current, [exerciseIndex]: true }));
      if (checked && updated?.exerciseResults.length && updated.exerciseResults.every((item) => item.sets.every((set) => set.completed || set.skipped))) {
        const result = matching ? finish(habit.id) : finishCheckin(habit.id);
        if (result) celebrateCompletion(result);
      }
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Não foi possível registrar o exercício.'); }
  };

  const totalSeries = sessionExercises.reduce((total, exercise) => total + exercise.sets.length, 0);
  const seriesFeitas = sessionExercises.reduce((total, exercise) => total + exercise.sets.filter((series) => series.completed && !series.skipped).length, 0);
  const valorMostrado = Math.round(((completed ? earnedXp ?? preview : preview)) * 10) / 10;
  const idRegistro = `cyc-treino-registro-${habit.id}`;

  const ajustar = (modelo: ModeloDoCartao): ModeloDoCartao => {
    const titulo = `${badgeTitle}: ${formatEarthXp(valorMostrado)} XP · ${modelo.area ?? 'Terra'}`;
    return {
      ...modelo,
      pontos: [{ areaId: habit.areaId ?? 'sem-categoria', valor: valorMostrado, titulo, rotulo: `+${formatEarthXp(valorMostrado)}` }],
      estado: !modelo.concluido && hasProgress ? 'parcial' : modelo.estado,
      dado: totalSeries ? { texto: `${seriesFeitas}/${totalSeries}`, rotulo: `${seriesFeitas} de ${totalSeries} séries` } : modelo.dado,
    };
  };

  const placar = <div className="cyc-treino-ciclo">
    <button type="button" className="cyc-treino-placar" aria-expanded={expanded} aria-controls={idRegistro}
      aria-label={`${expanded ? 'Fechar' : 'Registrar'} séries de ${habit.title}: ${seriesFeitas} de ${totalSeries} feitas`}
      onClick={(event) => { event.stopPropagation(); setExpanded((value) => !value); }}>
      {focus && <FitnessGlyph name={focus.icon} size={28} className="cyc-treino-glifo" />}
      <span className="cyc-treino-barra" aria-hidden="true">
        {sessionExercises.map((exercise) => <span key={exercise.id} className="cyc-treino-exercicio" style={{ flexGrow: exercise.sets.length }}>
          {exercise.sets.map((series) => <i key={series.id} data-feita={series.completed && !series.skipped ? '' : undefined} data-pulada={series.skipped ? '' : undefined} />)}
        </span>)}
      </span>
      <span className="cyc-treino-conta" aria-hidden="true"><b>{seriesFeitas}</b>/{totalSeries}</span>
      <ChevronDown size={16} aria-hidden="true" className="cyc-treino-seta" />
    </button>
    <div className="cyc-treino-rodape">
      <span className="cyc-treino-resumo">
        {hasProgress ? `${formatEarthXp(cumulativeXp ?? 0)} XP até agora` : aboveTarget ? 'Meta superada' : partial ? 'Feito em parte' : `${sessionExercises.length} ${sessionExercises.length === 1 ? 'exercício' : 'exercícios'}`}
      </span>
      <button type="button" className="cyc-treino-abrir" aria-label="Abrir Treinos" onClick={(event) => { event.stopPropagation(); navigate('/fitness'); }}>
        Treinos<ArrowUpRight size={14} aria-hidden="true" />
      </button>
      {date.toDateString() === today && <CycleExecutionActions name={habit.title} completed={completed} onStart={executar} />}
    </div>
    <div id={idRegistro} hidden={!expanded} className="cyc-treino-registro" draggable onDragStart={(event) => { event.preventDefault(); event.stopPropagation(); }}>
      {!template && <p className="text-sm text-white/60">O template não está mais na biblioteca.</p>}
      {!disabled && <IntencaoDoTreino treinoId={template?.id} cicloId={habit.id} />}
      {!disabled && <PraticarComElemento exercicios={progressSession?.exerciseResults ?? template?.exercises ?? []} valor={progressSession?.pratica}
        aoMudar={(pratica) => praticarComElemento(pratica, matching ? undefined : habit.id)} />}
      {sessionExercises.map((exercise, exerciseIndex) => { const exerciseFocus = getExercisePresentation(exercise.exerciseId, catalog, 'modality' in exercise ? exercise.modality : template?.modality); const completedSeries = exercise.sets.filter((series) => series.completed && !series.skipped).length; const exerciseResolved = exercise.sets.length > 0 && exercise.sets.every((series) => series.completed || series.skipped); const partialExercise = (completed || exerciseResolved) && completedSeries < exercise.sets.length; return <section key={exercise.id} className="space-y-2 rounded-xl border border-white/10 p-3"><div className="flex items-center gap-2"><input type="checkbox" aria-label={`Encerrar ${exercise.exerciseNameSnapshot} com as séries realizadas`} className="h-5 w-5 shrink-0 accent-emerald-500" disabled={disabled || !exercise.sets.length} checked={!!(matching || recorded || currentCheckin) && exercise.sets.length > 0 && exercise.sets.every((series) => series.completed || series.skipped)} ref={(element) => { if (element) { const count = exercise.sets.filter((series) => series.completed && !series.skipped).length; element.indeterminate = count > 0 && exercise.sets.some((series) => !series.completed && !series.skipped); } }} onChange={(event) => toggleExercise(exerciseIndex, event.target.checked)} /><button type="button" className="flex min-h-10 w-full items-center gap-2 text-left" aria-expanded={!collapsedExercises[exerciseIndex]} aria-controls={`fitness-exercise-${habit.id}-${exerciseIndex}`} onClick={() => setCollapsedExercises((current) => ({ ...current, [exerciseIndex]: !current[exerciseIndex] }))}><span className="min-w-0 flex-1 break-words text-sm font-medium">{exerciseFocus && <FitnessGlyph name={exerciseFocus.icon} size={24} label={exerciseFocus.label} className="mr-2 inline-block align-middle text-[rgb(var(--el-gold))]" />}{exercise.exerciseNameSnapshot}</span><span className="flex shrink-0 flex-col items-end gap-1">{exerciseXp && <span aria-live="polite"><ElementalXpBadge value={`+${formatEarthXp(exerciseXp[exerciseIndex] ?? 0)}`} element="terra" size="sm" title={partialExercise ? 'Exercício realizado parcialmente' : 'Participação deste exercício no XP acumulado do treino'} className={partialExercise ? 'is-partial' : ''}/></span>}<span className="shrink-0 text-xs text-white/40">{partialExercise ? `${completedSeries}/${exercise.sets.length}` : exercise.sets.length} séries</span></span><ChevronDown size={15} className={collapsedExercises[exerciseIndex] ? '' : 'rotate-180'} /></button></div><div id={`fitness-exercise-${habit.id}-${exerciseIndex}`} hidden={!!collapsedExercises[exerciseIndex]} className="space-y-2">{exercise.sets.map((series, setIndex) => {
        const update = (updates: Parameters<typeof logSet>[2]) => {
          try {
            let updated;
            if (matching && active) {
              const nativeExercise = active.exerciseResults[exerciseIndex];
              const nativeSet = nativeExercise?.sets[setIndex];
              updated = nativeExercise && nativeSet ? logSet(nativeExercise.id, nativeSet.id, updates) : undefined;
            } else updated = updateCheckin(habit.id, exerciseIndex, setIndex, updates);
            if (!updated) { toast.error('Confira os valores desta série.'); return; }
            const updatedExercise = updated.exerciseResults[exerciseIndex];
            if (updates.completed && updatedExercise?.sets.length && updatedExercise.sets.every((set) => set.completed || set.skipped)) {
              setCollapsedExercises((current) => ({ ...current, [exerciseIndex]: true }));
            }
            if (updates.completed && updated.exerciseResults.length && updated.exerciseResults.every((item) => item.sets.every((set) => set.completed || set.skipped))) {
              const result = matching ? finish(habit.id) : finishCheckin(habit.id);
              if (result) {
                celebrateCompletion(result);
              }
            }
          } catch (error) { toast.error(error instanceof Error ? error.message : 'Não foi possível registrar a série.'); }
        };
        const checked = (matching || !!recorded || !!currentCheckin) && series.completed;
        const editKey = `${exerciseIndex}-${setIndex}`;
        const showDetails = !checked || editingSets[editKey];
        return <div key={series.id} className={`rounded-xl bg-white/5 ${checked ? 'p-2' : 'p-3'}`}><div className="flex flex-wrap items-center gap-2"><label className="flex min-h-9 items-center gap-2 text-xs"><input type="checkbox" className="h-5 w-5 accent-emerald-500" disabled={disabled} checked={!!checked} onChange={(event) => update({ completed: event.target.checked, skipped: false, ...(series.measureMode === 'reps' ? { reps: series.reps ?? series.targetReps } : { durationSeconds: series.durationSeconds ?? series.targetDurationSeconds }), loadKg: series.loadKg ?? series.targetLoadKg ?? 0 })} />Série {series.setNumber}</label>{checked && <><span className="text-xs text-white/60">{series.measureMode === 'reps' ? `${series.reps ?? series.targetReps ?? 0} reps` : `${series.durationSeconds ?? series.targetDurationSeconds ?? 0} s`} · {series.loadKg ?? series.targetLoadKg ?? 0} kg</span><button type="button" disabled={disabled} aria-label={`Ajustar série ${series.setNumber}`} aria-expanded={!!editingSets[editKey]} onClick={() => setEditingSets((current) => ({ ...current, [editKey]: !current[editKey] }))} className="ml-auto grid h-9 w-9 place-items-center rounded-lg text-white/60 hover:bg-white/10 disabled:opacity-30"><Pencil size={14} /></button></>}</div>{showDetails && <fieldset disabled={disabled} className="mt-2 grid grid-cols-2 gap-2"><FitnessIntegerField label={series.measureMode === 'reps' ? 'Repetições' : 'Segundos'} value={series.measureMode === 'reps' ? series.reps ?? series.targetReps : series.durationSeconds ?? series.targetDurationSeconds} onChange={(value) => { if (value !== undefined) update(series.measureMode === 'reps' ? { reps: value } : { durationSeconds: value }); }} /><label className="text-xs text-white/60">Carga (kg)<input type="number" min="0" step="0.1" className="mt-1 h-12 w-full rounded-xl bg-fitness-canvas px-3 text-base text-white" value={series.loadKg ?? series.targetLoadKg ?? 0} onChange={(event) => update({ loadKg: Number(event.target.value) })} /></label><Seletor forma="trilho" className="col-span-2" rotulo={`Fator de carga da série ${series.setNumber} de ${exercise.exerciseNameSnapshot}`} opcoes={FATORES_DE_CARGA} value={String(series.loadFactor ?? 1)} onChange={(valor) => update({ loadFactor: Number(valor) as 0.8 | 1 | 1.5 })} /></fieldset>}</div>;
      })}</div></section>; })}
      {!completed && date.toDateString() !== today && <p className="text-xs text-white/60">Execução inline disponível no dia de hoje.</p>}
      {active && !matching && <p className="text-xs text-white/60">Conclua ou cancele a outra sessão ativa antes de iniciar este ciclo.</p>}
    </div>
  </div>;

  return <>
    {children({ ajustar, marcar, desmarcar, placar, selo: focus ? <FitnessGlyph name={focus.icon} size={20} label={focus.label} className="cyc-treino-selo" /> : undefined })}
    {createPortal(<AnimatePresence>{rewardPopup && <motion.div key={rewardPopup.id} role="status" aria-live="polite"
      initial={{ opacity: 0, y: reducedMotion ? 0 : 12, scale: reducedMotion ? 1 : 0.9 }}
      animate={{ opacity: [0, 1, 1, 0], y: reducedMotion ? 0 : [12, -8, -28, -48], scale: reducedMotion ? 1 : [0.9, 1.05, 1, 1] }}
      transition={{ duration: 1.9, times: [0, 0.15, 0.7, 1] }}
      style={{ left: 'calc(50% - 3.5rem)', top: '45%' }}
      className="pointer-events-none fixed z-[9999] rounded-xl border border-emerald-300/40 bg-emerald-950/95 px-3 py-1.5 text-center text-emerald-200 shadow-[0_0_16px_rgba(52,211,153,0.25)]">
      {rewardPopup.partes.map((parte) => <ElementalXpBadge key={parte.elementId} value={`+${formatEarthXp(parte.xp)}`} element={parte.elementId} size="sm" />)}
    </motion.div>}</AnimatePresence>, document.body)}
  </>;
}
