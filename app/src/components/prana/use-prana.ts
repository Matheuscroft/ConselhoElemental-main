import { useEffect, useMemo, useState } from 'react';
import { diasDoPrana, type DiaDoPrana } from '@/lib/prana/prana';
import { fontesDoPrana } from '@/lib/prana/loja';
import { useAppStore } from '@/stores/appStore';

const UM_MINUTO = 60_000;

/** Os dias do Prana até agora; o último é o de hoje. Refaz a conta quando um registro muda e a cada minuto, porque a hora acordado também gasta. */
export function usePrana(): readonly DiaDoPrana[] {
  const [agora, setAgora] = useState(() => Date.now());
  const habits = useAppStore(state => state.habits), tasks = useAppStore(state => state.tasks);
  const sleepEntries = useAppStore(state => state.sleepEntries), foodEntries = useAppStore(state => state.foodEntries);
  const altarRegistros = useAppStore(state => state.altarRegistros), leiturasDosChakras = useAppStore(state => state.leiturasDosChakras);
  const arcadiaRegistros = useAppStore(state => state.arcadiaRegistros), alimentacao = useAppStore(state => state.user.alimentacao);
  useEffect(() => {
    const ler = () => { if (!document.hidden) setAgora(Date.now()); };
    const relogio = window.setInterval(ler, UM_MINUTO);
    document.addEventListener('visibilitychange', ler);
    return () => { window.clearInterval(relogio); document.removeEventListener('visibilitychange', ler); };
  }, []);
  return useMemo(
    () => diasDoPrana(fontesDoPrana({ habits, tasks, sleepEntries, foodEntries, altarRegistros, leiturasDosChakras, arcadiaRegistros, user: { alimentacao } }), new Date(agora)),
    [habits, tasks, sleepEntries, foodEntries, altarRegistros, leiturasDosChakras, arcadiaRegistros, alimentacao, agora],
  );
}
