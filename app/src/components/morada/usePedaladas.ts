import { useEffect, useMemo } from 'react';
import { pedaladasDoTreino } from '@/lib/morada/pedaladas';
import { useAppStore } from '@/stores/appStore';
import { useWorkoutStore } from '@/stores/workoutStore';

/** As pedaladas ao ar livre do Treinos (só leitura) e, ao abrir, o acerto dos cuidados que venceram pelo uso (ADR-026, fase 3b). */
export function usePedaladas(acertar = false) {
  const historico = useWorkoutStore(state => state.nativeHistory);
  const itens = useAppStore(state => state.moradaItens), registros = useAppStore(state => state.moradaRegistros);
  const pedaladas = useMemo(() => pedaladasDoTreino(historico), [historico]);
  useEffect(() => { if (acertar && itens.some(item => item.kind === 'cuidado' && item.cadaUso)) useAppStore.getState().acertarUsoDaMorada(pedaladas); }, [acertar, itens, registros, pedaladas]);
  return pedaladas;
}
