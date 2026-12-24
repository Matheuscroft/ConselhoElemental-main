import { LIMITES } from '@/lib/altar/tipos';
import type { IntencaoNoFormulario } from './useIntencao';

/** O campo da intenção num formulário de fora do Altar. Quem não usa o Altar não o vê. */
export const CampoDaIntencao = ({ intencao: { mostrar, frase, mudar } }: { intencao: IntencaoNoFormulario }) => mostrar ? <label className="ds-campo">
  <span>Intenção (opcional)</span><input value={frase} maxLength={LIMITES.texto} onChange={evento => mudar(evento.target.value)} placeholder="Ofereço a quem precisa de força" />
</label> : null;
