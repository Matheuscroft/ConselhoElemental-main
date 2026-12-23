import { useEffect, useMemo, useRef, type PointerEvent } from 'react';
import { PecaViva } from '@/components/foco/PecaViva';
import type { FrascoEmCena } from '@/components/foco/cena-comum';
import { retratoDoProduto } from '@/lib/espelho/ferramentas';
import '@/components/foco/palco-do-tempo.css';
import './espelho-vivo.css';

const carregar = () => import('./prateleira-cena').then(modulo => modulo.montarPrateleira);

/**
 * O armário em 3D: um frasco para cada produto, com o líquido na altura do que ainda resta. Arrastar leva a prateleira, as setas
 * passam um por um e um toque abre a ficha. Decorativo para leitores de tela: a lista embaixo tem tudo.
 */
export function PrateleiraViva({ frascos, escolhido, aoEscolher, aoTocar, rajadas = 0 }: {
  frascos: readonly FrascoEmCena[]; escolhido: number; aoEscolher: (qual: number) => void; aoTocar: () => void; /** Mudou o número, faíscas e uma volta. */ rajadas?: number;
}) {
  const palco = useRef<HTMLDivElement>(null), onde = useRef(escolhido), gesto = useRef<{ x: number; y: number; de: number; ativo: boolean; antes: number; quando: number; veloz: number } | null>(null), arrastou = useRef(false);
  const ultimo = frascos.length - 1;
  useEffect(() => { if (!gesto.current?.ativo) onde.current = escolhido; }, [escolhido]);
  // `escolhido` entra na conta para a prateleira parada (movimento reduzido) se redesenhar.
  const prateleira = useMemo(() => ({ frascos, onde, escolhido }), [frascos, escolhido]);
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
      const largura = e.currentTarget.clientWidth * .62, livre = m.de - dx / largura; m.veloz = (e.clientX - m.antes) / largura / Math.max(1, e.timeStamp - m.quando) * 1000; m.antes = e.clientX; m.quando = e.timeStamp;
      // Nas pontas ela resiste.
      onde.current = livre < 0 ? livre * .3 : livre > ultimo ? ultimo + (livre - ultimo) * .3 : livre;
    },
    onPointerUp: largar, onPointerCancel: largar,
    onClick: () => { if (arrastou.current) arrastou.current = false; else aoTocar(); },
  };
  const atual = frascos[escolhido];
  return <div className="ev-palco ev-armario tp-palco" data-embutido="">
    <div className="tp-peca">
      <PecaViva carregar={carregar} elemento="terra" fracao={atual?.nivel ?? 0} correndo palco={palco} prateleira={prateleira} rajada={{ n: rajadas, forca: 1 }}
        simples={<div className="ev-armario-simples">{atual && <img src={retratoDoProduto(atual.tipo)} alt="" />}</div>} />
    </div>
    <div ref={palco} className="tp-lugar"><button type="button" tabIndex={-1} aria-hidden="true" {...maos} /></div>
    {escolhido > 0 && <button type="button" className="ev-seta" data-lado="antes" aria-label="Produto anterior" onClick={() => aoEscolher(escolhido - 1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 7 12l8 8" /></svg></button>}
    {escolhido < ultimo && <button type="button" className="ev-seta" data-lado="depois" aria-label="Próximo produto" onClick={() => aoEscolher(escolhido + 1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 4 8 8-8 8" /></svg></button>}
  </div>;
}
