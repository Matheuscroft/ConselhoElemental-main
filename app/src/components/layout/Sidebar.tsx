import { ArcaneIcon, RouteIcon } from '@/components/elemental/ArcaneIcon';
import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Heart, Zap } from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { useWorkoutStore } from '@/stores/workoutStore';
import { SIDEBAR_ROUTES } from '@/lib/app-routes';
import { hpDoDia } from '@/lib/recursos/vitalidade';
import './sidebar-lateral.css';

const NAV_ITEMS = SIDEBAR_ROUTES;

export const Sidebar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, getCompletedTasksToday, getCompletedHabitsToday, getStreak, getLevelProgress } = useAppStore();
  const { getResourceSnapshot } = useWorkoutStore();
  
  const tasksToday = getCompletedTasksToday();
  const habitsToday = getCompletedHabitsToday();
  const streak = getStreak();
  const levelProgress = getLevelProgress();
  
  const hp = hpDoDia({ habitosHoje: habitsToday, ofensiva: streak });
  const stamina = getResourceSnapshot().currentStamina;

  const recursos = [
    { id: 'hp', rotulo: 'HP', Icone: Heart, valor: hp },
    { id: 'stamina', rotulo: 'Stamina', Icone: Zap, valor: stamina },
  ];

  return (
    <aside className="app-lateral ds-pane">
      <div className="lateral-marca">
        <span className="lateral-selo"><ArcaneIcon name="santuario" size={28} /></span>
        <div>
          <p className="lateral-nome">Domínio do Mago</p>
          <p className="lateral-lema">Elemental Engine</p>
        </div>
      </div>

      <div className="lateral-hud">
        <div className="lateral-hud-topo">
          <span className="lateral-pessoa">{user?.name}</span>
          <span className="lateral-nivel">LVL {levelProgress.level}</span>
        </div>
        {recursos.map(({ id, rotulo, Icone, valor }) => (
          <div key={id} className="lateral-recurso" data-recurso={id}>
            <div><span><Icone size={12} aria-hidden="true" /> {rotulo}</span><span>{valor}/100</span></div>
            <i aria-hidden="true"><i style={{ transform: `scaleX(${Math.min(Math.max(valor, 0), 100) / 100})` }} /></i>
          </div>
        ))}
      </div>

      <nav aria-label="Navegação principal" className="lateral-nav">
        {NAV_ITEMS.map((item) => {
          const isActive = location.pathname.startsWith(item.path);
          return (
            <button key={item.id} type="button" onClick={() => navigate(item.path)} aria-current={isActive ? 'page' : undefined} className="lateral-item">
              <RouteIcon routeId={item.id} size={22} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <dl className="lateral-contas">
        <div><dt>Encargos</dt><dd>{tasksToday}</dd></div>
        <div><dt>Ciclos</dt><dd>{habitsToday}</dd></div>
        <div data-destaque=""><dt>Streak</dt><dd>{streak} <ArcaneIcon name="fogo" /></dd></div>
      </dl>
    </aside>
  );
};
