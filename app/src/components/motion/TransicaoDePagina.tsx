import { useLayoutEffect, type Ref } from 'react';
import { Link, useLocation, useNavigate, type LinkProps, type NavigateOptions, type To } from 'react-router-dom';

/**
 * Page-to-page movement with the browser's View Transitions, for an app on `BrowserRouter`
 * (whose `viewTransition` prop does nothing outside the data routers). The old page is pictured,
 * the navigation runs, and the new picture is taken once the new page has committed, so the
 * crossfade and any shared `view-transition-name` (an area's name, in Pilares) meet on real pages.
 * Without the API, or with reduced motion, it is an ordinary navigation.
 */
let concluir: (() => void) | undefined;

/** The page was reached through a view transition: AppLayout then skips its own fade, so the two never stack. */
export const chegouComTransicao = (state: unknown) =>
  typeof state === 'object' && state !== null && (state as { transicao?: unknown }).transicao === true;

export function useNavegarComTransicao() {
  const navigate = useNavigate();
  return (to: To, options: NavigateOptions = {}) => {
    const iniciar = typeof document.startViewTransition === 'function' ? document.startViewTransition.bind(document) : undefined;
    if (!iniciar || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      navigate(to, options);
      return;
    }
    const state = { ...(typeof options.state === 'object' && options.state !== null ? options.state : {}), transicao: true };
    iniciar(() => new Promise<void>((resolve) => {
      // A navigation that never commits (same place, a guard) must not hold the screen.
      const limite = window.setTimeout(fim, 800);
      function fim() { window.clearTimeout(limite); concluir = undefined; resolve(); }
      concluir = fim;
      navigate(to, { ...options, state });
    }));
  };
}

/** Mounted once inside the router: a committed location is the moment the new picture is taken. */
export function FimDaTransicao() {
  const { key } = useLocation();
  useLayoutEffect(() => { concluir?.(); }, [key]);
  return null;
}

/** A `Link` whose ordinary click moves with a view transition; new-tab and modified clicks stay the browser's. */
export function LinkComTransicao({ onClick, to, replace, state, ref, ...props }: LinkProps & { ref?: Ref<HTMLAnchorElement> }) {
  const navegar = useNavegarComTransicao();
  return <Link
    ref={ref}
    to={to}
    replace={replace}
    state={state}
    {...props}
    onClick={(evento) => {
      onClick?.(evento);
      if (evento.defaultPrevented || evento.button !== 0 || evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey || props.target || props.reloadDocument) return;
      evento.preventDefault();
      navegar(to, { replace, state });
    }}
  />;
}
