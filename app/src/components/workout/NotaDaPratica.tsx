/** Depois de um treino de luta praticado com o elemento (ADR-031): a intenção de antes e uma nota curta. Não paga de novo. */
import { useState } from 'react';
import { ELEMENTS } from '@/constants';
import { LIMITE_DA_NOTA, type PraticaDaLuta } from '@/lib/altar/lutas';
import { useWorkoutStore } from '@/stores/workoutStore';
import './praticar-com-elemento.css';

export function NotaDaPratica({ sessionId, pratica }: { sessionId: string; pratica: PraticaDaLuta }) {
  const anotar = useWorkoutStore(state => state.anotarPratica);
  const [nota, setNota] = useState(pratica.nota ?? '');
  return <fieldset className="praticar-elemento">
    <legend>Praticado com o elemento {ELEMENTS[pratica.elementId].name}{pratica.espiritual ? ', como prática espiritual' : ''}</legend>
    {pratica.intencao && <p>Intenção: {pratica.intencao}</p>}
    <label>Como foi (opcional)
      <textarea maxLength={LIMITE_DA_NOTA} value={nota} onChange={event => setNota(event.target.value)} onBlur={() => anotar(sessionId, nota)} />
    </label>
  </fieldset>;
}
