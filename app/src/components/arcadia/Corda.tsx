import type { CSSProperties } from 'react';

/** O limite do dia como uma corda: ela se enche com o uso e fica de ouro ao passar. Só desenho; o texto ao lado diz quanto foi. */
export function Corda({ uso, limite }: { uso: number; limite: number }) {
  return <span className="arc-corda" aria-hidden="true" data-passou={uso > limite || undefined} style={{ '--uso': Math.min(1, limite ? uso / limite : 0) } as CSSProperties}><i /></span>;
}
