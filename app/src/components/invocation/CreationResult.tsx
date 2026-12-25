import { useEffect, useRef, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { SeloElemental } from '@/components/elemental/SeloElemental';
import { ACENTO } from '@/lib/design/palette';
import type { ElementId } from '@/types';
import { INVOCATION_TYPES, type InvocationType } from './InvocationChoices';
import { CREATION_DESTINATIONS } from './creation-destination';

const KICKERS: Record<InvocationType, string> = {
  ACTION: 'Encargo conjurado',
  HABIT: 'Ciclo conjurado',
  QUEST: 'Jornada conjurada',
  PROJECT: 'Grande Obra conjurada',
  DRAFT: 'Rascunho guardado',
};

/**
 * The seal of creation: the confirmation screen of the invocation. The seal of the element arrives in the colour of the
 * element (a neutral ring for a draft), what was made is named in the display face, and two ways on are offered, the
 * destination and the Sanctuary. Nothing that was earned is computed here; this is only the face of the receipt.
 */
export function CreationResult({ type, title, elemento }: { type: InvocationType; title: string; elemento?: ElementId | null }) {
  const choice = INVOCATION_TYPES.find(item => item.id === type)!;
  const destination = CREATION_DESTINATIONS[type];
  const alvo = useRef<HTMLHeadingElement>(null);
  useEffect(() => { alvo.current?.focus({ preventScroll: true }); }, []);
  const estilo = { '--final-cor': elemento ? ACENTO[elemento] : 'rgb(var(--el-gold))' } as CSSProperties;
  return <section className="cr-selo-final" data-element={elemento ?? undefined} style={estilo} aria-labelledby="invocation-result-title">
    <span className="cr-selo-final-wash" aria-hidden="true" />
    <div className="cr-selo-final-corpo">
      <span className="cr-selo-final-selo" aria-hidden="true">
        <span className="cr-selo-final-anel" />
        {elemento
          ? <SeloElemental element={elemento} size="vazio" ativo decorativo />
          : <span className="cr-selo-final-neutro"><ArcaneIcon name={choice.icon} size={30} /></span>}
      </span>
      <small className="cr-selo-final-kicker">{KICKERS[type]}</small>
      <h2 id="invocation-result-title" ref={alvo} tabIndex={-1} className="invocation-result-title">{title}</h2>
      <p className="ds-nota">Sua invocação foi salva. Você escolhe o próximo passo.</p>
    </div>
    <div className="cr-selo-final-pe">
      <Link className="ds-botao" data-tipo="primario" to={destination.path}>{destination.label}</Link>
      <Link className="ds-botao" data-tipo="fantasma" to="/santuario">Voltar ao Santuário</Link>
    </div>
  </section>;
}
