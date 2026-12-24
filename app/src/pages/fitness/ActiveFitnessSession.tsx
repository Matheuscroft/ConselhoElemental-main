import { useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Check } from 'lucide-react';
import { toast } from 'sonner';
import { IntencaoDoTreino } from '@/components/workout/IntencaoDoTreino';
import { PraticarComElemento } from '@/components/workout/PraticarComElemento';
import { ExerciseCard, FitnessHeader, FitnessPageShell } from '@/components/fitness-kit';
import { MidiaDoExercicio } from '@/components/fitness-kit/midia-exercicio';
import { TreinoBarraAcao } from '@/components/fitness-kit/treino-barra';
import { TreinoCena } from '@/components/fitness-kit/treino-cena';
import { TreinoDescanso, useDescanso } from '@/components/fitness-kit/treino-descanso';
import { TreinoEstatisticas } from '@/components/fitness-kit/treino-estatisticas';
import '@/components/fitness-kit/treino-uau.css';
import '@/components/fitness-kit/progressao-uau.css';
import { ProgressaoSugestao } from '@/components/fitness-kit/progressao-sugestao';
import { CampoNumerico, DemonstracaoCompacta, EsforcoChips } from '@/components/fitness-kit/progressao-ativo';
import { historicoDoExercicio, sugestaoDeProgressao, type EntradaDeHistorico, type SugestaoDeProgressao } from '@/lib/workout/progressao';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useWorkoutStore } from '@/stores/workoutStore';
import { FitnessDurationField } from '@/components/workout/FitnessDurationField';
import { formatDuracaoFalada } from '@/lib/fitness-kit/format';
import { coreLevelToDefaultPerceivedExertion } from '@/lib/core/native-workout-reward';
import { resolveExerciseMedia } from '@/lib/workout/exercise-media';
import type { ExecutedExercise, NativeWorkoutSession, WorkoutSet } from '@/types/workout';
import { Seletor } from '@/components/ui/Seletor';
import { BraseiroDaSessao } from '@/components/workout/BraseiroVivo';
import { useSino } from '@/components/foco/useSino';
import { guardarSinoDoDescanso, sinoDoDescanso } from '@/lib/workout/descanso';
import { SegurarParaEncerrar } from '@/components/workout/SegurarParaEncerrar';

const FATORES_DE_CARGA = [{ valor: '0.8', rotulo: 'Leve ×0,8', detalhe: 'Leve (×0,8)' }, { valor: '1', rotulo: 'Manutenção ×1', detalhe: 'Manutenção (×1,0)' }, { valor: '1.5', rotulo: 'PR ×1,5', detalhe: 'Progressão / PR (×1,5)' }] as const;

interface ProgressaoDaSerie { historico: EntradaDeHistorico[]; sugestao: SugestaoDeProgressao }
interface DemoDaSerie { exercicio: Parameters<typeof DemonstracaoCompacta>[0]['exercicio']; aberta: boolean; onAlternar: () => void }

function NativeSetRow({ exercise, series, defaultEffortLevel, progressao, demo }: { exercise: ExecutedExercise; series: WorkoutSet; defaultEffortLevel: number; progressao?: ProgressaoDaSerie; demo?: DemoDaSerie }) {
  const logSet = useWorkoutStore((state) => state.logSet);
  const [amount, setAmount] = useState(String(series.measureMode === 'reps' ? series.reps || series.targetReps || 0 : series.durationSeconds || series.targetDurationSeconds || 0));
  const [load, setLoad] = useState(String(series.loadKg ?? series.targetLoadKg ?? 0));
  const [distance, setDistance] = useState(String(series.distanceMeters ?? ''));
  const [notes, setNotes] = useState(series.activityNotes ?? '');
  const defaultRpe = coreLevelToDefaultPerceivedExertion(defaultEffortLevel);
  const [perceivedExertion, setPerceivedExertion] = useState(String(series.perceivedExertion ?? defaultRpe));
  const save = (completed = series.completed) => {
    const value = Number(amount.replace(',', '.'));
    const kg = Number(load.replace(',', '.'));
    if (!amount.trim() || !load.trim() || !Number.isFinite(value) || !Number.isFinite(kg)) return false;
    if (distance && (!Number.isFinite(Number(distance.replace(',', '.'))) || Number(distance.replace(',', '.')) < 0)) return false;
    return !!logSet(exercise.id, series.id, { distanceMeters: distance ? Number(distance.replace(',', '.')) : undefined, activityNotes: notes, loadKg: kg, perceivedExertion: Number(perceivedExertion), completed, skipped: false,
      ...(series.measureMode === 'reps' ? { reps: value } : { durationSeconds: value }) });
  };
  const inputClass = 'treino-campo';
  const temCarga = !['running', 'swimming', 'cycling', 'martial_arts'].includes(exercise.modality ?? '');
  // "Usar" goes through the same edit path as typing: local state plus logSet on the field's own patch.
  const sug = progressao?.sugestao;
  const usaCarga = !!sug && sug.cargaKg != null && temCarga && !(sug.motivo === 'subir-reps' && sug.segundos != null);
  const quantidade = sug ? (series.measureMode === 'reps' ? sug.reps : sug.segundos) : undefined;
  const usaQuantidade = !!sug && quantidade != null && (sug.motivo === 'subir-reps' || sug.cargaKg == null || !temCarga);
  const aplicada = usaCarga ? Number(load.replace(',', '.')) === sug!.cargaKg : usaQuantidade ? Number(amount) === quantidade : true;
  const usarSugestao = () => {
    if (!sug) return;
    if (usaCarga) { setLoad(String(sug.cargaKg)); logSet(exercise.id, series.id, { loadKg: sug.cargaKg }); }
    if (usaQuantidade) { setAmount(String(quantidade)); logSet(exercise.id, series.id, series.measureMode === 'reps' ? { reps: quantidade } : { durationSeconds: quantidade }); }
  };
  if (series.completed && !series.skipped) return <div className="treino-recibo fitness-set-receipt items-center justify-between">
    <p className="min-w-0 flex-1 text-base leading-snug text-fitness-text">Série {series.setNumber} · Concluída · {series.measureMode === 'reps' ? `${series.reps ?? 0} reps` : formatDuracaoFalada(series.durationSeconds ?? 0)} · esforço {series.perceivedExertion ?? defaultRpe}/10</p>
    <button type="button" aria-label={`Desmarcar série ${series.setNumber} de ${exercise.exerciseNameSnapshot}`} className="fitness-set-receipt-seal shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--el-gold))]" style={{ width: 48, height: 48 }} onClick={() => save(false)}><Check size={24} strokeWidth={2.75} /></button>
  </div>;
  const sugestaoEl = progressao ? <ProgressaoSugestao chave={`${exercise.id}`} historico={progressao.historico} sugestao={progressao.sugestao} aplicada={aplicada} onUsar={usarSugestao} /> : null;
  return <div className="treino-serie">
    <div className="flex items-center justify-between gap-3"><span className="treino-serie-nome">Série {series.setNumber}</span><button type="button" aria-label={`${series.completed ? 'Desmarcar' : 'Concluir'} série ${series.setNumber} de ${exercise.exerciseNameSnapshot}`} aria-pressed={series.completed} className="treino-acao treino-acao--concluir !min-h-0 !p-0" style={{ width: 56, height: 56, borderRadius: '50%' }} onClick={() => { if (!save(!series.completed)) toast.error('Informe repetições ou segundos positivos e uma carga válida.'); }}><Check size={26} strokeWidth={2.75} /></button></div>
    {sugestaoEl && (demo ? <DemonstracaoCompacta titulo={exercise.exerciseNameSnapshot} exercicio={demo.exercicio} aberta={demo.aberta} onAlternar={demo.onAlternar}>{sugestaoEl}</DemonstracaoCompacta> : sugestaoEl)}
    {!sugestaoEl && demo && <DemonstracaoCompacta titulo={exercise.exerciseNameSnapshot} exercicio={demo.exercicio} aberta={demo.aberta} onAlternar={demo.onAlternar} />}
    <div className="treino-serie-campos" data-colunas="2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 11.5rem), 1fr))' }}>{series.measureMode === 'reps' ? <CampoNumerico rotulo="Repetições" ariaLabel={`Repetições da série ${series.setNumber} de ${exercise.exerciseNameSnapshot}`} valor={amount} passo={1} minimo={1} onMudar={(next) => { setAmount(next); if (next !== '') logSet(exercise.id, series.id, { reps: Number(next) }); }} /> : <FitnessDurationField seconds={amount === '' ? undefined : Number(amount)} minutes={['running', 'swimming', 'cycling', 'martial_arts'].includes(exercise.modality ?? '')} onChange={(value) => { setAmount(value == null ? '' : String(value)); if (value != null) logSet(exercise.id, series.id, { durationSeconds: value }); }} />}{['running', 'swimming', 'cycling', 'martial_arts'].includes(exercise.modality ?? '') ? <p className="treino-campo-leitura">Descanso: {formatDuracaoFalada(series.restSeconds ?? 0)}</p> : <CampoNumerico rotulo="Carga (kg)" ariaLabel={`Carga da série ${series.setNumber} de ${exercise.exerciseNameSnapshot}`} valor={load} passo={2.5} minimo={0} decimal onMudar={(next) => { setLoad(next); const n = Number(next.replace(',', '.')); if (next !== '' && Number.isFinite(n)) logSet(exercise.id, series.id, { loadKg: n }); }} onSair={() => save()} />}</div>
    <EsforcoChips valor={perceivedExertion} rotuloAcessivel={`Esforço percebido da série ${series.setNumber} de ${exercise.exerciseNameSnapshot}, de 1 a 10`} onMudar={(next) => { setPerceivedExertion(next); logSet(exercise.id, series.id, { perceivedExertion: Number(next) }); }} />
    {['running', 'swimming', 'cycling'].includes(exercise.modality ?? '') && <label className="treino-campo-rotulo">Distância deste bloco (metros, opcional)<input aria-label={`Distância da série ${series.setNumber}`} inputMode="decimal" className={inputClass} value={distance} onChange={event => { const next = event.target.value; if (!/^\d*[.,]?\d*$/.test(next)) return; setDistance(next); logSet(exercise.id, series.id, { distanceMeters: next ? Number(next.replace(',', '.')) : undefined }); }} /></label>}
    <label className="treino-campo-rotulo">O que você fez? (opcional)<textarea aria-label={`Descrição da série ${series.setNumber}`} maxLength={2000} rows={2} className="treino-campo mt-1" placeholder={temCarga ? 'Ex.: pegada, ritmo, como a série se sentiu…' : 'Ex.: corrida leve, subida, técnica praticada…'} value={notes} onChange={event => { setNotes(event.target.value); logSet(exercise.id, series.id, { activityNotes: event.target.value }); }} /></label>
    <p className="treino-ajuda">Descanso: {formatDuracaoFalada(series.restSeconds ?? 0)}{series.completed ? ' · Concluída' : series.skipped ? ' · Pulada' : ''}</p>
    {!['running', 'swimming', 'cycling', 'martial_arts'].includes(exercise.modality ?? '') && <div className="treino-campo-rotulo"><span>Fator de carga da série</span><Seletor forma="trilho" rotulo={`Fator de carga da série ${series.setNumber} de ${exercise.exerciseNameSnapshot}`} opcoes={FATORES_DE_CARGA} value={String(series.loadFactor ?? 1)} onChange={(valor) => { if (!logSet(exercise.id, series.id, { loadFactor: Number(valor) as 0.8 | 1 | 1.5 })) toast.error('Não foi possível atualizar o fator desta série.'); }} /></div>}
    {!series.completed && <button type="button" className="treino-acao w-full" onClick={() => logSet(exercise.id, series.id, { skipped: !series.skipped, completed: false })}>{series.skipped ? 'Retomar série' : 'Pular série'}</button>}
  </div>;
}

export function ActiveFitnessSession() {
  const navigate = useNavigate();
  const { sessionId } = useParams();
  const session = useWorkoutStore((state) => state.activeNativeSession);
  const completedSession = useWorkoutStore((state) => state.nativeHistory.find((item) => item.id === sessionId && item.status === 'completed'));
  if (completedSession) return <Navigate to={`/treinos/resumo/${completedSession.id}`} replace />;
  return session && session.id === sessionId ? <SessionExecution key={session.id} onFinished={(finished) => navigate(`/treinos/resumo/${finished.id}`, { replace: true })} /> : <Navigate to="/fitness?tab=history" replace />;
}

function SessionExecution({ onFinished }: { onFinished: (session: NativeWorkoutSession) => void }) {
  const navigate = useNavigate();
  const session = useWorkoutStore((state) => state.activeNativeSession)!;
  const catalog = useWorkoutStore((state) => state.nativeCatalog);
  const togglePause = useWorkoutStore(state => state.toggleSessionPause);
  const finishSession = useWorkoutStore((state) => state.finishSession);
  const discardNativeSession = useWorkoutStore((state) => state.discardNativeSession);
  const praticarComElemento = useWorkoutStore((state) => state.praticarComElemento);
  const [expanded, setExpanded] = useState<string | null>(session.exerciseResults[0]?.id ?? null);
  // Which exercises have their full demonstration open; kept for this session only, never persisted.
  const [demosAbertas, setDemosAbertas] = useState<Record<string, boolean>>({});
  const [confirm, setConfirm] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [actionHeight, setActionHeight] = useState<number>();
  const [finishing, setFinishing] = useState(false);
  const nativeHistory = useWorkoutStore((state) => state.nativeHistory);
  // Rest only reads which sets are done: it never delays or records anything.
  // The session can vanish while finishing, before the screen navigates away, so it is read defensively.
  const resultados = session?.exerciseResults;
  const setsConcluidas = useMemo(
    () => (resultados ?? []).flatMap((exercise) => exercise.sets.filter((series) => series.completed && !series.skipped).map((series) => ({ id: series.id, descansoSegundos: series.restSeconds ?? 0 }))),
    [resultados],
  );
  const haSeriePendente = (resultados ?? []).some((exercise) => exercise.sets.some((series) => !series.completed && !series.skipped));
  const { descanso, dispensar, esticar } = useDescanso(session, setsConcluidas, haSeriePendente);
  const { preparar, tocar } = useSino(), [sino, setSino] = useState(sinoDoDescanso), [fimDeDescanso, setFimDeDescanso] = useState(0);
  // Cada série feita joga fagulhas; o fim do descanso também, mais baixo. Desmarcar uma série não joga.
  const [feitas, setFeitas] = useState({ agora: setsConcluidas.length, rajadas: 0 });
  if (feitas.agora !== setsConcluidas.length) {
    setFeitas({ agora: setsConcluidas.length, rajadas: feitas.rajadas + (setsConcluidas.length > feitas.agora ? 1 : 0) });
    // Fechou as séries do exercício aberto: abre o próximo que ainda tem série por fazer.
    const falta = (exercise: ExecutedExercise) => exercise.sets.some((series) => !series.completed && !series.skipped), aberto = (resultados ?? []).find((exercise) => exercise.id === expanded);
    if (setsConcluidas.length > feitas.agora && aberto && !falta(aberto)) { const proximo = (resultados ?? []).slice().sort((a, b) => a.order - b.order).find(falta); if (proximo) setExpanded(proximo.id); }
  }
  // O iPhone só abre o som num toque: qualquer toque na tela do treino serve, para o sino poder tocar no fim do descanso.
  const abrirSom = () => { if (sino) preparar(); };
  // A conclusão pode remover a sessão antes da navegação ser processada.
  if (!session) return <Navigate to="/fitness?tab=history" replace />;
  const sets = session.exerciseResults.flatMap((exercise) => exercise.sets);
  const completed = sets.filter((series) => series.completed && !series.skipped).length;
  const doneSets = sets.filter(series => series.completed && !series.skipped);
  const activeMinutes = doneSets.reduce((sum, series) => sum + (series.measureMode === 'reps' ? (series.reps ?? 0) * 4 : series.durationSeconds ?? 0), 0) / 60;
  const distanceMeters = doneSets.reduce((sum, series) => sum + (series.distanceMeters ?? 0), 0);
  const emOrdem = session.exerciseResults.slice().sort((a, b) => a.order - b.order), daVez = emOrdem.find((exercise) => exercise.id === expanded && exercise.sets.some((series) => !series.completed && !series.skipped)) ?? emOrdem.find((exercise) => exercise.sets.some((series) => !series.completed && !series.skipped));
  const pending = sets.some((series) => !series.completed && !series.skipped);
  const finish = () => {
    setFinishing(true);
    try { const result = finishSession(); if (result) { onFinished(result); } else {
      setFinishing(false);
      if (!useWorkoutStore.getState().activeNativeSession) { toast.info('Sessão vazia descartada, sem registro ou Prana.'); navigate('/fitness', { replace: true }); }
    } }
    catch (error) { toast.error(error instanceof Error ? error.message : 'Não foi possível registrar o treino. Tente novamente.'); setFinishing(false); }
  };
  return <FitnessPageShell focused withFixedAction fixedActionHeight={actionHeight} showPageMap={false}>
    <TreinoCena className="tg-tela"><div onClickCapture={abrirSom}>
    <FitnessHeader title={session.nameSnapshot} onBack={() => navigate('/fitness')} backLabel="Voltar à biblioteca mantendo o treino" />
    <BraseiroDaSessao sessao={session} descanso={descanso} concluidas={completed} total={sets.length} rajada={{ n: feitas.rajadas + fimDeDescanso, forca: descanso ? 1 : .6 }} sino={sino}
      aoTrocarSino={() => { guardarSinoDoDescanso(!sino); setSino(!sino); if (!sino) preparar(); }} aoAlternar={togglePause} />
    <p className="progressao-sr" role="status">{completed} de {sets.length} séries concluídas. {session.pausedAt ? 'Treino em pausa: este período não conta.' : 'Os descansos contam no tempo total; a pausa é só para interromper o treino.'}</p>
    <IntencaoDoTreino treinoId={session.templateId} cicloId={session.coreHabitId} />
    <PraticarComElemento exercicios={session.exerciseResults} valor={session.pratica} aoMudar={praticarComElemento} />
    <section aria-labelledby="treino-exercicios" className="ds-moldura mt-4"><h2 id="treino-exercicios" className="ds-titulo-ornado">Exercícios</h2><div className="space-y-4">{emOrdem.map((exercise) => {
      const done = exercise.sets.filter((series) => series.completed && !series.skipped).length;
      const definition = catalog.find((item) => item.id === exercise.exerciseId);
      const legacy = definition?.legacyId ? useWorkoutStore.getState().getExerciseById(definition.legacyId) : undefined;
      const media = resolveExerciseMedia(exercise, definition, legacy);
      const midiaReal = Boolean(media.src || media.poster);
      const exercicioMidia = definition ?? { name: exercise.exerciseNameSnapshot, category: exercise.modality };
      const historico = historicoDoExercicio(nativeHistory, exercise.exerciseId);
      const repsPlanejadas = Math.max(0, ...exercise.sets.map((series) => series.targetReps ?? 0));
      const segundosPlanejados = Math.max(0, ...exercise.sets.map((series) => series.targetDurationSeconds ?? 0));
      const sugestao = sugestaoDeProgressao(historico, { repsMax: repsPlanejadas || undefined, segundos: segundosPlanejados || undefined });
      const seriePendente = exercise.sets.find((series) => !series.completed && !series.skipped);
      return <ExerciseCard key={exercise.id} title={exercise.exerciseNameSnapshot} subtitle={`${done} de ${exercise.sets.length} séries`} state={done === exercise.sets.length ? 'completed' : expanded === exercise.id ? 'active' : 'pending'} progress={exercise.sets.length ? done / exercise.sets.length * 100 : 0} expanded={expanded === exercise.id} onToggle={() => setExpanded(expanded === exercise.id ? null : exercise.id)}>{midiaReal && <MidiaDoExercicio title={exercise.exerciseNameSnapshot} {...media} exercicio={exercicioMidia} />}{exercise.sets.map((series) => <NativeSetRow key={series.id} exercise={exercise} series={series} defaultEffortLevel={session.effortLevel ?? 1} progressao={series.id === seriePendente?.id ? { historico, sugestao } : undefined} demo={series.id === seriePendente?.id && !midiaReal ? { exercicio: exercicioMidia, aberta: !!demosAbertas[exercise.id], onAlternar: () => setDemosAbertas((atual) => ({ ...atual, [exercise.id]: !atual[exercise.id] })) } : undefined} />)}</ExerciseCard>;
    })}</div></section>
    {doneSets.length > 0 && <section aria-labelledby="treino-registrado" className="ds-moldura mt-4"><h2 id="treino-registrado" className="ds-titulo-ornado">Registrado até agora</h2><TreinoEstatisticas denso metrics={[
      { id: 'ativo', label: 'Tempo ativo registrado', value: activeMinutes.toLocaleString('pt-BR', { maximumFractionDigits: 1 }), unit: 'min' },
      { id: 'distancia', label: 'Distância informada', value: distanceMeters > 0 ? (distanceMeters / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) : '—', unit: distanceMeters > 0 ? 'km' : undefined },
    ]} /></section>}
    </div></TreinoCena>
    <AlertDialog open={confirm} onOpenChange={setConfirm}><AlertDialogContent className="fitness-dialog border-white/10 bg-fitness-canvas text-fitness-text"><AlertDialogHeader><AlertDialogTitle>Finalizar com séries pendentes?</AlertDialogTitle><AlertDialogDescription>Somente as séries marcadas como concluídas entram no volume do treino.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Continuar treino</AlertDialogCancel><AlertDialogAction disabled={finishing} className="bg-[rgb(var(--el-gold))] text-[rgb(var(--el-canvas))]" onClick={(event) => { event.preventDefault(); finish(); }}>Confirmar finalização</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    <AlertDialog open={confirmDiscard} onOpenChange={setConfirmDiscard}><AlertDialogContent className="fitness-dialog border-white/10 bg-fitness-canvas text-fitness-text"><AlertDialogHeader><AlertDialogTitle>Cancelar este treino?</AlertDialogTitle><AlertDialogDescription>A sessão será descartada sem salvar no histórico e sem gerar XP ou alterar Prana. Seu template continuará na biblioteca.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Continuar treino</AlertDialogCancel><AlertDialogAction className="bg-red-600 text-white hover:bg-red-700" onClick={() => { if (discardNativeSession(session.id)) { navigate('/fitness', { replace: true }); toast.success('Treino cancelado sem salvar.'); } else toast.error('Não foi possível cancelar esta sessão.'); }}>Descartar treino</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    <TreinoBarraAcao onHeightChange={setActionHeight}>
      {descanso && <TreinoDescanso key={descanso.serie} sessao={session} descanso={descanso} aSeguir={daVez?.exerciseNameSnapshot} onAcabar={() => { setFimDeDescanso((antes) => antes + 1); if (sino) tocar(523, 2.2, .28); navigator.vibrate?.(180); }} onEsticar={esticar} onDispensar={dispensar} />}
      <div className="treino-barra-botoes">
        <SegurarParaEncerrar disabled={finishing || confirm || confirmDiscard} aoCompletar={() => pending ? setConfirm(true) : finish()}>{finishing ? 'Registrando…' : pending ? 'Finalizar treino' : 'Concluir treino'}</SegurarParaEncerrar>
        <button type="button" className="treino-acao" disabled={finishing || confirm || confirmDiscard} onClick={() => setConfirmDiscard(true)}>Cancelar treino</button>
      </div>
    </TreinoBarraAcao>
  </FitnessPageShell>;
}
