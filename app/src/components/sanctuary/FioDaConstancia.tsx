import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { useCalendarioLocal } from '@/components/oficio/useCalendarioLocal';
import { ciclosDoAltar } from '@/lib/sanctuary/ciclos-do-altar';
import { useAppStore } from '@/stores/appStore';
import './altar.css';

const MAX_CONTAS = 9;

/** A constância como um fio de contas: um losango por ciclo de hoje, cheio na cor do elemento quando já foi feito hoje. Só lê. */
export function FioDaConstancia() {
  // O dia depende também das rotações, do Ofício e do Liceu, não só dos ciclos.
  const { habits, getHabitsForDate } = useAppStore();
  useCalendarioLocal();
  const agora = new Date();
  const ciclos = ciclosDoAltar(getHabitsForDate(agora), agora);
  const feitos = ciclos.filter((c) => c.feito).length;
  const mostrados = ciclos.slice(0, MAX_CONTAS);
  return <section className="alt-fio-constancia" aria-labelledby="alt-constancia-titulo">
    <div className="ds-secao"><h2 id="alt-constancia-titulo">O poder da constância</h2><Link className="ds-elo" to="/ciclos">Ver ciclos</Link></div>
    {ciclos.length ? <>
      <ul className="alt-contas" aria-label={`${feitos} de ${ciclos.length} ciclos feitos hoje`}>
        {mostrados.map(({ habit, feito }) => <li key={habit.id} data-feito={feito ? '' : undefined} style={{ '--alt-cor': `var(--element-${habit.elementId}, var(--mat-latao))` } as CSSProperties}><i aria-hidden="true" /></li>)}
        {ciclos.length > MAX_CONTAS && <li className="alt-contas-mais">+{ciclos.length - MAX_CONTAS}</li>}
      </ul>
      <p className="ds-nota alt-constancia-nota">{feitos} de {ciclos.length} {ciclos.length === 1 ? 'ciclo feito hoje' : 'ciclos feitos hoje'}</p>
    </> : <p className="ds-nota alt-constancia-nota">{habits.some((h) => h.sourceModule !== 'modulo_treino') ? 'Nenhum ciclo para hoje.' : 'O que se repete vira um fio. Comece em Ciclos.'}</p>}
  </section>;
}
