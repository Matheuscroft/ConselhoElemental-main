import { FOLHA_DAS_FASES, quadroDaFase } from './fases-da-lua';
import { lunarDiscPath } from './lunar-presentation';

/** O disco da Lua numa fase: o recorte da folha de fases (a Lua real) por cima do desenho simples, que aparece enquanto ela não chega. */
export function MoonDisc({ phaseAngle, waxing, south = false }: { phaseAngle: number; waxing: boolean; south?: boolean }) {
  const { coluna, linha } = quadroDaFase(waxing ? 180 - phaseAngle : 180 + phaseAngle);
  return <svg viewBox="0 0 100 100" aria-hidden="true" className="celestial-moon-disc">
    <g transform={`rotate(${south ? 180 : 0} 50 50)`}>
      <circle cx="50" cy="50" r="48" fill="#202633" stroke="#8993a544" strokeWidth=".5" />
      <path d={lunarDiscPath(phaseAngle)} fill="#d6d5cf" transform={waxing ? undefined : 'translate(100 0) scale(-1 1)'} />
      <svg x="1" y="1" width="98" height="98" viewBox={`${coluna * 100} ${linha * 100} 100 100`}><image href={FOLHA_DAS_FASES} width="800" height="400" /></svg>
    </g>
  </svg>;
}
