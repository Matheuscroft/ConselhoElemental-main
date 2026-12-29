import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import './miniaturas.css';

/** Viva só quando a miniatura está na tela e a aba está à vista. */
function useViva(alvo: React.RefObject<Element | null>) {
  const [naTela, setNaTela] = useState(true), [aberta, setAberta] = useState(() => typeof document === 'undefined' || !document.hidden);
  useEffect(() => {
    const el = alvo.current;
    const olho = el && typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver((avisos) => setNaTela(avisos[avisos.length - 1].isIntersecting)) : null;
    if (el) olho?.observe(el);
    const aba = () => setAberta(!document.hidden);
    document.addEventListener('visibilitychange', aba);
    return () => { olho?.disconnect(); document.removeEventListener('visibilitychange', aba); };
  }, [alvo]);
  return naTela && aberta;
}

/**
 * A moldura de toda miniatura do painel: decorativa (aria-hidden; o rótulo do cartão leva o valor) e sem botão, então cabe dentro do link do cartão.
 * Só anda (transform e opacity) quando está na tela, a aba está à vista e o movimento não está reduzido.
 */
export function Mini({ nome, children, className }: { nome: string; children: ReactNode; className?: string }) {
  const raiz = useRef<HTMLSpanElement>(null);
  const reduzido = useMotionPreference();
  const viva = useViva(raiz) && !reduzido;
  return <span ref={raiz} className={`sp-mini${className ? ` ${className}` : ''}`} data-mini={nome} data-viva={viva ? '' : undefined} aria-hidden="true">{children}</span>;
}
