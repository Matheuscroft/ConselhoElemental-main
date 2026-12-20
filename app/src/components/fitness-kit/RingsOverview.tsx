import React, { useRef } from 'react';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { Contagem } from '@/components/motion/Contagem';
import { cn } from '@/lib/utils';
import type { RingMetric } from './MetricRing';
import { useChegadaSaude } from './saude-chegada';

interface RingsOverviewProps {
  /** Até 3 marcadores, com os mesmos valores que os anéis mostravam. */
  metrics: RingMetric[];
  ariaLabel: string;
  /** `heroi`: a peça da tela, com pedras maiores. `painel`: a versão discreta, dentro de um bloco recolhível. */
  variant?: 'heroi' | 'painel';
  /** Identifica a chegada: cada tela acende suas pedras uma vez por abertura do app. */
  arrivalKey?: string;
  /** Com título, as pedras ganham a própria moldura do guia; sem ele (variante `painel`) ficam dentro do bloco que as contém. */
  title?: string;
}

/**
 * Até 3 marcadores de pedra: um losango de latão com o glifo de treino, o número em Cinzel e o nome.
 * Quanto mais perto da meta, mais a pedra acende (só opacidade, que respeita movimento reduzido).
 */
export const RingsOverview: React.FC<RingsOverviewProps> = ({ metrics, ariaLabel, variant = 'heroi', arrivalKey = 'aneis', title }) => {
  const stones = metrics.slice(0, 3);
  const summary = stones.map((stone) => `${stone.label}: ${stone.display}`).join('; ');
  const ref = useRef<HTMLDivElement>(null);
  const arrived = useChegadaSaude(ref, arrivalKey);

  const emMoldura = variant !== 'painel';
  return (
    <div
      ref={ref}
      data-chegou={arrived}
      role="group"
      aria-label={`${ariaLabel}. ${summary}`}
      className={cn('saude-pedras saude-entra', emMoldura && 'ds-moldura', variant === 'painel' && 'saude-pedras-painel')}
      style={{ '--ordem': 1 } as React.CSSProperties}
    >
      {emMoldura && title && <h2 className="ds-titulo-ornado">{title}</h2>}
      <ul className="saude-pedras-lista">
        {stones.map((stone, index) => {
          const ratio = stone.max > 0 ? Math.min(1, Math.max(0, stone.value / stone.max)) : 0;
          return (
            <li key={stone.id} className="saude-pedra" style={{ '--ordem': index, '--ate': ratio } as React.CSSProperties}>
              <span className="saude-pedra-losango" aria-hidden="true">
                <span className="saude-pedra-brilho" />
                <ArcaneIcon name="treino" size={24} />
              </span>
              <strong>
                {stone.count
                  ? <Contagem valor={arrived ? stone.count.value : 0} formatar={stone.count.format} />
                  : stone.display}
              </strong>
              <p>{stone.label}</p>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
