import type { EstadoDoTopico } from '@/lib/idiomas/idiomas';
import { CORPO_ATE, CORPO_DE, QUADRO_ATE, QUADRO_DE, gradeDeJanelas, raioEm } from '@/lib/idiomas/torre';

const COR: Record<EstadoDoTopico, string> = { 'nao-vi': '#0c1427', estudando: '#b79df2', domino: '#eeb455', revisar: '#8a642c' };
const n = (valor: number) => valor.toFixed(2);
const arco = (x: number, y: number, l: number) => { const a = l * 1.75; return `M${n(x - l / 2)} ${n(y + a / 2)}V${n(y - a * .12)}Q${n(x - l / 2)} ${n(y - a * .36)} ${n(x)} ${n(y - a / 2)}Q${n(x + l / 2)} ${n(y - a * .36)} ${n(x + l / 2)} ${n(y - a * .12)}V${n(y + a / 2)}Z`; };
const chapeu = (x: number, y: number, r: number, h: number) => `M${n(x - r)} ${n(y)}Q${n(x - r * .34)} ${n(y - h * .22)} ${n(x)} ${n(y - h)}Q${n(x + r * .34)} ${n(y - h * .22)} ${n(x + r)} ${n(y)}Z`;

/** A torre em desenho simples, nas mesmas medidas da 3D: para o aparelho sem WebGL e para os cantos pequenos. */
export function TorreSimples({ andares, desvio = 0 }: { andares: readonly (readonly EstadoDoTopico[])[]; desvio?: number }) {
  const alto = (CORPO_ATE - CORPO_DE) / andares.length, y = (valor: number) => QUADRO_ATE - valor, topo = raioEm(CORPO_ATE);
  const parede = (y1: number, r1: number, y2: number, r2: number, x = 0) => `M${n(x - r1)} ${n(y(y1))}L${n(x - r2)} ${n(y(y2))}H${n(x + r2)}L${n(x + r1)} ${n(y(y1))}Z`;
  return <svg className="idi-torre-simples" viewBox={`${-3.3 - desvio} 0 6.6 ${QUADRO_ATE - QUADRO_DE}`} aria-hidden="true" focusable="false">
    <path d={`M-3.3 ${y(QUADRO_DE)}Q-2.9 ${y(.5)} -1.6 ${y(.55)}H1.6Q2.9 ${y(.5)} 3.3 ${y(QUADRO_DE)}Z`} fill="#111a2e" />
    {[[-2.28, 2.5, 2.85, .48], [2.16, 4.3, 1.95, .38]].map(([x, de, altura, r]) => <g key={x}><path d={parede(de, r * .7, de + altura, r, x)} fill="#2a3759" /><path d={chapeu(x, y(de + altura), r * 1.25, 1.3)} fill="#3a4684" /></g>)}
    {andares.map((estados, i) => {
      const de = CORPO_DE + i * alto, util = alto - .4, meio = de + alto / 2 - .05, { colunas, linhas } = gradeDeJanelas(estados.length, raioEm(meio) * 1.8, util);
      const passoX = raioEm(meio) * 1.72 / colunas, passoY = util / linhas, largura = Math.min(passoX * .6, passoY * .46, .22);
      return <g key={i}>
        <path d={parede(de, raioEm(de), de + alto, raioEm(de + alto))} fill="#344367" />
        {estados.map((estado, j) => { const linha = Math.floor(j / colunas), naLinha = Math.min(colunas, estados.length - linha * colunas);
          return <path key={j} d={arco((j % colunas - (naLinha - 1) / 2) * passoX, y(meio + util / 2 - passoY * (linha + .5)), largura)} fill={COR[estado]} />; })}
        <rect x={n(-raioEm(de + alto) - .13)} y={n(y(de + alto) - .03)} width={n(raioEm(de + alto) * 2 + .26)} height=".09" fill="#b08a45" />
      </g>;
    })}
    <path d={parede(CORPO_ATE, topo, CORPO_ATE + .45, topo + .32)} fill="#2d3a5c" /><path d={parede(CORPO_ATE + .45, topo * .76, CORPO_ATE + 1.16, topo * .76)} fill="#344367" />
    {[-.8, -.4, 0, .4, .8].map(x => <path key={x} d={arco(x, y(CORPO_ATE + .82), .22)} fill={COR.domino} />)}
    <path d={chapeu(0, y(CORPO_ATE + 1.14), topo, 2.6)} fill="#414d92" /><circle cx="0" cy={y(CORPO_ATE + 3.78)} r=".09" fill="#d9ae5c" />
  </svg>;
}
