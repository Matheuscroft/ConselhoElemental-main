/**
 * Mapa — index of every page with how it can be reached and a short live status.
 * Route: /mapa
 */
import React from 'react';
import { AppLayout } from '@/components/layout';
import { CapaDeAba } from '@/components/ui/CapaDeAba';
import { CenaDaTela } from '@/components/mais/CenaDaTela';
import { MapaDeRunas } from '@/components/mais/MapaDeRunas';
import '@/components/elemental/page-atlas.css';
import { useAppStore } from '@/stores/appStore';
import { useWorkoutStore } from '@/stores/workoutStore';
import { APP_ROUTES, INTERNAL_ROUTES } from '@/lib/app-routes';

const rota = APP_ROUTES.find(r => r.id === 'mapa')!;

export const Mapa: React.FC = () => {
  const { getCompletedTasksToday, getCompletedHabitsToday, getStreak } = useAppStore();
  const activeSession = useWorkoutStore((state) => state.activeNativeSession);
  const templates = useWorkoutStore((state) => state.templates.length);
  const completed = useWorkoutStore((state) => state.nativeHistory.filter((session) => session.status === 'completed').length);

  const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
  const streak = getStreak();
  const liveStatus: Record<string, string> = {
    santuario: `Sequência de ${plural(streak, 'dia', 'dias')}`,
    rituais: `${plural(getCompletedTasksToday(), 'concluído', 'concluídos')} hoje`,
    ciclos: `${plural(getCompletedHabitsToday(), 'hábito', 'hábitos')} hoje`,
    treinos: activeSession ? 'Sessão em andamento' : plural(templates, 'treino salvo', 'treinos salvos'),
    'treinos-historico': plural(completed, 'concluído', 'concluídos'),
  };

  return (
    <AppLayout>
      <CapaDeAba capa="mapa" variante="difusa" titulo={rota.label} subtitulo="Busque uma atividade ou categoria" />
      <CenaDaTela tela="mapa">
        <MapaDeRunas routes={APP_ROUTES} liveStatus={liveStatus} />

        <details className="elemental-internal-routes ds-dobra">
          <summary>Onde encontro os detalhes de cada atividade?</summary>
          <div className="page-atlas-internal">
            <ul className="space-y-2.5">
              {INTERNAL_ROUTES.map((route) => (
                <li key={route.pattern}>
                  <p className="text-sm text-white">{route.label}</p>
                  <p className="text-sm text-white/60">Abre a partir de: {route.opensFrom}</p>
                </li>
              ))}
            </ul>
          </div>
        </details>
      </CenaDaTela>
    </AppLayout>
  );
};
