import type { CSSProperties } from 'react';
import { GLIFOS_LUA, GLIFOS_SIGNO, faseDaLua, signoDoCeu } from './glifos-ceu';

/**
 * Glifo do céu, solto e na cor do texto: uma fase da Lua (fase: chave, nome ou emoji) ou um signo (signo: chave, nome ou
 * caractere). A luz da lua é preenchida com opacidade .9; no Hemisfério Sul (sul) a lua gira 180°, como o MoonDisc.
 * Devolve null quando não reconhece a fase ou o signo, para quem chama manter o texto. Decorativo: o nome fica ao lado.
 */
export function GlifoCeu({ fase, signo, sul = false, size = 16, className = '', style }: {
  fase?: string | null; signo?: string | null; sul?: boolean; size?: 14 | 16 | 20 | 24;
  className?: string; style?: CSSProperties;
}) {
  const chaveLua = fase ? (faseDaLua(fase) ?? (fase in GLIFOS_LUA ? (fase as keyof typeof GLIFOS_LUA) : null)) : null;
  const chaveSigno = signo ? (signoDoCeu(signo) ?? (signo in GLIFOS_SIGNO ? (signo as keyof typeof GLIFOS_SIGNO) : null)) : null;
  const lua = chaveLua ? GLIFOS_LUA[chaveLua] : null;
  const sig = !lua && chaveSigno ? GLIFOS_SIGNO[chaveSigno] : null;
  if (!lua && !sig) return null;
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={size <= 16 ? 2 : 1.5} strokeLinecap="round" strokeLinejoin="round" className={`glifo-ceu ${className}`.trim()} style={{ display: 'inline-block', verticalAlign: '-0.2em', flexShrink: 0, ...style }} aria-hidden="true" focusable="false">
      {lua ? (
        <g transform={sul ? 'rotate(180 12 12)' : undefined} data-sul={sul ? 'true' : undefined}>
          {lua.luz ? <path d={lua.luz} fill="currentColor" stroke="none" opacity={0.9} /> : null}
          <path d={lua.traco} />
        </g>
      ) : <path d={sig!.traco} />}
    </svg>
  );
}

export default GlifoCeu;
