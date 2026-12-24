import { LADO_DO_SIGILO, caminhoDoTraco } from '@/lib/altar/camada';

export function DesenhoDoSigilo({ tracos, nome }: { tracos: readonly (readonly number[])[]; nome?: string }) {
  return <svg className="altar-sigilo" viewBox={`0 0 ${LADO_DO_SIGILO} ${LADO_DO_SIGILO}`} role={nome ? 'img' : undefined} aria-label={nome} aria-hidden={nome ? undefined : true}>{tracos.map((traco, i) => <path key={i} d={caminhoDoTraco(traco)} />)}</svg>;
}
