import type { CSSProperties } from 'react';
import { FASES_LUA, GLIFOS_LUA } from '@/components/elemental/glifos-ceu';
import type { TomDaEstacao } from '@/lib/temporal/ceu-dos-ciclos';

/**
 * As quatro cenas das Estações, desenhadas em código (viewBox 0 0 390 600).
 * Sete camadas em ordem de profundidade: 0 céu, 1 astro, 2 silhueta distante,
 * 3 silhueta média, 4 silhueta próxima, 5 partículas, 6 grão e vinheta (CSS,
 * em EstacaoPalco). As camadas 0 a 3 formam o fundo, a 4 a frente: o título
 * gigante passa entre as duas. Gradientes e símbolos vivem uma vez só em
 * <DefsEstacoes>, e as miniaturas reaproveitam o mesmo desenho.
 *
 * Luz única: o astro fica no alto à esquerda e a silhueta próxima ganha 1 px
 * de borda acesa na tinta do elemento, no lado do astro (a mesma forma,
 * deslocada de -1,-1 por baixo da escura). As formas são geradas por uma
 * semente fixa: a mesma estação sempre sai igual.
 */

export const LARGURA = 390;
export const ALTURA = 600;
/** Recorte quadrado da miniatura: o centro da cena, do astro ao pé da silhueta próxima. */
export const VIEWBOX_MINI = '0 80 390 420';

/**
 * Arte opcional de cada estação. Enquanto não houver imagem, valem as camadas
 * SVG procedurais acima (arte provisória). Para trocar por um render (webp ou
 * avif, sangrando a cena inteira), preencha o campo da estação: a cena mostra
 * a imagem em tela cheia e as miniaturas recortam a MESMA imagem.
 */
export interface ImagemEstacao {
  readonly src: string;
  /** Posição do recorte da miniatura quadrada, como em object-position. */
  readonly foco?: string;
}
export const IMAGENS_ESTACOES: Partial<Record<TomDaEstacao, ImagemEstacao>> = {
  spring: { src: '/estacoes/primavera.webp', foco: '45% 60%' },
  summer: { src: '/estacoes/verao.webp', foco: '45% 35%' },
  autumn: { src: '/estacoes/outono.webp', foco: '25% 35%' },
  winter: { src: '/estacoes/inverno.webp', foco: '55% 45%' },
};

const ESCURO = '#080b12';


function semente(valor: number) {
  let s = valor >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const n = (v: number) => String(Math.round(v * 10) / 10);

type Estilo = 'agudo' | 'suave' | 'plano';
type Ponto = readonly [number, number];

/** Cordilheira: vértices irregulares entre x0 e x1, fechada embaixo. */
function cume(seed: number, base: number, amp: number, passos: number, estilo: Estilo, fundo = ALTURA) {
  const r = semente(seed);
  const x0 = -10;
  const x1 = 400;
  const pts: Ponto[] = [];
  for (let i = 0; i <= passos; i += 1) {
    const x = x0 + ((x1 - x0) * i) / passos + (i > 0 && i < passos ? (r() - 0.5) * 14 : 0);
    const alto = estilo === 'agudo' ? (i % 2 === 0 ? 0.55 + 0.45 * r() : 0.1 + 0.3 * r()) : 0.15 + 0.85 * r();
    pts.push([x, base - amp * alto]);
  }
  let d = `M${x0} ${fundo}L${n(pts[0][0])} ${n(pts[0][1])}`;
  if (estilo === 'agudo') {
    for (let i = 1; i < pts.length; i += 1) d += `L${n(pts[i][0])} ${n(pts[i][1])}`;
  } else if (estilo === 'suave') {
    for (let i = 1; i < pts.length; i += 1) {
      const [px, py] = pts[i];
      const [qx, qy] = pts[i - 1];
      d += `Q${n(qx)} ${n(qy)} ${n((px + qx) / 2)} ${n((py + qy) / 2)}`;
    }
    d += `L${n(pts[pts.length - 1][0])} ${n(pts[pts.length - 1][1])}`;
  } else {
    for (let i = 0; i < pts.length - 1; i += 1) {
      d += `L${n(pts[i + 1][0] - 7)} ${n(pts[i][1])}L${n(pts[i + 1][0])} ${n(pts[i + 1][1])}`;
    }
  }
  return { d: `${d}L${x1} ${fundo}Z`, pts };
}

/** Fuso estreito (cipreste). */
const fuso = (x: number, base: number, h: number, w: number) =>
  `M${n(x - w / 2)} ${base}Q${n(x - w * 0.62)} ${n(base - h * 0.6)} ${n(x)} ${n(base - h)}Q${n(x + w * 0.62)} ${n(base - h * 0.6)} ${n(x + w / 2)} ${base}Z`;

/** Pinheiro de quatro andares. */
function pinheiro(x: number, base: number, h: number, w: number) {
  const topo = base - h;
  const lados: Ponto[] = [];
  for (let k = 0; k < 4; k += 1) {
    const meia = (w / 2) * (0.38 + 0.2 * k);
    const y = topo + h * (0.3 + 0.19 * k);
    lados.push([meia, y], [meia * 0.5, y - 3]);
  }
  const ultimo = lados[lados.length - 2];
  const esq = lados.map(([dx, y]) => `L${n(x - dx)} ${n(y)}`).join('');
  const dir = [...lados].reverse().map(([dx, y]) => `L${n(x + dx)} ${n(y)}`).join('');
  return `M${n(x)} ${n(topo)}${esq}L${n(x - 2)} ${n(ultimo[1])}L${n(x - 2)} ${base}L${n(x + 2)} ${base}L${n(x + 2)} ${n(ultimo[1])}${dir}Z`;
}

const rotulo = (tom: TomDaEstacao) => `esc-${tom}`;

interface Paleta {
  readonly ceu: readonly [string, string, string];
  readonly astro: readonly [string, string];
  readonly halo: string;
  readonly haloAlfa: number;
  readonly longe1: string;
  readonly longe2: string;
  readonly media: string;
  readonly tinta: string;
}

const PALETA: Record<TomDaEstacao, Paleta> = {
  spring: { ceu: ['#0b1220', '#392d49', '#8a7aa3'], astro: ['#fbf6ff', '#e0d1f6'], halo: '#efe3ff', haloAlfa: 0.25, longe1: '#6a5d84', longe2: '#52476a', media: '#3c3454', tinta: 'var(--element-ar)' },
  summer: { ceu: ['#0b1220', '#4b302b', '#c98a62'], astro: ['#ffe8cf', '#f5ad83'], halo: '#f5ad83', haloAlfa: 0.3, longe1: '#855444', longe2: '#653f37', media: '#3d2520', tinta: 'var(--element-fogo)' },
  autumn: { ceu: ['#0b1220', '#263e36', '#82935a'], astro: ['#f8ecb4', '#d9c97d'], halo: '#e8d98e', haloAlfa: 0.25, longe1: '#566b4b', longe2: '#3f523d', media: '#2b3f2f', tinta: 'var(--element-terra)' },
  winter: { ceu: ['#070d1a', '#203d4e', '#6fa3b8'], astro: ['#f4fbff', '#cfe6f0'], halo: '#cfeaf6', haloAlfa: 0.22, longe1: '#385e73', longe2: '#284759', media: '#17303d', tinta: 'var(--element-agua)' },
};

/** O símbolo de cada partícula e quantas (14 a 18). */
export const PARTICULAS: Record<TomDaEstacao, { readonly simbolo: string; readonly total: number }> = {
  spring: { simbolo: 'petala', total: 16 },
  summer: { simbolo: 'brasa', total: 18 },
  autumn: { simbolo: 'folha', total: 15 },
  winter: { simbolo: 'neve', total: 18 },
};

const TONS: readonly TomDaEstacao[] = ['spring', 'summer', 'autumn', 'winter'];

/* ---------------------------------------------------------------- formas */

const SERRAS = {
  spring: { a: cume(11, 345, 78, 7, 'suave'), b: cume(12, 392, 52, 6, 'suave') },
  summer: { a: cume(21, 350, 74, 6, 'plano'), b: cume(22, 396, 50, 6, 'plano') },
  autumn: { a: cume(31, 300, 92, 10, 'agudo'), b: cume(32, 380, 62, 11, 'agudo') },
  winter: { a: cume(41, 372, 150, 9, 'agudo'), b: cume(42, 392, 72, 10, 'agudo') },
};

const COLINAS = cume(14, 438, 40, 5, 'suave');
const PLATO_FOGO = cume(24, 452, 18, 6, 'suave');

/** Copas das árvores floridas da média (primavera). */
const ARVORES: readonly (readonly [number, number, number])[] = [[118, 424, 17], [212, 430, 20], [306, 420, 16]];

const CIPRESTES = (() => {
  const r = semente(25);
  let d = '';
  for (let i = 0; i < 11; i += 1) d += fuso(14 + i * 36 + r() * 12, 462, 44 + r() * 38, 15 + r() * 6);
  return d;
})();

const BOSQUE = (() => {
  const r = semente(35);
  const copas: string[] = [];
  for (let i = 0; i < 8; i += 1) {
    const cx = 14 + i * 52 + r() * 14;
    const cy = 420 + r() * 26;
    const rx = 36 + r() * 18;
    copas.push(`M${n(cx - rx)} ${n(cy + 30)}Q${n(cx - rx)} ${n(cy - 30)} ${n(cx)} ${n(cy - 30)}Q${n(cx + rx)} ${n(cy - 30)} ${n(cx + rx)} ${n(cy + 30)}Z`);
  }
  return copas.join('');
})();

/** Neve nos cumes mais altos do inverno. */
const CAPAS_NEVE = (() => {
  const topos = SERRAS.winter.a.pts.filter((p) => p[1] < 300);
  return topos.map(([x, y]) => `M${n(x - 13)} ${n(y + 17)}L${n(x)} ${n(y)}L${n(x + 13)} ${n(y + 15)}L${n(x + 6)} ${n(y + 11)}L${n(x + 1)} ${n(y + 19)}L${n(x - 6)} ${n(y + 11)}Z`).join('');
})();

const PINHEIROS = [pinheiro(338, 568, 300, 96), pinheiro(282, 590, 212, 78), pinheiro(376, 600, 168, 64), pinheiro(236, 600, 118, 50)].join('');
const MARGEM_GELO = cume(45, 592, 26, 6, 'suave').d;

const PRIMAVERA_RAMOS = 'M-12 246C34 252 70 276 112 300S196 352 238 396';
const PRIMAVERA_RAMINHOS = 'M58 266C70 242 92 226 118 222M112 300C126 276 160 262 190 262M156 330C168 360 164 392 150 420M204 366C226 350 258 346 280 352M238 396C244 414 240 432 232 444';
const PRIMAVERA_GALHOS_FINOS = 'M118 222C130 214 142 214 150 206M190 262C204 252 218 254 228 246M280 352C292 346 304 348 312 340M150 420C142 430 132 432 124 428';
const FLORES: readonly (readonly [number, number, number])[] = [
  [48, 262, 1.1], [118, 222, 1.4], [150, 206, 1], [78, 286, 1.2], [190, 262, 1.5], [228, 246, 1.1], [112, 306, 1.3],
  [280, 352, 1.4], [312, 340, 1], [156, 332, 1.2], [150, 420, 1.3], [124, 428, 1], [232, 444, 1.5], [204, 368, 1.2],
];

const ROCHA = 'M214 600L236 534L252 520L262 468L284 442L292 396L314 372L324 330L344 312L358 350L376 338L390 360L390 600Z';
const ROCHA_BAIXA = 'M-6 600L-6 548L24 532L58 540L92 522L132 546L158 600Z';
const FENDA = 'M334 340L326 386L342 420L330 462L346 506L336 560';
const FENDA_FINA = 'M342 420L360 430M330 462L314 470M346 506L364 516';

const TRONCO = 'M-22 600L-14 548L-6 496L-18 440L-8 380L-10 322L-20 252L6 214L18 252L22 320L30 384L26 446L40 500L56 548L82 600Z';
const GALHOS_CARVALHO = 'M18 300C60 290 104 268 132 232M132 232C144 218 156 214 170 204M132 232C138 214 134 200 140 184M26 404C70 396 106 376 138 372M138 372C154 366 166 354 176 346M8 226C22 200 54 186 78 178';
const CHAO_FOLHAS = 'M-6 600L-6 566Q38 552 86 570Q150 556 208 574Q290 560 396 576L396 600Z';

/* ------------------------------------------------------------------ defs */

/**
 * Tudo o que as cenas compartilham: gradientes, símbolos e recorte do lago.
 * Renderize uma vez por palco; as cenas (e as miniaturas) só referenciam.
 */
export function DefsEstacoes() {
  return (
    <svg className="esc-defs" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        {TONS.map((tom) => {
          const p = PALETA[tom];
          const id = rotulo(tom);
          return (
            <g key={tom}>
              <linearGradient id={`${id}-ceu`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={p.ceu[0]} />
                <stop offset=".5" stopColor={p.ceu[1]} />
                <stop offset="1" stopColor={p.ceu[2]} />
              </linearGradient>
              <radialGradient id={`${id}-astro`} cx=".38" cy=".34" r=".7">
                <stop offset="0" stopColor={p.astro[0]} />
                <stop offset="1" stopColor={p.astro[1]} />
              </radialGradient>
              <radialGradient id={`${id}-halo`}>
                <stop offset="0" stopColor={p.halo} stopOpacity={p.haloAlfa} />
                <stop offset="1" stopColor={p.halo} stopOpacity="0" />
              </radialGradient>
              <linearGradient id={`${id}-neb`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={p.ceu[2]} stopOpacity="0" />
                <stop offset=".55" stopColor={p.ceu[2]} stopOpacity=".6" />
                <stop offset="1" stopColor={p.ceu[2]} stopOpacity="0" />
              </linearGradient>
            </g>
          );
        })}
        <linearGradient id="esc-lago" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2c5266" />
          <stop offset="1" stopColor="#0c1a26" />
        </linearGradient>
        <clipPath id="esc-lago-recorte"><rect x="0" y="404" width="390" height="196" /></clipPath>
        <g id="esc-petala"><ellipse rx="6" ry="3" /></g>
        <circle id="esc-brasa" r="1.9" />
        <path id="esc-folha" d="M-4 0L0 -2.2L4 0L0 2.2Z" transform="scale(1.1)" />
        <circle id="esc-neve" r="2" />
        <g id="esc-flor-c">
          <use href="#esc-flor" transform="translate(-.8 -.8)" style={{ fill: 'var(--est-tinta)' }} />
          <use href="#esc-flor" fill="#5b4a7e" />
          <circle r="1.7" fill="#e8c76a" />
        </g>
        <g id="esc-flor">
          <ellipse cx="0" cy="-4.4" rx="3" ry="4.2" />
          <ellipse cx="0" cy="-4.4" rx="3" ry="4.2" transform="rotate(72)" />
          <ellipse cx="0" cy="-4.4" rx="3" ry="4.2" transform="rotate(144)" />
          <ellipse cx="0" cy="-4.4" rx="3" ry="4.2" transform="rotate(216)" />
          <ellipse cx="0" cy="-4.4" rx="3" ry="4.2" transform="rotate(288)" />
        </g>
        <path id="esc-prox-spring-ramo" d={PRIMAVERA_RAMOS} />
        <path id="esc-prox-spring-fino" d={PRIMAVERA_RAMINHOS} />
        <path id="esc-prox-spring-pelo" d={PRIMAVERA_GALHOS_FINOS} />
        <path id="esc-prox-summer" d={ROCHA} />
        <path id="esc-prox-summer-b" d={ROCHA_BAIXA} />
        <path id="esc-prox-autumn" d={TRONCO} />
        <path id="esc-prox-autumn-g" d={GALHOS_CARVALHO} />
        <path id="esc-prox-autumn-c" d={CHAO_FOLHAS} />
        <path id="esc-prox-winter" d={PINHEIROS} />
        <path id="esc-prox-winter-b" d={MARGEM_GELO} />
        <path id="esc-longe-winter" d={SERRAS.winter.a.d} />
      </defs>
    </svg>
  );
}

/* ----------------------------------------------------------------- fundo */

/** Camada com a paralaxe de entrada e de rolagem (--p, --py). */
const Camada = ({ p, py = 0, children }: { p: number; py?: number; children: React.ReactNode }) => (
  <g className="esc-l" style={{ '--p': p, '--py': py } as CSSProperties}>{children}</g>
);

/** Camadas 0 a 3: céu, astro, silhueta distante e silhueta média. */
export function FundoEstacao({ tom, faseLua, sul }: { tom: TomDaEstacao; faseLua: string; sul: boolean }) {
  const p = PALETA[tom];
  const id = rotulo(tom);
  const serra = SERRAS[tom];
  const astro = {
    spring: { cx: 76, cy: 112, r: 34 },
    summer: { cx: 80, cy: 122, r: 44 },
    autumn: { cx: 92, cy: 252, r: 52 },
    winter: { cx: 76, cy: 108, r: 30 },
  }[tom];
  const lua = GLIFOS_LUA[(FASES_LUA as readonly string[]).includes(faseLua) ? (faseLua as keyof typeof GLIFOS_LUA) : 'cheia'];
  const k = astro.r / 8;

  return (
    <>
      <Camada p={0}>
        <rect width="390" height="600" fill={`url(#${id}-ceu)`} />
      </Camada>
      <Camada p={0.1}>
        <circle cx={astro.cx} cy={astro.cy} r={astro.r * 2.4} fill={`url(#${id}-halo)`} />
        {tom === 'winter' ? (
          <g transform={`translate(${astro.cx - 12 * k} ${astro.cy - 12 * k}) scale(${k})`}>
            <g transform={sul ? 'rotate(180 12 12)' : undefined}>
              <path d={lua.traco} fill="#1b3446" stroke="none" />
              {lua.luz ? <path d={lua.luz} fill="#eef8fc" stroke="none" opacity=".95" /> : null}
              <path d={lua.traco} fill="none" stroke="#cfe6f0" strokeWidth=".16" />
            </g>
          </g>
        ) : (
          <circle cx={astro.cx} cy={astro.cy} r={astro.r} fill={`url(#${id}-astro)`} />
        )}
      </Camada>
      <Camada p={0.25} py={0.5}>
        <path d={serra.a.d} fill={p.longe1} />
        {tom === 'winter' ? <path d={CAPAS_NEVE} fill="#ffffff" opacity=".5" /> : null}
        <rect y="318" width="390" height="92" fill={`url(#${id}-neb)`} />
        <path d={serra.b.d} fill={p.longe2} />
      </Camada>
      <Camada p={0.5} py={0.75}>
        {tom === 'spring' ? (
          <>
            <path d={COLINAS.d} fill={p.media} />
            {ARVORES.map(([x, y, r]) => (
              <g key={x}>
                <rect x={x - 1.6} y={y - 6} width="3.2" height="22" fill="#2a2340" />
                <circle cx={x} cy={y - 12} r={r} fill="#5a4a7a" />
                <circle cx={x - r * 0.7} cy={y - 7} r={r * 0.7} fill="#68578a" />
                <circle cx={x + r * 0.75} cy={y - 8} r={r * 0.65} fill="#4d3e6c" />
                <circle cx={x - r * 0.3} cy={y - 18} r={r * 0.6} fill="#74629a" />
              </g>
            ))}
          </>
        ) : null}
        {tom === 'summer' ? (
          <>
            <path d={PLATO_FOGO.d} fill={p.media} />
            <path d={CIPRESTES} fill="#2c1a17" />
          </>
        ) : null}
        {tom === 'autumn' ? (
          <>
            <path d={BOSQUE} fill={p.media} />
            <path d={cume(36, 460, 20, 8, 'suave').d} fill="#1f3226" />
          </>
        ) : null}
        {tom === 'winter' ? (
          <>
            <rect y="404" width="390" height="196" fill="url(#esc-lago)" />
            <g clipPath="url(#esc-lago-recorte)" opacity=".3">
              <use href="#esc-longe-winter" transform="matrix(1 0 0 -1 0 808)" fill="#8fb8cc" />
            </g>
            <path d="M0 422H390M24 452H280M120 488H370M40 530H200" stroke="#cfeaf6" strokeOpacity=".1" strokeWidth="1" fill="none" />
            <path d={cume(46, 414, 14, 14, 'agudo', 414).d} fill="#142a36" />
          </>
        ) : null}
      </Camada>
    </>
  );
}

/* ----------------------------------------------------------------- frente */

const Borda = ({ href, tinta, fill, stroke, largura, extra }: { href: string; tinta: string; fill?: boolean; stroke?: boolean; largura?: number; extra?: CSSProperties }) => (
  <>
    <use href={href} transform="translate(-1 -1)" fill={fill ? tinta : 'none'} stroke={stroke ? tinta : 'none'} strokeWidth={largura} style={extra} />
    <use href={href} fill={fill ? ESCURO : 'none'} stroke={stroke ? ESCURO : 'none'} strokeWidth={largura} style={extra} />
  </>
);

/** Camada 4: a silhueta próxima, quase preta, com a borda acesa do lado do astro. */
export function FrenteEstacao({ tom }: { tom: TomDaEstacao }) {
  const tinta = PALETA[tom].tinta;
  return (
    <Camada p={1} py={1}>
      {tom === 'spring' ? (
        <g strokeLinecap="round" strokeLinejoin="round" fill="none" transform="translate(0 -56)">
          <Borda href="#esc-prox-spring-ramo" tinta={tinta} stroke largura={9} />
          <Borda href="#esc-prox-spring-fino" tinta={tinta} stroke largura={4.5} />
          <Borda href="#esc-prox-spring-pelo" tinta={tinta} stroke largura={2.2} />
          {FLORES.map(([x, y, e]) => <use key={`${x}-${y}`} href="#esc-flor-c" transform={`translate(${x} ${y}) scale(${e})`} />)}
        </g>
      ) : null}
      {tom === 'summer' ? (
        <>
          <Borda href="#esc-prox-summer-b" tinta={tinta} fill />
          <Borda href="#esc-prox-summer" tinta={tinta} fill />
          <path d={FENDA} fill="none" stroke={tinta} strokeWidth="2" strokeLinejoin="round" />
          <path d={FENDA_FINA} fill="none" stroke={tinta} strokeWidth="1" strokeLinecap="round" opacity=".8" />
        </>
      ) : null}
      {tom === 'autumn' ? (
        <>
          <g strokeLinecap="round" strokeLinejoin="round">
            <Borda href="#esc-prox-autumn-g" tinta={tinta} stroke largura={5} />
          </g>
          <Borda href="#esc-prox-autumn" tinta={tinta} fill />
          <Borda href="#esc-prox-autumn-c" tinta={tinta} fill />
          <path d="M60 584l5-3 5 3-5 3ZM140 580l5-3 5 3-5 3ZM232 584l5-3 5 3-5 3ZM318 580l5-3 5 3-5 3Z" fill="#c89f4a" opacity=".85" />
          <path d="M96 590l5-3 5 3-5 3ZM190 588l5-3 5 3-5 3ZM276 590l5-3 5 3-5 3Z" fill="#7aa46f" opacity=".8" />
        </>
      ) : null}
      {tom === 'winter' ? (
        <>
          <Borda href="#esc-prox-winter-b" tinta={tinta} fill />
          <Borda href="#esc-prox-winter" tinta={tinta} fill />
        </>
      ) : null}
    </Camada>
  );
}

/* ------------------------------------------------------------- partículas */

interface Gota { x: number; y: number; dx: number; dy: number; rot: number; k: number; atraso: number; escala: number; cor?: string }

function gotas(tom: TomDaEstacao): Gota[] {
  const { total } = PARTICULAS[tom];
  const r = semente(100 + TONS.indexOf(tom));
  return Array.from({ length: total }, (_, i) => {
    const x = r() * LARGURA;
    const y = 30 + r() * 440;
    if (tom === 'spring') return { x, y, dx: 150 + r() * 70, dy: 70 + r() * 60, rot: 280 + r() * 260, k: 22 + Math.round(r() * 12), atraso: r(), escala: 0.8 + r() * 0.6 };
    if (tom === 'summer') return { x, y: 250 + r() * 300, dx: (r() - 0.5) * 50, dy: -(120 + r() * 120), rot: 0, k: 20 + Math.round(r() * 12), atraso: r(), escala: 0.6 + r() * 0.8, cor: i % 3 === 0 ? '#ffd9b8' : undefined };
    if (tom === 'autumn') return { x, y: 20 + r() * 260, dx: (r() - 0.3) * 70, dy: 200 + r() * 120, rot: 40, k: 26 + Math.round(r() * 14), atraso: r(), escala: 0.8 + r() * 0.6, cor: i % 2 === 0 ? '#d9b25c' : '#a3ce9b' };
    return { x, y: 10 + r() * 300, dx: (r() - 0.5) * 50, dy: 220 + r() * 140, rot: 0, k: 30 + Math.round(r() * 16), atraso: r(), escala: 0.6 + r() * 0.8, cor: '#f2fbff' };
  });
}

const GOTAS = Object.fromEntries(TONS.map((tom) => [tom, gotas(tom)])) as Record<TomDaEstacao, Gota[]>;

/** Camada 5: de 14 a 18 <use> de um único símbolo, na tinta do elemento regente. */
export function ParticulasEstacao({ tom }: { tom: TomDaEstacao }) {
  const { simbolo } = PARTICULAS[tom];
  const tinta = PALETA[tom].tinta;
  return (
    <g className="esc-particulas" data-tipo={simbolo}>
      {GOTAS[tom].map((g, i) => (
        <g key={i} transform={`translate(${Math.round(g.x)} ${Math.round(g.y)})`}>
          <use
            className="esc-gota"
            href={`#esc-${simbolo}`}
            fill={g.cor ?? tinta}
            style={{ '--dx': `${Math.round(g.dx)}px`, '--dy': `${Math.round(g.dy)}px`, '--rot': `${Math.round(g.rot)}deg`, '--k': g.k, '--a': Math.round(g.atraso * 10) / 10, '--e': Math.round(g.escala * 10) / 10 } as CSSProperties}
          />
        </g>
      ))}
    </g>
  );
}
