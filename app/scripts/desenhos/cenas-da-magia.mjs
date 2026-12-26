/**
 * As cenas de "O que é magia" (ADR-031, seção 34), pintadas em código: o prisma, as cinco peças, seis costumes e a mesma vela em quatro usos.
 * Os raios fortes do prisma são da página, para acender um de cada vez; aqui eles são só um véu. Nenhuma arte de terceiros.
 */
const DOURADO = '#e8c37a', NOITE = [[0, '#080a24'], [.45, '#1b2158'], [.75, '#4a3f86'], [1, '#8a6aa8']];
const caminho = (g, pontos) => { g.beginPath(); pontos.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); };
/** Uma pessoa pequena, de costas, com roupa comprida. */
const pessoa = (c, x, y, h, cor, luz) => { const { g } = c; g.fillStyle = c.reta(x - h * .2, 0, x + h * .2, 0, [[0, c.css(c.mistura(cor, '#05060f', .55))], [.6, cor], [1, luz]]); g.beginPath(); g.moveTo(x - h * .07, y - h * .8); g.bezierCurveTo(x - h * .17, y - h * .7, x - h * .13, y - h * .4, x - h * .2, y); g.quadraticCurveTo(x, y + h * .03, x + h * .2, y); g.bezierCurveTo(x + h * .13, y - h * .4, x + h * .17, y - h * .7, x + h * .07, y - h * .8); g.fill(); g.fillStyle = c.css(c.mistura('#5a3a2c', '#0a0814', .3)); g.beginPath(); g.ellipse(x, y - h * .89, h * .075, h * .095, 0, 0, c.TAU); g.fill(); };
/** Um castiçal com a vela, sem depender de peça pronta. */
const vela = (c, x, y, h, { cor = '#f2e6cc', acesa = true, chama = .42, prato = true } = {}) => {
  const { g } = c, l = h * .17, sombra = c.css(c.mistura(cor, '#2a1a30', .5));
  if (prato) { g.fillStyle = c.reta(x - h * .36, 0, x + h * .36, 0, [[0, '#4a3214'], [.35, '#f3d68e'], [.6, '#b98a3c'], [1, '#3a260e']]); g.beginPath(); g.ellipse(x, y, h * .36, h * .075, 0, 0, c.TAU); g.fill(); }
  g.fillStyle = c.reta(x - l, 0, x + l, 0, [[0, sombra], [.45, cor], [.65, '#fffaf0'], [1, sombra]]); g.beginPath(); g.moveTo(x - l, y - 2); g.lineTo(x - l, y - h * .96); g.quadraticCurveTo(x, y - h * 1.04, x + l, y - h * .95); g.lineTo(x + l, y - 2); g.quadraticCurveTo(x, y + h * .05, x - l, y - 2); g.fill();
  g.beginPath(); g.moveTo(x + l * .5, y - h * .97); g.bezierCurveTo(x + l * .5, y - h * .7, x + l * .95, y - h * .74, x + l * .9, y - h * .97); g.fillStyle = '#fff6e2'; g.fill();
  g.strokeStyle = '#2a1a18'; g.lineWidth = Math.max(2, h * .018); g.beginPath(); g.moveTo(x, y - h * .98); g.lineTo(x, y - h * 1.07); g.stroke(); if (acesa) c.chama(x, y - h * 1.04, h * chama);
};
const mesaDe = (c, y, claro = '#8a5a34', escuro = '#2c160e') => { c.tabua(0, y, c.W, c.H - y, claro, escuro, 34); c.g.fillStyle = c.reta(0, y, 0, y + 26, [[0, 'rgba(255,220,170,.35)'], [1, 'rgba(255,220,170,0)']]); c.g.fillRect(0, y, c.W, 26); };
const fogos = (c, x, y, r, cor, n = 34) => { const { g, sorte, TAU } = c; c.brilho(x, y, r * 1.7, cor, .5); c.com({ globalCompositeOperation: 'lighter', lineCap: 'round' }, () => { for (let i = 0; i < n; i++) { const a = TAU * i / n + sorte(-.05, .05), q = r * sorte(.7, 1.1), fx = x + Math.cos(a) * q, fy = y + Math.sin(a) * q + q * .12; g.strokeStyle = c.css(cor, .75); g.lineWidth = r * .022; g.beginPath(); g.moveTo(x + Math.cos(a) * r * .22, y + Math.sin(a) * r * .22); g.quadraticCurveTo(x + Math.cos(a) * q * .7, y + Math.sin(a) * q * .7, fx, fy); g.stroke(); g.fillStyle = '#fffdf0'; g.beginPath(); g.arc(fx, fy, r * .022, 0, TAU); g.fill(); } }); };

const PRISMA = c => {
  const { g, W, H, sorte, css } = c;
  c.ceu([[0, '#060820'], [.4, '#141a4c'], [.72, '#3a3478'], [1, '#6a4a8a']]); c.estrelas(260, 900); for (const [x, y, w, h, cor, a] of [[820, 240, 900, 260, '#5a4ab8', .1], [260, 170, 620, 200, '#2f5ab0', .11], [900, 700, 800, 170, '#a85a9a', .09]]) c.nuvem(x, y, w, h, cor, a);
  c.morro(930, 60, 210, '#2a2c66', '#141842'); c.nevoa(960, 90, '#9a8ad0', .16); c.morro(1010, 34, 160, '#171b46', '#080a22'); c.agua(1070, H, '#2a2f72', '#090c28', 760, { forca: .7 });
  // A pedra que segura o prisma.
  g.fillStyle = c.reta(150, 770, 650, 1200, [[0, '#6a6a98'], [.4, '#35366a'], [1, '#0c0e28']]); caminho(g, [[118, 800], [200, 764], [420, 752], [610, 768], [676, 806], [700, 940], [760, 1090], [800, H], [40, H], [70, 1060], [96, 930]]); g.fill();
  for (const pts of [[[200, 764], [226, 900], [180, 1200]], [[420, 752], [440, 880], [400, 1010], [430, 1200]], [[610, 768], [570, 930], [620, 1200]]]) { g.strokeStyle = 'rgba(8,10,34,.55)'; g.lineWidth = 7; caminho(g, pts); g.stroke(); g.strokeStyle = 'rgba(190,190,240,.18)'; g.lineWidth = 3; caminho(g, pts.map(([x, y]) => [x + 6, y])); g.stroke(); }
  c.com({ globalCompositeOperation: 'lighter' }, () => { g.fillStyle = c.roda(400, 780, 300, [[0, 'rgba(220,210,255,.4)'], [1, 'rgba(220,210,255,0)']]); g.fillRect(100, 740, 620, 150); });
  // A luz que chega, de uma vez só.
  c.com({ globalCompositeOperation: 'lighter' }, () => { for (const [l, a] of [[46, .14], [24, .3], [9, .95]]) { g.fillStyle = c.reta(0, 640, 300, 540, [[0, `rgba(255,252,238,${a * .55})`], [1, `rgba(255,252,238,${a})`]]); caminho(g, [[0, 664 - l], [302, 548 - l * .5], [302, 548 + l * .5], [0, 664 + l]]); g.fill(); } });
  [[20, '#ff8a5c'], [262, '#ffd166'], [505, '#7ee0a8'], [747, '#6cc6ff'], [990, '#c79bff']].forEach(([y, cor], i) => c.com({ globalCompositeOperation: 'lighter' }, () => { g.fillStyle = c.reta(500, 0, W, 0, [[0, css(cor, .34)], [1, css(cor, .1)]]); caminho(g, [[492, 508 + i * 9], [W, y - 62], [W, y + 62], [494, 516 + i * 9]]); g.fill(); }));
  // O vidro.
  const A = [400, 330], B = [170, 770], C = [630, 770], D = [470, 300], E = [716, 734];
  g.fillStyle = c.reta(400, 330, 716, 760, [[0, 'rgba(190,200,255,.5)'], [.5, 'rgba(120,130,220,.3)'], [1, 'rgba(230,220,255,.42)']]); caminho(g, [A, D, E, C]); g.closePath(); g.fill();
  g.fillStyle = c.reta(170, 770, 560, 380, [[0, 'rgba(150,170,255,.42)'], [.45, 'rgba(240,244,255,.2)'], [.6, 'rgba(110,120,210,.3)'], [1, 'rgba(255,255,255,.5)']]); caminho(g, [A, B, C]); g.closePath(); g.fill();
  c.com({ globalCompositeOperation: 'lighter' }, () => { ['#ff8a5c', '#ffd166', '#7ee0a8', '#6cc6ff', '#c79bff'].forEach((cor, i) => { g.fillStyle = css(cor, .36); caminho(g, [[298, 548], [492, 506 + i * 10], [494, 516 + i * 10]]); g.fill(); }); g.fillStyle = 'rgba(255,255,255,.14)'; caminho(g, [[400, 352], [226, 690], [300, 690], [418, 420]]); g.fill(); });
  g.lineJoin = 'round'; for (const [l, cor] of [[9, 'rgba(180,190,255,.25)'], [3.5, 'rgba(250,250,255,.92)']]) { g.lineWidth = l; g.strokeStyle = cor; caminho(g, [A, B, C]); g.closePath(); g.stroke(); caminho(g, [A, D, E, C]); g.stroke(); }
  c.brilho(300, 547, 110, '#fffbe8', .8); c.brilho(494, 526, 120, '#ffffff', .6); c.brilho(400, 332, 60, '#dfe6ff', .7); for (let i = 0; i < 26; i++) { const x = sorte(20, 280), y = 662 - x * .39 + sorte(-26, 26); c.brilho(x, y, sorte(5, 13), '#fff4d0', .7); } c.fim(.5);
};

const PECAS_DA_MAGIA = {
  intencao: c => {
    const { g, W, H } = c; c.ceu(NOITE, H * .82); c.estrelas(170, 520); c.nuvem(300, 520, 700, 90, '#a88ad0', .14); c.nuvem(880, 470, 620, 70, '#d09ac0', .14);
    c.com({ globalCompositeOperation: 'lighter' }, () => { for (const [a, l] of [[0, 210], [Math.PI / 2, 210], [Math.PI / 4, 92], [-Math.PI / 4, 92]]) { g.save(); g.translate(770, 220); g.rotate(a); g.fillStyle = c.reta(-l, 0, l, 0, [[0, 'rgba(255,240,200,0)'], [.5, 'rgba(255,252,235,1)'], [1, 'rgba(255,240,200,0)']]); caminho(g, [[-l, 0], [0, -7], [l, 0], [0, 7]]); g.fill(); g.restore(); } }); c.brilho(770, 220, 300, '#ffe6a8', .75); c.brilho(770, 220, 70, '#ffffff', 1);
    c.morro(610, 60, 230, '#4a4688', '#2a2c64'); c.morro(690, 36, 170, '#2c2f6c', '#161a44'); c.nevoa(690, 60, '#c8b0e8', .16);
    g.fillStyle = c.reta(0, 640, 0, H, [[0, '#20264f'], [1, '#090b20']]); g.beginPath(); g.moveTo(0, H); g.lineTo(0, 800); g.bezierCurveTo(200, 770, 290, 668, 420, 660); g.bezierCurveTo(600, 652, 720, 800, W, 836); g.lineTo(W, H); g.fill();
    g.fillStyle = c.reta(0, 660, 0, H, [[0, 'rgba(255,226,160,.7)'], [1, 'rgba(255,200,120,.12)']]); g.beginPath(); g.moveTo(424, 668); g.bezierCurveTo(470, 730, 330, 770, 420, 830); g.bezierCurveTo(470, 860, 430, 880, 400, H); g.lineTo(610, H); g.bezierCurveTo(600, 850, 480, 830, 470, 790); g.bezierCurveTo(450, 740, 500, 720, 440, 668); g.fill();
    c.grama(0, W, 760, H, 900, 22, '#5a68a0', '#141a40'); pessoa(c, 426, 672, 210, '#7a3f5c', '#ffcf9a'); g.strokeStyle = '#a8606a'; g.lineWidth = 17; g.lineCap = 'round'; caminho(g, [[442, 534], [488, 474]]); g.stroke(); c.brilho(500, 462, 60, '#ffe6a8', .7); c.fim(.6);
  },
  simbolo: c => {
    const { g } = c; c.ceu([[0, '#1c1030'], [.6, '#3c1f44'], [1, '#4a2638']], 520); c.brilho(600, 330, 520, '#ffb46a', .5); mesaDe(c, 500);
    g.fillStyle = c.reta(230, 0, 970, 0, [[0, '#4a1830'], [.5, '#a03a54'], [1, '#421428']]); caminho(g, [[270, 560], [930, 560], [1040, 850], [160, 850]]); g.fill(); g.strokeStyle = DOURADO; g.lineWidth = 6; caminho(g, [[292, 578], [908, 578], [1006, 832], [194, 832]]); g.closePath(); g.stroke();
    c.com({ globalCompositeOperation: 'lighter' }, () => { for (const [r, a] of [[250, .5], [310, .28], [370, .16]]) { g.strokeStyle = `rgba(255,214,140,${a})`; g.lineWidth = 3; g.beginPath(); g.arc(600, 400, r, 0, c.TAU); g.stroke(); } for (let i = 0; i < 24; i++) { const a = c.TAU * i / 24, q = i % 2 ? 268 : 290; g.strokeStyle = 'rgba(255,224,160,.5)'; g.lineWidth = 4; caminho(g, [[600 + Math.cos(a) * 254, 400 + Math.sin(a) * 254], [600 + Math.cos(a) * q, 400 + Math.sin(a) * q]]); g.stroke(); } });
    c.brilho(600, 440, 330, '#ffd890', .8); c.peca('anel', 600, 690, 330, { sombra: .6 }); c.peca('chave', 320, 810, 190, { gira: -30, sombra: 0 }); c.peca('figa', 880, 800, 150, { gira: 10 }); c.vagalumes(16, 260, 130, 940, 560); c.fim(.7);
  },
  gesto: c => {
    const { g } = c; c.ceu([[0, '#0c1636'], [.6, '#1d3260'], [1, '#2c4470']], 540); c.brilho(300, 300, 460, '#ffb46a', .42); mesaDe(c, 520, '#7a5236', '#24140e');
    vela(c, 270, 740, 260); c.fumaca([[270, 380], [250, 280], [310, 180], [280, 70]], 60, '#e8d8c0', .08);
    // A bacia, com a água ainda mexida.
    g.fillStyle = 'rgba(4,4,14,.5)'; g.beginPath(); g.ellipse(700, 806, 270, 40, 0, 0, c.TAU); g.fill(); g.fillStyle = c.reta(450, 0, 950, 0, [[0, '#1c3a52'], [.35, '#7fb6c8'], [.55, '#4a87a0'], [1, '#12283c']]); g.beginPath(); g.moveTo(440, 610); g.bezierCurveTo(450, 740, 560, 806, 700, 806); g.bezierCurveTo(840, 806, 950, 740, 960, 610); g.fill();
    g.fillStyle = '#d8eef2'; g.beginPath(); g.ellipse(700, 610, 262, 62, 0, 0, c.TAU); g.fill(); g.fillStyle = c.roda(660, 600, 260, [[0, '#7fd0e6'], [.6, '#2f7da6'], [1, '#164a72']]); g.beginPath(); g.ellipse(700, 612, 244, 52, 0, 0, c.TAU); g.fill(); g.strokeStyle = 'rgba(240,252,255,.75)'; for (const r of [40, 92, 150, 206]) { g.lineWidth = 4 - r / 80; g.beginPath(); g.ellipse(700, 612, r, r * .21, 0, 0, c.TAU); g.stroke(); }
    for (const [x, y, s] of [[700, 420, 24], [664, 300, 17], [736, 220, 14], [702, 520, 12]]) { g.fillStyle = c.roda(x - s * .3, y, s * 1.4, [[0, '#ffffff'], [.5, '#9fe0f4'], [1, '#3a8ab4']]); g.beginPath(); g.moveTo(x, y - s * 1.7); g.bezierCurveTo(x + s * .3, y - s * .8, x + s, y - s * .2, x + s, y + s * .3); g.arc(x, y + s * .3, s, 0, Math.PI); g.bezierCurveTo(x - s, y - s * .2, x - s * .3, y - s * .8, x, y - s * 1.7); g.fill(); c.brilho(x, y, s * 3, '#bfeaff', .4); }
    c.peca('fita', 1040, 830, 220, { gira: -6 }); c.fim(.65);
  },
  palavra: c => {
    const { g, H } = c; c.ceu([[0, '#0a0c2c'], [.5, '#2a2562'], [.85, '#8a4a7a'], [1, '#e08a6a']]); c.estrelas(130, 480, 420); c.morro(720, 40, 200, '#3a2c66', '#171436'); c.nuvem(900, 600, 700, 60, '#ffb0a0', .16);
    c.com({ globalCompositeOperation: 'lighter', lineCap: 'round' }, () => { for (let i = 0; i < 8; i++) { const r = 90 + i * 84; for (const [l, a] of [[16, .1], [5, .8]]) { g.strokeStyle = `rgba(255,214,140,${a * (1 - i / 9)})`; g.lineWidth = l; g.beginPath(); g.arc(468, 478, r, -.52 + i * .018, .4 - i * .018); g.stroke(); } } }); c.brilho(480, 478, 210, '#ffdf9a', .8);
    // O perfil de quem fala: testa, nariz, boca aberta, queixo.
    g.fillStyle = c.reta(0, 0, 500, 0, [[0, '#080818'], [.7, '#1b1636'], [1, '#5a3448']]); g.beginPath(); g.moveTo(0, H); g.lineTo(0, 760); g.bezierCurveTo(70, 730, 130, 716, 150, 660); g.bezierCurveTo(160, 620, 120, 580, 96, 500); g.bezierCurveTo(50, 340, 130, 170, 290, 168); g.bezierCurveTo(380, 168, 424, 220, 430, 280); g.bezierCurveTo(432, 312, 424, 330, 434, 352); g.bezierCurveTo(448, 384, 478, 404, 482, 420); g.bezierCurveTo(484, 434, 462, 438, 452, 440); g.bezierCurveTo(450, 452, 466, 458, 462, 468); g.bezierCurveTo(456, 476, 430, 474, 416, 480); g.bezierCurveTo(430, 490, 452, 496, 452, 508); g.bezierCurveTo(450, 520, 440, 520, 444, 534); g.bezierCurveTo(450, 570, 420, 590, 370, 588); g.bezierCurveTo(330, 588, 310, 610, 312, 660); g.bezierCurveTo(316, 730, 420, 740, 500, 800); g.bezierCurveTo(540, 830, 560, 870, 566, H); g.fill();
    g.strokeStyle = 'rgba(255,190,140,.75)'; g.lineWidth = 4; g.beginPath(); g.moveTo(380, 196); g.bezierCurveTo(420, 226, 430, 260, 430, 284); g.bezierCurveTo(432, 312, 424, 330, 434, 352); g.bezierCurveTo(448, 384, 478, 404, 482, 420); g.bezierCurveTo(484, 434, 462, 438, 452, 440); g.stroke(); c.vagalumes(20, 540, 260, 1160, 640); c.fim(.6);
  },
  momento: c => {
    const { g, W, H } = c; c.ceu([[0, '#070920'], [.6, '#1a2056'], [1, '#3a3a7c']], 720); c.estrelas(210, 600); c.lua(210, 190, 74); c.morro(640, 50, 200, '#262b62', '#141840'); c.nevoa(660, 60, '#8a90d8', .16); g.fillStyle = c.reta(0, 680, 0, H, [[0, '#1d2550'], [1, '#080b1e']]); g.fillRect(0, 690, W, H - 690);
    // Uma porta aberta no meio do campo: do outro lado já amanhece.
    const vao = m => { g.beginPath(); g.moveTo(440 - m, 760); g.lineTo(440 - m, 360); g.bezierCurveTo(440 - m, 130 - m, 800 + m, 130 - m, 800 + m, 360); g.lineTo(800 + m, 760); g.closePath(); };
    c.brilho(620, 480, 560, '#ffc88a', .6); vao(44); g.fillStyle = c.reta(396, 0, 844, 0, [[0, '#2a2c5a'], [.3, '#8a88b8'], [.7, '#5a5a90'], [1, '#1c1e44']]); g.fill();
    g.save(); vao(0); g.clip(); g.fillStyle = c.reta(0, 200, 0, 760, [[0, '#6a8ad8'], [.4, '#f0a8b0'], [.62, '#ffe0a0'], [1, '#ffd080']]); g.fillRect(400, 100, 440, 680); c.brilho(620, 560, 260, '#fff6d0', 1); g.fillStyle = '#fffbe6'; g.beginPath(); g.arc(620, 566, 46, 0, c.TAU); g.fill(); c.morro(620, 22, 90, '#c88a7a', '#8a6a6a', { x0: 400, x1: 840, pe: 780 }); c.morro(680, 14, 70, '#8aa060', '#4a6a40', { x0: 400, x1: 840, pe: 780 }); g.restore();
    g.strokeStyle = 'rgba(255,232,180,.9)'; g.lineWidth = 5; vao(2); g.stroke(); g.strokeStyle = 'rgba(16,18,50,.6)'; for (const y of [420, 520, 620, 710]) for (const x of [396, 802]) { caminho(g, [[x, y], [x + 42, y]]); g.stroke(); }
    c.com({ globalCompositeOperation: 'lighter' }, () => { g.fillStyle = c.reta(0, 760, 0, H, [[0, 'rgba(255,214,140,.7)'], [1, 'rgba(255,190,110,.06)']]); caminho(g, [[440, 760], [800, 760], [960, H], [280, H]]); g.fill(); }); c.grama(0, 430, 700, H, 700, 34, '#5a70a8', '#10163a'); c.grama(810, W, 700, H, 700, 34, '#7a78a0', '#10163a'); c.grama(430, 810, 780, H, 260, 26, '#ffd890', '#4a4460'); c.vagalumes(18, 60, 560, 1140, 860); c.fim(.6);
  },
};

const COSTUMES_DO_DIA = {
  vela: c => {
    const { g, W, sorte } = c; c.ceu([[0, '#2a1240'], [.7, '#6a2a58'], [1, '#8a3a58']]); for (let i = 0; i < 20; i++) c.brilho(sorte(0, W), sorte(0, 330), sorte(24, 60), ['#ffb46a', '#ff8ab0', '#8ab4ff'][i % 3], .35); mesaDe(c, 480, '#a87a5a', '#3c1c20');
    g.fillStyle = '#f4ead8'; g.beginPath(); g.ellipse(400, 540, 270, 38, 0, 0, c.TAU); g.fill(); g.fillStyle = c.reta(200, 0, 600, 0, [[0, '#6a3420'], [.45, '#b87848'], [1, '#5a2818']]); g.beginPath(); g.moveTo(200, 370); g.lineTo(200, 520); g.quadraticCurveTo(400, 572, 600, 520); g.lineTo(600, 370); g.fill();
    g.fillStyle = c.reta(200, 0, 600, 0, [[0, '#d8a0b0'], [.45, '#fff0f0'], [1, '#c88a9c']]); g.beginPath(); g.moveTo(200, 370); for (let i = 0; i < 8; i++) { const x = 200 + i * 50; g.quadraticCurveTo(x + 4, 440 + (i % 3) * 16, x + 25, 436 + (i % 3) * 14); g.quadraticCurveTo(x + 46, 430, x + 50, 392); } g.lineTo(600, 370); g.fill(); g.fillStyle = '#fff6f2'; g.beginPath(); g.ellipse(400, 370, 200, 46, 0, 0, c.TAU); g.fill();
    for (const [x, y] of [[345, 352], [455, 352], [290, 366], [510, 366], [400, 384]]) { g.fillStyle = c.reta(x - 9, 0, x + 9, 0, [[0, '#4a7ac8'], [.5, '#cfe4ff'], [1, '#3a62a8']]); g.fillRect(x - 9, y - 96, 18, 96); c.chama(x, y - 98, 44); } c.fim(.6);
  },
  branco: c => {
    const { g, W, H, sorte } = c; c.ceu([[0, '#060a2a'], [.7, '#1c2a68'], [1, '#4a4a90']], 340); c.estrelas(70, 200); fogos(c, 200, 120, 96, '#ffd27a'); fogos(c, 430, 84, 74, '#ff8aa8'); fogos(c, 630, 140, 104, '#8ad0ff'); c.agua(336, 500, '#3a4a98', '#16225a', 420, { forca: 1.2 });
    g.fillStyle = c.reta(0, 480, 0, H, [[0, '#c8b89a'], [1, '#6a5a58']]); g.beginPath(); g.moveTo(0, 500); g.bezierCurveTo(200, 470, 520, 520, W, 478); g.lineTo(W, H); g.lineTo(0, H); g.fill(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 9; g.beginPath(); g.moveTo(0, 498); g.bezierCurveTo(200, 468, 520, 518, W, 476); g.stroke();
    for (let i = 0; i < 12; i++) { const x = sorte(40, 760), y = sorte(400, 470); g.fillStyle = '#ffffff'; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + Math.cos(k * 1.257) * 7, y + Math.sin(k * 1.257) * 3.4, 6, 3.2, 0, 0, c.TAU); g.fill(); } }
    for (const [x, y, h] of [[250, 540, 190], [350, 556, 206], [450, 548, 172], [610, 530, 180]]) pessoa(c, x, y, h, '#dfe2f0', '#ffffff'); c.fim(.5);
  },
  madeira: c => {
    const { g, W, H } = c; c.tabua(0, 0, W, H, '#9a6238', '#4a2816', 70); g.strokeStyle = 'rgba(20,8,4,.7)'; g.lineWidth = 7; for (const x of [198, 602]) { caminho(g, [[x, 0], [x, H]]); g.stroke(); } for (const [x, y, r] of [[110, 430, 34], [690, 150, 28]]) for (let i = 5; i > 0; i--) { g.strokeStyle = 'rgba(40,16,8,.6)'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, r * i / 4, r * i / 2.6, .1, 0, c.TAU); g.stroke(); }
    c.brilho(400, 300, 380, '#ffc070', .4); c.com({ globalCompositeOperation: 'lighter' }, () => { [[290, 390], [400, 300], [510, 210]].forEach(([x, y], i) => { for (const [r, a] of [[26, .95], [54, .6], [84, .35], [116, .18]]) { g.strokeStyle = `rgba(255,226,160,${a})`; g.lineWidth = 7 - r / 22; g.beginPath(); g.arc(x, y, r, 0, c.TAU); g.stroke(); } c.brilho(x, y, 80, '#fff0c0', .6 + i * .15); }); }); c.fim(.75);
  },
  moeda: c => {
    const { g, W, sorte } = c; c.ceu([[0, '#0a1a3c'], [.7, '#2a5a8a'], [1, '#5a90a8']]); c.pedras(0, 0, W, 330, 74, '#5a6a90', '#1a2246'); c.brilho(400, 200, 340, '#9ad8ff', .35);
    c.com({ globalCompositeOperation: 'lighter', lineCap: 'round' }, () => { for (let i = 0; i < 46; i++) { const l = i % 2 ? 1 : -1, k = sorte(20, 190); g.strokeStyle = `rgba(200,236,255,${sorte(.12, .45)})`; g.lineWidth = sorte(1.5, 5); g.beginPath(); g.moveTo(400, 190); g.quadraticCurveTo(400 + l * k * .6, 90 + k * .3, 400 + l * k, 400); g.stroke(); } });
    g.fillStyle = c.reta(60, 0, 740, 0, [[0, '#3a4468'], [.45, '#aab2cc'], [1, '#2a3252']]); g.beginPath(); g.moveTo(50, 400); g.bezierCurveTo(80, 560, 240, 590, 400, 590); g.bezierCurveTo(560, 590, 720, 560, 750, 400); g.fill(); g.fillStyle = '#d4d9e8'; g.beginPath(); g.ellipse(400, 400, 350, 66, 0, 0, c.TAU); g.fill(); g.fillStyle = c.roda(400, 400, 330, [[0, '#8fe0ec'], [.6, '#2f8aac'], [1, '#175676']]); g.beginPath(); g.ellipse(400, 404, 324, 54, 0, 0, c.TAU); g.fill();
    const moeda = (x, y, r, k) => { g.fillStyle = c.roda(x - r * .3, y - r * .3 * k, r * 1.5, [[0, '#fff6c8'], [.5, '#f0bc4a'], [1, '#8a5a18']]); g.beginPath(); g.ellipse(x, y, r, r * k, 0, 0, c.TAU); g.fill(); g.strokeStyle = 'rgba(110,64,12,.7)'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(x, y, r * .74, r * .74 * k, 0, 0, c.TAU); g.stroke(); };
    for (let i = 0; i < 16; i++) moeda(sorte(140, 660), sorte(388, 436), 15, .36); [[640, 60, .3], [590, 110, .6], [536, 178, .95]].forEach(([x, y, k], i) => { c.brilho(x, y, 90, '#ffd870', .3 + i * .25); moeda(x, y, 24 + i * 7, k); }); c.fim(.55);
  },
  camisa: c => {
    const { g, W, H, sorte } = c; c.ceu([[0, '#0a1230'], [.6, '#1c3a5c'], [1, '#2a6a58']]); for (const x of [90, 230, 570, 710]) c.brilho(x, 70, 150, '#eaf4ff', .8); for (let i = 0; i < 260; i++) { g.fillStyle = ['#e8c37a', '#6cc6ff', '#dfe2f0', '#c85a5a'][i % 4]; g.globalAlpha = .5; g.beginPath(); g.arc(sorte(0, W), sorte(200, 330), 4, 0, c.TAU); g.fill(); } g.globalAlpha = 1; g.fillStyle = c.reta(0, 330, 0, H, [[0, '#2f8a54'], [1, '#0f3a28']]); g.fillRect(0, 330, W, H - 330); c.nevoa(340, 50, '#cfe8ff', .16);
    const corpo = () => { g.beginPath(); g.moveTo(316, 120); g.quadraticCurveTo(400, 176, 484, 120); g.lineTo(630, 186); g.lineTo(588, 316); g.lineTo(530, 288); g.lineTo(540, 552); g.quadraticCurveTo(400, 574, 260, 552); g.lineTo(270, 288); g.lineTo(212, 316); g.lineTo(170, 186); g.closePath(); };
    g.save(); corpo(); g.clip(); g.fillStyle = '#23479a'; g.fillRect(150, 90, 500, 500); g.fillStyle = '#e8c04a'; for (let x = 176; x < 640; x += 92) g.fillRect(x, 90, 40, 500); g.fillStyle = c.reta(170, 0, 630, 0, [[0, 'rgba(4,6,20,.6)'], [.4, 'rgba(255,255,255,.14)'], [.7, 'rgba(4,6,20,.06)'], [1, 'rgba(4,6,20,.6)']]); g.fillRect(150, 90, 500, 500); g.restore();
    g.strokeStyle = '#f6f0dc'; g.lineWidth = 12; g.beginPath(); g.moveTo(316, 120); g.quadraticCurveTo(400, 176, 484, 120); g.stroke(); g.strokeStyle = '#d8dce8'; g.lineWidth = 7; g.beginPath(); g.moveTo(330, 118); g.lineTo(400, 74); g.lineTo(470, 118); g.stroke(); g.beginPath(); g.arc(400, 52, 20, Math.PI * .5, Math.PI * 1.9, true); g.stroke();
    g.fillStyle = '#ffffff'; g.strokeStyle = '#14285c'; g.lineWidth = 7; g.lineJoin = 'round'; caminho(g, [[318, 270], [352, 244], [368, 244], [368, 440], [336, 440], [336, 288], [318, 296]]); g.closePath(); g.fill(); g.stroke(); g.lineWidth = 46; g.beginPath(); g.ellipse(446, 342, 36, 78, 0, 0, c.TAU); g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 32; g.stroke(); c.brilho(400, 330, 330, '#ffe9a8', .28); c.fim(.6);
  },
  mala: c => {
    const { g, W, H } = c; c.pedras(0, 0, W, H, 90, '#6a5078', '#2a1c3c'); g.fillStyle = '#4a2a1c'; g.fillRect(222, 46, 356, 470); g.save(); g.beginPath(); g.rect(246, 70, 308, 446); g.clip(); g.fillStyle = c.reta(0, 70, 0, 516, [[0, '#7ab0e8'], [.5, '#ffd9b0'], [1, '#ffe9b8']]); g.fillRect(246, 70, 308, 446); c.brilho(400, 330, 240, '#fff4cc', .9); c.morro(380, 24, 80, '#a89ac0', '#7a8a90', { x0: 246, x1: 554, pe: 516 }); g.fillStyle = '#e8c898'; caminho(g, [[396, 384], [410, 384], [500, 516], [320, 516]]); g.fill(); g.restore();
    g.fillStyle = c.reta(554, 0, 690, 0, [[0, '#8a4a2a'], [1, '#4a2214']]); caminho(g, [[554, 70], [690, 22], [690, 572], [554, 516]]); g.fill(); g.strokeStyle = 'rgba(20,8,6,.6)'; g.lineWidth = 6; caminho(g, [[578, 104], [666, 76], [666, 270], [578, 280]]); g.closePath(); g.stroke(); caminho(g, [[578, 316], [666, 312], [666, 520], [578, 486]]); g.closePath(); g.stroke(); g.fillStyle = DOURADO; g.beginPath(); g.arc(574, 300, 10, 0, c.TAU); g.fill();
    mesaDe(c, 516, '#7a5a6a', '#241426'); c.com({ globalCompositeOperation: 'lighter' }, () => { g.fillStyle = c.reta(0, 516, 0, H, [[0, 'rgba(255,224,160,.65)'], [1, 'rgba(255,224,160,.1)']]); caminho(g, [[246, 516], [554, 516], [650, H], [150, H]]); g.fill(); });
    pessoa(c, 330, 548, 300, '#5a3a78', '#ffd0a0'); pessoa(c, 440, 552, 324, '#2f6a78', '#ffe0b0'); g.strokeStyle = '#2f6a78'; g.lineWidth = 24; g.lineCap = 'round'; g.beginPath(); g.moveTo(412, 330); g.quadraticCurveTo(370, 372, 316, 356); g.stroke();
    g.fillStyle = c.reta(500, 0, 630, 0, [[0, '#6a2a24'], [.4, '#c8603c'], [1, '#5a201c']]); g.beginPath(); g.roundRect(496, 440, 134, 122, 12); g.fill(); g.strokeStyle = '#f0c890'; g.lineWidth = 6; caminho(g, [[522, 442], [522, 560]]); g.stroke(); caminho(g, [[604, 442], [604, 560]]); g.stroke(); g.strokeStyle = '#3a1812'; g.lineWidth = 9; g.beginPath(); g.moveTo(540, 440); g.quadraticCurveTo(563, 404, 586, 440); g.stroke(); c.fim(.6);
  },
};

/** A mesma vela, no mesmo lugar, em quatro mundos. */
const VELAS = c => {
  const { g, W, H, sorte } = c, l = W / 4;
  const mundo = (i, cores, pintar) => { const x = i * l; g.save(); g.beginPath(); g.rect(x, 0, l, H); g.clip(); g.fillStyle = c.reta(0, 0, 0, H, cores); g.fillRect(x, 0, l, H); pintar(x + l / 2, x); g.restore(); };
  mundo(0, [[0, '#120a34'], [.6, '#3a1f6a'], [1, '#1a0f34']], m => { c.estrelas(40, 300, m - l / 2, m + l / 2); c.com({ globalCompositeOperation: 'lighter' }, () => { for (const [r, a] of [[118, .8], [134, .4]]) { g.strokeStyle = `rgba(206,170,255,${a})`; g.lineWidth = 4; g.beginPath(); g.arc(m, 330, r, 0, c.TAU); g.stroke(); } g.lineWidth = 3; g.strokeStyle = 'rgba(232,206,255,.55)'; caminho(g, Array.from({ length: 7 }, (_, i) => [m + Math.cos(i * Math.PI / 3 - Math.PI / 2) * 118, 330 + Math.sin(i * Math.PI / 3 - Math.PI / 2) * 118])); g.stroke(); }); });
  mundo(1, [[0, '#3a1c10'], [.55, '#a8682c'], [1, '#4a2614']], m => { g.fillStyle = c.reta(0, 90, 0, 560, [[0, '#c89a58'], [1, '#8a5424']]); g.beginPath(); g.moveTo(m - 104, 600); g.lineTo(m - 104, 270); g.quadraticCurveTo(m - 100, 130, m, 74); g.quadraticCurveTo(m + 100, 130, m + 104, 270); g.lineTo(m + 104, 600); g.fill(); c.com({ globalCompositeOperation: 'lighter' }, () => { for (let i = 0; i < 18; i++) { const a = c.TAU * i / 18; g.strokeStyle = 'rgba(255,240,190,.3)'; g.lineWidth = 7; caminho(g, [[m + Math.cos(a) * 60, 310 + Math.sin(a) * 60], [m + Math.cos(a) * 128, 310 + Math.sin(a) * 128]]); g.stroke(); } }); });
  mundo(2, [[0, '#0e1420'], [.6, '#2c3846'], [1, '#12161e']], (m, x) => { c.nuvem(m, 140, 260, 80, '#8a98a8', .2); g.strokeStyle = 'rgba(180,200,216,.35)'; g.lineWidth = 2; for (let i = 0; i < 50; i++) { const a = sorte(x, x + l), b = sorte(0, 560); caminho(g, [[a, b], [a - 10, b + 34]]); g.stroke(); } });
  mundo(3, [[0, '#4a0c18'], [.6, '#a01e2c'], [1, '#3a0a14']], (m, x) => { for (let i = 0; i < 9; i++) { const a = x + i * l / 9; g.fillStyle = c.reta(a, 0, a + l / 9, 0, [[0, 'rgba(30,2,8,.7)'], [.5, 'rgba(255,110,100,.28)'], [1, 'rgba(30,2,8,.7)']]); g.fillRect(a, 0, l / 9, H); } c.com({ globalCompositeOperation: 'lighter' }, () => { g.fillStyle = c.reta(0, 0, 0, 640, [[0, 'rgba(255,244,214,.55)'], [1, 'rgba(255,244,214,.06)']]); caminho(g, [[m - 24, 0], [m + 24, 0], [m + 140, 640], [m - 140, 640]]); g.fill(); }); });
  mesaDe(c, 570, '#6a4632', '#1e100c'); for (let i = 1; i < 4; i++) { g.fillStyle = c.reta(i * l - 5, 0, i * l + 5, 0, [[0, '#5a3a14'], [.5, '#f6d68c'], [1, '#5a3a14']]); g.fillRect(i * l - 4, 0, 8, H); }
  vela(c, l * .5, 640, 230); vela(c, l * 1.5, 640, 230); c.peca('flores', l * 1.78, 690, 96); vela(c, l * 2.5, 640, 230, { acesa: false }); c.fumaca([[l * 2.5, 396], [l * 2.46, 320], [l * 2.56, 230], [l * 2.5, 110]], 52, '#c8d4de', .3);
  // No palco, a vela some: fica a chama, no ar, sobre a cartola.
  const p = l * 3.5; g.fillStyle = c.reta(p - 90, 0, p + 90, 0, [[0, '#05050c'], [.5, '#3a3a4c'], [1, '#05050c']]); g.beginPath(); g.ellipse(p, 660, 104, 22, 0, 0, c.TAU); g.fill(); g.fillRect(p - 66, 560, 132, 100); g.fillStyle = '#c0283c'; g.fillRect(p - 66, 628, 132, 18); g.beginPath(); g.ellipse(p, 560, 66, 14, 0, 0, c.TAU); g.fillStyle = '#1a0a14'; g.fill(); c.chama(p, 400, 96); c.vagalumes(16, l * 3.15, 250, l * 3.85, 550, '#fff0b0');
};

const quadroDe = (w, h, pintar) => ({ w, h, pintar });
export const CENAS_DA_MAGIA = {
  prisma: quadroDe(1200, 1200, PRISMA), velas: quadroDe(1200, 720, VELAS),
  ...Object.fromEntries(Object.entries(PECAS_DA_MAGIA).map(([id, pintar]) => [`peca-${id}`, quadroDe(1200, 900, pintar)])),
  ...Object.fromEntries(Object.entries(COSTUMES_DO_DIA).map(([id, pintar]) => [`costume-${id}`, quadroDe(800, 600, pintar)])),
};
