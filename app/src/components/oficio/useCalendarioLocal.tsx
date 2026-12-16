import { useEffect, useSyncExternalStore } from 'react';
import { aoMudarCalendarioLocal, carregarCalendarioLocal, versaoDoCalendarioLocal } from '@/lib/oficio/feriados-locais';
import { useAppStore } from '@/stores/appStore';
import { useVigiaDoPonto } from './vigia-do-ponto';

/** Quem desenha o dia do ofício chama isto: quando o calendário de feriados da cidade chega, a tela se refaz. */
export function useCalendarioLocal(): number {
  return useSyncExternalStore(aoMudarCalendarioLocal, versaoDoCalendarioLocal);
}

/** Busca, uma vez por sessão, o calendário de cada cidade de trabalho cadastrada. Não desenha nada. */
export function CarregadorDeFeriados() {
  const oficios = useAppStore(state => state.workJobs);
  useEffect(() => {
    const vistos = new Set<string>();
    for (const oficio of oficios) {
      if (!oficio.cidade || vistos.has(oficio.cidade.ibge)) continue;
      vistos.add(oficio.cidade.ibge);
      void carregarCalendarioLocal(oficio.cidade);
    }
  }, [oficios]);
  useVigiaDoPonto();
  return null;
}
