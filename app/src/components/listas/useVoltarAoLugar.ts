import { useCallback, useEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

const lugares = new Map<string, number>();

/**
 * Quem abre um item e volta quer continuar de onde estava. A página do app começa sempre no topo; aqui, só quando a pessoa volta
 * (e não quando chega), a lista retorna ao mesmo ponto. Chame o que isto devolve ao sair pela lista.
 */
export function useVoltarAoLugar() {
  const { key } = useLocation(), voltou = useNavigationType() === 'POP';
  useEffect(() => {
    const topo = lugares.get(key);
    if (topo === undefined || !voltou) return;
    const quadro = requestAnimationFrame(() => { lugares.delete(key); window.scrollTo({ top: topo, behavior: 'instant' }); });
    return () => cancelAnimationFrame(quadro);
  }, [key, voltou]);
  return useCallback(() => { lugares.set(key, window.scrollY); }, [key]);
}
