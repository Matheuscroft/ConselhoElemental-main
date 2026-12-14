import { tiragemPorId, type Posicao } from '@/lib/oraculo/tiragens';
import { desenhoDaMesa, PROPORCAO } from './mesa-geometria';

/** O desenho da tiragem em miniatura, para escolher pela forma. */
export function Miniatura({ tiragem, posicoes }: { tiragem: string; /** Só para as próprias, que não estão na lista do app. */ posicoes?: readonly Posicao[] }) {
  const desenho = desenhoDaMesa(tiragem, posicoes ?? tiragemPorId(tiragem)?.versoes[0].posicoes ?? []), { largura, altura } = PROPORCAO;
  return <svg className="orac-miniatura" viewBox={`-1 -1 ${desenho.colunas * largura + 2} ${desenho.linhas * altura + 2}`} aria-hidden="true">
    {Object.entries(desenho.lugares).map(([id, { x, y, deitada }]) => {
      const cx = (x + .5) * largura, cy = (y + .5) * altura;
      return <rect key={id} x={cx - 2.8} y={cy - 4.9} width="5.600" height="9.800" rx=".8" transform={deitada ? `rotate(90 ${cx} ${cy})` : undefined} />;
    })}
  </svg>;
}
