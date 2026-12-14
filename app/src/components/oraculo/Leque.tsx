import { useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { VersoDaCarta } from './Carta';

const PASSO = 6.5; /* graus entre duas cartas */
const PIXELS_POR_CARTA = 34;
const VISIVEIS = 7; /* de cada lado do centro */

/**
 * O leque: um arco grande que gira com o dedo. Tocar numa carta a traz para o meio e a levanta; tocar de novo, ou o
 * botão, a leva para a mesa. Um `range` escondido serve ao teclado e ao leitor de tela.
 */
export function Leque({ quantas, posicao, aoPegar, aoCortar }: {
  quantas: number; /** Para qual posição da tiragem vai a carta. */ posicao: string; aoPegar: (indice: number) => void; /** Só antes da primeira carta. */ aoCortar?: (indice: number) => void;
}) {
  const [centro, setCentro] = useState(() => Math.floor(quantas / 2)), [arrastando, setArrastando] = useState(false);
  const toque = useRef<{ x: number; centro: number; andou: boolean } | null>(null);
  const limitar = (valor: number) => Math.max(0, Math.min(quantas - 1, valor));
  const indice = Math.round(limitar(centro));

  const comecar = (event: PointerEvent<HTMLDivElement>) => {
    toque.current = { x: event.clientX, centro: limitar(centro), andou: false };
  };
  const arrastar = (event: PointerEvent<HTMLDivElement>) => {
    const inicio = toque.current;
    if (!inicio) return;
    const dx = event.clientX - inicio.x;
    if (!inicio.andou && Math.abs(dx) < 8) return;
    if (!inicio.andou) { inicio.andou = true; setArrastando(true); event.currentTarget.setPointerCapture(event.pointerId); }
    setCentro(limitar(inicio.centro - dx / PIXELS_POR_CARTA));
  };
  const soltar = () => {
    if (toque.current?.andou) setCentro(atual => Math.round(limitar(atual)));
    setArrastando(false);
  };
  const tocar = (i: number) => {
    if (toque.current?.andou) return;
    if (i === indice) aoPegar(i); else setCentro(i);
  };

  const primeira = Math.max(0, indice - VISIVEIS), ultima = Math.min(quantas - 1, indice + VISIVEIS);
  return <div className="orac-leque-bloco">
    <p className="orac-leque-guia">Para <strong>{posicao}</strong>: gire o leque e toque na carta que chamar.</p>
    <div className="orac-leque" data-arrastando={arrastando ? '' : undefined} onPointerDown={comecar} onPointerMove={arrastar} onPointerUp={soltar} onPointerCancel={soltar}>
      <div className="orac-leque-cartas" aria-hidden="true">
        {Array.from({ length: ultima - primeira + 1 }, (_, n) => primeira + n).map(i => <span key={i} data-erguida={i === indice ? '' : undefined}
          style={{ '--angulo': `${(i - centro) * PASSO}deg` } as CSSProperties} onClick={() => tocar(i)}><VersoDaCarta /></span>)}
      </div>
      <input type="range" className="sr-only" min={0} max={quantas - 1} step={1} value={indice} onChange={event => setCentro(Number(event.target.value))}
        aria-label={`Leque de cartas fechadas, para ${posicao}`} aria-valuetext={`Carta ${indice + 1} de ${quantas}`} />
    </div>
    <div className="orac-entrada-botoes">
      <span className="orac-moldura"><button type="button" className="ds-botao orac-cta" data-tipo="primario" onClick={() => aoPegar(indice)}>Pegar esta carta</button></span>
      {aoCortar && <button type="button" className="ds-elo" disabled={indice === 0} onClick={() => aoCortar(indice)}>Cortar o monte aqui</button>}
    </div>
  </div>;
}
