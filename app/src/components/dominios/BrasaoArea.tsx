import type { ReactNode } from 'react';

/**
 * The shield every area of Domínios sits in: a flat heater shield drawn once,
 * filled by the element's ink (`--catalogue-accent`, written by the group) and
 * outlined in the same ink. Decorative only; whoever uses it says the area in text.
 */
export function EscudoSvg() {
  return <svg className="dom-escudo-forma" viewBox="0 0 64 74" focusable="false" aria-hidden="true">
    <path className="dom-escudo-fundo" d="M6 5h52v31c0 17-11.5 28.5-26 33C17.5 64.5 6 53 6 36z" />
    <path className="dom-escudo-aro" d="M11 10h42v26c0 13.5-8.5 23.5-21 27.5C19.5 59.5 11 49.5 11 36z" />
  </svg>;
}

/** The shield with something at its centre; `ativo` lights it, and a linked area carries the brass ribbon. */
export function Escudo({ children, ativo = true, fita = false }: { children: ReactNode; ativo?: boolean; fita?: boolean }) {
  return <span className="dom-escudo" data-ativo={ativo ? '' : undefined} aria-hidden="true">
    <EscudoSvg />
    <span className="dom-escudo-centro">{children}</span>
    {fita && <span className="dom-fita" />}
  </span>;
}
