import { aparenciaDaCultura, pesNoDesenho, type FaseDoPlantio } from '@/lib/jardim/horta';
import type { Plantio } from '@/lib/jardim/tipos';

const folha = (x: number, y: number, giro: number, tamanho: number) => <ellipse cx={x} cy={y - tamanho} rx={tamanho * .42} ry={tamanho} transform={`rotate(${giro} ${x} ${y})`} />;

/** Um pé, com a base em (x, y). O desenho segue a fase que a pessoa marcou, nunca o calendário. */
function Pe({ x, y, fase, forma, colhido }: { x: number; y: number; fase: FaseDoPlantio; forma: 'folha' | 'fruto'; colhido: boolean }) {
  if (fase === 'plantado') return <g><ellipse className="horta-monte" cx={x} cy={y} rx="7" ry="3" /><circle className="horta-semente" cx={x} cy={y - 2} r="1.4" /></g>;
  if (colhido) return <g><ellipse className="horta-monte" cx={x} cy={y} rx="7" ry="3" /><path className="horta-caule" d={`M${x - 2} ${y - 1}v-4M${x + 2} ${y - 1}v-3`} /></g>;
  if (fase === 'broto') return <g><path className="horta-caule" d={`M${x} ${y}v-9`} /><g className="horta-verde">{folha(x, y - 7, -48, 4.5)}{folha(x, y - 7, 48, 4.5)}</g></g>;
  if (fase !== 'flor' && forma === 'folha') return <g>
    <g className="horta-verde">{folha(x, y, -62, 8)}{folha(x, y, 62, 8)}{folha(x, y, -32, 9.5)}{folha(x, y, 32, 9.5)}</g>
    <g className="horta-cultura">{folha(x, y, -14, 8)}{folha(x, y, 14, 8)}{folha(x, y, 0, 6.5)}</g>
  </g>;
  return <g>
    <path className="horta-caule" d={`M${x} ${y}v-22`} />
    <g className="horta-verde">{folha(x, y - 4, -58, 6.5)}{folha(x, y - 4, 58, 6.5)}{folha(x, y - 12, -48, 6)}{folha(x, y - 12, 48, 6)}{folha(x, y - 19, 0, 4.5)}</g>
    {fase === 'flor' ? <g><g className="horta-petala">{[0, 72, 144, 216, 288].map(giro => <circle key={giro} cx={x} cy={y - 28.5} r="2" transform={`rotate(${giro} ${x} ${y - 26})`} />)}</g><circle className="horta-miolo" cx={x} cy={y - 26} r="1.6" /></g>
      : <g className="horta-cultura"><circle cx={x - 5} cy={y - 9} r="3.4" /><circle cx={x + 5} cy={y - 13} r="3.4" /><circle cx={x - 1} cy={y - 19} r="3" /></g>}
  </g>;
}

/** O canteiro visto de frente, em duas fileiras. Só enfeite: tudo o que ele mostra também está escrito no cartão. */
export function Canteiro({ plantio, fase }: { plantio?: Plantio; fase: FaseDoPlantio }) {
  const { forma, cor } = aparenciaDaCultura(plantio?.cultura), pes = plantio ? pesNoDesenho(plantio.pes) : 0, atras = Math.floor(pes / 2), frente = pes - atras;
  const fileira = (quantos: number, y: number, de: number, ate: number, comeco: number) => Array.from({ length: quantos }, (_, i) =>
    <Pe key={`${y}-${i}`} x={de + (ate - de) * (i + .5) / quantos} y={y} fase={fase} forma={forma} colhido={fase === 'colheita' && (i + comeco) % 2 === 0} />);
  // Sem planta alta, o quadro começa mais baixo, para não sobrar vazio em cima.
  const topo = !plantio || fase === 'plantado' || fase === 'broto' ? 36 : 18;
  return <svg className="horta-canteiro" viewBox={`0 ${topo} 320 ${90 - topo}`} aria-hidden="true" focusable="false" data-cor={cor}>
    <path className="horta-terra" d="M34 46H286L308 82H12Z" />
    <path className="horta-sulco" d="M28 58H292M20 73H300" />
    <path className="horta-tabua" d="M12 82H308V89H12Z" />
    {fileira(atras, 56, 42, 278, 0)}
    {fileira(frente, 75, 26, 294, 1)}
  </svg>;
}
