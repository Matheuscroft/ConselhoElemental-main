import { Link } from 'react-router-dom';
import { Contagem } from '@/components/motion/Contagem';

export interface AlternadorRituaisProps {
  ativa: 'lista' | 'trilhas';
  /** Rituais pendentes. */
  pendentes: number;
  /** Trilhas abertas (Jornadas e Grandes Obras). */
  trilhas: number;
}

/**
 * Escolha entre Encargos e Trilhas: duas abas de índice do guia (a ativa em ouro, sobre um fio de latão),
 * cada uma com o nome e a contagem. São links; a ativa leva `aria-current`.
 */
export function AlternadorRituais({ ativa, pendentes, trilhas }: AlternadorRituaisProps) {
  return <nav className="rit-visao abas-pagina" aria-label="Visualização dos encargos" data-ativa={ativa}>
    <Link to="/rituais" aria-current={ativa === 'lista' ? 'page' : undefined}>
      <span className="rit-visao-nome">Encargos</span>
      <b><Contagem valor={pendentes} beat="settle" /></b>
    </Link>
    <Link to="/rituais?view=trilhas" aria-current={ativa === 'trilhas' ? 'page' : undefined}>
      <span className="rit-visao-nome">Trilhas</span>
      <b><Contagem valor={trilhas} beat="settle" /></b>
    </Link>
  </nav>;
}

export default AlternadorRituais;
