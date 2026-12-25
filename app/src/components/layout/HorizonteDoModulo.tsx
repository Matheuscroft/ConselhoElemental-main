import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { horizonteDoCaminho } from '@/lib/horizonte';

/** Escreve na raiz da página o elemento do módulo aberto: os botões e as escolhas dele, também nas janelas, acendem nessa cor. */
export function HorizonteDoModulo() {
  const elemento = horizonteDoCaminho(useLocation().pathname);
  useLayoutEffect(() => {
    if (!elemento) return;
    const raiz = document.documentElement;
    raiz.dataset.horizonte = elemento;
    return () => { delete raiz.dataset.horizonte; };
  }, [elemento]);
  return null;
}
