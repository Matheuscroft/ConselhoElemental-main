import { useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import './fotos.css';

/** Duas fotos no mesmo quadro, com uma cortina de ouro que a pessoa arrasta. No teclado e no leitor de tela, é um controle deslizante. */
export function Cortina({ antes, depois, rotulos }: { antes: ReactNode; depois: ReactNode; rotulos: readonly [string, string] }) {
  const quadro = useRef<HTMLDivElement>(null), [corte, setCorte] = useState(50), [mexeu, setMexeu] = useState(false);
  const levar = (e: PointerEvent<HTMLDivElement>) => { const caixa = quadro.current?.getBoundingClientRect(); if (!caixa) return; setMexeu(true); setCorte(Math.round(Math.max(0, Math.min(1, (e.clientX - caixa.left) / caixa.width)) * 100)); };
  return <div ref={quadro} className="ft-cortina" data-mexeu={mexeu || undefined} style={{ '--ft-corte': `${corte}%` } as CSSProperties}
    onPointerDown={e => { e.currentTarget.setPointerCapture?.(e.pointerId); levar(e); }} onPointerMove={e => { if (e.currentTarget.hasPointerCapture?.(e.pointerId)) levar(e); }}>
    <div className="espelho-quadro">{depois}</div>
    <div className="espelho-quadro ft-antes">{antes}</div>
    <span className="ft-rotulo" data-lado="antes" data-some={corte < 26 || undefined}>{rotulos[0]}</span><span className="ft-rotulo" data-lado="depois" data-some={corte > 74 || undefined}>{rotulos[1]}</span>
    <i className="ft-fio" aria-hidden="true"><b><svg viewBox="0 0 24 24"><path d="M9 7 4 12l5 5M15 7l5 5-5 5" /></svg></b></i>
    <input type="range" min={0} max={100} value={corte} aria-label="Quanto da primeira foto aparece" aria-valuetext={`${corte}% da foto de ${rotulos[0]}`} onChange={e => { setMexeu(true); setCorte(Number(e.target.value)); }} />
  </div>;
}
