import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { GlifoCeu } from '@/components/elemental/GlifoCeu';
import { lunarSnapshot } from '@/components/temporal/celestial/lunar-presentation';
import './arco-ritmo.css';

interface Dia { stamp: number; points: number }

/** Geometry of the arc: the pointer pivots on the centre (0 on y), the scale is the lower part of a circle. */
const LARGURA = 360;
const TOPO = 28;
const ALTURA = 172;
const CX = 180;
const CY = 0;
const RAIO = 170;
const ALTURA_MAXIMA = 70;
const ABERTURA = 62;
const rad = (graus: number) => (graus * Math.PI) / 180;

const formato = (valor: number) => valor.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const dataLonga = (stamp: number) => new Date(stamp).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'long', year: 'numeric' });

/** A day holds the full moon when the lunar longitude crosses 180 degrees between its first and last moment. */
function diaDeLuaCheia(stamp: number) {
  const inicio = new Date(stamp);
  const fim = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + 1);
  return lunarSnapshot(inicio).longitude < 180 && lunarSnapshot(fim).longitude >= 180;
}

/**
 * "Seu ritmo" as a graduated arc under the zodiac wheel: every day is a brass mark on the scale, the recorded points
 * are a matte gold line rising from it, peaks wear a diamond and full-moon days a moon glyph. Dragging (or the arrow
 * keys) moves an alidade, the pointer of the astrolabe, which reads the day. It only reads the series it is given.
 */
export function ArcoRitmoAstrolabio({ dias }: { dias: readonly Dia[] }) {
  const total = dias.length;
  const [indice, setIndice] = useState(total - 1);
  const [arrastando, setArrastando] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);

  const passo = total > 1 ? (ABERTURA * 2) / (total - 1) : 0;
  const angulo = (i: number) => 90 - ABERTURA + i * passo;
  const ponto = (i: number, raio: number) => [CX + raio * Math.cos(rad(angulo(i))), CY + raio * Math.sin(rad(angulo(i)))] as const;

  const forma = useMemo(() => {
    const maximo = Math.max(1, ...dias.map(dia => dia.points));
    const raios = dias.map(dia => RAIO - (Math.max(0, dia.points) / maximo) * ALTURA_MAXIMA);
    const pontos = raios.map((raio, i) => ponto(i, raio));
    const linha = pontos.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
    const marcas = dias.map((_, i) => {
      const grande = total <= 31 || i % 7 === total % 7;
      const [x1, y1] = ponto(i, RAIO);
      const [x2, y2] = ponto(i, RAIO + (grande ? 9 : 5));
      return `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;
    }).join('');
    // Peaks are local maxima among the strongest days, spaced apart so a long range stays legible.
    const picos = dias.map((_, i) => i).filter(i => dias[i].points >= maximo * 0.7 && dias[i].points > (dias[i - 1]?.points ?? -1) && dias[i].points >= (dias[i + 1]?.points ?? -1))
      .sort((x, y) => dias[y].points - dias[x].points).reduce<number[]>((aceitos, i) => (aceitos.length < 8 && aceitos.every(j => Math.abs(j - i) >= total / 16) ? [...aceitos, i] : aceitos), []);
    const luas = dias.flatMap((dia, i) => (diaDeLuaCheia(dia.stamp) ? [i] : []));
    return { pontos, linha, marcas, picos, luas };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dias]);

  const atual = dias[indice];
  const leitura = `${dataLonga(atual.stamp)}: ${formato(atual.points)} ${atual.points === 1 ? 'ponto' : 'pontos'}`;
  const limitar = (i: number) => Math.min(total - 1, Math.max(0, i));

  const mover = (evento: PointerEvent<HTMLDivElement>) => {
    const retangulo = caixa.current?.getBoundingClientRect();
    if (!retangulo || total < 2) return;
    const x = ((evento.clientX - retangulo.left) / retangulo.width) * LARGURA;
    const y = TOPO + ((evento.clientY - retangulo.top) / retangulo.height) * ALTURA;
    const graus = (Math.atan2(y - CY, x - CX) * 180) / Math.PI;
    setIndice(limitar(Math.round((graus - (90 - ABERTURA)) / passo)));
  };
  const teclado = (evento: KeyboardEvent<HTMLDivElement>) => {
    const salto = evento.key === 'ArrowRight' || evento.key === 'ArrowUp' ? 1 : evento.key === 'ArrowLeft' || evento.key === 'ArrowDown' ? -1
      : evento.key === 'PageUp' ? 7 : evento.key === 'PageDown' ? -7 : 0;
    if (salto) setIndice(limitar(indice + salto));
    else if (evento.key === 'Home') setIndice(0);
    else if (evento.key === 'End') setIndice(total - 1);
    else return;
    evento.preventDefault();
  };

  const [px, py] = forma.pontos[indice];
  return <figure className="ast-arco" data-denso={total > 60 ? 'sim' : undefined}>
    <div ref={caixa} className="ast-arco-caixa" role="slider" tabIndex={0} aria-label="Cursor do ritmo diário. Setas movem de dia em dia."
      aria-valuemin={0} aria-valuemax={total - 1} aria-valuenow={indice} aria-valuetext={leitura} data-arrastando={arrastando ? 'sim' : undefined}
      onKeyDown={teclado}
      onPointerDown={evento => { evento.currentTarget.setPointerCapture(evento.pointerId); setArrastando(true); mover(evento); }}
      onPointerMove={evento => { if (arrastando) mover(evento); }}
      onPointerUp={() => setArrastando(false)} onPointerCancel={() => setArrastando(false)}>
      <svg viewBox={`0 ${TOPO} ${LARGURA} ${ALTURA}`} aria-hidden="true" focusable="false">
        <path className="ast-arco-base" d={`M${ponto(0, RAIO)[0].toFixed(1)} ${ponto(0, RAIO)[1].toFixed(1)}A${RAIO} ${RAIO} 0 0 0 ${ponto(total - 1, RAIO)[0].toFixed(1)} ${ponto(total - 1, RAIO)[1].toFixed(1)}`} />
        <path className="ast-arco-marcas" d={forma.marcas} />
        <path className="ast-arco-linha" d={forma.linha} pathLength={1} key={dias[0].stamp + ':' + total} />
        {forma.picos.map(i => { const [x, y] = forma.pontos[i]; return <path key={i} className="ast-arco-pico" d={`M${x} ${y - 4}L${x + 3.2} ${y}L${x} ${y + 4}L${x - 3.2} ${y}Z`} />; })}
        {forma.luas.map(i => { const [x, y] = ponto(i, RAIO + 22); return <g key={i} className="ast-arco-lua" transform={`translate(${(x - 7).toFixed(1)} ${(y - 7).toFixed(1)})`}><GlifoCeu fase="cheia" size={14} /></g>; })}
        <g className="ast-arco-alidade" style={{ transform: `rotate(${(angulo(indice) - 90).toFixed(2)}deg)` }}>
          <path d={`M${CX} ${CY + RAIO - ALTURA_MAXIMA - 10}L${CX} ${CY + RAIO + 12}`} />
          <path className="ast-arco-ponta" d={`M${CX} ${CY + RAIO + 14}L${CX + 4} ${CY + RAIO + 19}L${CX} ${CY + RAIO + 24}L${CX - 4} ${CY + RAIO + 19}Z`} />
        </g>
        <circle className="ast-arco-leitura" cx={px} cy={py} r={3.4} />
      </svg>
    </div>
    <div className="ast-arco-dia" aria-hidden="true"><strong>{formato(atual.points)}</strong><span>{new Date(atual.stamp).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' })}</span></div>
    <figcaption className="ast-arco-texto">{leitura}</figcaption>
  </figure>;
}
