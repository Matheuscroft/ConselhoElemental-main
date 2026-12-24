/**
 * As 24 ervas do levantamento, no jeito de prancha de herbário: folha, flor, fruto ou resina, o que faz reconhecer cada uma.
 * Tudo é desenhado por conta num canvas de 1000 por 1000. Ângulo em graus: 0 aponta para cima e cresce no sentido do relógio.
 */
export function criarPincel(g) {
  let semente = 1;
  const sorte = (a = 0, b = 1) => { semente = (semente * 16807) % 2147483647; return a + (b - a) * semente / 2147483647; };
  const semear = n => { semente = n; for (let i = 0; i < 4; i++) sorte(); };
  const hex = cor => Array.isArray(cor) ? cor : [1, 3, 5].map(i => parseInt(cor.slice(i, i + 2), 16));
  const mistura = (a, b, t) => hex(a).map((v, i) => v + (hex(b)[i] - v) * Math.max(0, Math.min(1, t)));
  const css = (cor, a = 1) => { const [r, v, b] = hex(cor); return `rgba(${r | 0},${v | 0},${b | 0},${a})`; };
  const rumo = ang => { const a = (ang - 90) * Math.PI / 180; return [Math.cos(a), Math.sin(a)]; };
  /** Largura ao longo do comprimento, de 0 (base) a 1 (ponta). */
  const FORMAS = {
    lanca: t => Math.sin(Math.PI * t ** .8) ** .9, oval: t => Math.sin(Math.PI * t ** .62) ** .72, larga: t => Math.sin(Math.PI * t ** .5) ** .62,
    colher: t => t < .3 ? .16 + t * .5 : Math.sin(Math.PI * (.2 + (t - .3) * 1.143 * .985)) ** .6, agulha: t => Math.min(1, t * 9) * (1 - t ** 6) ** .5,
    espada: t => (.62 + .38 * Math.sin(Math.PI * Math.min(1, t * 1.1))) * (1 - t ** 5) ** .6, petala: t => Math.sin(Math.PI * t ** 1.35) ** .6, trombeta: t => .1 + .9 * t ** 3.2, bulbo: t => t < .42 ? Math.sin(Math.PI / 2 * (.16 + t * 2)) ** .8 : .12 + .88 * (.5 + .5 * Math.cos(Math.PI * Math.min(1, (t - .42) / .5))),
  };
  /** Folha ou pétala. `curva` dobra o eixo; `serra` recorta a borda; `ondas` a encrespa; `faixa` pinta por cima. */
  function folha(x, y, ang, comp, larg, { forma = 'lanca', claro = '#8fbf6a', escuro = '#2f5a30', curva = 0, serra = 0, dentes = 9, ondas = 0, nervuras = 7, veia = .3, fundo = 1, faixa, vinco = .55, sombra = .4 } = {}) {
    const N = Math.max(14, Math.min(faixa ? 150 : 64, comp / (faixa ? 3.5 : 6) | 0)), W = FORMAS[forma], eixo = [[x, y, ang]], passo = comp / N;
    for (let i = 1; i <= N; i++) { const [a, b, c] = eixo[i - 1], [dx, dy] = rumo(c); eixo.push([a + dx * passo, b + dy * passo, c + curva / N]); }
    const ponto = (i, u) => { const t = i / N, [a, b, c] = eixo[i], [nx, ny] = rumo(c + 90); let w = larg / 2 * W(Math.min(.9995, Math.max(.0005, t))); if (serra) w *= 1 - serra * ((t * dentes) % 1); if (ondas) w *= 1 + ondas * Math.sin(t * 26 + u * 2); return [a + nx * w * u, b + ny * w * u]; };
    const borda = () => { g.beginPath(); for (let i = 0; i <= N; i++) g.lineTo(...ponto(i, -1)); for (let i = N; i >= 0; i--) g.lineTo(...ponto(i, 1)); g.closePath(); };
    g.save(); if (sombra) { g.shadowColor = `rgba(4,8,14,${sombra})`; g.shadowBlur = 16; g.shadowOffsetX = 5; g.shadowOffsetY = 9; } borda(); g.fillStyle = css(mistura(escuro, claro, .3)); g.fill(); g.restore();
    const M = faixa ? Math.min(70, larg / 4 | 0) : larg > 44 ? 14 : larg > 16 ? 8 : 4;
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
      const u0 = j / M * 2 - 1, u1 = (j + 1) / M * 2 - 1, u = (u0 + u1) / 2, t = (i + .5) / N, au = Math.abs(u);
      // A luz vem de cima e da esquerda: a metade virada para ela clareia, e o vinco do meio escurece.
      const [nx, ny] = rumo(eixo[i][2] + 90), lado = -(nx * .62 + ny * .78) * Math.sign(u || 1); let luz = .5 + .24 * lado * (.4 + au) - vinco * .3 * Math.exp(-((au / .12) ** 2)) + .1 * (1 - t);
      if (nervuras) { const v = ((t - au * .2) * nervuras % 1 + 1) % 1; luz += veia * (.35 * Math.exp(-(((v - .5) / .12) ** 2)) - .22 * Math.exp(-(((v - .72) / .16) ** 2))) * (1 - au * .5); }
      luz -= .16 * au ** 6; let cor = mistura(escuro, claro, luz * fundo); if (faixa) cor = faixa(t, u, cor, luz) ?? cor;
      const q = [ponto(i, u0), ponto(i, u1), ponto(i + 1, u1), ponto(i + 1, u0)]; g.beginPath(); q.forEach(p => g.lineTo(...p)); g.closePath(); g.fillStyle = g.strokeStyle = css(cor); g.lineWidth = 1.1; g.fill(); g.stroke();
    }
    if (nervuras) { g.beginPath(); for (let i = 0; i <= N * .94; i++) g.lineTo(...ponto(i, 0)); g.strokeStyle = css(mistura(claro, '#ffffff', .25), .55); g.lineWidth = Math.max(1, larg * .022); g.stroke(); }
    borda(); g.strokeStyle = css(mistura(escuro, '#000000', .35), .55); g.lineWidth = 1.4; g.stroke(); return eixo[N];
  }
  /** Um caule por pontos, com luz de um lado. Devolve quem diz o lugar e o rumo em cada altura. */
  function haste(pontos, w0, w1, cor = '#6f8f4e') {
    const P = i => pontos[Math.max(0, Math.min(pontos.length - 1, i))], em = t => { const s = Math.min(.9999, Math.max(0, t)) * (pontos.length - 1), i = s | 0, f = s - i, c = k => .5 * (2 * P(i)[k] + (P(i + 1)[k] - P(i - 1)[k]) * f + (2 * P(i - 1)[k] - 5 * P(i)[k] + 4 * P(i + 1)[k] - P(i + 2)[k]) * f * f + (3 * P(i)[k] - P(i - 1)[k] - 3 * P(i + 1)[k] + P(i + 2)[k]) * f ** 3); return [c(0), c(1)]; };
    const lugar = t => { const [a, b] = em(t), [c, d] = em(Math.min(1, t + .01)), [e, f] = em(Math.max(0, t - .01)); return { x: a, y: b, ang: Math.atan2(d - f, c - e) * 180 / Math.PI + 90 }; };
    g.save(); g.lineCap = 'round'; for (const [tom, largo, dx] of [[-.45, 1, 0], [0, .74, -.09], [.35, .3, -.2]]) for (let i = 0; i < 90; i++) { const t = i / 90, w = w0 + (w1 - w0) * t; g.beginPath(); g.moveTo(...em(t).map(v => v + dx * w)); g.lineTo(...em(t + 1 / 90).map(v => v + dx * w)); g.lineWidth = Math.max(1, w * largo); g.strokeStyle = css(mistura(cor, tom < 0 ? '#0b140c' : '#ffffff', Math.abs(tom))); g.stroke(); } g.restore(); return lugar;
  }
  /** Fruto, botão ou pingo. */
  function bola(x, y, r, cor, { brilho = .85, achata = 1, gira = 0, sombra = .45 } = {}) {
    g.save(); g.translate(x, y); g.rotate(gira * Math.PI / 180); g.scale(1, achata); if (sombra) { g.shadowColor = `rgba(4,8,14,${sombra})`; g.shadowBlur = r * .5; g.shadowOffsetY = r * .25; }
    const d = g.createRadialGradient(-r * .35, -r * .42, r * .05, 0, 0, r * 1.02); d.addColorStop(0, css(mistura(cor, '#ffffff', .5))); d.addColorStop(.4, css(cor)); d.addColorStop(.85, css(mistura(cor, '#05060c', .55))); d.addColorStop(1, css(mistura(cor, '#05060c', .35)));
    g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = d; g.fill(); g.shadowColor = 'transparent';
    if (brilho) { g.beginPath(); g.ellipse(-r * .36, -r * .42, r * .2, r * .13, -.7, 0, 7); g.fillStyle = `rgba(255,255,255,${brilho})`; g.fill(); } g.restore();
  }
  function flor(x, y, r, n, { claro, escuro, forma = 'petala', larg = .8, giro = 0, achata = 1, miolo, raioDoMiolo = .2, nervuras = 0, curva = 0 }) {
    g.save(); g.translate(x, y); g.scale(1, achata); for (let i = 0; i < n; i++) folha(0, 0, giro + i * 360 / n, r, r * larg, { forma, claro, escuro, nervuras, vinco: .25, curva, sombra: .25 }); g.restore(); if (miolo) bola(x, y, r * raioDoMiolo, miolo, { brilho: .3, sombra: .2 });
  }
  /** Folhinhas em pares ao longo de um eixo, com uma na ponta. */
  function pena(x, y, ang, comp, pares, tam, larg, op = {}, { abre = 52, curva = 0, cor = '#7a9455', ponta = 1.1, desde = .25, afina = .35 } = {}) {
    const pts = [[x, y]]; let a = ang; for (let i = 0; i < 6; i++) { const [dx, dy] = rumo(a), [px, py] = pts[i]; pts.push([px + dx * comp / 6, py + dy * comp / 6]); a += curva / 6; }
    const lugar = haste(pts, Math.max(2, comp * .02), 1.5, cor);
    for (let i = 0; i < pares; i++) { const t = desde + (1 - desde) * i / pares, p = lugar(t), k = 1 - afina * t; for (const s of [-1, 1]) folha(p.x, p.y, p.ang + s * (abre + sorte(-5, 5)), tam * k, larg * k, { curva: -s * 14, sombra: .25, ...op }); }
    const p = lugar(1); if (ponta) folha(p.x, p.y, p.ang, tam * ponta, larg * ponta, { sombra: .25, ...op });
  }
  return { g, sorte, semear, mistura, css, rumo, folha, haste, bola, flor, pena };
}

const VERDE = { claro: '#a3cd78', escuro: '#2c5a34' }, CINZA = { claro: '#d3dfcd', escuro: '#5f7a69' };
/** Pingos de resina, empilhados: irregulares, com a luz atravessando do outro lado. */
const resina = ({ g, css, mistura, sorte }, lugares, cores) => lugares.forEach(([x, y, r], i) => {
  const cor = cores[i % cores.length], n = 8, giro = sorte(0, 6), pts = Array.from({ length: n }, (_, k) => { const a = giro + k * 2 * Math.PI / n, q = r * sorte(.8, 1.14); return [x + Math.cos(a) * q * 1.08, y + Math.sin(a) * q * .9]; }), meio = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  g.save(); g.beginPath(); g.moveTo(...meio(pts[n - 1], pts[0])); pts.forEach((ponto, k) => g.quadraticCurveTo(...ponto, ...meio(ponto, pts[(k + 1) % n]))); g.closePath();
  g.shadowColor = 'rgba(4,8,14,.55)'; g.shadowBlur = 20; g.shadowOffsetY = 12; g.fillStyle = css(cor); g.fill(); g.shadowColor = 'transparent'; g.clip();
  const fundo = g.createLinearGradient(x - r * .7, y - r, x + r * .6, y + r); fundo.addColorStop(0, css(mistura(cor, '#ffffff', .22))); fundo.addColorStop(.45, css(mistura(cor, '#1a0a04', .34))); fundo.addColorStop(1, css(mistura(cor, '#ffd48a', .5))); g.fillStyle = fundo; g.fillRect(x - r * 1.4, y - r * 1.4, r * 2.8, r * 2.8);
  const luz = g.createRadialGradient(x + r * .35, y + r * .45, 0, x + r * .35, y + r * .45, r * .75); luz.addColorStop(0, css(mistura(cor, '#ffe2a8', .65), .75)); luz.addColorStop(1, css(cor, 0)); g.fillStyle = luz; g.fillRect(x - r * 1.4, y - r * 1.4, r * 2.8, r * 2.8);
  for (let k = 0; k < 12; k++) { g.beginPath(); g.arc(x + sorte(-r, r), y + sorte(-r, r), sorte(1.5, 5), 0, 7); g.fillStyle = css(mistura(cor, '#ffffff', .5), .35); g.fill(); }
  g.beginPath(); g.ellipse(x - r * .38, y - r * .42, r * .34, r * .13, -.6, 0, 7); g.fillStyle = 'rgba(255,255,255,.72)'; g.fill(); g.beginPath(); g.ellipse(x - r * .02, y - r * .6, r * .1, r * .05, -.3, 0, 7); g.fill(); g.restore();
});

export const ERVAS = {
  alecrim(d) {
    for (const [pts, n] of [[[[470, 960], [420, 720], [330, 480], [300, 260]], 20], [[[520, 960], [600, 740], [690, 560], [720, 380]], 17], [[[495, 970], [500, 640], [520, 340], [500, 60]], 28]]) {
      const l = d.haste(pts, 15, 5, '#8a7350');
      for (let i = 0; i < n; i++) { const t = .16 + .84 * i / n, p = l(t); for (const s of [-1, 1]) d.folha(p.x, p.y, p.ang + s * (54 - 22 * t + d.sorte(-7, 7)), 112 - 42 * t, 15, { forma: 'agulha', claro: '#b4cfa4', escuro: '#27513c', nervuras: 0, vinco: .8, curva: -s * 14, sombra: .3 }); if (i > n * .35 && i % 4 === 1) for (const s of [-1, 1]) { const x = p.x + s * 25, y = p.y - 7; d.folha(x, y, s * 60 - 20, 30, 25, { forma: 'petala', claro: '#c8ccff', escuro: '#5c62c4', nervuras: 0 }); d.folha(x, y, s * 60 + 30, 32, 24, { forma: 'petala', claro: '#d8dcff', escuro: '#6b70d2', nervuras: 0 }); } }
      const p = l(1); for (const a of [-24, -8, 10, 26]) d.folha(p.x, p.y, p.ang + a, 74, 13, { forma: 'agulha', claro: '#c2dcae', escuro: '#33644a', nervuras: 0, sombra: .2 });
    }
  },
  alho(d) {
    const casca = (n, forca) => (t, u, cor) => { const v = Math.abs((((u * .5 + .5) * n) % 1) - .5) * 2, luz = Math.sqrt(Math.max(0, 1 - u * u * .92)), c = d.mistura('#7d6472', '#fffaf2', luz * (.62 + .34 * v ** .5) - (u > 0 ? u * .22 : 0)); return d.mistura(c, '#9a5f90', forca * (Math.abs(Math.sin(u * 31)) > .93 ? .55 : .1) * (1 - Math.abs(t - .4))); };
    for (let i = 0; i < 30; i++) { const x = d.sorte(-70, 70); d.haste([[480 + x * .7, 850], [480 + x, 890], [480 + x * 1.4 + d.sorte(-14, 14), 935 + d.sorte(-16, 20)]], 4, 1.5, '#cdbb98'); }
    d.haste([[480, 470], [484, 330], [462, 200], [500, 60]], 62, 36, '#d9cfb0'); d.folha(480, 872, 0, 520, 500, { forma: 'bulbo', claro: '#fffaf2', escuro: '#8d7384', nervuras: 0, vinco: 0, faixa: casca(5, 1) });
    d.folha(800, 930, -20, 270, 150, { forma: 'bulbo', claro: '#fffaf2', escuro: '#8d7384', nervuras: 0, vinco: 0, curva: 20, faixa: casca(1, 1.6) });
  },
  'aroeira-vermelha'(d) {
    const l = d.haste([[480, 30], [520, 220], [500, 420], [540, 600]], 20, 9, '#7d6048');
    d.pena(490, 120, -118, 350, 4, 170, 66, { ...VERDE, forma: 'oval' }, { curva: -30 }); d.pena(515, 200, 112, 350, 4, 170, 66, { ...VERDE, forma: 'oval' }, { curva: 30 }); d.pena(505, 330, -135, 300, 3, 160, 62, { ...VERDE, forma: 'oval' }, { curva: -20 });
    for (const [x, y, a] of [[540, 600, 170], [520, 520, 205], [530, 560, 140]]) { const [dx, dy] = d.rumo(a); d.haste([[x, y], [x + dx * 140, y + dy * 140], [x + dx * 290, y + dy * 300]], 7, 3, '#8c6a4c'); for (let i = 0; i < 24; i++) { const t = .22 + .78 * i / 24, r = 62 * (1.1 - t * .55), b = d.sorte(0, 360), [ex, ey] = d.rumo(b), px = x + dx * 290 * t + ex * r * d.sorte(.5, 1.2), py = y + dy * 300 * t + ey * r * d.sorte(.4, 1); d.bola(px, py, d.sorte(19, 25), ['#d92f4b', '#ef5268', '#c01f3d', '#e86a72'][i % 4]); } }
    void l;
  },
  arruda(d) {
    const verde = { forma: 'colher', claro: '#a9cdb4', escuro: '#2f6460', nervuras: 0, vinco: .35 };
    const ramo = (x, y, a, c) => { const pts = [[x, y]], [dx, dy] = d.rumo(a); pts.push([x + dx * c * .5, y + dy * c * .5], [x + dx * c, y + dy * c]); const l = d.haste(pts, 8, 4, '#7fa28a'); for (const t of [.38, .66, .9]) { const p = l(t); for (const s of [-1, 1]) { const b = p.ang + s * 55, [ex, ey] = d.rumo(b), q = c * .28 * (1.25 - t * .5); d.haste([[p.x, p.y], [p.x + ex * q * .5, p.y + ey * q * .5], [p.x + ex * q, p.y + ey * q]], 4, 3, '#86aa90'); for (const k of [-46, 0, 46]) d.folha(p.x + ex * q * (k ? .72 : 1), p.y + ey * q * (k ? .72 : 1), b + k, c * .2, c * .105, verde); } } const p = l(1); for (const k of [-42, 0, 42]) d.folha(p.x, p.y, p.ang + k, c * .23, c * .12, verde); };
    d.haste([[500, 975], [510, 740], [490, 480], [505, 240]], 19, 9, '#7a9a78'); ramo(505, 800, -58, 370); ramo(505, 740, 56, 380); ramo(498, 600, -46, 340); ramo(495, 540, 46, 340); ramo(495, 420, -30, 250); ramo(498, 390, 34, 250);
    for (const [x, y, r] of [[505, 210, 52], [420, 170, 42], [590, 165, 44], [500, 95, 40]]) { d.haste([[500, 300], [(500 + x) / 2, (300 + y) / 2 + 10], [x, y]], 7, 5, '#8dac74'); d.flor(x, y, r, 4, { claro: '#fff08a', escuro: '#c79a14', larg: .82, giro: 20 + x, miolo: '#8fae3c', raioDoMiolo: .3 }); }
  },
  artemisia(d) {
    const l = d.haste([[490, 975], [510, 700], [480, 400], [500, 60]], 19, 5, '#8a5f62');
    for (let i = 0; i < 7; i++) { const p = l(.12 + i * .085), s = i % 2 ? 1 : -1, c = 330 - i * 26; d.pena(p.x, p.y, s * 66, c, 4, c * .42, c * .11, { claro: '#a9c79c', escuro: '#335a42', forma: 'lanca', nervuras: 0, serra: .25, dentes: 3 }, { abre: 40, curva: -s * 26, desde: .2, cor: '#8ba57c' }); }
    for (let i = 0; i < 15; i++) { const p = l(.62 + i * .025), s = i % 2 ? 1 : -1, c = 170 - i * 8, [dx, dy] = d.rumo(s * 34); d.haste([[p.x, p.y], [p.x + dx * c * .5, p.y + dy * c * .5], [p.x + dx * c, p.y + dy * c]], 4, 2, '#9b7f74'); for (let j = 0; j < 9; j++) { const t = .2 + j * .1; d.bola(p.x + dx * c * t + d.sorte(-8, 8), p.y + dy * c * t + d.sorte(-6, 6), 10, j % 3 ? '#c9bd94' : '#a8776a', { achata: 1.25, brilho: .25, sombra: .25 }); } }
  },
  beladona(d) {
    d.haste([[480, 975], [500, 700], [470, 430], [520, 170]], 22, 9, '#6d5a63');
    d.folha(490, 760, -72, 400, 205, { ...VERDE, forma: 'oval', curva: 22 }); d.folha(495, 700, 68, 410, 210, { ...VERDE, forma: 'oval', curva: -22 }); d.folha(478, 460, -58, 340, 175, { ...VERDE, forma: 'oval', curva: 16 }); d.folha(500, 240, 6, 230, 118, { claro: '#b5d986', escuro: '#3a6b3a', forma: 'oval' });
    d.haste([[482, 480], [580, 420], [660, 470]], 9, 7, '#7f9560'); for (let i = 0; i < 5; i++) d.folha(665, 520, i * 72 + 10, 112, 62, { ...VERDE, forma: 'oval', nervuras: 3 }); d.bola(665, 520, 64, '#1d1530', { brilho: .95 });
    d.haste([[500, 330], [420, 260], [340, 300]], 8, 7, '#7f9560'); d.folha(338, 285, 186, 190, 132, { forma: 'trombeta', claro: '#b98ac0', escuro: '#4d2a55', nervuras: 5, vinco: 0, veia: .35 }); for (const a of [-36, 0, 36]) d.folha(338, 290, 186 + a, 66, 40, { ...VERDE, forma: 'oval', nervuras: 0 }); for (let i = 0; i < 5; i++) d.folha(265 + i * 30, 462 + (i % 2) * 6, 180 + (2 - i) * 14, 42, 40, { forma: 'oval', claro: '#c79bcd', escuro: '#5d3566', nervuras: 0, sombra: 0 });
  },
  'comigo-ninguem-pode'(d) {
    d.haste([[500, 985], [505, 850], [495, 720]], 52, 40, '#6f9a58'); let n = 0;
    const pinta = (t, u, cor) => { const a = Math.abs(u), v = .95 - a * 1.5 - t * .25 + .55 * Math.sin((t - a * .22) * 58 + n + 2.4 * Math.sin(u * 11 + n * 3)) * Math.sin(u * 17 + 3 * Math.sin(t * 19 + n)); return d.mistura(cor, '#f3f0c4', Math.max(0, Math.min(.8, (v - .1) * 2.4))); };
    for (const [y, a, c, w, k] of [[830, -74, 430, 200, 34], [810, 74, 430, 200, -34], [760, -44, 520, 226, 20], [750, 44, 520, 226, -20], [720, -14, 600, 232, 8], [735, 17, 560, 220, -10]]) { n += 1.7; d.haste([[500, y + 60], [500 + a * .55, y - 10], [500 + a * 1.05, y - 60]], 22, 13, '#8cb070'); d.folha(500 + a * 1.05, y - 60, a, c, w, { forma: 'oval', claro: '#6fb35c', escuro: '#1b4a2c', curva: k, nervuras: 9, faixa: pinta }); }
  },
  'erva-de-sao-joao'(d) {
    const l = d.haste([[500, 975], [485, 700], [515, 430], [500, 250]], 15, 7, '#8f6b48'), mini = { forma: 'oval', ...VERDE, nervuras: 4 };
    for (let i = 0; i < 9; i++) { const p = l(.06 + i * .1); for (const s of [-1, 1]) d.folha(p.x, p.y, s * 62, 150 - i * 6, 52, { ...mini, curva: -s * 16 }); }
    const flores = [[500, 170, 108], [310, 270, 94], [690, 262, 96], [385, 95, 78], [628, 85, 78]]; for (const [x, y] of flores) d.haste([[505, 400], [(505 + x) / 2, (400 + y) / 2 + 24], [x, y]], 8, 5, '#8fa35c');
    for (const [x, y, r] of flores.reverse()) { d.flor(x, y, r, 5, { claro: '#ffe95e', escuro: '#d08a08', larg: .62, giro: x, curva: 18 }); for (let i = 0; i < 34; i++) { const [dx, dy] = d.rumo(i * 137.5), q = r * d.sorte(.3, .62); d.haste([[x, y], [x + dx * q * .5, y + dy * q * .5], [x + dx * q, y + dy * q]], 2, 1.5, '#f6d23a'); d.bola(x + dx * q, y + dy * q, 4.4, '#b8650c', { brilho: 0, sombra: 0 }); } d.bola(x, y, r * .13, '#9bb23e', { brilho: .3 }); }
    d.bola(430, 350, 17, '#d3a625', { achata: 1.4 }); d.bola(585, 345, 17, '#d3a625', { achata: 1.4 });
  },
  'espada-de-sao-jorge'(d) {
    let n = 0; const pinta = (t, u, cor, luz) => { if (Math.abs(u) > .74) return d.mistura('#b08f28', '#fbeb9a', luz); const v = Math.sin(t * 74 + 5 * Math.sin(u * 4 + n + t * 9)) + .5 * Math.sin(t * 31 + n); return d.mistura(cor, v > .25 ? '#c2d3b0' : '#173c2b', v > .25 ? .5 : .4); };
    for (const [x, a, c, w, k] of [[420, -17, 720, 92, 10], [600, 18, 700, 92, -12], [390, -30, 520, 84, 16], [625, 31, 500, 82, -16], [470, -6, 880, 104, 5], [555, 7, 820, 102, -5], [510, 1, 600, 98, 3]]) { n += 2.1; d.folha(x, 965, a, c, w, { forma: 'espada', claro: '#8fb890', escuro: '#1f4a36', curva: k, nervuras: 0, vinco: .5, faixa: pinta }); }
  },
  'estramonio-trombeteira'(d) {
    const folha = { claro: '#a4c884', escuro: '#2c5538', forma: 'larga', serra: .38, dentes: 5 }; d.haste([[500, 980], [490, 760], [520, 540], [480, 380]], 26, 13, '#7c6a72');
    d.folha(495, 780, -76, 400, 260, { ...folha, curva: 22 }); d.folha(505, 720, 74, 410, 262, { ...folha, curva: -20 }); d.folha(505, 560, 44, 300, 190, { ...folha, curva: -12 });
    d.folha(480, 470, -20, 170, 74, { ...VERDE, forma: 'oval', nervuras: 5 }); d.folha(466, 420, -22, 330, 268, { forma: 'trombeta', claro: '#ffffff', escuro: '#8c83b4', nervuras: 0, vinco: .5, faixa: (t, u, cor) => Math.abs((Math.abs(u) * 2.5 + .5) % 1 - .5) < .08 ? d.mistura(cor, '#9a8ec4', .5 * t) : cor });
    d.g.save(); d.g.translate(343, 115); d.g.rotate(-.38); d.g.scale(1, .42); for (let i = 0; i < 5; i++) d.folha(0, 0, i * 72 + 18, 172, 190, { forma: 'larga', claro: '#ffffff', escuro: '#a79fce', nervuras: 0, vinco: .7, sombra: .15 }); d.bola(0, 0, 56, '#6f5f96', { brilho: 0, sombra: 0 }); d.g.restore();
    d.haste([[515, 560], [600, 480], [690, 460]], 11, 9, '#869c62'); const [x, y] = [735, 420]; for (let i = 0; i < 46; i++) { const b = i * 137.5, q = 82 * Math.sqrt((i + 4) / 46), [dx, dy] = d.rumo(b); d.folha(x + dx * q * .8, y + dy * q * .8, b, 44, 14, { claro: '#cfe0a0', escuro: '#4b6b34', nervuras: 0, sombra: .15 }); if (i === 30) d.bola(x, y, 78, '#7f9f56', { brilho: .25 }); } for (let i = 0; i < 20; i++) { const b = i * 137.5, q = 62 * Math.sqrt(i / 20), [dx, dy] = d.rumo(b); d.folha(x + dx * q, y + dy * q, b, 28, 13, { claro: '#e2efb4', escuro: '#5b7c3c', nervuras: 0, sombra: .3 }); }
  },
  guine(d) {
    const l = d.haste([[470, 980], [500, 700], [470, 420], [520, 160]], 16, 6, '#7d8a50');
    for (let i = 0; i < 8; i++) { const p = l(.1 + i * .105), s = i % 2 ? 1 : -1; d.folha(p.x, p.y, s * (64 - i * 3), 370 - i * 20, 140 - i * 7, { claro: '#8fc46a', escuro: '#1f5230', forma: 'lanca', curva: -s * 14, nervuras: 9 }); } { const p = l(1); d.folha(p.x, p.y, 8, 190, 72, { ...VERDE, forma: 'lanca' }); }
    for (const [x, y, a] of [[500, 330, 58], [490, 250, -40]]) { const [dx, dy] = d.rumo(a), c = 400, m = d.haste([[x, y], [x + dx * c * .5, y + dy * c * .5 - 24], [x + dx * c, y + dy * c]], 5, 2, '#93a868'); for (let i = 0; i < 22; i++) { const p = m(.2 + i * .036), s = i % 2 ? 1 : -1; d.folha(p.x, p.y, p.ang + s * 38, 27, 10, { claro: '#ffffff', escuro: '#9ab08a', nervuras: 0, sombra: .2 }); } }
  },
  lavanda(d) {
    for (const [x, tx, ty, r] of [[455, 210, 210, 1], [545, 800, 220, 1], [480, 360, 110, 1.08], [520, 655, 120, 1.08], [500, 510, 40, 1.18]]) {
      const l = d.haste([[x, 975], [x + (tx - x) * .28, 700], [tx + (x - tx) * .2, ty + 260], [tx, ty]], 8, 5, '#8fa77e');
      for (let i = 0; i < 9; i++) { const p = l(.62 + i * .043 + (i === 0 ? -.08 : 0)), q = 34 * r * (1 - i * .065); for (const [k, e] of [[-1, 62], [1, 62], [-.5, 28], [.5, 28], [0, 0]]) d.folha(p.x + k * 5, p.y, p.ang + Math.sign(k) * e, q * 1.5, q * .92, { forma: 'petala', claro: k ? '#b9a2f0' : '#d6c6ff', escuro: '#4b3796', nervuras: 0, vinco: .3, sombra: .3 }); }
    }
    for (const [a, c] of [[-46, 330], [46, 330], [-28, 420], [30, 410], [-12, 360], [13, 350]]) d.folha(500 + a * .8, 975, a, c, 24, { forma: 'agulha', claro: '#c3d6bd', escuro: '#567a66', nervuras: 0, curva: -a * .3 });
  },
  losna(d) {
    const l = d.haste([[500, 975], [485, 700], [515, 400], [495, 80]], 17, 5, '#a5b39a');
    for (let i = 0; i < 8; i++) { const p = l(.08 + i * .09), s = i % 2 ? 1 : -1, c = 320 - i * 22; for (const k of [-34, 0, 34]) d.pena(p.x, p.y, s * 62 + k, c * (k ? .74 : 1), 3, c * .24, c * .085, { ...CINZA, claro: '#dfe9da', forma: 'colher', nervuras: 0, vinco: .3 }, { abre: 36, curva: -s * 12, desde: .4, cor: '#a9b9a4' }); }
    for (let i = 0; i < 14; i++) { const p = l(.6 + i * .029), s = i % 2 ? 1 : -1, c = 175 - i * 9, [dx, dy] = d.rumo(s * 46); d.haste([[p.x, p.y], [p.x + dx * c * .5, p.y + dy * c * .5 + 8], [p.x + dx * c, p.y + dy * c]], 4, 2, '#a5b39a'); for (let j = 0; j < 4; j++) { const t = .34 + j * .22; d.bola(p.x + dx * c * t, p.y + dy * c * t + 13, 15, j % 2 ? '#eccb3e' : '#dcb52a', { brilho: .35, achata: .85 }); } }
  },
  louro(d) {
    const l = d.haste([[430, 975], [500, 700], [470, 420], [530, 130]], 18, 7, '#6d5a40'), f = { claro: '#86b563', escuro: '#1c4a2c', forma: 'lanca', nervuras: 9, ondas: .035 };
    for (let i = 0; i < 9; i++) { const p = l(.08 + i * .1), s = i % 2 ? 1 : -1; d.folha(p.x, p.y, p.ang + s * (52 - i), 380 - i * 16, 122 - i * 4, { ...f, curva: -s * 12 }); if (i > 1 && i < 7) for (let j = 0; j < 2; j++) { const [dx, dy] = d.rumo(p.ang - s * (60 + j * 34)); d.haste([[p.x, p.y], [p.x + dx * 24, p.y + dy * 24], [p.x + dx * 48, p.y + dy * 48]], 5, 4, '#7d6a48'); d.bola(p.x + dx * 66, p.y + dy * 66, 25, '#241c33', { achata: 1.18 }); } }
    const p = l(1); d.folha(p.x, p.y, p.ang, 210, 78, f);
  },
  // A raiz de duas pernas é a fama dela.
  mandragora(d) {
    const cor = '#a98258', raiz = [[[500, 360], [505, 480], [495, 600]], [[500, 590], [430, 720], [440, 850], [385, 975]], [[500, 590], [575, 720], [560, 850], [625, 970]], [[480, 430], [390, 480], [345, 580], [290, 640]], [[520, 440], [610, 500], [650, 590], [715, 630]]];
    raiz.forEach((pts, i) => d.haste(pts, [120, 82, 82, 46, 46][i], [112, 10, 10, 7, 7][i], cor)); d.g.save(); d.g.globalAlpha = .5; for (let i = 0; i < 30; i++) { const y = 380 + i * 17, w = y < 610 ? 44 : 0; if (w) d.haste([[500 - w + d.sorte(0, 30), y], [500 + d.sorte(-10, 10), y + 5], [500 + d.sorte(0, w), y]], 2, 1.5, '#5d4128'); else { const s = i % 2 ? 1 : -1; d.haste([[500 + s * 42, y - 8], [500 + s * 64, y - 4], [500 + s * 82, y - 9]], 2, 1.5, '#5d4128'); } } d.g.restore();
    for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1; d.haste([[500 + s * 70, 720 + i * 16], [500 + s * (100 + i * 5), 745 + i * 16], [500 + s * (130 + i * 6), 740 + i * 18]], 4, 1.5, '#8f6b45'); }
    for (const [a, c, w] of [[-86, 340, 120], [86, 340, 120], [-62, 390, 138], [62, 390, 138], [-36, 390, 140], [38, 390, 140], [-12, 370, 132], [14, 370, 132]]) d.folha(500, 365, a, c, w, { claro: '#9cc873', escuro: '#28542f', forma: 'oval', curva: a * .34, nervuras: 8, ondas: .05 });
    for (const [x, y] of [[440, 330], [560, 325], [500, 290]]) d.flor(x, y, 56, 5, { claro: '#cbb2ee', escuro: '#584295', larg: .7, giro: x, miolo: '#e9d98e' }); d.bola(610, 385, 34, '#e6a52c');
  },
  manjericao(d) {
    const l = d.haste([[500, 975], [495, 700], [510, 430], [500, 210]], 20, 9, '#84a05a'), f = { claro: '#9ddb68', escuro: '#23692f', forma: 'larga', nervuras: 6, veia: .55, vinco: .7 };
    for (let i = 0; i < 5; i++) { const p = l(.14 + i * .185), c = 330 - i * 42; for (const s of [-1, 1]) { d.folha(p.x, p.y, s * (78 - i * 5), c, c * .6, { ...f, curva: s * 24 }); d.folha(p.x, p.y - 12, s * 34, c * .52, c * .33, { ...f, curva: s * 10 }); } }
    for (let i = 0; i < 5; i++) { const y = 215 - i * 38, q = 1 - i * .13; for (const s of [-1, 1]) { d.folha(500, y, s * 74, 54 * q, 36 * q, { forma: 'petala', claro: '#ffffff', escuro: '#b9a9c9', nervuras: 0 }); d.folha(500, y + 6, s * 104, 34 * q, 22 * q, { ...VERDE, nervuras: 0 }); } d.bola(500, y, 13 * q, '#a986b8', { brilho: .3 }); }
  },
  mirra(d) {
    const l = d.haste([[70, 300], [330, 250], [610, 290], [930, 170]], 44, 16, '#7a5a42'); d.haste([[420, 258], [500, 170], [560, 50]], 20, 7, '#7a5a42');
    for (let i = 0; i < 9; i++) { const p = l(.1 + i * .1), s = i % 2 ? 1 : -1, [dx, dy] = d.rumo(s > 0 ? 12 : 172); d.haste([[p.x, p.y], [p.x + dx * 40, p.y + dy * 40], [p.x + dx * 86, p.y + dy * 86]], 9, 1, '#5b4130'); if (i % 3 !== 1) for (const k of [-34, 6, 44]) d.folha(p.x + 14, p.y, (s > 0 ? 0 : 180) + k, 84, 44, { ...VERDE, forma: 'oval', nervuras: 4 }); }
    d.semear(5); resina(d, [[330, 640, 96], [520, 600, 112], [700, 660, 90], [250, 770, 82], [430, 780, 116], [620, 800, 106], [780, 790, 72], [340, 880, 74], [520, 905, 80]], ['#9a4416', '#c8702a', '#7c2f10', '#b4571c']);
  },
  olibano(d) {
    const l = d.haste([[90, 330], [360, 260], [640, 250], [920, 130]], 40, 14, '#9b7f62');
    for (const [t, a] of [[.3, -14], [.62, 12], [.95, 40]]) { const p = l(t); d.pena(p.x, p.y, a, 230, 5, 96, 40, { claro: '#a8c984', escuro: '#3b6440', forma: 'oval', nervuras: 4, serra: .16, dentes: 5 }, { abre: 62, curva: a * .8, desde: .18 }); }
    for (let i = 0; i < 4; i++) { const p = l(.2 + i * .19); d.bola(p.x, p.y + 32, 17, '#f0dca0', { achata: 1.4 }); }
    d.semear(9); resina(d, [[340, 620, 88], [520, 575, 102], [700, 640, 92], [240, 760, 80], [420, 765, 110], [610, 790, 104], [780, 785, 74], [330, 885, 76], [510, 905, 82]], ['#f2dfa8', '#e5c576', '#f9efcf', '#d9b160']);
  },
  // Lascas de madeira, uma com a ponta em brasa.
  'palo-santo'(d) {
    const g = d.g, lasca = (x, y, ang, c, w, brasa) => { g.save(); g.translate(x, y); g.rotate(ang * Math.PI / 180); g.shadowColor = 'rgba(4,8,14,.5)'; g.shadowBlur = 20; g.shadowOffsetY = 12; g.fillStyle = '#b98a55'; g.fillRect(-w / 2, -c, w, c); g.shadowColor = 'transparent'; for (let i = 0; i < w; i += 2) { const v = .5 + .3 * Math.sin(i * .31 + ang) + d.sorte(-.16, .16); g.fillStyle = d.css(d.mistura('#8c5a2e', '#ecc48c', v)); g.beginPath(); g.moveTo(-w / 2 + i, 0); g.bezierCurveTo(-w / 2 + i + 5, -c * .35, -w / 2 + i - 5, -c * .7, -w / 2 + i, -c); g.lineTo(-w / 2 + i + 2.6, -c); g.bezierCurveTo(-w / 2 + i - 2.4, -c * .7, -w / 2 + i + 7.6, -c * .35, -w / 2 + i + 2.6, 0); g.fill(); } g.fillStyle = 'rgba(40,18,8,.34)'; g.fillRect(w * .28, -c, w * .22, c); g.fillStyle = '#f0cf9c'; g.beginPath(); g.moveTo(-w / 2, -c); g.lineTo(-w / 2 + 18, -c - 24); g.lineTo(w / 2 + 14, -c - 24); g.lineTo(w / 2, -c); g.fill(); if (brasa) { const r = g.createLinearGradient(0, -c - 24, 0, -c + 120); r.addColorStop(0, '#20120e'); r.addColorStop(.35, '#2b1712'); r.addColorStop(.5, '#ff7a24'); r.addColorStop(.6, 'rgba(120,48,16,.8)'); r.addColorStop(1, 'rgba(120,60,20,0)'); g.fillStyle = r; g.beginPath(); g.moveTo(-w / 2, -c + 120); g.lineTo(-w / 2, -c); g.lineTo(-w / 2 + 18, -c - 24); g.lineTo(w / 2 + 14, -c - 24); g.lineTo(w / 2, -c); g.lineTo(w / 2, -c + 120); g.fill(); } g.restore(); };
    lasca(330, 950, -16, 560, 96); lasca(690, 960, 15, 520, 104); lasca(500, 975, 3, 620, 108, true);
    g.save(); g.filter = 'blur(9px)'; g.lineCap = 'round'; for (const [k, w, a] of [[0, 34, .22], [18, 18, .3], [-14, 12, .34]]) for (let i = 0; i < 60; i++) { const t = i / 60, x = v => 535 + k * v + Math.sin(v * 7 + k * .05) * 74 * v; g.beginPath(); g.moveTo(x(t), 320 - t * 300); g.lineTo(x(t + 1 / 60), 320 - (t + 1 / 60) * 300); g.lineWidth = w * (1 + t * 1.6); g.strokeStyle = `rgba(214,222,238,${a * (1 - t) ** .8})`; g.stroke(); } g.restore();
  },
  sabugueiro(d) {
    d.haste([[500, 985], [505, 780], [495, 560], [500, 380]], 22, 10, '#8a7a58');
    d.pena(500, 820, -72, 430, 2, 230, 92, { ...VERDE, forma: 'oval', serra: .14, dentes: 16 }, { curva: 20, abre: 58, desde: .42 }); d.pena(502, 780, 72, 430, 2, 230, 92, { ...VERDE, forma: 'oval', serra: .14, dentes: 16 }, { curva: -20, abre: 58, desde: .42 });
    const pontas = []; for (let i = 0; i < 90; i++) { const a = i * 137.5 * Math.PI / 180, r = Math.sqrt(i / 90); pontas.push([500 + Math.cos(a) * r * 350, 230 + Math.sin(a) * r * 135 + r * r * 40]); } pontas.sort((a, b) => a[1] - b[1]);
    for (const [x, y] of pontas.filter((_, i) => i % 5 === 0)) d.haste([[500, 440], [(500 + x) / 2, (440 + y) / 2 + 30], [x, y]], 6, 3, '#a9b87c');
    for (const [x, y] of pontas) { d.flor(x, y, d.sorte(27, 34), 5, { claro: '#fffdf2', escuro: '#b9b48e', larg: .85, giro: d.sorte(0, 72), achata: .85, miolo: '#e8d977', raioDoMiolo: .22 }); }
    for (let i = 0; i < 16; i++) { const a = i * 137.5 * Math.PI / 180, r = 74 * Math.sqrt(i / 16); d.haste([[560, 620], [660, 600], [735 + Math.cos(a) * r, 660 + Math.sin(a) * r]], 3, 2, '#9a4a56'); } for (let i = 0; i < 26; i++) { const a = i * 137.5 * Math.PI / 180, r = 94 * Math.sqrt(i / 26); d.bola(735 + Math.cos(a) * r, 665 + Math.sin(a) * r, 21, i % 4 ? '#231633' : '#3d2046'); }
  },
  salvia(d) {
    const l = d.haste([[500, 980], [490, 760], [508, 520], [500, 90]], 20, 7, '#8a8f78'), f = { claro: '#c4d3ae', escuro: '#4c6d54', forma: 'oval', nervuras: 11, veia: .6 };
    for (let i = 0; i < 5; i++) { const p = l(.08 + i * .11), c = 380 - i * 38; for (const s of [-1, 1]) d.folha(p.x, p.y, s * (64 - i * 5), c, c * .32, { ...f, curva: -s * 16 }); }
    for (let i = 0; i < 6; i++) { const p = l(.62 + i * .07), q = 1 - i * .1; for (const s of [-1, 1]) { d.folha(p.x, p.y, s * 70, 82 * q, 50 * q, { forma: 'petala', claro: '#c3a5f5', escuro: '#4e3aa8', nervuras: 0, curva: s * 30 }); d.folha(p.x, p.y - 4, s * 38, 62 * q, 38 * q, { forma: 'petala', claro: '#d9c4ff', escuro: '#6750bd', nervuras: 0 }); d.folha(p.x, p.y + 9, s * 84, 40 * q, 24 * q, { claro: '#a08a9a', escuro: '#54404e', nervuras: 0 }); } }
  },
  // O maço amarrado, como costuma ser visto.
  'salvia-branca'(d) {
    for (const [x, a] of [[446, -5], [470, -3], [494, 0], [520, 2], [546, 4]]) d.haste([[x, 720], [x - a * 2, 850], [x - a * 5, 975]], 18, 12, '#a9ad8f');
    const f = { forma: 'lanca', claro: '#f0f5ec', escuro: '#74908a', nervuras: 9, veia: .35, sombra: .55 };
    for (const [n, abre, c, w] of [[7, 21, 690, 118], [6, 17, 600, 116], [5, 12, 500, 112], [3, 7, 400, 104]]) for (let i = 0; i < n; i++) { const q = i / (n - 1) * 2 - 1, k = Math.abs(q); d.folha(500 + q * 58, 800, q * abre + d.sorte(-1.5, 1.5), c * (1 - .16 * k) + d.sorte(-22, 22), w, { ...f, curva: q * 9 }); }
    for (let i = 0; i < 8; i++) d.haste([[404, 716 + i * 14 - (i % 2) * 5], [500, 730 + i * 14], [596, 716 + i * 14 + (i % 2) * 5]], 15, 15, i % 2 ? '#d8c49a' : '#c4a876');
  },
  verbena(d) {
    const f = { claro: '#a3c37c', escuro: '#2f5836', forma: 'lanca', nervuras: 0, serra: .3, dentes: 4 };
    const l = d.haste([[500, 980], [490, 760], [505, 540], [500, 300]], 16, 9, '#7f8f58'); for (const [t, c] of [[.08, 330], [.34, 280], [.6, 200]]) { const p = l(t); for (const s of [-1, 1]) d.pena(p.x, p.y, s * 66, c, 3, c * .4, c * .15, f, { abre: 42, curva: -s * 22, desde: .22, cor: '#94ab6a' }); }
    for (const [tx, ty, y0] of [[250, 190, 640], [752, 200, 620], [370, 90, 500], [640, 95, 490], [505, 30, 330]]) { const m = d.haste([[500, y0], [500 + (tx - 500) * .6, y0 - (y0 - ty) * .4], [tx, ty]], 7, 3, '#8a9a5e'); for (let i = 0; i < 26; i++) { const p = m(.42 + i * .022), s = i % 2 ? 1 : -1; d.folha(p.x, p.y, p.ang + s * 34, 22, 10, { claro: '#a9b880', escuro: '#4d5f38', nervuras: 0, sombra: .2 }); } for (let i = 0; i < 9; i++) { const p = m(.44 + i * .035), s = i % 2 ? 1 : -1; d.flor(p.x + s * 21, p.y, 24 - i * .8, 5, { claro: '#e6cffb', escuro: '#8a63bd', larg: .8, giro: i * 31, miolo: '#fff4d0', raioDoMiolo: .18 }); } }
  },
  // Sempre de dois em dois: galho, folha e fruto.
  visco(d) {
    const f = { claro: '#c6d47e', escuro: '#4e6a2c', forma: 'colher', nervuras: 0, vinco: .25 };
    const galho = (x, y, a, c, n) => { const [dx, dy] = d.rumo(a), ex = x + dx * c, ey = y + dy * c; d.haste([[x, y], [(x + ex) / 2 + dy * 8, (y + ey) / 2 - dx * 8], [ex, ey]], 12 - 2 * (3 - n), 9 - 2 * (3 - n), '#a9b25c'); if (n) { galho(ex, ey, a - 33, c * .74, n - 1); galho(ex, ey, a + 33, c * .74, n - 1); } else for (const s of [-1, 1]) d.folha(ex, ey, a + s * 30, 178, 54, { ...f, curva: s * 16 }); if (n < 3) for (const s of n ? [-1, 0, 1] : [0]) d.bola(ex + dy * s * 27 + dx * 8, ey - dx * s * 27 + dy * 8 - (s ? 0 : 14), 23, '#eef0da', { brilho: 1 }); };
    galho(500, 60, 180, 190, 3); d.haste([[330, 70], [500, 52], [680, 74]], 44, 40, '#7a6248');
  },
};
