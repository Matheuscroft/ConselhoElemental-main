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
  const liceu = useAppStore(state => state.liceuItens);
  useEffect(() => {
    const vistos = new Set<string>();
    // Os cursos do Liceu também têm cidade, para os feriados das aulas.
    const cidades = [...oficios.map(item => item.cidade), ...liceu.map(item => item.kind === 'curso' ? item.cidade : undefined)];
    for (const cidade of cidades) {
      if (!cidade || vistos.has(cidade.ibge)) continue;
      vistos.add(cidade.ibge);
      void carregarCalendarioLocal(cidade);
    }
  }, [oficios, liceu]);
  useVigiaDoPonto();
  return null;
}
