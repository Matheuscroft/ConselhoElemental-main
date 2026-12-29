import { useMemo } from 'react';
import { ESCOLHAS_INICIAIS, lerPersonagem } from '@/lib/personagem/personagem';
import { chaveDoRetrato, type ComDetalhes } from '@/lib/personagem/retrato';
import { useAppStore } from '@/stores/appStore';

/** O rosto que aparece no espelho é o do personagem que a pessoa criou. */
export function useMeuRosto(): ComDetalhes {
  const guardado = useAppStore(state => state.user?.personagem);
  return useMemo(() => lerPersonagem(guardado) ?? ESCOLHAS_INICIAIS, [guardado]);
}

/** O que muda o rosto desenhado: serve de chave para remontar a cena só quando a aparência muda. */
export const chaveDoRosto = (mago: ComDetalhes) => chaveDoRetrato(mago, 'perto') ?? `${mago.forma}|${mago.elemento}|${mago.barba}`;
