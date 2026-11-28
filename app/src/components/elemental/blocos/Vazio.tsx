import { useId, type ReactNode } from 'react';
import { SeloElemental } from '@/components/elemental/SeloElemental';
import type { ElementId } from '@/types';

const LOSANGO: ElementId[] = ['fogo', 'agua', 'ar', 'terra'];

export interface VazioProps {
  titulo: string;
  texto?: ReactNode;
  /** Botão secundário do chamador. */
  acao?: ReactNode;
  compacto?: boolean;
}

/** Estado vazio que convida a agir: quatro selos em losango, título, texto e uma ação. Sem scroll próprio. */
export function Vazio({ titulo, texto, acao, compacto = false }: VazioProps) {
  const id = useId();
  return (
    <div className="ds-vazio" role="group" aria-labelledby={id} data-compacto={compacto ? '' : undefined}>
      <span className="ds-vazio-losango" aria-hidden="true">
        {LOSANGO.map((element) => <SeloElemental key={element} element={element} size="filtro" diametro={compacto ? 14 : 20} decorativo />)}
      </span>
      <h3 id={id}>{titulo}</h3>
      {texto ? <p>{texto}</p> : null}
      {acao ?? null}
    </div>
  );
}

export default Vazio;
