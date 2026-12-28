import { useRef, type KeyboardEvent, type PointerEvent, type RefObject } from 'react';
import { ALTURA, alturaValida } from '@/lib/personagem3d/opcoes';
import type { Medidas } from '@/lib/personagem3d/palco';

const MARCAS = Array.from({ length: (ALTURA.max - ALTURA.min) / 10 + 1 }, (_, i) => ALTURA.min + i * 10);
const emMetros = (cm: number) => `${Math.floor(cm / 100)},${String(cm % 100).padStart(2, '0')}`;

/** Põe a régua sobre a pessoa: o motor diz a cada quadro onde estão o chão e o alto da cabeça. */
export function ajustaRegua(el: HTMLElement | null, m: Medidas) {
  if (!el) return;
  el.style.setProperty('--chao', `${m.chao.toFixed(1)}px`);
  el.style.setProperty('--topo', `${m.topo.toFixed(1)}px`);
  el.style.setProperty('--dm', `${m.porDm.toFixed(3)}px`);
}

/**
 * A régua ao lado do personagem, de 1,20 m a 2,20 m. O portal tem tamanho fixo; quem cresce diante dele é a pessoa, e o
 * fio de ouro acompanha o alto da cabeça. Arrasta-se em qualquer ponto da régua; no teclado, as setas mudam 1 cm.
 */
export function ReguaDeAltura({ caixa, valor, onMudar, onSoltar }: {
  caixa: RefObject<HTMLDivElement | null>; valor: number; onMudar: (cm: number) => void; onSoltar: () => void;
}) {
  const gesto = useRef<{ y: number; cm: number } | null>(null);
  const desce = (e: PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const css = getComputedStyle(e.currentTarget), dm = parseFloat(css.getPropertyValue('--dm')), chao = parseFloat(css.getPropertyValue('--chao'));
    const y = e.clientY - e.currentTarget.getBoundingClientRect().top, tocado = ((chao - y) / dm) * 10;
    // longe do fio, a régua vai até o dedo; perto dele, o arrasto parte do valor atual e não dá salto
    const cm = Math.abs(tocado - valor) > 9 ? alturaValida(tocado) : valor;
    gesto.current = { y: e.clientY, cm };
    if (cm !== valor) onMudar(cm);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const g = gesto.current;
    if (!g) return;
    const dm = parseFloat(getComputedStyle(e.currentTarget).getPropertyValue('--dm')) || 12;
    const cm = alturaValida(g.cm + ((g.y - e.clientY) / dm) * 10);
    if (cm !== valor) onMudar(cm);
  };
  const solta = () => { if (gesto.current) { gesto.current = null; onSoltar(); } };
  const tecla = (e: KeyboardEvent) => {
    const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key];
    const cm = e.key === 'Home' ? ALTURA.min : e.key === 'End' ? ALTURA.max : d ? alturaValida(valor + d) : null;
    if (cm === null) return;
    e.preventDefault();
    onMudar(cm);
    onSoltar();
  };
  return (
    <div ref={caixa} className="cp3-regua" role="slider" tabIndex={0} aria-orientation="vertical" aria-label="Altura" aria-valuemin={ALTURA.min} aria-valuemax={ALTURA.max} aria-valuenow={valor} aria-valuetext={`${valor} centímetros`}
      onPointerDown={desce} onPointerMove={move} onPointerUp={solta} onPointerCancel={solta} onKeyDown={tecla}>
      {MARCAS.map((cm) => (
        <span key={cm} className="cp3-marca" data-longa={cm % 20 === 0 || undefined} style={{ top: `calc(var(--chao) - var(--dm) * ${cm / 10})` }} aria-hidden="true">{cm % 20 === 0 && <b>{emMetros(cm)}</b>}</span>
      ))}
      <span className="cp3-fio" aria-hidden="true"><i /></span>
    </div>
  );
}
