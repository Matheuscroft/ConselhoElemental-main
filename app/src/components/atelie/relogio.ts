import { useEffect, useRef, useState } from 'react';

export const relogio = (segundos: number) => `${Math.floor(segundos / 60)}:${String(Math.floor(segundos % 60)).padStart(2, '0')}`;

/** Quanto tempo passou, parando e voltando sem perder a conta. */
export function useRelogio() {
  const [segundos, setSegundos] = useState(0), [rodando, setRodando] = useState(false);
  const base = useRef({ inicio: 0, antes: 0 });
  useEffect(() => {
    if (!rodando) return;
    base.current.inicio = Date.now();
    const passo = window.setInterval(() => setSegundos(base.current.antes + (Date.now() - base.current.inicio) / 1000), 250);
    return () => { window.clearInterval(passo); base.current.antes += (Date.now() - base.current.inicio) / 1000; };
  }, [rodando]);
  const zerar = () => { setRodando(false); base.current = { inicio: 0, antes: 0 }; setSegundos(0); };
  return { segundos, rodando, alternar: () => setRodando(!rodando), zerar };
}
