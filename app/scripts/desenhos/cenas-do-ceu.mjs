/**
 * As quatro cenas de O céu dos povos daqui (ADR-031, seção 69): o Caminho da Anta, a Onça atrás do Sol e da Lua, a mulher da Lua e o enxame.
 * São histórias contadas em voz alta, e aqui viram paisagem: ninguém aparece de rosto, e nenhum rito é mostrado. Nenhuma arte de terceiros.
 */
/** Uma forma macia que passa pelos pontos. */
const forma = (c, pts, cor, { x = 0, y = 0, s = 1, vira = 1, fio, grosso = 4 } = {}) => {
  const { g } = c, n = pts.length, em = i => { const [a, b] = pts[(i + n) % n]; return [x + a * s * vira, y + b * s]; };
  g.beginPath(); g.moveTo(...em(0)); for (let i = 0; i < n; i++) { const [a, b, d, e] = [em(i - 1), em(i), em(i + 1), em(i + 2)]; g.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, ...d); }
  g.closePath(); if (cor) { g.fillStyle = cor; g.fill(); } if (fio) { g.strokeStyle = fio; g.lineWidth = grosso; g.lineJoin = 'round'; g.stroke(); }
};
/** A faixa da Via Láctea, com a fenda escura no meio. */
const faixa = (c, x0, y0, x1, y1, larga) => {
  const { g, sorte } = c, dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), em = (t, a) => [x0 + dx * t - dy / l * a, y0 + dy * t + dx / l * a];
  c.com({ globalCompositeOperation: 'lighter' }, () => { for (let i = 0; i < 170; i++) { const t = i / 170, [x, y] = em(t, sorte(-.5, .5) * larga), r = sorte(.4, .95) * larga; g.fillStyle = c.roda(x, y, r, [[0, `rgba(${t > .5 ? '196,176,236' : '170,196,255'},.085)`], [1, 'rgba(150,170,255,0)']]); g.beginPath(); g.arc(x, y, r, 0, c.TAU); g.fill(); } });
  c.com({ filter: `blur(${larga * .09}px)` }, () => { for (let i = 0; i < 46; i++) { const t = .04 + i / 50, [x, y] = em(t, Math.sin(t * 9) * larga * .16 + sorte(-.08, .08) * larga), r = larga * (.07 + .08 * Math.sin(t * 13 + 1) ** 2); g.fillStyle = 'rgba(8,10,34,.42)'; g.beginPath(); g.ellipse(x, y, r * 1.7, r, Math.atan2(dy, dx), 0, c.TAU); g.fill(); } });
  for (let i = 0; i < 1500; i++) { const [x, y] = em(sorte(0, 1), (sorte(-1, 1) + sorte(-1, 1)) * .5 * larga), r = sorte(.5, 1.7); g.fillStyle = `rgba(255,${230 + sorte(0, 25) | 0},${220 + sorte(0, 35) | 0},${sorte(.25, .95)})`; g.beginPath(); g.arc(x, y, r, 0, c.TAU); g.fill(); }
};
const astro = (c, x, y, r, cor = '#ffffff') => { const { g } = c; c.brilho(x, y, r * 7, cor, .55); c.com({ globalCompositeOperation: 'lighter' }, () => { g.strokeStyle = cor; g.globalAlpha = .6; g.lineWidth = r * .18; for (const a of [0, Math.PI / 2]) { g.beginPath(); g.moveTo(x - Math.cos(a) * r * 4, y - Math.sin(a) * r * 4); g.lineTo(x + Math.cos(a) * r * 4, y + Math.sin(a) * r * 4); g.stroke(); } }); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, r, 0, c.TAU); g.fill(); };
/** A lua fininha, deitada como aparece no Brasil, com o resto apagado. */
const fininha = (c, x, y, r, gira = .5) => { const { g } = c; c.brilho(x, y, r * 4.4, '#ffe8c0', .42); g.save(); g.translate(x, y); g.rotate(gira); g.fillStyle = 'rgba(190,180,220,.26)'; g.beginPath(); g.arc(0, 0, r, 0, c.TAU); g.fill(); g.fillStyle = '#fff6dc'; g.beginPath(); g.arc(0, 0, r, -.12, Math.PI + .12); g.bezierCurveTo(-r * .7, r * .74, r * .7, r * .74, r * Math.cos(.12), -r * Math.sin(.12)); g.fill(); g.restore(); };
/** A linha da mata, com copas e palmeiras. */
const mataEscura = (c, y, h, cor, passo = 46, palmas = 5) => {
  const { g, sorte } = c; g.fillStyle = cor; g.beginPath(); g.moveTo(-20, c.H); g.lineTo(-20, y); for (let x = -20; x <= c.W + passo; x += passo) g.quadraticCurveTo(x + passo / 2, y - sorte(.35, 1) * h, x + passo, y - sorte(0, .2) * h); g.lineTo(c.W + 60, c.H); g.fill();
  // Cada palmeira com a sua altura, e as folhas caindo para os dois lados.
  for (let i = 0; i < palmas; i++) { const x = (i + sorte(.05, .95)) * c.W / palmas, a = h * sorte(1, 2.1), l = h * sorte(.6, .85), tomba = sorte(-16, 16), tx = x + tomba, ty = y - a; g.strokeStyle = g.fillStyle = cor; g.lineCap = 'round'; g.lineWidth = 7; g.beginPath(); g.moveTo(x, y + 20); g.quadraticCurveTo(x, y - a * .5, tx, ty); g.stroke();
    for (const [u, k] of [[-2.95, .95], [-2.5, 1.05], [-2.05, .9], [-1.57, .7], [-1.1, .9], [-.65, 1.05], [-.2, .95]]) { const mx = tx + Math.cos(u) * l * k * .62, my = ty + Math.sin(u) * l * k * .62, fx = tx + Math.cos(u) * l * k * 1.12, fy = ty + Math.sin(u) * l * k * .35 + l * .34; g.beginPath(); g.moveTo(tx, ty + 3); g.quadraticCurveTo(mx, my - 9, fx, fy); g.quadraticCurveTo(mx, my + 12, tx, ty + 5); g.fill(); } }
};
/** O bicho em pé, com a tromba baixa. Olha para a esquerda. */
const ANTA = [[-146, -34], [-158, -14], [-152, 4], [-138, 2], [-124, -12], [-104, -16], [-88, -4], [-78, 22], [-80, 84], [-52, 86], [-46, 34], [0, 40], [44, 34], [50, 84], [80, 84], [80, 30], [98, 0], [100, -42], [80, -78], [30, -92], [-24, -90], [-62, -104], [-78, -122], [-88, -106], [-104, -92], [-128, -62]];
const ONCA = [[-206, -40], [-222, -22], [-214, -2], [-186, 2], [-164, 14], [-150, 34], [-186, 62], [-224, 70], [-222, 88], [-172, 84], [-112, 56], [-60, 48], [10, 44], [70, 40], [110, 58], [150, 92], [206, 104], [210, 88], [170, 66], [150, 34], [148, 2], [180, -18], [232, -18], [276, -56], [270, -68], [226, -40], [176, -44], [128, -48], [60, -48], [-20, -46], [-90, -58], [-130, -72], [-150, -90], [-162, -74], [-186, -66]];

const cenasDoCeu = {
  'caminho-da-anta': { w: 1200, h: 800, pintar(c) { const { g } = c;
    c.ceu([[0, '#050822'], [.5, '#141a54'], [.85, '#3a3a86'], [1, '#6a5aa0']], 620); c.estrelas(420, 560); faixa(c, 120, 640, 1010, -60, 190); c.com({ globalCompositeOperation: 'lighter', filter: 'blur(9px)' }, () => { g.fillStyle = 'rgba(200,214,255,.5)'; g.beginPath(); g.ellipse(210, 210, 52, 34, -.4, 0, c.TAU); g.fill(); g.beginPath(); g.ellipse(352, 118, 26, 18, .3, 0, c.TAU); g.fill(); });
    for (const [x, y, r] of [[640, 250, 5], [700, 210, 4.5], [812, 132, 4], [842, 98, 3.6], [806, 92, 3.4], [858, 126, 3]]) astro(c, x, y, r, '#cfe0ff');
    mataEscura(c, 590, 70, '#10163e', 40, 6); c.agua(604, 800, '#5a60b8', '#0c1238', 520, { forca: 1.1 }); c.com({ globalCompositeOperation: 'lighter', filter: 'blur(14px)' }, () => { g.fillStyle = 'rgba(190,200,255,.2)'; g.beginPath(); g.ellipse(470, 700, 150, 90, -.3, 0, c.TAU); g.fill(); });
    g.fillStyle = c.reta(0, 640, 0, 800, [[0, '#1c2a4a'], [1, '#080e20']]); g.beginPath(); g.moveTo(560, 800); g.bezierCurveTo(620, 720, 760, 690, 900, 680); g.bezierCurveTo(1010, 672, 1120, 660, 1200, 640); g.lineTo(1200, 800); g.fill(); c.brilho(830, 560, 230, '#aebcff', .3);
    forma(c, ANTA, c.reta(0, 500, 0, 720, [[0, '#6a6ea8'], [.5, '#33365f'], [1, '#14162e']]), { x: 850, y: 612, s: 1.05, fio: 'rgba(214,224,255,.75)', grosso: 3 }); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(748, 536, 4, 0, c.TAU); g.fill();
    c.grama(560, 1200, 722, 800, 700, 30, '#4a6a8a', '#0a1428'); mataEscura(c, 830, 60, '#04081a', 70, 0); c.vagalumes(12, 620, 640, 1160, 780, '#ffe9a0'); c.fim(.5); } },

  onca: { w: 1200, h: 800, pintar(c) { const { g, sorte } = c;
    c.ceu([[0, '#0a0c34'], [.45, '#3a2a78'], [.75, '#b0547c'], [1, '#ffb070']], 660); c.estrelas(360, 420);
    // O Sol e a Lua, irmãos, correm na frente.
    c.brilho(190, 330, 360, '#ffd070', .75); g.fillStyle = c.roda(170, 306, 100, [[0, '#fffbe0'], [.7, '#ffd860'], [1, '#ff9a3a']]); g.beginPath(); g.arc(190, 330, 74, 0, c.TAU); g.fill(); c.brilho(370, 158, 210, '#e8ecff', .5); g.fillStyle = c.roda(352, 140, 70, [[0, '#ffffff'], [1, '#c0c8ec']]); g.beginPath(); g.arc(370, 158, 46, 0, c.TAU); g.fill(); for (const [x, y, r] of [[384, 146, 9], [360, 172, 7], [388, 176, 5]]) { g.fillStyle = 'rgba(130,136,180,.45)'; g.beginPath(); g.arc(x, y, r, 0, c.TAU); g.fill(); }
    // A onça é feita de céu: corpo de sombra clara, pintas de estrela.
    c.brilho(760, 300, 420, '#8a7aff', .3); g.save(); g.translate(772, 306); g.rotate(.08); g.scale(.88, .88); forma(c, [[-176, -84], [-186, -112], [-166, -104], [-158, -86]], 'rgba(130,118,240,.8)', { s: 1.5, fio: 'rgba(232,226,255,.8)', grosso: 4 }); forma(c, [[96, 40], [120, 74], [98, 104], [60, 128], [68, 140], [120, 122], [152, 78], [140, 40]], 'rgba(60,44,140,.75)', { s: 1.5, fio: 'rgba(200,194,255,.6)', grosso: 4 }); forma(c, ONCA, c.reta(0, -110, 0, 130, [[0, 'rgba(150,140,255,.72)'], [1, 'rgba(50,34,120,.72)']]), { s: 1.5, fio: 'rgba(232,226,255,.9)', grosso: 4 });
    c.com({ lineCap: 'round' }, () => { for (let i = 0; i < 48; i++) { const x = -196 + (i % 12) * 36 + (i / 12 & 1) * 17 + sorte(-6, 6), y = -58 + (i / 12 | 0) * 33 + Math.max(0, (-60 - x) * .06) + sorte(-5, 5), r = sorte(7, 11); g.strokeStyle = 'rgba(24,14,70,.6)'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, r, sorte(0, 6), sorte(8, 11)); g.stroke(); if (i % 2) { g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(x, y, sorte(1.4, 3), 0, c.TAU); g.fill(); } } });
    astro(c, -276, -66, 8, '#ff7a5a'); g.strokeStyle = 'rgba(24,14,70,.75)'; g.lineWidth = 5; g.beginPath(); g.moveTo(-324, -26); g.quadraticCurveTo(-300, -8, -270, -14); g.stroke(); g.restore();
    // Embaixo, as casas e o fogo de quem faz barulho.
    mataEscura(c, 660, 90, '#2a1c50', 52, 6); mataEscura(c, 712, 50, '#170f34', 60, 0); for (const [x, s] of [[250, 1], [940, 1.15]]) { g.fillStyle = '#120a28'; g.beginPath(); g.moveTo(x - 110 * s, 730); g.quadraticCurveTo(x - 80 * s, 610, x, 596); g.quadraticCurveTo(x + 80 * s, 610, x + 110 * s, 730); g.fill(); c.brilho(x, 706, 70, '#ffb050', .7); g.fillStyle = '#ffc870'; g.beginPath(); g.roundRect(x - 13, 684, 26, 46, 12); g.fill(); }
    c.brilho(600, 706, 260, '#ff9a40', .6); c.chama(600, 738, 62); for (const [x, b] of [[470, 1], [516, -1], [690, 1], [738, -1], [430, -1], [786, 1]]) { g.fillStyle = '#0c0720'; g.beginPath(); g.arc(x, 664, 11, 0, c.TAU); g.fill(); g.beginPath(); g.roundRect(x - 11, 676, 22, 66, 9); g.fill(); g.strokeStyle = '#0c0720'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 6, 686); g.lineTo(x - 24, 662 - b * 8); g.moveTo(x + 6, 686); g.lineTo(x + 24, 654 + b * 8); g.stroke(); }
    g.fillStyle = '#0a0618'; g.fillRect(0, 738, 1200, 62); c.fim(.4); } },

  'mulher-da-lua': { w: 1200, h: 800, pintar(c) { const { g, sorte } = c;
    c.ceu([[0, '#141a58'], [.4, '#4a3a94'], [.7, '#d8688a'], [.9, '#ffa868'], [1, '#ffd890']], 520); c.estrelas(150, 260); c.brilho(560, 520, 560, '#ffd080', .5); for (const [x, y, w, h, a] of [[240, 380, 460, 40, .5], [900, 410, 520, 44, .5], [1010, 300, 300, 30, .35]]) c.nuvem(x, y, w, h, '#ffb0a0', a);
    fininha(c, 540, 220, 74, .42); astro(c, 700, 172, 12, '#fff0d0');
    c.morro(500, 22, 300, '#6a4a88', '#3a2a66', { pe: 560 }); mataEscura(c, 526, 56, '#2a1c4c', 44, 7); c.agua(530, 800, '#ff9a80', '#2a2468', 560, { forca: 1.3 });
    c.com({ globalCompositeOperation: 'lighter', filter: 'blur(3px)' }, () => { for (let i = 0; i < 60; i++) { const y = 540 + i * 4.2, w = 14 + i * .9; g.fillStyle = `rgba(255,244,214,${.34 - i * .004})`; g.beginPath(); g.ellipse(540 + sorte(-1, 1) * (6 + i * .5), y, w * sorte(.4, 1), 2, 0, 0, c.TAU); g.fill(); g.beginPath(); g.ellipse(700 + sorte(-1, 1) * (3 + i * .2), y, w * .32 * sorte(.4, 1), 1.7, 0, 0, c.TAU); g.fill(); } });
    // Uma canoa, com alguém que olha.
    g.fillStyle = 'rgba(20,12,50,.35)'; g.beginPath(); g.ellipse(900, 690, 170, 14, 0, 0, c.TAU); g.fill(); forma(c, [[-170, -26], [-110, -6], [0, 2], [110, -6], [170, -26], [128, 22], [0, 32], [-128, 22]], c.reta(0, 640, 0, 700, [[0, '#a8604a'], [1, '#3a1c3a']]), { x: 900, y: 664 });
    g.fillStyle = '#2a1636'; g.beginPath(); g.arc(872, 574, 17, 0, c.TAU); g.fill(); forma(c, [[-20, -58], [0, -64], [20, -58], [26, -20], [34, 6], [-34, 6], [-26, -20]], '#2a1636', { x: 872, y: 656 }); g.strokeStyle = '#2a1636'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(880, 606); g.lineTo(930, 620); g.stroke(); g.strokeStyle = '#5a3040'; g.lineWidth = 7; g.beginPath(); g.moveTo(920, 566); g.lineTo(948, 700); g.stroke();
    mataEscura(c, 812, 60, '#120c2c', 80, 0); c.fim(.4); } },

  enxame: { w: 1200, h: 800, pintar(c) { const { g, sorte } = c;
    c.ceu([[0, '#070b30'], [.5, '#1e2c74'], [.8, '#5a5aa4'], [1, '#f0a890']], 700); c.estrelas(300, 520);
    // As Plêiades, com o véu azul.
    const astros = [[780, 236, 13], [866, 196, 10], [716, 196, 10], [742, 278, 10], [690, 256, 8], [812, 316, 9], [932, 226, 8], [928, 192, 5], [770, 172, 5]]; c.com({ globalCompositeOperation: 'lighter', filter: 'blur(20px)' }, () => { for (const [x, y, r] of astros) { g.fillStyle = 'rgba(90,140,255,.32)'; g.beginPath(); g.ellipse(x + 14, y + 6, r * 7, r * 4.6, -.5, 0, c.TAU); g.fill(); } }); for (const [x, y, r] of astros) astro(c, x, y, r * .8, '#bcd4ff');
    mataEscura(c, 690, 90, '#1a1c4c', 50, 7); mataEscura(c, 760, 60, '#0a0c28', 64, 0);
    // O galho e o ninho de papel.
    c.haste([[-20, 120], [150, 150], [330, 128], [520, 170]], 40, 12, '#5a4060'); c.haste([[180, 148], [260, 90], [330, 50]], 16, 6, '#4a3454'); const folha = (x, y, l, a, cor) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = cor; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .5, -l * .32, l, 0); g.quadraticCurveTo(l * .5, l * .32, 0, 0); g.fill(); g.restore(); }; for (let i = 0; i < 46; i++) { const t = sorte(0, 1); folha(t * 520, 138 + Math.sin(t * 6) * 16, sorte(44, 84), sorte(-2.6, .6), ['#3a7a78', '#2a5a6a', '#5a9a88'][i % 3]); }
    g.fillStyle = 'rgba(4,6,24,.3)'; g.fillRect(296, 150, 8, 36); forma(c, [[-16, -10], [16, -10], [84, 50], [106, 140], [84, 224], [20, 268], [-44, 250], [-98, 176], [-104, 90], [-70, 30]], c.reta(190, 0, 410, 0, [[0, '#e8d0a8'], [.5, '#b08a70'], [1, '#54405c']]), { x: 300, y: 178, fio: 'rgba(255,232,190,.5)', grosso: 3 });
    c.com({ lineCap: 'round' }, () => { for (let i = 0; i < 11; i++) { const y = 210 + i * 20, w = 96 * Math.sin((i + 1.6) / 13 * Math.PI); g.strokeStyle = i % 2 ? 'rgba(90,60,70,.5)' : 'rgba(255,240,210,.5)'; g.lineWidth = 5; g.beginPath(); g.moveTo(300 - w, y); g.quadraticCurveTo(300, y + 26, 300 + w, y - 2); g.stroke(); } }); g.fillStyle = '#1c1024'; g.beginPath(); g.ellipse(318, 400, 20, 15, .2, 0, c.TAU); g.fill();
    // As vespas viram estrelas pelo caminho.
    for (const [x, y, s, a] of [[420, 420, 1.2, -.4], [486, 330, 1, -.7], [560, 390, .9, -.3], [612, 300, .72, -.6], [650, 350, .5, -.5]]) { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.fillStyle = 'rgba(220,234,255,.6)'; for (const l of [-1, 1]) { g.beginPath(); g.ellipse(-4, l * 15 - 4, 10, 22, l * .5, 0, c.TAU); g.fill(); } g.fillStyle = '#ffc850'; g.beginPath(); g.ellipse(-18, 0, 20, 10, 0, 0, c.TAU); g.fill(); g.strokeStyle = '#2a1430'; g.lineWidth = 5; for (const k of [-26, -14]) { g.beginPath(); g.moveTo(k, -8); g.lineTo(k, 8); g.stroke(); } g.fillStyle = '#4a2440'; g.beginPath(); g.arc(8, 0, 9, 0, c.TAU); g.arc(22, 0, 7, 0, c.TAU); g.fill(); g.restore(); }
    c.fim(.45); } },
};
export const CENAS_DO_CEU = cenasDoCeu;
