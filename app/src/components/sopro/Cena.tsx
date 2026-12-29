import { useEffect, useRef, type CSSProperties } from 'react';
import type { Pincel } from './cenas';

/**
 * Um canvas do tamanho que o CSS der. `parada` desenha uma vez só, para as figuras das cartas; sem ela, desenha a cada quadro enquanto está à
 * vista. `s` são os segundos desde que abriu.
 */
export function Cena({ desenhar, parada, className, style }: { desenhar: (c: Pincel, largura: number, altura: number, s: number) => void; parada?: boolean; className?: string; style?: CSSProperties }) {
  const tela = useRef<HTMLCanvasElement>(null), fazer = useRef(desenhar);
  useEffect(() => { fazer.current = desenhar; });
  useEffect(() => {
    const cv = tela.current, c = cv?.getContext('2d'); if (!cv || !c) return;
    let quadro = 0, antes: number | undefined, s = 0, visivel = true;
    const pintar = () => {
      const w = cv.clientWidth, h = cv.clientHeight, m = Math.min(2, window.devicePixelRatio || 1); if (!w || !h) return;
      if (cv.width !== Math.round(w * m) || cv.height !== Math.round(h * m)) { cv.width = Math.round(w * m); cv.height = Math.round(h * m); }
      c.setTransform(m, 0, 0, m, 0, 0); c.clearRect(0, 0, w, h); fazer.current(c, w, h, s);
    };
    if (parada) { pintar(); const aoMudar = new ResizeObserver(pintar); aoMudar.observe(cv); return () => aoMudar.disconnect(); }
    const bater = (agora: number) => { s += Math.max(0, Math.min(.1, (agora - (antes ?? agora)) / 1000)); antes = agora; pintar(); quadro = visivel ? requestAnimationFrame(bater) : 0; };
    const vigia = new IntersectionObserver((avisos) => { const item = avisos[avisos.length - 1]; visivel = item.isIntersecting; if (visivel && !quadro) { antes = undefined; quadro = requestAnimationFrame(bater); } });
    vigia.observe(cv); quadro = requestAnimationFrame(bater);
    return () => { vigia.disconnect(); cancelAnimationFrame(quadro); };
  }, [parada]);
  return <canvas ref={tela} className={className} style={style} aria-hidden="true" />;
}
