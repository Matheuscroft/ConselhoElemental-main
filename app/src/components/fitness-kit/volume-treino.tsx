import { useMemo, useState } from 'react';
import { WeeklyBars } from './BarTracks';
import { SaudePainel } from './saude-painel';
import { formatMinutes } from '@/lib/fitness-kit/format';
import { useWeekStartsOnPreference } from '@/lib/temporal';
import { workoutVolume } from '@/lib/workout/workout-volume';
import type { Granularity } from '@/lib/domain/xp-timeline';
import { useWorkoutStore } from '@/stores/workoutStore';

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
/** Eight weeks or six months: enough to see a trend, few enough for a phone. */
const QUANTOS: Record<Granularity, number> = { week: 8, month: 6 };
const rotulo = (start: number, granularity: Granularity, longo = false) => {
  const d = new Date(start);
  if (granularity === 'month') return longo ? `${MESES[d.getMonth()]} de ${d.getFullYear()}` : MESES[d.getMonth()];
  return longo ? `semana de ${d.getDate()} ${MESES[d.getMonth()]}` : `${d.getDate()}/${d.getMonth() + 1}`;
};

/**
 * Workout volume over time (item 16b): minutes trained per week or month, with the number of
 * sessions, from the native and the legacy sessions of the active profile.
 */
export function VolumeDeTreino({ order = 2 }: { order?: number }) {
  const [granularity, setGranularity] = useState<Granularity>('week');
  const { weekStartsOn } = useWeekStartsOnPreference();
  const native = useWorkoutStore((state) => state.nativeDataById[state.currentAccountId ?? 'local']);
  const legacy = useWorkoutStore((state) => state.accountDataById[state.currentAccountId ?? 'local']);
  const volume = useMemo(() => workoutVolume({ native, legacy }, { granularity, count: QUANTOS[granularity], now: new Date(), weekStartsOn: weekStartsOn === 1 ? 1 : 0 }),
    [native, legacy, granularity, weekStartsOn]);
  const maior = Math.max(1, ...volume.periods.map((period) => period.minutes));
  const atual = volume.periods.length - 1;
  const tem = volume.sessions > 0;
  const janela = granularity === 'week' ? `nas últimas ${QUANTOS.week} semanas` : `nos últimos ${QUANTOS.month} meses`;

  return (
    <SaudePainel
      glass
      order={order}
      arrivalKey={`volume-${granularity}`}
      title="Volume ao longo do tempo"
      subtitle={tem ? `${volume.sessions} ${volume.sessions === 1 ? 'sessão' : 'sessões'} ${janela}` : `Minutos de treino ${janela}`}
      highlight={tem ? { value: volume.minutes, format: formatMinutes } : undefined}
    >
      {(arrived) => (
        <div className="saude-volume">
          <div className="saude-alternador" role="radiogroup" aria-label="Agrupar por">
            {(['week', 'month'] as const).map((opcao) => (
              <button key={opcao} type="button" role="radio" aria-checked={granularity === opcao} onClick={() => setGranularity(opcao)}>{opcao === 'week' ? 'Semanas' : 'Meses'}</button>
            ))}
          </div>
          <WeeklyBars
            data={volume.periods.map((period, indice) => ({
              label: rotulo(period.start, granularity), value: period.minutes, isToday: indice === atual,
              caption: `${rotulo(period.start, granularity, true)}: ${formatMinutes(period.minutes)}, ${period.sessions} ${period.sessions === 1 ? 'sessão' : 'sessões'}`,
            }))}
            max={maior}
            limitLabel={formatMinutes(maior)}
            arrived={arrived}
            ariaLabel={`Minutos de treino ${janela}`}
          />
          {!tem && <p className="saude-volume-nota">Conclua um treino e o volume aparece aqui, semana a semana.</p>}
        </div>
      )}
    </SaudePainel>
  );
}
