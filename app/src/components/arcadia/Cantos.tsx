import { LUGARES, seloDoLugar } from '@/lib/arcadia/lugares';
import { nomeDaSubarea, type SubareaDoLazer } from '@/lib/arcadia/tipos';

/** Os seis cantos em retratos redondos, numa linha só. `so` mostra apenas alguns, para filtrar. */
export function Cantos({ rotulo, escolhido, aoEscolher, so }: { rotulo: string; escolhido?: SubareaDoLazer; aoEscolher: (subarea: SubareaDoLazer) => void; so?: ReadonlySet<SubareaDoLazer> }) {
  return <div className="arc-cantos" role="group" aria-label={rotulo} data-algum={escolhido ? '' : undefined}>
    {LUGARES.filter(lugar => !so || so.has(lugar.subarea)).map(({ id, subarea, curto }) => <button key={id} type="button" aria-label={nomeDaSubarea(subarea)} aria-pressed={escolhido === subarea} onClick={() => aoEscolher(subarea)}>
      <span><img src={seloDoLugar(id)} alt="" width={240} height={240} decoding="async" /></span>{curto}
    </button>)}
  </div>;
}
