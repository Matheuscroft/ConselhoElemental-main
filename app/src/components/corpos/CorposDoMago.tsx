/** Os corpos em camadas em volta do mago (ADR-032). Desenho provisório, até o olhar de Fábio: tudo é forma simples em SVG. */
import type { CSSProperties } from 'react';
import { Mago } from '@/components/personagem/Mago';
import { CHAKRAS } from '@/lib/chakras/chakras';
import { LUZES, type Luz } from '@/lib/corpos/corpos';
import { lerPersonagem } from '@/lib/personagem/personagem';
import { useAppStore } from '@/stores/appStore';
import type { ElementId } from '@/types';

export interface CamadaNaCena { nome: string; luz: Luz | null; elemento?: ElementId; /** O mental do app é uma forma, não um corpo. */ geometrica?: boolean; /** Uma mancha leve, sempre a mesma: não cresce. */ manchada?: boolean }

const CENTRO = { x: 450, y: 620 }, DENTRO = { x: 225, y: 500 }, FORA = { x: 425, y: 600 };
/** Da raiz ao alto da cabeça, em cada figura: o mago criado pela pessoa e a de antes, mais alta. */
const ALTURAS = { mago: [720, 655, 585, 505, 415, 335, 290], figura: [650, 575, 500, 415, 335, 235, 185] };
const oitoLados = (rx: number, ry: number) => Array.from({ length: 8 }, (_, i) => { const a = Math.PI / 8 + i * Math.PI / 4, k = 1 / Math.cos(Math.PI / 8); return `${(CENTRO.x + rx * k * Math.cos(a) * .97).toFixed(1)},${(CENTRO.y + ry * k * Math.sin(a) * .97).toFixed(1)}`; }).join(' ');

export function CorposDoMago({ camadas, aberta, chakras, marcas, cor }: { camadas: readonly CamadaNaCena[]; aberta: number | null; chakras: boolean; marcas: readonly { id: string; elemento?: ElementId }[]; /** A cor da Maré, que passa. */ cor?: { cor: string; fraca: boolean; nome: string } }) {
  const mago = lerPersonagem(useAppStore(state => state.user?.personagem));
  const alturas = mago ? ALTURAS.mago : ALTURAS.figura, centro = alturas[3];
  const parte = (i: number) => camadas.length > 1 ? i / (camadas.length - 1) : 0;
  const frase = camadas.map(camada => `${camada.nome}: ${camada.luz ? LUZES[camada.luz].toLowerCase() : 'sem leitura'}${camada.manchada ? ', com uma mancha leve' : ''}`).join('; ');
  return <div className="corpos-cena" role="img" aria-label={`Seu mago e os corpos em volta, de dentro para fora. ${frase}.${cor ? ` Aura na cor da Maré: ${cor.nome}.` : ''}`}>
    {cor && <div className="corpos-cor-da-mare" data-fraca={cor.fraca ? '' : undefined} style={{ '--mare': cor.cor } as CSSProperties} aria-hidden="true" />}
    <svg viewBox="0 0 900 1240" aria-hidden="true">{[...camadas.keys()].reverse().map(i => {
      const camada = camadas[i], rx = DENTRO.x + (FORA.x - DENTRO.x) * parte(i), ry = DENTRO.y + (FORA.y - DENTRO.y) * parte(i);
      const forma = { className: 'corpos-forma', 'data-element': camada.elemento, 'data-luz': camada.luz ?? 'nada', 'data-agora': aberta === i ? '' : undefined, style: { '--corpos-ordem': i } as CSSProperties };
      return camada.geometrica ? <polygon key={camada.nome} points={oitoLados(rx, ry)} {...forma} /> : <ellipse key={camada.nome} cx={CENTRO.x} cy={CENTRO.y} rx={rx} ry={ry} {...forma} />;
    })}{camadas.map((camada, i) => { if (!camada.manchada) return null;
      // Sobre a borda da camada, cada uma num ângulo, para duas não se cobrirem.
      const a = (-38 + i * 52) * Math.PI / 180, x = CENTRO.x + (DENTRO.x + (FORA.x - DENTRO.x) * parte(i)) * .93 * Math.cos(a), y = CENTRO.y + (DENTRO.y + (FORA.y - DENTRO.y) * parte(i)) * .93 * Math.sin(a);
      return <g key={`mancha-${camada.nome}`} className="corpos-mancha" transform={`translate(${x.toFixed(0)} ${y.toFixed(0)})`}><ellipse rx={50} ry={36} /><ellipse cx={30} cy={24} rx={30} ry={24} /><ellipse cx={-30} cy={-22} rx={24} ry={18} /></g>;
    })}</svg>
    {mago ? <Mago escolhas={mago} rotulo="" className="corpos-mago" /> : <img className="corpos-mago" src="/sanctuary/elemental-body-v1.png" alt="" width={913} height={1723} />}
    <svg viewBox="0 0 900 1240" aria-hidden="true" className="corpos-por-cima">
      {/* O éter é o centro: não tem corpo nem luz para medir. */}
      <path className="corpos-eter" d={`M450 ${centro - 27}L456 ${centro - 6}L477 ${centro}L456 ${centro + 6}L450 ${centro + 27}L444 ${centro + 6}L423 ${centro}L444 ${centro - 6}Z`} />
      {chakras && CHAKRAS.map((chakra, i) => <circle key={chakra.id} cx={CENTRO.x} cy={alturas[i]} r={13} fill={chakra.cor} className="corpos-chakra" />)}
      {marcas.slice(0, 6).map((marca, i) => <path key={marca.id} className="corpos-marca" data-element={marca.elemento} d={`M${352 - i * 9} ${470 + i * 6}C${322 - i * 9} ${540} ${334 - i * 8} ${600 + i * 5} ${306 - i * 8} ${670 + i * 7}`} />)}
    </svg>
  </div>;
}
