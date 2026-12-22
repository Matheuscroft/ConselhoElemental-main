import './elemental-timer.css';
import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play, ChevronUp } from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { attachTimerRuntime, timerActivity } from '@/lib/timer/runtime';
import { formatTime } from '@/constants';
import { AmpulhetaSimples } from '@/components/foco/AmpulhetaSimples';
import { fracaoDoPlano, marcoAlcancado } from '@/components/foco/foco-tempo';
import { alternarCronometro } from '@/components/oficio/vigia-do-ponto';
import { fracaoDaAmpulheta } from '@/lib/foco/ampulheta';

/**
 * The focus screen, minimised: a floating mini-player in the app's glass.
 * Tapping it opens the focus screen again; the round button pauses and resumes.
 * The clock itself is owned by the timer runtime, exactly as before.
 */
export function ActiveTimerBar() {
  const state = useAppStore();
  const [storageUnavailable, setStorageUnavailable] = useState(false);
  useEffect(() => attachTimerRuntime(useAppStore, window, () => setStorageUnavailable(true)), []);
  const activity = timerActivity(state), timer = state.timer;
  if (!activity || !timer.entityId) return null;
  const params = new URLSearchParams({ atividade: timer.entityId, cronometro: '1' });
  if (timer.entityType === 'TASK') params.set('view', 'lista');
  if (timer.activityDate) params.set('data', timer.activityDate);
  const href = `${timer.entityType === 'TASK' ? '/rituais' : '/ciclos'}?${params}`;
  const name = activity.title;
  const plannedMinutes = 'plannedTimeMinutes' in activity ? activity.plannedTimeMinutes : undefined;
  const planned = plannedMinutes && plannedMinutes > 0 ? plannedMinutes * 60 : undefined;
  const met = !!planned && marcoAlcancado(fracaoDoPlano(timer.elapsedSeconds, planned)) >= 4;
  return <aside className="active-timer-bar foco-mini ds-glass-float" aria-label="Cronômetro da atividade" data-running={timer.isRunning} data-plano={!!planned} data-meta={met}
    style={{ '--foco-cor': `var(--element-${activity.elementId})` } as CSSProperties}>
    <Link className="foco-mini-abrir" to={href} aria-label={`Abrir cronômetro de ${name}`}>
      <span className="foco-mini-selo"><AmpulhetaSimples fracao={fracaoDaAmpulheta(timer.elapsedSeconds, planned)} correndo={timer.isRunning} /></span>
      <span className="foco-mini-texto">
        <strong>{name}</strong>
        <span className="foco-mini-tempo"><i className="foco-mini-ponto" aria-hidden="true" />{timer.isRunning ? 'Em foco' : 'Pausado'} · {formatTime(timer.elapsedSeconds)}</span>
      </span>
      <ChevronUp className="foco-mini-expandir" size={20} aria-hidden="true" />
    </Link>
    <button type="button" className="foco-mini-pausar" aria-label={timer.isRunning ? 'Pausar cronômetro atual' : 'Retomar cronômetro atual'} onClick={alternarCronometro}>{timer.isRunning ? <Pause size={22} fill="currentColor" strokeWidth={0} aria-hidden="true" /> : <Play size={22} fill="currentColor" strokeWidth={0} aria-hidden="true" />}</button>
    {storageUnavailable && <small role="status">Mantenha o app aberto. Não foi possível guardar o cronômetro para recarga.</small>}
  </aside>;
}
