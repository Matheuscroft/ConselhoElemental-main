/**
 * O vidro pintado so anima enquanto esta na tela: marca data-visivel nos .material-vidro visiveis dentro da raiz e
 * tira a marca ao sair. Sem IntersectionObserver nada anima (o cartao fica parado). Novos cartoes sao observados
 * quando entram. Devolve a funcao que desfaz tudo.
 */
export function vidroVivo(raiz: HTMLElement): () => void {
  if (typeof IntersectionObserver === 'undefined') return () => {};
  const visto = new WeakSet<Element>();
  const io = new IntersectionObserver((entradas) => {
    for (const e of entradas) {
      if (e.isIntersecting) e.target.setAttribute('data-visivel', '');
      else e.target.removeAttribute('data-visivel');
    }
  }, { rootMargin: '40px' });
  const varrer = () => raiz.querySelectorAll('.material-vidro').forEach((el) => {
    if (!visto.has(el)) { visto.add(el); io.observe(el); }
  });
  varrer();
  const mo = new MutationObserver(varrer);
  mo.observe(raiz, { childList: true, subtree: true });
  return () => { mo.disconnect(); io.disconnect(); };
}
