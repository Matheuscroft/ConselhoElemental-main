/** O mar dos vícios (ADR-041): calmo na página, com uma luz por dia, e com uma onda que passa por baixo do barco no guia. */
import type { DiaNoArco } from '@/lib/enfermaria/vicios';

type Pincel = CanvasRenderingContext2D;
type Tom = readonly [number, number, number];
const TAU = Math.PI * 2, mix = (a: number, b: number, t: number) => a + (b - a) * t, limita = (v: number) => Math.min(1, Math.max(0, v)), suave = (t: number) => t * t * (3 - 2 * t);
const tom = (a: Tom, b: Tom, t: number) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], t))).join(' ')})`;
const ESTRELAS = Array.from({ length: 60 }, (_, i) => ({ x: (i * 73.13 % 100) / 100, y: (i * 37.77 % 100) / 100, r: .5 + (i % 4) * .3 }));

const bola = (c: Pincel, x: number, y: number, r: number) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
function brilho(c: Pincel, x: number, y: number, r: number, cor: string, forca: number, dentro = 0) {
  const g = c.createRadialGradient(x, y, dentro, x, y, r); g.addColorStop(0, `rgb(${cor} / ${forca})`); g.addColorStop(1, `rgb(${cor} / 0)`); c.fillStyle = g; bola(c, x, y, r);
}
function ceu(c: Pincel, w: number, h: number, paradas: ReadonlyArray<[number, string]>) { const g = c.createLinearGradient(0, 0, 0, h); for (const [onde, cor] of paradas) g.addColorStop(onde, cor); c.fillStyle = g; c.fillRect(0, 0, w, h); }
function estrelas(c: Pincel, w: number, h: number, t: number, forca = 1) { ESTRELAS.forEach(({ x, y, r }, i) => { c.fillStyle = `rgb(255 250 235 / ${(.25 + .3 * Math.abs(Math.sin(t * .6 + i))) * forca})`; bola(c, x * w, y * h, r * .75); }); }
function agua(c: Pincel, w: number, h: number, y: (x: number) => number, cima: string, baixo: string) {
  const g = c.createLinearGradient(0, h * .4, 0, h); g.addColorStop(0, cima); g.addColorStop(1, baixo); c.fillStyle = g;
  c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w + 4; x += 4) c.lineTo(x, y(x)); c.lineTo(w + 4, h); c.fill();
}
function barco(c: Pincel, x: number, y: number, giro: number, t: number) {
  c.save(); c.translate(x, y); c.rotate(giro); c.scale(t, t);
  brilho(c, 19, -11, 20, '255 216 143', .55, 1);
  c.fillStyle = '#f7efdc'; c.beginPath(); c.moveTo(-1, -34); c.lineTo(-1, -7); c.lineTo(-20, -7); c.quadraticCurveTo(-7, -18, -1, -34); c.fill();
  c.fillStyle = '#d9c9a4'; c.beginPath(); c.moveTo(2, -29); c.lineTo(2, -7); c.lineTo(15, -7); c.quadraticCurveTo(8, -16, 2, -29); c.fill();
  c.fillStyle = '#8a4f35'; c.beginPath(); c.moveTo(-25, -5); c.lineTo(25, -5); c.quadraticCurveTo(19, 9, 9, 9); c.lineTo(-11, 9); c.quadraticCurveTo(-21, 8, -25, -5); c.fill();
  c.fillStyle = '#b77250'; c.fillRect(-25, -6.5, 50, 3.4); c.fillStyle = '#ffd88f'; bola(c, 19, -11, 2.8);
  c.restore();
}

/** O arco dos dias: aceso é dia sem, apagado é dia com, vazado é dia sem anotar. Quanto mais luzes, mais claro o horizonte. */
export function pintarDias(c: Pincel, w: number, h: number, t: number, dias: readonly DiaNoArco[]) {
  const linha = h * .7, cx = w / 2, rx = w * .43, ry = linha * .8, acesos = dias.filter(d => d.quantos === 0).length / dias.length;
  ceu(c, w, linha, [[0, '#0b1230'], [.65, '#273468'], [1, '#8a6a86']]); estrelas(c, w, linha * .8, t);
  c.save(); c.beginPath(); c.rect(0, 0, w, linha); c.clip(); brilho(c, cx, linha, w * .5, '255 205 130', .2 + .42 * acesos, 4); c.restore();
  dias.forEach(({ quantos }, i) => {
    const a = Math.PI * (1 - (i + .5) / dias.length), x = cx + Math.cos(a) * rx, y = linha + 6 - Math.sin(a) * ry, r = i === dias.length - 1 ? 5 : 3.7;
    if (quantos === 0) { brilho(c, x, y, r * 3, '255 216 143', .6); c.fillStyle = '#ffe2a6'; bola(c, x, y, r); }
    else if (quantos) { c.fillStyle = '#5d6ba3'; bola(c, x, y, 3.4); }
    else { c.strokeStyle = '#a9b4d8'; c.lineWidth = 1.3; c.setLineDash([2, 2]); c.beginPath(); c.arc(x, y, 3.6, 0, TAU); c.stroke(); c.setLineDash([]); }
  });
  const meio = (x: number) => linha + h * .1 + Math.sin(x * .024 - t * .7) * 3.4;
  agua(c, w, h, x => linha + Math.sin(x * .018 + t * .5) * 2, '#4a4f86', '#1c2752');
  for (let i = 0; i < 6; i++) { const l = 34 - i * 3 + Math.sin(t + i) * 5; c.fillStyle = `rgb(255 214 150 / ${(.34 - i * .045) * (.4 + acesos * .6)})`; c.fillRect(cx - l / 2, linha + 5 + i * 6, l, 1.7); }
  barco(c, cx, meio(cx) - 2, Math.sin(t * .7) * .04, .85);
  agua(c, w, h, meio, '#2b3870', '#101a3e'); agua(c, w, h, x => linha + h * .19 + Math.sin(x * .017 + t * .8 + 2) * 4, '#1b2758', '#080f27');
}

/** `anda` vai de 0 a 1: a onda cresce, passa por baixo do barco e o céu clareia. `folego` abre e fecha a Lua. */
export function pintarOnda(c: Pincel, w: number, h: number, t: number, anda: number, folego: number) {
  const mar = h * (h > 400 ? .49 : .7), luz = suave(limita((anda - .45) / .55)), forca = Math.sin(Math.PI * limita(anda)) ** 1.4;
  ceu(c, w, h, [[0, tom([8, 13, 34], [46, 78, 138], luz)], [mar / h * .6, tom([27, 35, 72], [150, 138, 176], luz)], [mar / h, tom([52, 58, 100], [255, 196, 138], luz)]]); estrelas(c, w, mar * .7, t, 1 - luz);
  const raio = mix(20, 34, folego), cx = w / 2, ly = h * .17; brilho(c, cx, ly, raio * 3.4, '255 236 196', .35 + .25 * folego, raio * .4); c.fillStyle = '#fbeed0'; bola(c, cx, ly, raio);
  const alto = h * .22 * forca, meio = mix(1.7, -.7, anda) * w, largo = w * .66, corcova = (x: number, d = 0) => { const k = (x - meio - d) / (x < meio + d ? largo * .6 : largo); return Math.exp(-k * k * 1.7); };
  const onda = (x: number) => mar + 6 - alto * corcova(x) + Math.sin(x * .021 - t * .9) * 4;
  agua(c, w, h, x => mar - h * .05 - alto * .42 * corcova(x, w * .24) + Math.sin(x * .016 + t * .5) * 3, tom([44, 58, 112], [128, 126, 172], luz), tom([20, 30, 70], [60, 78, 132], luz));
  agua(c, w, h, onda, tom([34, 62, 124], [74, 126, 168], luz), tom([9, 16, 42], [24, 48, 96], luz));
  c.lineCap = 'round'; c.lineWidth = 1.6;
  for (let k = 0; k < 4; k++) { // as linhas da água, subindo a encosta
    c.strokeStyle = `rgb(190 220 245 / ${(.26 - k * .05) * (.35 + forca)})`; c.beginPath(); let abre = true;
    for (let x = 0; x <= w; x += 5) { const q = corcova(x); if (q < .16 + k * .1) { abre = true; continue; } const y = onda(x) + 13 + k * 15 + (1 - q) * 12; if (abre) c.moveTo(x, y); else c.lineTo(x, y); abre = false; }
    c.stroke();
  }
  if (forca > .25) { // a espuma da crista
    const de = meio - largo * .42, ate = meio + largo * .5; c.fillStyle = `rgb(238 247 255 / ${.85 * limita((forca - .25) * 2)})`; c.beginPath();
    for (let x = de; x <= ate; x += 3) c.lineTo(x, onda(x) - 1);
    for (let x = ate; x >= de; x -= 3) c.lineTo(x, onda(x) + Math.sin((x - de) / (ate - de) * Math.PI) * (7 + 4 * Math.sin(x * .16 + t) + 2.5 * Math.sin(x * .37 - t)));
    c.fill();
  }
  barco(c, cx, onda(cx) - 4, Math.atan2(onda(cx + 14) - onda(cx - 14), 28) * .7 + Math.sin(t * .8) * .03, 1.35);
  agua(c, w, h, x => mar + h * .13 - alto * .22 * corcova(x, -w * .1) + Math.sin(x * .018 + t * 1.1) * 5, tom([18, 32, 78], [44, 84, 134], luz), tom([5, 9, 26], [12, 26, 60], luz));
}
