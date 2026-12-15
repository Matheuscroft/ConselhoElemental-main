import { useEffect, useState } from 'react';
import { carregarMapa, mapaChegou } from './idiomas';

/** Baixa o mapa dos idiomas dados e redesenha quando chegam. Devolve se todos já chegaram. */
export function useMapas(codigos: readonly (string | null)[]): boolean {
  const [, redesenhar] = useState(0);
  const chave = codigos.join('|');
  useEffect(() => {
    let vivo = true;
    codigos.forEach(codigo => { if (!mapaChegou(codigo)) carregarMapa(codigo).then(() => { if (vivo) redesenhar(n => n + 1); }, () => {}); });
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);
  return codigos.every(mapaChegou);
}
