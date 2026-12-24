import { useMemo } from 'react';
import { bichosDe, type Especie } from '@/lib/bestiario/tipos';
import { useAppStore } from '@/stores/appStore';

/** As espécies dos bichos que moram na casa (sem os guardados). Vazio: o Jardim não fala de planta tóxica. */
export function useEspeciesDaCasa(): Especie[] {
  const lacos = useAppStore(state => state.lacosItens), itens = useAppStore(state => state.bestiarioItens);
  return useMemo(() => [...new Set(bichosDe(lacos, itens).filter(bicho => !bicho.guardado).map(bicho => bicho.ficha?.especie ?? 'outro'))], [lacos, itens]);
}
