import { useCallback, useEffect, useRef, useState } from 'react';
import { formatClock } from '@/lib/fitness-kit/format';
import { DURATION } from '@/lib/motion/motion';
import { comMaisTempo, guardarDescanso, lerDescanso, relogioMs, restanteMs, type Descanso } from '@/lib/workout/descanso';
import type { NativeWorkoutSession } from '@/types/workout';
import { TreinoAnel } from './treino-anel';
import './treino-uau.css';

export interface SerieConcluidaParaDescanso {
  id: string;
  /** Rest planned after this set, in seconds. */
  descansoSegundos: number;
}

/**
 * Starts a rest when a set is newly completed in front of the person. It only reads which sets are done: opening a session
 * that already has sets done starts nothing new, only brings back a rest that was still running, and nothing here can block,
 * delay or record a set.
 */
export function useDescanso(sessao: NativeWorkoutSession | null, concluidas: readonly SerieConcluidaParaDescanso[], haProxima: boolean) {
  const [descanso, setDescanso] = useState<Descanso | null>(() => sessao && haProxima ? lerDescanso(sessao.id, relogioMs(sessao, Date.now())) : null);
  const vistas = useRef<ReadonlySet<string> | null>(null), atual = useRef(sessao);
  useEffect(() => { atual.current = sessao; });
  useEffect(() => {
    const ids = new Set(concluidas.map((serie) => serie.id));
    const anteriores = vistas.current, quem = atual.current;
    vistas.current = ids;
    if (anteriores === null || !quem) return;
    const nova = concluidas.find((serie) => !anteriores.has(serie.id));
    if (nova && haProxima && nova.descansoSegundos > 0) setDescanso({ sessao: quem.id, serie: nova.id, comeco: relogioMs(quem, Date.now()), total: nova.descansoSegundos });
    // The set that called for this rest was undone, or there is nothing left to rest for.
    else setDescanso((antes) => antes && (!haProxima || !ids.has(antes.serie)) ? null : antes);
  }, [concluidas, haProxima]);
  useEffect(() => { guardarDescanso(descanso); }, [descanso]);
  const dispensar = useCallback(() => setDescanso(null), []);
  const esticar = useCallback((segundos: number) => setDescanso((antes) => antes && comMaisTempo(antes, segundos)), []);
  return { descanso, dispensar, esticar };
}

/** The ring that empties while the person rests, with a way out that is always one tap away. */
export function TreinoDescanso({ sessao, descanso, aSeguir, onAcabar, onEsticar, onDispensar }: {
  sessao: NativeWorkoutSession; descanso: Descanso; /** The next set, by name. */ aSeguir?: string; onAcabar: () => void; onEsticar: (segundos: number) => void; onDispensar: () => void;
}) {
  const [agora, setAgora] = useState(() => Date.now()), parado = !!sessao.pausedAt;
  useEffect(() => {
    if (parado) return;
    const tique = window.setInterval(() => setAgora(Date.now()), 250);
    return () => window.clearInterval(tique);
  }, [parado]);
  const restante = restanteMs(descanso, Math.max(relogioMs(sessao, agora), descanso.comeco));
  const pronto = restante === 0, acabar = useRef(onAcabar);
  useEffect(() => { acabar.current = onAcabar; });
  useEffect(() => {
    if (!pronto) return;
    acabar.current();
    const fim = window.setTimeout(onDispensar, DURATION.conjure * 6);
    return () => window.clearTimeout(fim);
  }, [pronto, onDispensar]);
  return <div className="treino-descanso" data-pronto={pronto}>
    <TreinoAnel valor={restante / (descanso.total * 1000)} tamanho={40} espessura={5} />
    <div className="treino-descanso-texto">
      {/* The countdown is not announced every second; only the end is. */}
      <span className="treino-descanso-tempo" aria-hidden={pronto ? undefined : true}>{pronto ? 'Hora da próxima' : formatClock(Math.ceil(restante / 1000))}</span>
      <span className="treino-descanso-rotulo">{aSeguir ?? 'Descansando'}</span>
    </div>
    <span className="sr-only" role="status">{pronto ? 'Descanso terminado. Pronto para a próxima série.' : ''}</span>
    {!pronto && <button type="button" className="ds-botao" data-tipo="secundario" data-curto="" aria-label="Mais 30 segundos de descanso" onClick={() => onEsticar(30)}>+30 s</button>}
    <button type="button" className="ds-botao" data-tipo="secundario" data-curto="" onClick={onDispensar} aria-label={pronto ? 'Fechar o descanso' : 'Pular descanso'}>{pronto ? 'Fechar' : 'Pular'}</button>
  </div>;
}
