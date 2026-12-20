import { Link } from 'react-router-dom';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import './guia-de-familias.css';

/** Product vocabulary as four family rows (brass frame, no element colour: the guide is about the kinds, not about where you are),
 *  without imposing new hierarchy or recurrence rules. */
export function ActivityGuide() {
  return <details className="activity-guide ds-moldura" data-tom="guia">
    <summary className="ds-titulo-ornado">Como organizar suas atividades<ArcaneIcon name="chevron" size={16} /></summary>
    <nav aria-label="Tipos de atividade">
      <Link className="gf-carta" to="/rituais"><ArcaneIcon name="ritual" size={24} /><span><strong>Encargos · tarefas</strong><small>Ações pontuais para realizar, sem repetição automática.</small></span></Link>
      <Link className="gf-carta" to="/ciclos"><ArcaneIcon name="ciclo" size={24} /><span><strong>Ciclos · hábitos</strong><small>Ações que voltam nos dias ou datas da sua recorrência.</small></span></Link>
      <Link className="gf-carta" to="/jornadas"><ArcaneIcon name="jornada" size={24} /><span><strong>Jornadas · quests</strong><small>Conquistas intermediárias organizadas em etapas.</small></span></Link>
      <Link className="gf-carta" to="/grandes-obras"><ArcaneIcon name="obra" size={24} /><span><strong>Grandes Obras · projetos</strong><small>Objetivos maiores que reúnem fases, jornadas e ações.</small></span></Link>
    </nav>
  </details>;
}
