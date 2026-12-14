import { useState, type KeyboardEvent } from 'react';

const VELAS = [
  { x: 22, altura: 44 }, { x: 54, altura: 70 }, { x: 86, altura: 30 },
  { x: 234, altura: 34 }, { x: 266, altura: 66 }, { x: 298, altura: 48 },
] as const;

/** As velas no pé da tela de entrada: o dedo apaga a chama e um novo toque acende. Desenho do app; não guarda nada. */
export function Velas() {
  const [apagadas, setApagadas] = useState<readonly number[]>([]);
  const tocar = (i: number) => {
    navigator.vibrate?.(10);
    setApagadas(atual => atual.includes(i) ? atual.filter(item => item !== i) : [...atual, i]);
  };
  const tecla = (i: number) => (event: KeyboardEvent) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault(); tocar(i);
  };
  return <svg className="orac-velas" viewBox="0 0 320 120" role="group" aria-label="Velas">
    <ellipse className="orac-velas-chao" cx="160" cy="112" rx="150" ry="7" />
    {VELAS.map(({ x, altura }, i) => {
      const apagada = apagadas.includes(i);
      return <g key={x} className="orac-vela" data-apagada={apagada ? '' : undefined} role="button" tabIndex={0} aria-pressed={apagada}
        aria-label={`Vela ${i + 1}, ${apagada ? 'apagada: tocar para acender' : 'acesa: tocar para apagar'}`} onClick={() => tocar(i)} onKeyDown={tecla(i)}>
        {/* A área do dedo é bem maior que a chama. */}
        <rect x={x - 16} y={74 - altura} width="32" height={altura + 40} fill="transparent" />
        <circle className="orac-velas-halo" cx={x} cy={104 - altura} r="20" />
        <rect className="orac-velas-corpo" x={x - 7} y={110 - altura} width="14" height={altura} rx="3" />
        <path className="orac-velas-pavio" d={`M${x} ${110 - altura}v-5`} />
        <path className="orac-velas-chama" style={{ animationDelay: `${i * -.37}s` }} d={`M${x} ${92 - altura}c5 7 6 11 4 14a4.500 4.500 0 0 1-8 0c-2-3-1-7 4-14Z`} />
        {apagada && <path className="orac-velas-fumaca" d={`M${x} ${104 - altura}c-6-8 6-12 0-20s5-12 1-20`} />}
      </g>;
    })}
  </svg>;
}
