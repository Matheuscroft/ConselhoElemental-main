import { useMemo, type CSSProperties } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { Link } from 'react-router-dom';
import { Vazio } from '@/components/elemental/blocos/Vazio';
import { useAppStore } from '@/stores/appStore';
import { buildQuestTrails, nextQuestCards, trailHref } from './quest-path';
import { marcosDaTrilha } from './CartaDeTrilha';
import { HEXAGONO } from './BrasaoDaTrilha';
import './quests.css';
import '@/components/sanctuary/altar.css';

/** As Jornadas em curso como um caminho: um escudo por trilha, ligados por um fio de latão, com o próximo passo e os marcos. */
export function QuestNextSteps() {
  const { quests, projects, tasks, habits } = useAppStore(useShallow(state => ({ quests: state.quests, projects: state.projects, tasks: state.tasks, habits: state.habits })));
  const trails = useMemo(() => buildQuestTrails({ quests, projects, tasks, habits }), [quests, projects, tasks, habits]);
  const next = nextQuestCards(trails);
  return <section className="quest-home alt-jornadas" aria-labelledby="quest-home-title">
    <div className="ds-secao"><h2 id="quest-home-title">Jornadas em curso</h2><Link className="ds-elo" to="/rituais?view=trilhas">Ver jornadas</Link></div>
    {next.length ? <ol className="alt-caminho">{next.map(trail => {
      const { marcos, feitos } = marcosDaTrilha(trail.done, trail.total);
      return <li key={trail.key}><Link className="alt-passo" data-element={trail.element} style={{ '--alt-cor': `var(--element-${trail.element})` } as CSSProperties} to={trailHref(trail.key, trail.next!.key)} aria-label={`${trail.title}, ${trail.done} de ${trail.total} encargos concluídos. Próximo passo: ${trail.next!.title}`}>
        <span className="alt-escudo" aria-hidden="true">
          <svg viewBox="0 0 160 180" focusable="false"><path className="alt-escudo-fundo" d={HEXAGONO} /></svg>
          <b>{trail.done}<small>/{trail.total}</small></b>
        </span>
        <span className="alt-passo-texto"><strong>{trail.title}</strong><small>{trail.next!.title}</small>
          {marcos > 0 && <span className="alt-losangos" aria-hidden="true">{Array.from({ length: marcos }, (_, n) => <i key={n} data-marco={n < feitos ? 'feito' : n === feitos ? 'atual' : 'resta'} />)}</span>}
        </span>
      </Link></li>;
    })}</ol> : <Vazio compacto titulo={trails.length ? 'Explore suas trilhas' : 'Sua próxima aventura começa aqui'} texto={trails.length ? 'Veja as etapas das suas Jornadas e Grandes Obras.' : 'Organize uma Jornada ou Grande Obra em pequenas etapas.'} acao={<Link className="ds-botao" data-tipo="secundario" to="/rituais?view=trilhas">Explorar trilhas</Link>} />}
  </section>;
}
