/**
 * Os oito sabás da Roda do Ano, no mesmo pincel das ervas: um objeto de cada festa, o que faz reconhecer a estação.
 * Tudo é desenhado por conta num canvas de 1000 por 1000. Ângulo em graus: 0 aponta para cima e cresce no sentido do relógio.
 */
const PINHO = { claro: '#7fb38a', escuro: '#16402f' }, PALHA = '#e3bd6b';

/** Chama com o brilho em volta. */
function chama(d, x, y, h) {
  const { g } = d, halo = g.createRadialGradient(x, y - h * .4, 0, x, y - h * .4, h);
  halo.addColorStop(0, 'rgba(255,205,110,.55)'); halo.addColorStop(.45, 'rgba(255,170,70,.16)'); halo.addColorStop(1, 'rgba(255,150,60,0)');
  g.fillStyle = halo; g.fillRect(x - h * 2, y - h * 2.4, h * 4, h * 4);
  const lingua = (t, cor) => { g.beginPath(); g.moveTo(x, y - h * t); g.bezierCurveTo(x + h * .1 * t, y - h * .72 * t, x + h * .3 * t, y - h * .42 * t, x + h * .24 * t, y - h * .16 * t); g.bezierCurveTo(x + h * .18 * t, y + h * .05, x - h * .18 * t, y + h * .05, x - h * .24 * t, y - h * .16 * t); g.bezierCurveTo(x - h * .28 * t, y - h * .42 * t, x - h * .06 * t, y - h * .62 * t, x, y - h * t); g.fillStyle = cor; g.fill(); };
  lingua(1, '#f08a2c'); lingua(.78, '#ffc04d'); lingua(.5, '#fff3c4');
}
function vela(d, x, y, w, h, cor = '#f2e4c4') {
  const { g } = d, tom = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  tom.addColorStop(0, d.css(d.mistura(cor, '#3a2414', .3))); tom.addColorStop(.3, d.css(d.mistura(cor, '#ffffff', .35))); tom.addColorStop(.65, d.css(cor)); tom.addColorStop(1, d.css(d.mistura(cor, '#3a2414', .55)));
  g.save(); g.shadowColor = 'rgba(4,8,14,.5)'; g.shadowBlur = 24; g.shadowOffsetY = 10; g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x - w / 2, y - h); g.ellipse(x, y - h, w / 2, w * .16, 0, Math.PI, 0); g.lineTo(x + w / 2, y); g.ellipse(x, y, w / 2, w * .16, 0, 0, Math.PI); g.closePath(); g.fillStyle = tom; g.fill(); g.restore();
  const topo = g.createRadialGradient(x, y - h, 0, x, y - h, w * .5); topo.addColorStop(0, '#fff0b8'); topo.addColorStop(1, d.css(d.mistura(cor, '#c98a3a', .35))); g.beginPath(); g.ellipse(x, y - h, w / 2, w * .16, 0, 0, 7); g.fillStyle = topo; g.fill();
  for (const [dx, c] of [[-.36, .3], [.3, .42], [.1, .2]]) d.haste([[x + w * dx, y - h + w * .1], [x + w * dx, y - h + h * c * .6], [x + w * dx, y - h + h * c]], w * .11, w * .13, cor);
  d.haste([[x, y - h], [x + 1, y - h - w * .12], [x, y - h - w * .24]], 7, 5, '#3b2a22'); chama(d, x, y - h - w * .16, w * 1.15);
}
/** Um ramo de pinheiro. */
function pinho(d, x, y, ang, c) {
  const [dx, dy] = d.rumo(ang), l = d.haste([[x, y], [x + dx * c * .5, y + dy * c * .5 + 10], [x + dx * c, y + dy * c + 26]], 13, 5, '#6d4c34');
  for (let i = 0; i < 26; i++) { const p = l(.04 + .95 * i / 26); for (const s of [-1, 1]) d.folha(p.x, p.y, p.ang + s * (48 + d.sorte(-9, 9)), c * .27 * (1.1 - i / 42), 13, { forma: 'agulha', ...PINHO, nervuras: 0, curva: -s * 12, sombra: .28 }); }
  const f = l(1); for (const a of [-22, 0, 22]) d.folha(f.x, f.y, f.ang + a, c * .17, 12, { forma: 'agulha', ...PINHO, nervuras: 0 });
}
/** Uma espiga de trigo, com barbas. */
function trigo(d, x0, y0, x1, y1, tam = 1) {
  const l = d.haste([[x0, y0], [(x0 + x1) / 2 + (x1 - x0) * .12, (y0 + y1) / 2], [x1, y1]], 9, 6, '#c79a46');
  for (let i = 0; i < 9; i++) { const p = l(.56 + i * .05); for (const s of [-1, 1]) { const [dx, dy] = d.rumo(p.ang + s * 14); d.haste([[p.x, p.y], [p.x + dx * 80 * tam, p.y + dy * 80 * tam], [p.x + dx * 160 * tam, p.y + dy * 160 * tam]], 2.4, 1, '#e8c77e'); d.folha(p.x, p.y, p.ang + s * 27, 74 * tam, 34 * tam, { forma: 'oval', claro: '#ffe3a0', escuro: '#a26a20', nervuras: 0, vinco: .7, sombra: .3 }); } }
  const f = l(1); d.folha(f.x, f.y, f.ang, 74 * tam, 32 * tam, { forma: 'oval', claro: '#ffe3a0', escuro: '#a26a20', nervuras: 0, vinco: .7 });
}
/** Uma folha de plátano, recortada, das que caem no outono. */
function bordo(d, x, y, ang, r, claro, escuro) {
  const [dx, dy] = d.rumo(ang + 180); d.haste([[x, y], [x + dx * r * .35, y + dy * r * .35], [x + dx * r * .62 + 10, y + dy * r * .62]], 9, 6, escuro);
  for (const [a, c] of [[-118, .5], [118, .5], [-62, .82], [62, .82], [0, 1]]) { d.folha(x, y, ang + a, r * c, r * c * .46, { forma: 'larga', claro, escuro, serra: .3, dentes: 4, nervuras: 5, vinco: .6, sombra: .25 }); }
}

export const SABAS = {
  /** A abóbora acesa: a lanterna de Samhain. */
  samhain(d) {
    const { g } = d; bordo(d, 250, 800, -58, 250, '#e0803a', '#6d2713'); bordo(d, 770, 810, 62, 240, '#d9a13e', '#74401a');
    const gomos = [[-250, 150], [250, 150], [-165, 200], [165, 200], [-80, 230], [80, 230], [0, 235]];
    for (const [dx, w] of gomos) { g.save(); g.translate(500 + dx * .82, 600); const t = g.createRadialGradient(-w * .3, -140, 10, 0, 0, 330); t.addColorStop(0, '#ffc377'); t.addColorStop(.35, '#ee8427'); t.addColorStop(1, '#7c2d0e'); g.shadowColor = 'rgba(4,8,14,.35)'; g.shadowBlur = 18; g.beginPath(); g.ellipse(0, 0, w * .82, 262, 0, 0, 7); g.fillStyle = t; g.fill(); g.restore(); }
    d.haste([[500, 372], [492, 300], [530, 236]], 66, 42, '#6f7d3c'); d.folha(545, 330, 74, 190, 120, { forma: 'larga', claro: '#93ad5b', escuro: '#33502a', ondas: .12 });
    const luz = (caminho) => { g.save(); g.beginPath(); caminho(); g.closePath(); const t = g.createRadialGradient(500, 650, 10, 500, 650, 260); t.addColorStop(0, '#fff6c8'); t.addColorStop(.5, '#ffc64a'); t.addColorStop(1, '#ee8a1e'); g.shadowColor = 'rgba(255,190,80,.95)'; g.shadowBlur = 46; g.fillStyle = t; g.fill(); g.shadowBlur = 0; g.lineWidth = 9; g.strokeStyle = '#5d230c'; g.stroke(); g.restore(); };
    for (const s of [-1, 1]) luz(() => { g.moveTo(500 + s * 66, 590); g.lineTo(500 + s * 186, 590); g.lineTo(500 + s * 140, 488); });
    luz(() => { g.moveTo(500, 606); g.lineTo(532, 654); g.lineTo(468, 654); });
    luz(() => { g.moveTo(312, 676); g.quadraticCurveTo(500, 770, 688, 676); g.quadraticCurveTo(650, 800, 566, 806); g.lineTo(558, 768); g.lineTo(512, 772); g.lineTo(504, 814); g.quadraticCurveTo(360, 806, 312, 676); });
  },
  /** Vela, pinho e bagas. */
  yule(d) {
    for (const [a, c] of [[-84, 420], [84, 420], [-58, 330], [58, 330]]) pinho(d, 500, 760, a, c);
    vela(d, 500, 800, 170, 430, '#c9333a');
    for (const [a, c] of [[-104, 330], [104, 330], [-128, 190], [128, 190]]) pinho(d, 500, 790, a, c);
    for (const s of [-1, 1]) for (const a of [36, 82]) d.folha(500 + s * 40, 830, s * a, 230, 128, { forma: 'oval', claro: '#6fa86a', escuro: '#143d25', serra: .2, dentes: 4, nervuras: 5, vinco: .5 });
    for (const [x, y, r] of [[468, 842, 40], [540, 850, 42], [503, 890, 40], [612, 822, 27], [392, 828, 27]]) d.bola(x, y, r, '#d4283a');
  },
  /** A cruz de Brígida, de junco, e as campânulas que saem da neve. */
  imbolc(d) {
    for (let i = 0; i < 4; i++) { const { g } = d; g.save(); g.translate(500, 450); g.rotate(i * Math.PI / 2); for (let k = 0; k < 7; k++) { const x = -34 + k * 25; d.haste([[x, 70 - k * 3], [x + 2, -170], [x * .8 + 8, -392 + Math.abs(k - 3) * 5]], 23, 18, k % 2 ? PALHA : '#cfa450'); } for (const y of [-318, -302, -286]) d.haste([[-26, y], [44, y - 5], [112, y]], 11, 11, '#8a5a2a'); g.restore(); }
    for (let k = 0; k < 5; k++) for (let j = 0; j < 5; j++) if ((k + j) % 2) d.haste([[424 + k * 38, 376 + j * 38 - 21], [424 + k * 38, 376 + j * 38], [424 + k * 38, 376 + j * 38 + 21]], 32, 32, PALHA); else d.haste([[424 + k * 38 - 21, 376 + j * 38], [424 + k * 38, 376 + j * 38], [424 + k * 38 + 21, 376 + j * 38]], 32, 32, '#c99a45');
    for (const [x, a, h] of [[690, 8, 300], [790, 26, 250], [610, -12, 220]]) { const [dx, dy] = d.rumo(a); for (const s of [-1, 1]) d.folha(x, 975, a + s * 15, h * .82, 34, { forma: 'espada', claro: '#a9cf92', escuro: '#2c5f43', nervuras: 0 }); const px = x + dx * h, py = 975 + dy * h; d.haste([[x, 975], [x + dx * h * .6, 975 + dy * h * .6], [px, py], [px + 44, py + 6], [px + 62, py + 40]], 9, 5, '#7ea868'); d.bola(px + 63, py + 48, 17, '#8dbb62', { brilho: .3 }); for (const r of [150, 210, 180]) d.folha(px + 63, py + 50, r, 104, 54, { forma: 'petala', claro: '#ffffff', escuro: '#a9b9cf', nervuras: 3, veia: .12, vinco: .15 }); }
  },
  /** O ninho com três ovos e um broto. */
  ostara(d) {
    const { g } = d; const volta = (n, ry, y, cores) => { for (let i = 0; i < n; i++) { const a = d.sorte(0, 6.28), q = d.sorte(.86, 1.12), abre = d.sorte(.35, .8), pt = t => [500 + Math.cos(a + t) * 390 * q, y + Math.sin(a + t) * ry * q + d.sorte(-6, 6)]; d.haste([pt(0), pt(abre / 2), pt(abre)], d.sorte(8, 14), 5, cores[i % cores.length]); } };
    g.save(); g.beginPath(); g.ellipse(500, 690, 380, 170, 0, 0, 7); g.fillStyle = '#2e1c12'; g.shadowColor = 'rgba(4,8,14,.6)'; g.shadowBlur = 40; g.shadowOffsetY = 20; g.fill(); g.restore();
    volta(90, 170, 670, ['#8a6238', '#a97c48', '#6f4c2b']);
    const ovo = (x, y, r, gira, cor, pinta) => { d.bola(x, y, r, cor, { achata: 1.3, gira, brilho: .6 }); g.save(); g.translate(x, y); g.rotate(gira * Math.PI / 180); for (let i = 0; i < 26; i++) { const a = d.sorte(0, 6.28), q = Math.sqrt(d.sorte(0, .8)); g.beginPath(); g.ellipse(Math.cos(a) * r * q, Math.sin(a) * r * 1.25 * q, d.sorte(3, 8), d.sorte(3, 6), a, 0, 7); g.fillStyle = d.css(pinta, .5); g.fill(); } g.restore(); };
    ovo(360, 560, 112, -16, '#9fd0d8', '#3e6f80'); ovo(640, 560, 112, 15, '#f0c7b4', '#a0624c'); ovo(500, 588, 118, 2, '#f1e4bd', '#9a7a3e');
    for (let i = 0; i < 150; i++) { const a = d.sorte(.12, 3.02), q = d.sorte(.9, 1.1), abre = d.sorte(.3, .7), y = 700 + d.sorte(0, 90), pt = t => [500 + Math.cos(a + t - .3) * (400 - (y - 700) * .8) * q, y + Math.sin(a + t - .3) * 120 * q]; d.haste([pt(0), pt(abre / 2), pt(abre)], d.sorte(9, 15), 5, ['#b98a52', '#94683a', '#7a532e', '#cda468'][i % 4]); }
    d.haste([[760, 660], [800, 480], [780, 300]], 13, 8, '#86b25a'); for (const [x, y, a, c] of [[794, 470, 62, 170], [796, 420, -44, 150], [780, 305, 34, 180], [780, 305, -26, 170]]) d.folha(x, y, a, c, c * .46, { forma: 'oval', claro: '#c3e58a', escuro: '#3f7a3a' });
    for (const [x, y, r] of [[215, 640, 74], [150, 730, 56]]) d.flor(x, y, r, 6, { claro: '#fff3a8', escuro: '#d9a72a', miolo: '#e07f1f', raioDoMiolo: .3 });
  },
  /** A coroa de flores com fitas. */
  beltane(d) {
    for (const [x, cor, f] of [[395, '#d84a6b', -60], [455, '#f0c04e', 30], [545, '#6fb3c9', -26], [605, '#8f6fc4', 58]]) for (const s of [0, 1]) d.folha(x + s * 16, 640, 180 + f * .16, 330 - s * 40, 40, { forma: 'espada', claro: d.mistura(cor, '#ffffff', .3), escuro: d.mistura(cor, '#160a1c', .45), curva: f * (s ? -1 : 1), nervuras: 0, vinco: .1 });
    for (let i = 0; i < 46; i++) { const a = i / 46 * 360, [dx, dy] = d.rumo(a), s = i % 2 ? 1 : -1; d.folha(500 + dx * 290, 400 + dy * 290, a + 90 + s * 42, 150, 62, { forma: 'oval', claro: i % 3 ? '#9cc873' : '#6fa668', escuro: '#25552f', curva: -s * 20 }); }
    const cores = [['#ffd9e4', '#d2557f', '#f6c33a'], ['#fff4c0', '#dc9d25', '#a8551b'], ['#ffffff', '#b9b2dc', '#f0b92f'], ['#ffb199', '#c9402f', '#ffd873']];
    for (let i = 0; i < 12; i++) { const a = i * 30 + 8, [dx, dy] = d.rumo(a), [claro, escuro, miolo] = cores[i % 4], r = i % 2 ? 78 : 104, q = i % 2 ? 312 : 286; if (r > 90) d.flor(500 + dx * q, 400 + dy * q, r, 9, { claro, escuro, giro: a + 20, larg: .62 }); d.flor(500 + dx * q, 400 + dy * q, r * .74, r > 90 ? 7 : 5, { claro, escuro, giro: a, larg: .76, miolo, raioDoMiolo: .34 }); }
  },
  /** O girassol, com a cara do Sol. */
  litha(d) {
    d.haste([[500, 460], [520, 720], [490, 985]], 34, 40, '#6f9a45'); d.folha(508, 800, -70, 300, 190, { forma: 'larga', claro: '#a5cf6c', escuro: '#2b5f2f', curva: 26 }); d.folha(512, 740, 70, 310, 196, { forma: 'larga', claro: '#a5cf6c', escuro: '#2b5f2f', curva: -26 });
    for (const [n, r, giro, claro, escuro] of [[21, 400, 0, '#f5b32c', '#a8510f'], [21, 372, 8.5, '#ffcf45', '#cf7412'], [17, 330, 3, '#ffe27a', '#e08f1a']]) for (let i = 0; i < n; i++) { const a = giro + i * 360 / n; d.folha(500, 410, a, r + d.sorte(-16, 12), 104, { forma: 'petala', claro, escuro, nervuras: 3, veia: .16, vinco: .35, curva: d.sorte(-10, 10), sombra: .28 }); }
    d.bola(500, 410, 178, '#5a3213', { brilho: 0 }); for (let i = 0; i < 420; i++) { const a = i * 137.508, r = 8.2 * Math.sqrt(i), [dx, dy] = d.rumo(a), t = r / 168; d.bola(500 + dx * r, 410 + dy * r, 5 + t * 4.5, t < .38 ? '#8a7a2c' : t < .7 ? '#7a4316' : '#c07c22', { brilho: .25, sombra: .2 }); }
  },
  /** O pão novo e o trigo. */
  lughnasadh(d) {
    for (const [x, y, t] of [[210, 210, 1.05], [345, 110, 1.15], [500, 70, 1.2], [655, 110, 1.15], [790, 210, 1.05]]) trigo(d, 500 + (x - 500) * .2, 760, x, y, t);
    const { g } = d; g.save(); const t = g.createRadialGradient(400, 600, 20, 500, 740, 420); t.addColorStop(0, '#f2bd6d'); t.addColorStop(.45, '#c47a2f'); t.addColorStop(1, '#5a2c10'); g.shadowColor = 'rgba(4,8,14,.6)'; g.shadowBlur = 40; g.shadowOffsetY = 22; g.beginPath(); g.moveTo(130, 800); g.bezierCurveTo(130, 600, 300, 545, 500, 545); g.bezierCurveTo(700, 545, 870, 600, 870, 800); g.bezierCurveTo(870, 905, 700, 925, 500, 925); g.bezierCurveTo(300, 925, 130, 905, 130, 800); g.closePath(); g.fillStyle = t; g.fill(); g.shadowColor = 'transparent'; g.clip();
    for (let i = 0; i < 1500; i++) { g.beginPath(); g.arc(d.sorte(130, 870), d.sorte(540, 930), d.sorte(1, 4.5), 0, 7); g.fillStyle = i % 3 ? 'rgba(255,240,210,.16)' : 'rgba(70,30,8,.16)'; g.fill(); } g.restore();
    for (const x of [270, 420, 570, 720]) d.folha(x - 40, 800 - Math.abs(x - 495) * .1, 24, 210, 74, { forma: 'oval', claro: '#ffe9bf', escuro: '#b9742d', nervuras: 0, vinco: 0, curva: 14, sombra: 0, ondas: .05 });
  },
  /** Uvas, maçã e folhas do outono. */
  mabon(d) {
    bordo(d, 270, 420, -34, 330, '#e6903c', '#7c2a14'); bordo(d, 730, 380, 34, 320, '#e2b548', '#85451a'); d.haste([[520, 130], [500, 240], [520, 380]], 20, 12, '#7a5636');
    for (let linha = 0; linha < 7; linha++) for (let k = 0; k < 6 - Math.abs(linha - 1.6) * .8; k++) { const n = 6 - Math.abs(linha - 1.6) * .8 | 0; d.bola(590 + (k - n / 2 + .5) * 84 + d.sorte(-9, 9), 380 + linha * 76 + d.sorte(-8, 8), 48, ['#6b3f86', '#83509c', '#573070', '#7a3f78'][(linha + k) % 4], { brilho: .55 }); }
    d.haste([[338, 560], [330, 500], [362, 440]], 13, 10, '#6b4a2f'); d.folha(345, 500, 62, 150, 78, { forma: 'oval', claro: '#a9cc74', escuro: '#355f31' });
    d.bola(270, 730, 168, '#c8322f', { brilho: 0, achata: 1.02 }); d.bola(410, 730, 168, '#d23c33', { brilho: .8, achata: 1.02, sombra: 0 });
    const { g } = d; g.save(); const t = g.createRadialGradient(290, 660, 10, 340, 730, 190); t.addColorStop(0, '#ffab6b'); t.addColorStop(.4, '#d63c33'); t.addColorStop(1, '#7a1420'); g.beginPath(); g.moveTo(340, 580); g.bezierCurveTo(420, 530, 560, 590, 548, 730); g.bezierCurveTo(540, 870, 430, 920, 340, 892); g.bezierCurveTo(250, 920, 140, 870, 132, 730); g.bezierCurveTo(120, 590, 260, 530, 340, 580); g.closePath(); g.fillStyle = t; g.fill(); g.clip(); for (let i = 0; i < 160; i++) { g.beginPath(); g.ellipse(d.sorte(130, 550), d.sorte(560, 900), 2, d.sorte(4, 14), 0, 0, 7); g.fillStyle = 'rgba(255,214,150,.28)'; g.fill(); } g.beginPath(); g.ellipse(235, 665, 26, 58, .5, 0, 7); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill(); g.restore();
    d.haste([[340, 600], [336, 540], [360, 470]], 14, 11, '#6b4a2f');
  },
};
