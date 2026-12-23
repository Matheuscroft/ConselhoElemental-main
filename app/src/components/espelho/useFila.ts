import { useEffect, useRef, type PointerEvent } from 'react';

/** Arrastar uma fila de objetos 3D: `onde` anda com o dedo, em casas decimais, e ao soltar para no mais próximo. Um toque parado é `aoTocar`. `passo` é quanto da largura leva ao vizinho. */
export function useFila(escolhido: number, ultimo: number, aoEscolher: (qual: number) => void, aoTocar: () => void, passo = .62) {
  const onde = useRef(escolhido), gesto = useRef<{ x: number; y: number; de: number; ativo: boolean; antes: number; quando: number; veloz: number } | null>(null), arrastou = useRef(false);
  useEffect(() => { if (!gesto.current?.ativo) onde.current = escolhido; }, [escolhido]);
  const largar = () => {
    const m = gesto.current; gesto.current = null; if (!m?.ativo) return;
    const qual = Math.max(0, Math.min(ultimo, Math.round(onde.current - m.veloz * .22))); onde.current = qual; if (qual !== escolhido) aoEscolher(qual);
  };
  const maos = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => { arrastou.current = false; gesto.current = { x: e.clientX, y: e.clientY, de: onde.current, ativo: false, antes: e.clientX, quando: e.timeStamp, veloz: 0 }; },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const m = gesto.current; if (!m) return;
      const dx = e.clientX - m.x;
      if (!m.ativo) { if (Math.abs(dx) < 7 || Math.abs(e.clientY - m.y) > Math.abs(dx)) return; m.ativo = arrastou.current = true; e.currentTarget.setPointerCapture?.(e.pointerId); }
      const largura = e.currentTarget.clientWidth * passo, livre = m.de - dx / largura; m.veloz = (e.clientX - m.antes) / largura / Math.max(1, e.timeStamp - m.quando) * 1000; m.antes = e.clientX; m.quando = e.timeStamp;
      // Nas pontas ela resiste.
      onde.current = livre < 0 ? livre * .3 : livre > ultimo ? ultimo + (livre - ultimo) * .3 : livre;
    },
    onPointerUp: largar, onPointerCancel: largar,
    onClick: () => { if (arrastou.current) arrastou.current = false; else aoTocar(); },
  };
  return { onde, maos };
}
