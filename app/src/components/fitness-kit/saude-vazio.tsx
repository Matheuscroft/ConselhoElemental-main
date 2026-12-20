import React, { useId } from 'react';
import { SeloElemental } from '@/components/elemental/SeloElemental';
import type { ElementId } from '@/types';

interface SaudeVazioProps {
  /** Elemento do selo que abre o convite; é só apresentação, nunca pontua. */
  element: ElementId;
  title: string;
  text: string;
  /** Um convite, não um erro: normalmente o botão que começa o que falta. */
  action?: React.ReactNode;
  /** Dentro de um cartão pequeno: sem o sigilo grande. */
  compact?: boolean;
}

/** Estado vazio como convite: o Selo do elemento na luz da semana, uma frase e o próximo passo. */
export const SaudeVazio: React.FC<SaudeVazioProps> = ({ element, title, text, action, compact = false }) => {
  const id = useId();
  return (
    <div className="saude-vazio ds-convite" data-compacto={compact || undefined} role="group" aria-labelledby={id}>
      <span className="saude-vazio-sigilo ds-convite-medalhao" aria-hidden="true">
        <SeloElemental element={element} size="vazio" diametro={40} decorativo />
      </span>
      <h3 id={id}>{title}</h3>
      <p>{text}</p>
      {action}
    </div>
  );
};
