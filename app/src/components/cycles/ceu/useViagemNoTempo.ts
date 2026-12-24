import { useCallback, useEffect, useRef, useState } from 'react';
import type { ViagemNoTempo } from '@/components/foco/cena-comum';

/**
 * Viajar no tempo pelos instrumentos do céu. `viagem` é o que a cena segue quadro a quadro; `mostrado` é o instante escrito na tela, de `passo` em
 * `passo` (em ms), para o texto não correr mais que o dedo. Sem viagem, os dois são o relógio.
 */
export function useViagemNoTempo(agora: number, passo: number) {
  const viagem = useRef<ViagemNoTempo>({ alvo: agora, agora, puxando: false }), [longe, setLonge] = useState<number | null>(null);
  useEffect(() => { if (longe === null) viagem.current.alvo = agora; }, [agora, longe]);
  /** Leva o instrumento a um instante; `null` volta para agora. */
  const irPara = useCallback((quando: number | null) => { viagem.current.puxando = false; viagem.current.alvo = quando ?? Date.now(); setLonge(quando); }, []);
  const arrastar = useCallback((quando: number) => { viagem.current.puxando = true; viagem.current.alvo = quando; setLonge(Math.round(quando / passo) * passo); }, [passo]);
  return { viagem, mostrado: longe ?? agora, viajando: longe !== null, irPara, arrastar };
}
export type Viagem = ReturnType<typeof useViagemNoTempo>;
