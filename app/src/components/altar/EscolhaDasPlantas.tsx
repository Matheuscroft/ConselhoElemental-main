/** As plantas do Jardim num ritual ou preparo. Sem Jardim, não aparece. */
import { plantasDe } from '@/lib/jardim/tipos';
import { useAppStore } from '@/stores/appStore';

export function EscolhaDasPlantas({ valor, aoMudar }: { valor: readonly string[]; aoMudar: (ids: string[]) => void }) {
  const plantas = plantasDe(useAppStore(state => state.jardimItens)).filter(planta => !planta.guardada || valor.includes(planta.id));
  if (!plantas.length) return null;
  return <div className="ds-campo"><span>Do seu Jardim (opcional)</span>
    <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Plantas do Jardim">{plantas.map(planta => <button key={planta.id} type="button" aria-pressed={valor.includes(planta.id)} onClick={() => aoMudar(valor.includes(planta.id) ? valor.filter(id => id !== planta.id) : [...valor, planta.id])}>{planta.nome}</button>)}</div>
  </div>;
}
