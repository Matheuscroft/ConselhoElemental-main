import { useEffect, useRef } from 'react';

/** O sino das peças do tempo. O iPhone só deixa tocar o que foi aberto por um toque: `preparar` vai no botão de começar. */
export function useSino() {
  const contexto = useRef<AudioContext | null>(null);
  useEffect(() => () => { void contexto.current?.close(); contexto.current = null; }, []);
  const preparar = () => {
    const Classe = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!contexto.current && Classe) contexto.current = new Classe();
    if (contexto.current?.state === 'suspended') void contexto.current.resume();
  };
  const tocar = (hz: number, duracao = .9, forca = .3) => {
    const som = contexto.current; if (!som || som.state !== 'running') return;
    for (const [vezes, volume] of [[1, forca], [2.76, forca / 3]] as const) {
      const oscilador = som.createOscillator(), ganho = som.createGain(), quando = som.currentTime;
      oscilador.frequency.value = hz * vezes; ganho.gain.setValueAtTime(volume, quando); ganho.gain.exponentialRampToValueAtTime(.001, quando + duracao);
      oscilador.connect(ganho).connect(som.destination); oscilador.start(quando); oscilador.stop(quando + duracao + .02);
    }
  };
  return { preparar, tocar };
}
