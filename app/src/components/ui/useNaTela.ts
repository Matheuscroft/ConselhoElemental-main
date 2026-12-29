import { useEffect, useState, type RefObject } from 'react';

/** Se a peça está à vista: o que se mexe sozinho para quando ela sai da tela. */
export function useNaTela(alvo: RefObject<Element | null>): boolean {
  const [naTela, setNaTela] = useState(true);
  useEffect(() => {
    if (!alvo.current) return;
    const observador = new IntersectionObserver((avisos) => { const entrada = avisos[avisos.length - 1]; if (entrada) setNaTela(entrada.isIntersecting); }, { rootMargin: '40px' });
    observador.observe(alvo.current);
    return () => observador.disconnect();
  }, [alvo]);
  return naTela;
}
