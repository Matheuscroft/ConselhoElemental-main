/**
 * Ref de um unico cartao de vidro pintado: marca data-visivel enquanto o cartao esta na tela (mesma regra de
 * vidro-vivo.ts, sem varrer a arvore). Uso: <section className="material-vidro" ref={vidroRef}>. Sem
 * IntersectionObserver o cartao fica parado. React 19: a funcao devolvida desfaz a observacao ao desmontar.
 */
let io: IntersectionObserver | null = null;

export function vidroRef(el: HTMLElement | null): (() => void) | void {
  if (!el || typeof IntersectionObserver === 'undefined') return;
  io ??= new IntersectionObserver((entradas) => {
    for (const e of entradas) {
      if (e.isIntersecting) e.target.setAttribute('data-visivel', '');
      else e.target.removeAttribute('data-visivel');
    }
  }, { rootMargin: '40px' });
  const observador = io;
  observador.observe(el);
  return () => { observador.unobserve(el); el.removeAttribute('data-visivel'); };
}
