import { preserveCycleDateScroll } from '@/components/cycles/cycle-date-navigation';
import { preserveTemporalScroll } from '@/components/temporal/temporal-navigation';
import { useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { preserveQuestStepScroll } from '@/components/quests/quest-navigation';
import { preserveAreaFilterScroll } from '@/components/elemental/navigation';
import { preserveDiscoveryScroll, preserveSamePlace } from './discovery-scroll';
import { PERCURSO_VAZIO, andar, ehEloDeVoltar, guardarLugar, marcar, voltarPara } from './voltar-ao-lugar';

/** Página nova começa no topo; voltar reabre na altura em que estava; editar filtros da mesma página preserva a posição. */
export function ScrollToTop() {
  const { key, pathname, search, state } = useLocation();
  const movimento = useNavigationType();
  const previousPath = useRef<string | undefined>(undefined);
  const percurso = useRef(PERCURSO_VAZIO), peloEloDeVoltar = useRef(false), soltar = useRef<(() => void) | undefined>(undefined);

  useLayoutEffect(() => {
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => { window.history.scrollRestoration = previous; };
  }, []);

  // A altura e o último botão tocado ficam na parada atual. Durante a volta quem mexe na tela é o app, e nada se guarda.
  useLayoutEffect(() => {
    const aoRolar = () => { if (!soltar.current) percurso.current = guardarLugar(percurso.current, window.scrollY); };
    const aoTocar = (evento: MouseEvent) => {
      const peca = evento.target instanceof Element ? evento.target.closest('a[href], button') : null;
      peloEloDeVoltar.current = peca !== null && ehEloDeVoltar(peca);
      if (peca) percurso.current = guardarLugar(percurso.current, window.scrollY, marcar(peca));
    };
    window.addEventListener('scroll', aoRolar, { passive: true });
    document.addEventListener('click', aoTocar, true);
    return () => { window.removeEventListener('scroll', aoRolar); document.removeEventListener('click', aoTocar, true); soltar.current?.(); };
  }, []);

  useLayoutEffect(() => {
    const preserve = preserveCycleDateScroll(previousPath.current, pathname, state)
      || preserveTemporalScroll(previousPath.current, pathname, state)
      || preserveDiscoveryScroll(previousPath.current, pathname, state)
      || preserveSamePlace(previousPath.current, pathname, state)
      || preserveAreaFilterScroll(previousPath.current, pathname, state)
      || preserveQuestStepScroll(previousPath.current, pathname, state);
    previousPath.current = pathname;
    const passo = andar(percurso.current, movimento, key, pathname + search, peloEloDeVoltar.current);
    percurso.current = passo.percurso; peloEloDeVoltar.current = false; soltar.current?.();
    if (passo.volta) { soltar.current = voltarPara(passo.volta, () => { soltar.current = undefined; }); return; }
    if (!preserve) window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [key, movimento, pathname, search, state]);

  return null;
}
