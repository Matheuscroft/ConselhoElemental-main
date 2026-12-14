import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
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
  const toque = useRef<{ x: number; centro: number; andou: boolean; ultimo: number; quando: number; velocidade: number } | null>(null);
  const parado = useMotionPreference(), giro = useRef(0);
  const frear = () => { cancelAnimationFrame(giro.current); giro.current = 0; };
  useEffect(() => () => cancelAnimationFrame(giro.current), []);
  const limitar = (valor: number) => Math.max(0, Math.min(quantas - 1, valor));
  const indice = Math.round(limitar(centro));

  const comecar = (event: PointerEvent<HTMLDivElement>) => {
    // Um toque com o leque ainda girando só o segura: não escolhe carta.
    const girando = !!giro.current;
    frear();
    setArrastando(false);
    toque.current = { x: event.clientX, centro: limitar(centro), andou: girando, ultimo: event.clientX, quando: event.timeStamp, velocidade: 0 };
  };
  const arrastar = (event: PointerEvent<HTMLDivElement>) => {
    const inicio = toque.current;
    if (!inicio) return;
    const dx = event.clientX - inicio.x;
    if (!inicio.andou && Math.abs(dx) < 8) return;
    if (!inicio.andou) { inicio.andou = true; setArrastando(true); event.currentTarget.setPointerCapture(event.pointerId); }
    const passou = event.timeStamp - inicio.quando;
    if (passou > 0) inicio.velocidade = (event.clientX - inicio.ultimo) / passou;
    inicio.ultimo = event.clientX; inicio.quando = event.timeStamp;
    setCentro(limitar(inicio.centro - dx / PIXELS_POR_CARTA));
  };
  /** Soltar em movimento deixa o leque correr e parar numa carta. */
  const soltar = (event: PointerEvent<HTMLDivElement>) => {
    const fim = toque.current;
    if (!fim?.andou) { setArrastando(false); return; }
    const de = limitar(fim.centro - (event.clientX - fim.x) / PIXELS_POR_CARTA);
    const veloz = !parado && event.timeStamp - fim.quando < 80 && Math.abs(fim.velocidade) > .3;
    const corrida = veloz ? Math.max(-14, Math.min(14, -fim.velocidade * 220 / PIXELS_POR_CARTA)) : 0;
    const ate = Math.round(limitar(de + corrida));
    if (!corrida) { setCentro(ate); setArrastando(false); return; }
    const inicio = performance.now(), duracao = 900;
    const passo = (agora: number) => {
      const t = Math.min(1, Math.max(0, (agora - inicio) / duracao));
      setCentro(de + (ate - de) * (1 - (1 - t) ** 3));
      if (t < 1) giro.current = requestAnimationFrame(passo); else { giro.current = 0; setArrastando(false); }
    };
    giro.current = requestAnimationFrame(passo);
  };
  const pegar = (i: number) => { frear(); navigator.vibrate?.(10); aoPegar(i); };
  const tocar = (i: number) => {
    if (toque.current?.andou) return;
    if (i === indice) pegar(i); else setCentro(i);
  };

  const primeira = Math.max(0, indice - VISIVEIS), ultima = Math.min(quantas - 1, indice + VISIVEIS);
  return <div className="orac-leque-bloco">
    <p className="orac-leque-guia">Para <strong>{posicao}</strong>: gire o leque e toque na carta que chamar.</p>
    <div className="orac-leque" data-arrastando={arrastando ? '' : undefined} onPointerDown={comecar} onPointerMove={arrastar} onPointerUp={soltar} onPointerCancel={soltar}>
      <div className="orac-leque-cartas" aria-hidden="true">
        {Array.from({ length: ultima - primeira + 1 }, (_, n) => primeira + n).map(i => <span key={i} data-erguida={i === indice ? '' : undefined}
          style={{ '--angulo': `${(i - centro) * PASSO}deg` } as CSSProperties} onClick={() => tocar(i)}><VersoDaCarta /></span>)}
      </div>
      <input type="range" className="sr-only" min={0} max={quantas - 1} step={1} value={indice} onChange={event => { frear(); setArrastando(false); setCentro(Number(event.target.value)); }}
        aria-label={`Leque de cartas fechadas, para ${posicao}`} aria-valuetext={`Carta ${indice + 1} de ${quantas}`} />
    </div>
    <div className="orac-entrada-botoes">
      <span className="orac-moldura"><button type="button" className="ds-botao orac-cta" data-tipo="primario" onClick={() => pegar(indice)}>Pegar esta carta</button></span>
      {aoCortar && <button type="button" className="ds-elo" disabled={indice === 0} onClick={() => aoCortar(indice)}>Cortar o monte aqui</button>}
    </div>
  </div>;
}

/** O mesmo arco, ainda sem escolha: é o que se vê antes de embaralhar. `vez` refaz a abertura. */
export function LequeFechado() {
  return <div className="orac-leque orac-leque-fechado" aria-hidden="true">
    <div className="orac-leque-cartas">
      {Array.from({ length: VISIVEIS * 2 + 1 }, (_, i) => <span key={i} style={{ '--angulo': `${(i - VISIVEIS) * PASSO}deg` } as CSSProperties}><VersoDaCarta /></span>)}
    </div>
  </div>;
}
