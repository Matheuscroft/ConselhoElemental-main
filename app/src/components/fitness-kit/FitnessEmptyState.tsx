import React from 'react';
import { SeloElemental } from '@/components/elemental/SeloElemental';
import type { ElementId } from '@/types';
import { cn } from '@/lib/utils';

interface FitnessEmptyStateProps {
  message: string;
  action?: React.ReactNode;
  className?: string;
  /** Título curto que convida, acima da mensagem. */
  title?: string;
  /** Elemento do Selo que abre o convite; por padrão, o fogo do esforço. */
  element?: ElementId;
  /** Versão baixa, para listas secundárias dentro de uma tela. */
  compact?: boolean;
}

/** Estado vazio que convida: o Selo do elemento, um título curto e a mensagem, sem gráficos fictícios. */
export const FitnessEmptyState: React.FC<FitnessEmptyStateProps> = ({ message, action, className, title, element = 'fogo', compact = false }) => (
  <div role={title ? 'group' : undefined} aria-label={title} data-compacto={compact ? 'true' : undefined} className={cn('tr-vazio', className)}>
    <span className="tr-vazio-sigilo" aria-hidden="true"><SeloElemental element={element} size="vazio" diametro={compact ? 40 : 52} decorativo /></span>
    {title && <h3 className="tr-vazio-titulo">{title}</h3>}
    <p className="tr-vazio-texto">{message}</p>
    {action}
  </div>
);
