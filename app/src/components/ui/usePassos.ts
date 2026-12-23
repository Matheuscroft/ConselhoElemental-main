import { useEffect, useRef, useState } from 'react';
import type { Falha } from '@/components/liceu/Campo';

/**
 * Um formulário em passos: a cada passo, o foco vai para a pergunta e a janela volta ao topo; um erro leva ao campo dele
 * (`Campo`, por `data-campo`). Ponha `raiz` no formulário e `pergunta` no título do passo.
 */
export function usePassos(inicial = 0) {
  const [passo, setPasso] = useState(inicial), [falha, setFalha] = useState<Falha | null>(null);
  const raiz = useRef<HTMLFormElement>(null), pergunta = useRef<HTMLHeadingElement>(null), visto = useRef(inicial);
  useEffect(() => {
    if (visto.current === passo) return;
    visto.current = passo;
    pergunta.current?.focus({ preventScroll: true });
    raiz.current?.closest('[role="dialog"]')?.scrollTo({ top: 0 });
  }, [passo]);
  useEffect(() => {
    if (!falha?.campo) return;
    const quadro = requestAnimationFrame(() => {
      const lugar = raiz.current?.querySelector<HTMLElement>(`[data-campo="${falha.campo}"]`);
      lugar?.querySelector<HTMLElement>('input, textarea, button')?.focus({ preventScroll: true });
      lugar?.scrollIntoView({ block: 'nearest' });
    });
    return () => cancelAnimationFrame(quadro);
  }, [falha]);
  /** Sem falha, só troca de passo; com ela, vai ao passo do campo e mostra o erro. */
  const ir = (qual: number, erro: Falha | null = null) => { setPasso(qual); setFalha(erro); };
  return { passo, ir, falha, setFalha, raiz, pergunta };
}
