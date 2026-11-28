import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { useAppStore } from '@/stores/appStore';
import './altar.css';

const MAX_CONTAS = 9;
const diaDe = (valor: unknown) => { const d = valor ? new Date(valor as string) : null; return d && !Number.isNaN(d.getTime()) ? d.toDateString() : null; };

/** A constância como um fio de contas: um losango por ciclo, cheio na cor do elemento quando já foi feito hoje. Só lê. */
export function FioDaConstancia() {
  const habits = useAppStore((s) => s.habits);
  const ciclos = habits.filter((h) => !h.parentId && h.sourceModule !== 'modulo_treino');
  const hoje = new Date().toDateString();
  const feitos = ciclos.filter((h) => diaDe(h.lastCompletedAt) === hoje).length;
  const mostrados = ciclos.slice(0, MAX_CONTAS);
  return <section className="alt-fio-constancia" aria-labelledby="alt-constancia-titulo">
    <div className="ds-secao"><h2 id="alt-constancia-titulo">O poder da constância</h2><Link className="ds-elo" to="/ciclos">Ver ciclos</Link></div>
    {ciclos.length ? <>
      <ul className="alt-contas" aria-label={`${feitos} de ${ciclos.length} ciclos feitos hoje`}>
        {mostrados.map((h) => <li key={h.id} data-feito={diaDe(h.lastCompletedAt) === hoje ? '' : undefined} style={{ '--alt-cor': `var(--element-${h.elementId}, var(--mat-latao))` } as CSSProperties}><i aria-hidden="true" /></li>)}
        {ciclos.length > MAX_CONTAS && <li className="alt-contas-mais">+{ciclos.length - MAX_CONTAS}</li>}
      </ul>
      <p className="ds-nota alt-constancia-nota">{feitos} de {ciclos.length} {ciclos.length === 1 ? 'ciclo feito hoje' : 'ciclos feitos hoje'}</p>
    </> : <p className="ds-nota alt-constancia-nota">O que se repete vira um fio. Comece em Ciclos.</p>}
  </section>;
}
