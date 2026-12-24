import type { CSSProperties } from 'react';
import { quadroDaFase } from './fases-da-lua';
import './lua-mini.css';

/** A Lua de verdade em miniatura: um recorte da folha de 32 fases. `volta` é o ângulo no ciclo, em graus: 0 na Nova, 180 na Cheia. Decorativa: o nome da fase fica ao lado. */
export function LuaMini({ volta, sul = false, className = '' }: { readonly volta: number; readonly sul?: boolean; readonly className?: string }) {
  const { coluna, linha } = quadroDaFase(volta);
  return <span className={`lua-mini ${className}`.trim()} data-sul={sul || undefined} aria-hidden="true" style={{ '--lm-x': `${coluna / 7 * 100}%`, '--lm-y': `${linha / 3 * 100}%` } as CSSProperties} />;
}
