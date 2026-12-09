/** The round water vessel, drawn only (the Santuário card is the button). It used to be a shortcut between the Moon and the season on Ciclos. */
import type { CSSProperties } from 'react';
import { Droplet } from 'lucide-react';
import './atalho-de-agua.css';

const Miolo = () => <span className="agua-atalho-miolo" aria-hidden="true">
  <span className="agua-atalho-onda" />
  <Droplet size={24} strokeWidth={1.8} />
</span>;

export function SeloDaAgua({ nivel, className = '' }: { nivel: number; className?: string }) {
  return <span className={`agua-atalho ${className}`} aria-hidden="true" data-cheio={nivel >= 1 ? '' : undefined} style={{ '--nivel': nivel } as CSSProperties}><Miolo /></span>;
}
