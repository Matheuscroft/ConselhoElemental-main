import { useId } from 'react';
import './anel-xp.css';

const ANEL = 'M100 30A98 14 0 1 1 100 2A98 14 0 1 1 100 30';
/** How much of the ring the travelling glint covers. */
const BRILHO = 0.07;
/** The bright point at the tip of the fill. */
const PONTA = 0.012;
/** The start and the quarters, clockwise from the front. By symmetry they sit on the ellipse's axes. */
const MARCOS = [
  { fracao: 0, d: 'M100 27.2L104.4 30L100 32.8L95.6 30Z' },
  { fracao: 0.25, d: 'M2 13.6L5.4 16L2 18.4L-1.4 16Z' },
  { fracao: 0.5, d: 'M100 0.2L102.7 2L100 3.8L97.3 2Z' },
  { fracao: 0.75, d: 'M198 13.6L201.4 16L198 18.4L194.6 16Z' },
] as const;

/**
 * The XP bar, drawn as the ring engraved at the character's feet. The HUD at
 * the top is the instrument that announces the number; this is the scene, so it
 * is hidden from assistive tech rather than read out twice.
 *
 * The path starts at the front (six o'clock, nearest the viewer) and runs
 * clockwise, normalised to a length
 * of 1, so the fill is a single dash offset and never needs to measure. A
 * lozenge marks the start and each quarter, and lights when the fill reaches it.
 *
 * The glint travels the whole ring but is seen only through the fill: a mask
 * drawn with the same dash keeps it from lighting XP the person has not
 * earned.
 */
export function AnelXp({ fracao }: { fracao: number }) {
  const preenchido = Number.isFinite(fracao) ? Math.min(1, Math.max(0, fracao)) : 0;
  const mascara = `anel-xp-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <svg className="anel-xp" viewBox="0 0 200 32" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <defs>
        <mask id={mascara} maskUnits="userSpaceOnUse" x={-4} y={-4} width={208} height={40}>
          <path className="anel-xp-recorte" pathLength={1} d={ANEL}
            strokeDasharray="1 1" strokeDashoffset={1 - preenchido} />
        </mask>
      </defs>
      <path className="anel-xp-trilho" pathLength={1} d={`${ANEL}Z`} />
      <path className="anel-xp-fio" pathLength={1} d={ANEL}
        strokeDasharray="1 1" strokeDashoffset={1 - preenchido} />
      <g mask={`url(#${mascara})`}>
        <path className="anel-xp-brilho" pathLength={1} d={ANEL}
          strokeDasharray={`${BRILHO} ${1 - BRILHO}`} />
      </g>
      {MARCOS.map((marco) => (
        <path key={marco.fracao} className="anel-xp-marco" data-aceso={preenchido >= marco.fracao || undefined} d={marco.d} />
      ))}
      {preenchido > PONTA ? (
        <path className="anel-xp-ponta" pathLength={1} d={ANEL}
          strokeDasharray={`${PONTA} ${1 - PONTA}`} strokeDashoffset={PONTA - preenchido} />
      ) : null}
      {/* Remounted whenever the fill changes, which is what replays its one pulse. */}
      <path key={preenchido.toFixed(4)} className="anel-xp-pulso" pathLength={1} d={`${ANEL}Z`} />
    </svg>
  );
}
