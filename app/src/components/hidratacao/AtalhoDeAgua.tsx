/** Water shortcut between the Moon and the season on Ciclos: shows today's level and opens the logger. */
import type { CSSProperties } from 'react';
import { Droplet } from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { findHydrationHabit } from '@/stores/app/hydration';
import { dailyQuantity } from '@/lib/cycles/daily-tracking';
import { UNIDADE_AGUA, calcularMetaDiaria, readHydrationSettings } from '@/lib/hidratacao/meta';
import './atalho-de-agua.css';

export function AtalhoDeAgua({ onAbrir }: { onAbrir: () => void }) {
  const habits = useAppStore(state => state.habits);
  const hydration = useAppStore(state => state.user.hydration);
  const habit = findHydrationHabit(habits);
  const alvo = habit?.dailyTracking?.target ?? calcularMetaDiaria(readHydrationSettings(hydration).perfil).metaMl;
  const { total } = dailyQuantity(habit?.dailyEntries ?? [], new Date(), UNIDADE_AGUA);
  const nivel = alvo ? Math.min(1, total / alvo) : 0;
  const numero = (valor: number) => valor.toLocaleString('pt-BR');

  return <button type="button" className="agua-atalho elemental-press" onClick={onAbrir} data-cheio={nivel >= 1 ? '' : undefined}
    style={{ '--nivel': nivel } as CSSProperties} aria-label={`Registrar água: ${numero(total)} de ${numero(alvo)} ml hoje`}>
    <Miolo />
  </button>;
}

const Miolo = () => <span className="agua-atalho-miolo" aria-hidden="true">
  <span className="agua-atalho-onda" />
  <Droplet size={24} strokeWidth={1.8} />
</span>;

/** The same round vessel as a drawing only, for places where something else is the button (the Santuário card). */
export function SeloDaAgua({ nivel, className = '' }: { nivel: number; className?: string }) {
  return <span className={`agua-atalho ${className}`} aria-hidden="true" data-cheio={nivel >= 1 ? '' : undefined} style={{ '--nivel': nivel } as CSSProperties}><Miolo /></span>;
}
