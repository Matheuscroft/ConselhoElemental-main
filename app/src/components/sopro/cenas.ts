/**
 * As cenas do Sopro, desenhadas na hora em canvas (ADR-039; rascunho, o desenho final passa por Fábio). Com movimento reduzido, ficam só o
 * ar que abre e fecha a flor e o que muda com a fala: o resto para.
 */
import type { CenaDoSopro, PraticaDoSopro } from '@/lib/sopro/praticas';
import type { ElementId } from '@/types';

export type Pincel = CanvasRenderingContext2D;
export interface Quadro {
  /** Segundos desde que a cena abriu. */ s: number; /** Quanto da prática já passou, de 0 a 1. */ anda: number; /** De 0 a 1. */ ar: number; cor: string; /** A cena guarda aqui o que precisa entre um quadro e outro. */ memoria: { luz?: number; s?: number };
  sobe?: boolean; treme?: boolean; lado?: number; elem?: ElementId; fala?: number; /** O toque da tigela, de 1 a 0. */ batida?: number; corda?: boolean; velho?: boolean;
}
export const QUIETO = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const canais = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const mistura = (a: string, b: string, quanto: number) => { const de = canais(b); return `rgb(${canais(a).map((v, i) => Math.round(v * quanto + de[i] * (1 - quanto))).join(',')})`; };
/** Retângulo de cantos redondos, também onde o navegador não tem o pronto. */
function caixa(c: Pincel, x: number, y: number, w: number, h: number, r: number | number[]) { if (typeof c.roundRect === 'function') c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }
const rgba = (hex: string, a: number) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };
const suave = (valor: number) => { const x = Math.max(0, Math.min(1, valor)); return x * x * (3 - 2 * x); };
/** Um número entre 0 e 1 que é sempre o mesmo para o mesmo par: a cena não pisca entre um quadro e outro. */
const sorte = (i: number, k = 1) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
function brilho(c: Pincel, x: number, y: number, r: number, cor: string, a: number) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(cor, a)); g.addColorStop(1, rgba(cor, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
function estrelas(c: Pincel, w: number, h: number, s: number, n = 60, ate = 1) { for (let i = 0; i < n; i++) { c.fillStyle = `rgba(225,232,250,${.16 + .34 * sorte(i, 3) * (QUIETO ? 1 : .7 + .3 * Math.sin(s * .6 + i))})`; c.beginPath(); c.arc(sorte(i) * w, sorte(i, 2) * h * ate, .5 + sorte(i, 4) * .9, 0, 7); c.fill(); } }

/** A flor do ar: abre ao puxar, fecha ao soltar; os fios entram e saem com ela. */
function flor(c: Pincel, w: number, h: number, { s, ar, cor, sobe, treme, lado = 0, elem }: Quadro) {
  const x = w / 2 + lado * w * .07, y = h / 2, r = Math.min(w, h) * (.13 + .2 * ar), n = 9;
  brilho(c, x, y, r * 2.5, cor, .16 + .16 * ar);
  if (!QUIETO) for (let i = 0; i < 46; i++) {
    const v = (sorte(i) + s * (.1 + .06 * sorte(i, 2))) % 1, d = sobe ? 1 - v : v, a = sorte(i, 5) * 6.283 + (elem === 'ar' || !elem ? s * .1 : 0), alc = Math.min(w, h) * .5, k = r * .5 + (alc - r * .5) * d;
    let px = x + Math.cos(a) * k, py = y + Math.sin(a) * k * .92; const op = Math.sin(v * 3.14) * .6;
    if (elem === 'fogo') { px = x + (sorte(i) - .5) * w * .7 + Math.sin(s * 2 + i) * 6; py = h * .92 - v * h * .85; }
    if (elem === 'agua') { px = x + (sorte(i) - .5) * w * .8; py = h * .06 + v * h * .85; }
    if (elem === 'terra') { px = x + (sorte(i) - .5) * w * .86; py = h * .9 - v * h * .16; }
    c.strokeStyle = c.fillStyle = rgba(cor, op); c.lineWidth = 1.3; c.beginPath();
    if (elem === 'fogo' || elem === 'terra') { c.arc(px, py, elem === 'fogo' ? 1.4 + 1.6 * (1 - v) : 2.2, 0, 7); c.fill(); }
    else if (elem === 'agua') { c.moveTo(px, py); c.lineTo(px, py + 9); c.stroke(); }
    else { const L = 26 + 22 * sorte(i, 7), b = a + .34, k2 = k + L; c.strokeStyle = rgba(cor, op * .62); c.lineCap = 'round'; c.moveTo(px, py); c.quadraticCurveTo(x + Math.cos(a + .1) * (k + L * .55), y + Math.sin(a + .1) * (k + L * .55) * .92, x + Math.cos(b) * k2, y + Math.sin(b) * k2 * .92); c.stroke(); }
  }
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + (QUIETO ? 0 : s * .05), d = r * .52 * (.35 + .65 * ar); c.beginPath();
    for (let k = 0; k <= 60; k++) { const t = k / 60 * 6.283, q = r * .72 + (treme && !QUIETO ? Math.sin(t * 14 + s * 34) * 2.6 : 0), px = x + Math.cos(a) * d + Math.cos(t) * q, py = y + Math.sin(a) * d + Math.sin(t) * q; if (k) c.lineTo(px, py); else c.moveTo(px, py); }
    c.fillStyle = rgba(cor, .055); c.fill(); c.strokeStyle = rgba(cor, .42); c.lineWidth = 1.1; c.stroke();
  }
  c.restore();
}
function ondas(c: Pincel, w: number, h: number, { s, cor, batida = 0 }: Quadro) {
  const x = w / 2, y = h / 2, R = Math.min(w, h) * .52;
  for (let i = 0; i < 7; i++) { const v = QUIETO ? (i + .5) / 7 : (i / 7 + s * .05) % 1; c.strokeStyle = rgba(cor, (1 - v) * .55); c.lineWidth = 2.2 * (1 - v) + .4; c.beginPath(); c.ellipse(x, y, R * v, R * v * .94, 0, 0, 7); c.stroke(); }
  brilho(c, x, y, R * .55, cor, .2 + .3 * batida);
  c.strokeStyle = rgba(cor, .95); c.lineWidth = 2.4; c.lineCap = 'round';
  for (let i = -4; i <= 4; i++) { const a = (10 + 15 * (1 - Math.abs(i) / 5)) * (QUIETO ? 1 : .55 + .45 * Math.abs(Math.sin(s * 1.5 + i * .9))) * (1 + batida * .6); c.beginPath(); c.moveTo(x + i * 9, y - a); c.lineTo(x + i * 9, y + a); c.stroke(); }
}
function lago(c: Pincel, w: number, h: number, { s, cor, ar }: Quadro) {
  estrelas(c, w, h, s, 46, .5); const y = h * .56, x = w / 2;
  brilho(c, x, h * .28, 110 + 14 * ar, '#e9e2c8', .3); c.fillStyle = '#f0e9d2'; c.beginPath(); c.arc(x, h * .28, 27, 0, 7); c.fill();
  const g = c.createLinearGradient(0, y, 0, h); g.addColorStop(0, rgba(cor, .3)); g.addColorStop(1, rgba(cor, 0)); c.fillStyle = g; c.fillRect(0, y, w, h - y);
  c.fillStyle = '#0a1420'; c.beginPath(); c.moveTo(0, y); for (let i = 0; i <= 24; i++) c.lineTo(w * i / 24, y - 12 - 20 * sorte(i, 8) * Math.abs(Math.cos(i / 24 * 3.14)) - 6 * Math.abs(i - 12) / 12); c.lineTo(w, y); c.fill();
  c.lineCap = 'round'; for (let i = 0; i < 15; i++) { const d = i / 15, larg = 12 + 72 * d + (QUIETO ? 0 : Math.sin(s * .9 + i * 1.7) * 10), dx = QUIETO ? 0 : Math.sin(s * .5 + i) * 5; c.strokeStyle = `rgba(240,233,210,${.5 * (1 - d)})`; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - larg / 2 + dx, y + 10 + d * (h - y - 26)); c.lineTo(x + larg / 2 + dx, y + 10 + d * (h - y - 26)); c.stroke(); }
}
let rascunho: HTMLCanvasElement | undefined;
function cama(c: Pincel, x: number, y: number, e: number, cor: string) { c.fillStyle = 'rgba(16,22,46,.92)'; c.strokeStyle = rgba(cor, .3); c.lineWidth = 1.2; c.beginPath(); caixa(c, x - 66 * e, y - 128 * e, 132 * e, 260 * e, 16 * e); c.fill(); c.stroke(); c.fillStyle = rgba(cor, .2); c.beginPath(); caixa(c, x - 42 * e, y - 121 * e, 84 * e, 40 * e, 13 * e); c.fill(); }
/** Pessoa deitada, vista de cima. `luz` vai de 0 (pés) a 1 (cabeça); `todo` acende o corpo inteiro. */
function deitada(c: Pincel, x: number, y: number, e: number, cor: string, luz: number, todo?: boolean) {
  // Desenhada à parte, para a luz correr só por dentro da silhueta.
  const t = rascunho ??= document.createElement('canvas'), m = c.getTransform().a || 1; t.width = c.canvas.width; t.height = c.canvas.height;
  const k = t.getContext('2d'); if (!k || !t.width || !t.height) return;
  k.scale(m, m); k.strokeStyle = k.fillStyle = cor; k.lineCap = k.lineJoin = 'round';
  const traco = (pontos: readonly (readonly [number, number])[], largura: number) => { k.lineWidth = largura * e; k.beginPath(); pontos.forEach(([px, py], i) => i ? k.lineTo(x + px * e, y + py * e) : k.moveTo(x + px * e, y + py * e)); k.stroke(); };
  k.beginPath(); k.ellipse(x, y - 98 * e, 14 * e, 17 * e, 0, 0, 7); k.fill(); traco([[0, -84], [0, -70]], 12); traco([[-17, -64], [17, -64]], 20); traco([[0, -60], [0, 0]], 38);
  for (const lado of [-1, 1]) { traco([[22 * lado, -62], [36 * lado, -18], [43 * lado, 18]], 12); traco([[10 * lado, 2], [16 * lado, 55], [19 * lado, 108]], 17); }
  k.globalCompositeOperation = 'source-in';
  const g = k.createLinearGradient(0, y - 125 * e, 0, y + 125 * e), em = Math.max(.001, Math.min(.999, (243 - luz * 232) / 250));
  if (todo) { g.addColorStop(0, rgba(cor, .85)); g.addColorStop(1, rgba(cor, .85)); }
  else { g.addColorStop(0, rgba(cor, .2)); g.addColorStop(Math.max(0, em - .13), rgba(cor, .2)); g.addColorStop(em, rgba('#ffffff', .95)); g.addColorStop(Math.min(1, em + .13), rgba(cor, .2)); g.addColorStop(1, rgba(cor, .2)); }
  k.fillStyle = g; k.fillRect(0, 0, t.width, t.height); c.drawImage(t, 0, 0, t.width / m, t.height / m);
}
function sentada(c: Pincel, x: number, y: number, e: number, cor: string) {
  c.fillStyle = cor; c.beginPath(); c.ellipse(x, y - 92 * e, 15 * e, 18 * e, 0, 0, 7); c.fill();
  c.beginPath(); c.moveTo(x - 6 * e, y - 78 * e); c.bezierCurveTo(x - 7 * e, y - 66 * e, x - 30 * e, y - 66 * e, x - 33 * e, y - 50 * e); c.bezierCurveTo(x - 40 * e, y - 28 * e, x - 46 * e, y - 14 * e, x - 50 * e, y - 4 * e); c.bezierCurveTo(x - 72 * e, y, x - 74 * e, y + 20 * e, x - 48 * e, y + 21 * e); c.lineTo(x + 48 * e, y + 21 * e); c.bezierCurveTo(x + 74 * e, y + 20 * e, x + 72 * e, y, x + 50 * e, y - 4 * e); c.bezierCurveTo(x + 46 * e, y - 14 * e, x + 40 * e, y - 28 * e, x + 33 * e, y - 50 * e); c.bezierCurveTo(x + 30 * e, y - 66 * e, x + 7 * e, y - 66 * e, x + 6 * e, y - 78 * e); c.closePath(); c.fill();
}
function luz(c: Pincel, w: number, h: number, { s, cor, anda }: Quadro) {
  estrelas(c, w, h, s, 40); const x = w / 2, y = h * .7, e = h / 330, topo = y - 128 * e, fim = y + 20 * e, ate = topo + (fim - topo) * suave(anda / .72), aura = suave((anda - .7) / .2);
  brilho(c, x, y - 45 * e, 175 * e, cor, .1 + .38 * aura); if (aura) { c.strokeStyle = rgba(cor, .7 * aura); c.lineWidth = 1.5; c.beginPath(); c.ellipse(x, y - 42 * e, 96 * e, 112 * e, 0, 0, 7); c.stroke(); }
  const g = c.createLinearGradient(0, 0, 0, topo + 10); g.addColorStop(0, rgba(cor, 0)); g.addColorStop(1, rgba(cor, .32)); c.fillStyle = g; c.beginPath(); c.moveTo(x - 3, 0); c.lineTo(x + 3, 0); c.lineTo(x + 13 * e, topo); c.lineTo(x - 13 * e, topo); c.fill();
  sentada(c, x, y, e, '#263154'); c.save(); c.beginPath(); c.rect(0, 0, w, ate); c.clip(); sentada(c, x, y, e, cor); c.restore();
  brilho(c, x, topo, 34 * e * (1 + (QUIETO ? 0 : .12 * Math.sin(s * 1.4))), '#fff6dd', .95);
}
function raizes(c: Pincel, w: number, h: number, { s, cor, anda }: Quadro) {
  const chao = h * .47, x = w / 2, e = h / 370, cresce = suave(anda / .6), volta = Math.max(0, (anda - .62) / .3);
  estrelas(c, w, h, s, 24, .4); const g = c.createLinearGradient(0, chao, 0, h); g.addColorStop(0, '#3a2a22'); g.addColorStop(1, '#130e12'); c.fillStyle = g; c.fillRect(0, chao, w, h);
  for (let i = 0; i < 30; i++) { c.fillStyle = `rgba(210,180,150,${.08 + .12 * sorte(i, 6)})`; c.beginPath(); c.ellipse(sorte(i) * w, chao + 14 + sorte(i, 2) * (h - chao - 20), 2 + 4 * sorte(i, 3), 1.5 + 2.5 * sorte(i, 4), 0, 0, 7); c.fill(); }
  c.lineCap = 'round'; const alt = h - chao - 14;
  for (let i = 0; i < 11; i++) {
    const lado = (i - 5) / 5, n = 34, ate = Math.floor(n * Math.min(1, cresce * (1.3 - Math.abs(lado) * .3))); let px = x + lado * 34 * e, py = chao - 2;
    for (let k = 0; k < ate; k++) { const v = k / n, nx = px + lado * 5.2 * e * (1 - v * .4) + Math.sin(k * .55 + i * 2) * 2.2, ny = py + alt / n * (1 - .32 * Math.abs(lado)); c.strokeStyle = volta && Math.abs(v - (1 - (volta * 2 + i * .07) % 1)) < .12 ? '#fff0c8' : mistura(cor, '#2a1c18', .92 - v * .55); c.lineWidth = (6.5 * (1 - v) + 1) * e * (.35 + .65 * cresce); c.beginPath(); c.moveTo(px, py); c.lineTo(nx, ny); c.stroke(); px = nx; py = ny; }
  }
  brilho(c, x, chao - 40 * e, 120 * e, cor, .12 + .25 * volta); sentada(c, x, chao - 18 * e, e, '#e6c7a4');
}
/** Um vale ao anoitecer: a paisagem vai aparecendo a cada fala. */
function lugar(c: Pincel, w: number, h: number, { s, cor, anda, velho }: Quadro) {
  const ceu = c.createLinearGradient(0, 0, 0, h); ceu.addColorStop(0, '#1b1f4a'); ceu.addColorStop(.42, velho ? '#8d4c5e' : '#4b4d86'); ceu.addColorStop(.6, velho ? '#e59a64' : '#d99a86'); c.fillStyle = ceu; c.fillRect(0, 0, w, h);
  estrelas(c, w, h, s, 40, .32); const a = (q: number) => suave((anda - q) / .13);
  brilho(c, w * .7, h * .5, 90, '#ffd9a0', .75); c.fillStyle = '#ffe6b8'; c.beginPath(); c.arc(w * .7, h * .5, 17, 0, 7); c.fill();
  const morro = (y: number, amp: number, f: number, tom: string) => { c.fillStyle = tom; c.beginPath(); c.moveTo(0, h); for (let i = 0; i <= 40; i++) c.lineTo(w * i / 40, y + Math.sin(i / 40 * 6.283 * f + y) * amp); c.lineTo(w, h); c.fill(); };
  morro(h * .56, 14, 1.1, '#4c4a78'); morro(h * .64, 11, .8, '#33406a'); morro(h * .74, 8, .6, '#22355a');
  c.globalAlpha = .25 + .75 * a(.12); c.fillStyle = '#e8cfa6'; c.beginPath(); c.moveTo(w * .4, h); c.bezierCurveTo(w * .5, h * .9, w * .3, h * .84, w * .43, h * .765); c.lineTo(w * .46, h * .765); c.bezierCurveTo(w * .38, h * .84, w * .66, h * .9, w * .62, h); c.fill(); c.globalAlpha = 1;
  const v = a(.02); c.globalAlpha = v; c.fillStyle = '#1a2444'; c.fillRect(w * .205, h * .58, 9, h * .19); for (const [dx, dy, r] of [[0, 0, 42], [-30, 14, 28], [30, 12, 30], [4, -26, 30]]) { c.fillStyle = r > 40 ? '#2f6b5c' : '#38796a'; c.beginPath(); c.arc(w * .215 + dx, h * .55 + dy, r, 0, 7); c.fill(); }
  c.globalAlpha = a(.36);
  if (velho) { const fx = w * .52, fy = h * .8; brilho(c, fx, fy - 8, 70, '#ffab5c', .7); c.fillStyle = '#ffcf7a'; c.beginPath(); c.moveTo(fx - 9, fy); c.quadraticCurveTo(fx - 9, fy - 18, fx + (QUIETO ? 0 : Math.sin(s * 5) * 2), fy - 32); c.quadraticCurveTo(fx + 10, fy - 16, fx + 9, fy); c.fill(); sentada(c, fx - 58, fy - 3, .5, '#dfe6f5'); c.globalAlpha = a(.5); sentada(c, fx + 58, fy - 3, .5, cor); }
  else { const x = w * .47, y = h * .765; c.fillStyle = '#e9d3b2'; c.fillRect(x - 24, y - 34, 48, 34); c.fillStyle = '#a4553f'; c.beginPath(); c.moveTo(x - 32, y - 32); c.lineTo(x, y - 60); c.lineTo(x + 32, y - 32); c.fill(); brilho(c, x + 11, y - 18, 34, '#ffd27a', .75); c.fillStyle = '#ffd98a'; c.fillRect(x + 5, y - 25, 12, 12); c.fillStyle = '#5b3a2c'; c.beginPath(); caixa(c, x - 15, y - 24, 13, 24, [7, 7, 0, 0]); c.fill();
    c.globalAlpha = a(.74); const lx = w * .68, ly = h * .84; brilho(c, lx, ly - 30, 46, cor, .8); c.fillStyle = '#5b4a3c'; c.fillRect(lx - 1.5, ly - 30, 3, 34); c.fillStyle = '#ffe9b8'; c.beginPath(); caixa(c, lx - 7, ly - 42, 14, 17, 4); c.fill(); }
  c.globalAlpha = a(.24); for (let i = 0; i < 26; i++) { const fx = sorte(i) * w, fy = h * (.86 + .13 * sorte(i, 2)); c.fillStyle = ['#f3c3d0', '#f6e3a4', '#cfd8ff'][i % 3]; c.beginPath(); c.arc(fx, fy, 1.6 + 1.6 * sorte(i, 5), 0, 7); c.fill(); } c.globalAlpha = 1;
}
function noite(c: Pincel, w: number, h: number, { s, cor, anda, corda }: Quadro) {
  estrelas(c, w, h, s, 90); const e = h / 330, x = w / 2, y = h * .56, on = QUIETO ? .5 : .5 - .5 * Math.cos(s * .9), todo = !corda && anda > .8;
  brilho(c, x, y - 15, 170 * e, cor, .22); cama(c, x, y, e, cor); deitada(c, x, y, e, cor, on, todo);
  if (corda) { const q = suave((anda - .55) / .15); if (q) { c.globalAlpha = q; c.strokeStyle = '#e6cf96'; c.lineWidth = 3; c.setLineDash([7, 5]); c.lineDashOffset = QUIETO ? 0 : s * 10; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, y - 60 * e); c.stroke(); c.setLineDash([]); const sobe = suave((anda - .7) / .2); if (sobe) { c.globalAlpha = .5 * sobe; deitada(c, x, y - 34 * e * sobe, e * .96, '#cfe0ff', .5, true); } c.globalAlpha = 1; } }
  else { const q = suave((anda - .35) / .2); c.globalAlpha = q; c.strokeStyle = rgba(cor, .7); c.lineWidth = 1.4; for (const [dx, dy, r] of [[24, -126, 4], [36, -140, 6]]) { c.beginPath(); c.arc(x + dx * e, y + dy * e, r * e, 0, 7); c.stroke(); } c.fillStyle = 'rgba(20,28,60,.9)'; c.beginPath(); c.ellipse(x + 64 * e, y - 156 * e, 30 * e, 16 * e, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#f0e9d2'; c.beginPath(); c.arc(x + 64 * e, y - 156 * e, 6.5 * e, 0, 7); c.fill(); c.globalAlpha = 1; }
}
/** O corpo na cama: a luz anda com a fala, dos pés à cabeça. */
const ONDE_A_LUZ_ESTA = [0, .06, .27, .5, .55, .74, .93, .5, .5];
function corpo(c: Pincel, w: number, h: number, { s, cor, fala = 0, memoria }: Quadro) {
  estrelas(c, w, h, s, 40); const e = h / 300, passo = ONDE_A_LUZ_ESTA[fala] ?? .5, antes = memoria.luz ?? 0, agora = antes + (passo - antes) * (1 - Math.exp(-Math.max(0, s - (memoria.s ?? s)) * 2.4));
  memoria.luz = agora; memoria.s = s; brilho(c, w / 2, h * .52, 170 * e, cor, .16); cama(c, w / 2, h * .52, e, cor); deitada(c, w / 2, h * .52, e, cor, agora, fala >= 7 || fala === 0);
}
const CENAS: Readonly<Record<Exclude<CenaDoSopro, 'elemento'>, (c: Pincel, w: number, h: number, quadro: Quadro) => void>> = { ondas, lago, luz, raizes, lugar, noite, corpo };

/** A flor do ar para o que tem ritmo; a cena própria para o resto. */
export function pintar(c: Pincel, w: number, h: number, pratica: PraticaDoSopro, quadro: Quadro) {
  if (!pratica.cena || pratica.cena === 'elemento') return flor(c, w, h, quadro);
  CENAS[pratica.cena](c, w, h, { ...quadro, corda: pratica.id === 'projecao', velho: pratica.id === 'velho' });
}
export { flor, noite };
