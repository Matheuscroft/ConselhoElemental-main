import { useMemo } from 'react';
import { ESCOLHAS_INICIAIS, lerPersonagem, type Escolhas } from '@/lib/personagem/personagem';
import { useAppStore } from '@/stores/appStore';

/** O rosto que aparece no espelho é o do personagem que a pessoa criou. */
export function useMeuRosto(): Pick<Escolhas, 'forma' | 'barba'> {
  const guardado = useAppStore(state => state.user?.personagem);
  return useMemo(() => lerPersonagem(guardado) ?? ESCOLHAS_INICIAIS, [guardado]);
}
