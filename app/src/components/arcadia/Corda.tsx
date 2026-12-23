import type { CSSProperties } from 'react';

/** Até aqui, cada registro é uma conta; acima disso, vira corda. */
const CONTAS = 10;

/** O limite do dia: por tempo, uma corda que se enche; por registros, uma conta para cada um. Fica de ouro ao passar. Só desenho; o texto ao lado diz quanto foi. */
export function Corda({ uso, limite, por }: { uso: number; limite: number; por: 'minutos' | 'registros' }) {
  const passou = uso > limite || undefined;
  if (por === 'registros' && limite <= CONTAS) return <span className="arc-contas" aria-hidden="true" data-passou={passou}>{Array.from({ length: limite }, (_, i) => <i key={i} data-cheia={i < uso || undefined} />)}</span>;
  return <span className="arc-corda" aria-hidden="true" data-passou={passou} style={{ '--uso': Math.min(1, limite ? uso / limite : 0) } as CSSProperties}>{uso > 0 && <i />}</span>;
}
