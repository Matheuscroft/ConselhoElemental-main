import { Link } from 'react-router-dom';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { Contagem } from '@/components/motion/Contagem';

export interface AlternadorRituaisProps {
  ativa: 'lista' | 'trilhas';
  /** Rituais pendentes. */
  pendentes: number;
  /** Trilhas abertas (Jornadas e Grandes Obras). */
  trilhas: number;
}

/**
 * Escolha entre Rituais e Trilhas: dois medalhões de latão (o ativo em ouro, com um feixe curto),
 * o nome e a contagem de cada um, e um losango que desliza sob o ativo. Reaproveita a `ds-glass-float`
 * que já existia: não soma vidro.
 */
export function AlternadorRituais({ ativa, pendentes, trilhas }: AlternadorRituaisProps) {
  return <nav className="rit-visao ds-glass-float" aria-label="Visualização dos encargos" data-ativa={ativa}>
    <span className="rit-visao-indicador" aria-hidden="true" />
    <Link to="/rituais" aria-current={ativa === 'lista' ? 'page' : undefined}>
      <span className="rit-medalhao" aria-hidden="true"><ArcaneIcon name="ritual" size={20} /></span>
      <span className="rit-visao-nome">Encargos</span>
      <b><Contagem valor={pendentes} beat="settle" /></b>
    </Link>
    <Link to="/rituais?view=trilhas" aria-current={ativa === 'trilhas' ? 'page' : undefined}>
      <span className="rit-medalhao" aria-hidden="true"><ArcaneIcon name="jornada" size={20} /></span>
      <span className="rit-visao-nome">Trilhas</span>
      <b><Contagem valor={trilhas} beat="settle" /></b>
    </Link>
  </nav>;
}

export default AlternadorRituais;
