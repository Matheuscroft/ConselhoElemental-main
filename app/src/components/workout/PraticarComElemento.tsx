/** "Praticar com o elemento" (ADR-031): marca de um treino de luta, sempre da pessoa. O total de pontos não muda. */
import { SeletorElemento } from '@/components/elemental/SeletorElemento';
import { ELEMENTS } from '@/constants';
import { divisaoDaLuta, LIMITE_DA_INTENCAO, sugestaoDaSessao, temLuta, type PraticaDaLuta } from '@/lib/altar/lutas';
import type { NativeWorkoutSession } from '@/types/workout';
import './praticar-com-elemento.css';

export function PraticarComElemento({ exercicios, valor, aoMudar, desativado = false }: {
  exercicios: readonly Pick<NativeWorkoutSession['exerciseResults'][number], 'modality' | 'exerciseNameSnapshot'>[];
  valor?: PraticaDaLuta; aoMudar: (pratica?: PraticaDaLuta) => void; desativado?: boolean;
}) {
  if (!temLuta(exercicios)) return null;
  const sugerido = sugestaoDaSessao(exercicios), misto = exercicios.some(item => item.modality !== 'martial_arts');
  return <fieldset className="praticar-elemento" disabled={desativado}>
    <legend>Praticar com o elemento</legend>
    <p>{sugerido ? `Esta luta combina com ${sugerido === 'fogo' || sugerido === 'ar' ? 'o' : 'a'} ${ELEMENTS[sugerido].name}, mas a escolha é sua. ` : ''}Opcional: o treino vale os mesmos pontos, só muda para onde eles vão.</p>
    <SeletorElemento valor={valor?.elementId ?? null} opcional rotulo="Elemento deste treino"
      onChange={elementId => aoMudar(elementId ? { ...valor, elementId } : undefined)} />
    {valor && <>
      <label className="praticar-espiritual"><input type="checkbox" checked={!!valor.espiritual} onChange={event => aoMudar({ ...valor, espiritual: event.target.checked || undefined })} />
        <span>É também prática espiritual</span></label>
      <p role="status">{misto ? 'Na parte de luta: ' : ''}{divisaoDaLuta(valor).map(([id, parte]) => `${ELEMENTS[id].name} ${parte}%`).join(' · ')}</p>
      <label>Intenção (opcional)
        <input type="text" maxLength={LIMITE_DA_INTENCAO} value={valor.intencao ?? ''} placeholder="O que você quer levar para este treino"
          onChange={event => aoMudar({ ...valor, intencao: event.target.value || undefined })} />
      </label>
    </>}
  </fieldset>;
}
