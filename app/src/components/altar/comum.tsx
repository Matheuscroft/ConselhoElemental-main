/** Pequenas peças das telas do Altar. */
import { ELEMENTS } from '@/constants';
import { ElementIcon } from '@/components/elemental/ArcaneIcon';
import { SENTIRES, type Sentir } from '@/lib/altar/tipos';
import type { ElementId } from '@/types';

export const SelosDosElementos = ({ elementos }: { elementos: readonly ElementId[] }) =>
  <span className="altar-selos" role="img" aria-label={elementos.map(id => ELEMENTS[id].name).join(', ')}>{elementos.map(id => <i key={id} data-element={id}><ElementIcon element={id} size={15} /></i>)}</span>;

/** O tempo, sempre opcional. Conta nos pontos pela régua dos Ciclos. */
export const CampoDeMinutos = ({ valor, aoMudar }: { valor: string; aoMudar: (valor: string) => void }) =>
  <label className="ds-campo"><span>Minutos (opcional)</span><input inputMode="numeric" value={valor} placeholder="Sem contar o tempo" onChange={e => aoMudar(e.target.value)} />
    <small>O tempo conta nos pontos, como nos Ciclos.</small></label>;

export function EscolhaDoSentir({ valor, aoMudar }: { valor?: Sentir; aoMudar: (valor?: Sentir) => void }) {
  return <fieldset className="ds-campo"><legend>Como você ficou (opcional)</legend>
    <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Como você ficou">{SENTIRES.map(item => <button key={item.id} type="button" aria-pressed={valor === item.id} onClick={() => aoMudar(valor === item.id ? undefined : item.id)}>{item.nome}</button>)}</div>
  </fieldset>;
}

export const ApoioDoCvv = () => <p className="liceu-nota">Precisa conversar? O CVV atende de graça, 24 horas, pelo telefone <a href="tel:188"><strong>188</strong></a>.</p>;
