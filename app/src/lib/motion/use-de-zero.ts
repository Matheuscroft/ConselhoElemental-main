import { useEffect, useState } from 'react';

/**
 * A value that rests at zero until `atraso` ms after mounting, then moves to
 * the real one, so a figure is seen arriving. With `parte` false it is just
 * the value: a return visit never stages anything twice.
 *
 * Shared by the scenes that count their figures up on arrival (Astrolábio,
 * Domínios, the element page, Mais and the achievements); each scene keeps
 * its own entry flag and context.
 */
export function useDeZero(valor: number, atraso: number, parte: boolean): number {
  const [chegou, setChegou] = useState(false);
  useEffect(() => {
    if (!parte) return;
    const fim = window.setTimeout(() => setChegou(true), atraso);
    return () => window.clearTimeout(fim);
  }, [parte, atraso]);
  return parte && !chegou ? 0 : valor;
}
