/** O mago da pessoa com o que ela leva hoje (ADR-031, seção 4). Só dentro do Altar. O brilho diz que está com ela, nunca quanta força tem. Lugares provisórios, até o olhar de Fábio. */
import { objetosNoMago } from '@/lib/altar/cerimonia';
import type { Consagrado } from '@/lib/altar/tipos';
import { camadasDoMago, lerPersonagem } from '@/lib/personagem/personagem';
import { useRetrato } from '@/components/personagem/useRetrato';
import { useAppStore } from '@/stores/appStore';

export function MagoComObjetos({ comigo }: { comigo: readonly Consagrado[] }) {
  const mago = lerPersonagem(useAppStore(state => state.user?.personagem)), retrato = useRetrato(mago);
  if (!mago || !comigo.length) return null;
  const objetos = objetosNoMago(comigo, mago.forma, !!retrato);
  if (!objetos.length) return null;
  return <div className="altar-veste">
    <svg viewBox="82 24 700 690" role="img" aria-label={`Seu mago com ${comigo.map(objeto => objeto.nome).join(', ')}`}>
      <defs>
        <radialGradient id="altar-veste-luz"><stop offset="0" stopColor="#ffe6a8" stopOpacity=".75" /><stop offset=".45" stopColor="#ffd070" stopOpacity=".28" /><stop offset="1" stopColor="#ffd070" stopOpacity="0" /></radialGradient>
        {/* O fio do colar passa por trás do pescoço. */}
        <linearGradient id="altar-veste-fio" x1="0" y1="0" x2="0" y2="1"><stop offset=".06" stopColor="#000" /><stop offset=".3" stopColor="#fff" /></linearGradient>
        <mask id="altar-veste-tras" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#altar-veste-fio)" /></mask>
      </defs>
      {(retrato === 'fazendo' ? [] : retrato ? [retrato.url] : camadasDoMago(mago)).map(url => <image key={url} href={url} width={864} height={1152} />)}
      {objetos.map(({ id, desenho, lugar, x, y, lado }) => <g key={id}>
        <circle className="altar-veste-luz" cx={x} cy={y} r={Math.max(44, lado * .8)} fill="url(#altar-veste-luz)" />
        <image href={desenho} x={x - lado / 2} y={y - lado / 2} width={lado} height={lado} mask={lugar === 'peito' ? 'url(#altar-veste-tras)' : undefined} />
      </g>)}
    </svg>
  </div>;
}
