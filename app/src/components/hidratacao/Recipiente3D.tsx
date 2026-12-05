import { forwardRef, useId, useImperativeHandle, useRef } from 'react';
import type { Liquido } from '@/lib/hidratacao/bebidas';
import { alturaDoNivel, raioEm, type Forma } from '@/lib/hidratacao/brim';

const CHAO = 232;
const MEIO = 100;
const PAREDE = 5;

export interface RecipienteHandle {
  /** Draws the water: fraction of the volume, surface tilt in degrees and how strong the pouring stream is. */
  pintar: (fracao: number, inclinacao: number, jato: number) => void;
}

const contorno = ({ perfil }: Forma, folga = 0) => {
  const direita = perfil.map(([y, r]) => `${MEIO + r - folga} ${CHAO - y - (y === 0 ? folga : 0)}`);
  const esquerda = [...perfil].reverse().map(([y, r]) => `${MEIO - r + folga} ${CHAO - y - (y === 0 ? folga : 0)}`);
  return `M${direita.join(' L')} L${esquerda.join(' L')} Z`;
};

/** A glass vessel in SVG. The water is painted by the caller through the handle, with no re-render per frame. */
export const Recipiente3D = forwardRef<RecipienteHandle, { forma: Forma; fracao?: number; miniatura?: boolean; liquido?: Liquido }>(
  function Recipiente3D({ forma, fracao = 0, miniatura, liquido }, ref) {
    const cor = (rgb: readonly number[]) => `rgb(${rgb.map(v => Math.round(v * 255)).join(' ')})`;
    const id = useId().replace(/:/g, '');
    const corpo = useRef<SVGPathElement>(null);
    const face = useRef<SVGEllipseElement>(null);
    const jato = useRef<SVGRectElement>(null);
    const topo = forma.perfil[forma.perfil.length - 1];
    const bocaY = CHAO - topo[0];

    const medida = (parte: number, inclinacao: number) => {
      const altura = alturaDoNivel(forma.perfil, parte);
      const raio = Math.max(0, raioEm(forma.perfil, altura) - PAREDE);
      const y = CHAO - Math.max(PAREDE, altura);
      const queda = Math.tan(inclinacao * Math.PI / 180) * raio;
      return {
        y, raio, visivel: parte > 0,
        d: `M${MEIO - raio - 20} ${y + queda} Q${MEIO} ${y - queda * .25} ${MEIO + raio + 20} ${y - queda} V${CHAO + 4} H${MEIO - raio - 20} Z`,
      };
    };

    useImperativeHandle(ref, () => ({
      pintar(parte, inclinacao, forca) {
        const agua = medida(parte, inclinacao);
        corpo.current?.setAttribute('d', agua.d);
        corpo.current?.setAttribute('opacity', agua.visivel ? '1' : '0');
        face.current?.setAttribute('cy', String(agua.y));
        face.current?.setAttribute('rx', String(agua.raio));
        face.current?.setAttribute('ry', String(agua.raio * .17));
        face.current?.setAttribute('transform', `rotate(${-inclinacao} ${MEIO} ${agua.y})`);
        face.current?.setAttribute('opacity', agua.visivel ? '1' : '0');
        jato.current?.setAttribute('height', String(Math.max(0, agua.y - 4)));
        jato.current?.setAttribute('opacity', String(forca));
      },
    }));

    const inicial = medida(fracao, 0);
    return <svg className={miniatura ? 'brim-mini' : 'brim-vidro'} viewBox="0 0 200 250" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={`${id}c`}><path d={contorno(forma, PAREDE)} /></clipPath>
        <linearGradient id={`${id}a`} x1="0" x2="1">
          <stop offset="0" stopColor="#1b4f8f" /><stop offset=".28" stopColor="#3f8fd0" /><stop offset=".62" stopColor="#2c73b8" /><stop offset="1" stopColor="#123a6e" />
        </linearGradient>
        <linearGradient id={`${id}v`} x1="0" x2="1">
          <stop offset="0" stopColor="#cfe8ff" stopOpacity=".34" /><stop offset=".2" stopColor="#cfe8ff" stopOpacity=".06" />
          <stop offset=".8" stopColor="#cfe8ff" stopOpacity=".03" /><stop offset="1" stopColor="#cfe8ff" stopOpacity=".24" />
        </linearGradient>
      </defs>
      {!miniatura && <ellipse className="brim-sombra" cx={MEIO + 22} cy={CHAO + 6} rx={forma.perfil[0][1] + 26} ry="9" />}
      {forma.asa && <path className="brim-asa" d={`M${MEIO + topo[1] - 4} ${bocaY + 28} h20 a20 20 0 0 1 20 20 v40 a24 24 0 0 1 -24 24 h-18`} />}
      <path d={contorno(forma)} fill={`url(#${id}v)`} />
      <g clipPath={`url(#${id}c)`}>
        {!miniatura && <rect ref={jato} className="brim-jato" x={MEIO - 3} y="0" width="6" height="0" rx="3" opacity="0" />}
        <path ref={corpo} d={inicial.d} fill={`url(#${id}a)`} style={liquido && { fill: cor(liquido.fundo) }} opacity={inicial.visivel ? 1 : 0} />
        <ellipse ref={face} className="brim-face" style={liquido && { fill: cor(liquido.claro) }} cx={MEIO} cy={inicial.y} rx={inicial.raio} ry={inicial.raio * .17} opacity={inicial.visivel ? 1 : 0} />
      </g>
      <path className="brim-parede" d={contorno(forma)} />
      <path className="brim-fundo" d={`M${MEIO - forma.perfil[0][1] + 5} ${CHAO - 3} H${MEIO + forma.perfil[0][1] - 5}`} />
      <ellipse className="brim-boca" cx={MEIO} cy={bocaY} rx={topo[1]} ry={topo[1] * .15} />
      <path className="brim-brilho" d={`M${MEIO - forma.perfil[1][1] + 12} ${CHAO - 22} L${MEIO - raioEm(forma.perfil, topo[0] * .72) + 12} ${CHAO - topo[0] * .72}`} />
      {forma.tampa && <rect className="brim-tampa" x={MEIO - topo[1] - 3} y={bocaY - 16} width={(topo[1] + 3) * 2} height="14" rx="5" />}
    </svg>;
  },
);
