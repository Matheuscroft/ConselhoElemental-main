const VELAS = [
  { x: 22, altura: 44 }, { x: 52, altura: 70 }, { x: 84, altura: 30 },
  { x: 236, altura: 34 }, { x: 268, altura: 66 }, { x: 298, altura: 48 },
] as const;

/** As velas no pé da tela de entrada. Desenho do app; a chama treme pelo CSS. */
export function Velas() {
  return <svg className="orac-velas" viewBox="0 0 320 120" aria-hidden="true">
    <ellipse className="orac-velas-chao" cx="160" cy="112" rx="150" ry="7" />
    {VELAS.map(({ x, altura }, i) => <g key={x}>
      <circle className="orac-velas-halo" cx={x} cy={104 - altura} r="20" />
      <rect className="orac-velas-corpo" x={x - 7} y={110 - altura} width="14" height={altura} rx="3" />
      <path className="orac-velas-chama" style={{ animationDelay: `${i * -.37}s` }} d={`M${x} ${92 - altura}c5 7 6 11 4 14a4.500 4.500 0 0 1-8 0c-2-3-1-7 4-14Z`} />
    </g>)}
  </svg>;
}
