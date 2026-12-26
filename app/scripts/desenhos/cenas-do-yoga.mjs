/**
 * As cenas do Yoga (ADR-031, seção 37), pintadas em código: a montanha dos oito passos, uma cena para cada passo e o amanhecer da saudação ao Sol.
 * A pessoa, a vela, a mesa e o traço vêm de `cenas-da-magia.mjs`, no mesmo bloco. Na saudação, o Sol e a figura são da página. Nenhuma arte de terceiros.
 */
const AURORA_DO_YOGA = [[0, '#141a4e'], [.4, '#4a3f8a'], [.7, '#c8718a'], [.88, '#f6b27a'], [1, '#ffe0a0']];
/** Alguém sentado de pernas cruzadas, de frente. `x, y` é o meio do chão, e `h`, a altura. */
const corpoSentado = (g, x, y, h) => {
  g.beginPath(); g.moveTo(x - h * .055, y - h * .74); g.bezierCurveTo(x - h * .06, y - h * .68, x - h * .2, y - h * .68, x - h * .23, y - h * .58); g.bezierCurveTo(x - h * .29, y - h * .4, x - h * .33, y - h * .26, x - h * .36, y - h * .17);
  g.bezierCurveTo(x - h * .52, y - h * .16, x - h * .58, y - h * .06, x - h * .46, y - h * .01); g.bezierCurveTo(x - h * .2, y + h * .03, x + h * .2, y + h * .03, x + h * .46, y - h * .01); g.bezierCurveTo(x + h * .58, y - h * .06, x + h * .52, y - h * .16, x + h * .36, y - h * .17);
  g.bezierCurveTo(x + h * .33, y - h * .26, x + h * .29, y - h * .4, x + h * .23, y - h * .58); g.bezierCurveTo(x + h * .2, y - h * .68, x + h * .06, y - h * .68, x + h * .055, y - h * .74); g.closePath();
};
const cabecaSentada = (g, x, y, h) => { g.beginPath(); g.ellipse(x, y - h * .85, h * .092, h * .118, 0, 0, Math.PI * 2); g.ellipse(x, y - h * .975, h * .042, h * .04, 0, 0, Math.PI * 2); };
const sentado = (c, x, y, h, cor, luz, pele = '#b87a58') => {
  const { g } = c, escuro = c.css(c.mistura(cor, '#05060f', .5));
  g.fillStyle = 'rgba(4,4,14,.4)'; g.beginPath(); g.ellipse(x, y + h * .01, h * .6, h * .06, 0, 0, c.TAU); g.fill();
  g.fillStyle = c.reta(x - h * .4, 0, x + h * .4, 0, [[0, escuro], [.55, cor], [1, luz]]); corpoSentado(g, x, y, h); g.fill();
  g.strokeStyle = 'rgba(6,6,20,.35)'; g.lineWidth = h * .014; g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * h * .15, y - h * .56); g.quadraticCurveTo(x + s * h * .17, y - h * .34, x + s * h * .27, y - h * .19); g.stroke(); } g.beginPath(); g.moveTo(x - h * .34, y - h * .08); g.quadraticCurveTo(x, y - h * .15, x + h * .34, y - h * .07); g.stroke();
  for (const s of [-1, 1]) { g.fillStyle = pele; g.beginPath(); g.ellipse(x + s * h * .35, y - h * .175, h * .055, h * .03, s * .3, 0, c.TAU); g.fill(); }
  g.fillStyle = c.reta(x - h * .1, 0, x + h * .1, 0, [[0, c.css(c.mistura(pele, '#140a14', .5))], [.6, pele], [1, '#f2c49c']]); g.fillRect(x - h * .045, y - h * .78, h * .09, h * .08); g.beginPath(); g.ellipse(x, y - h * .85, h * .085, h * .11, 0, 0, c.TAU); g.fill();
  g.fillStyle = '#1c1220'; g.beginPath(); g.ellipse(x, y - h * .905, h * .09, h * .075, 0, Math.PI, 0); g.fill(); g.beginPath(); g.ellipse(x, y - h * .99, h * .04, h * .038, 0, 0, c.TAU); g.fill();
};
const chaoDe = (c, y, alto, baixo) => { const { g, W, H } = c; g.fillStyle = c.reta(0, y, 0, H, [[0, alto], [1, baixo]]); g.beginPath(); g.moveTo(0, H); g.lineTo(0, y + 22); g.bezierCurveTo(W * .3, y - 18, W * .62, y + 26, W, y - 6); g.lineTo(W, H); g.fill(); };
const solDe = (c, x, y, r) => { c.brilho(x, y, r * 6, '#ffd890', .75); c.brilho(x, y, r * 2.6, '#fff0c8', .9); c.g.fillStyle = '#fffaea'; c.g.beginPath(); c.g.arc(x, y, r, 0, c.TAU); c.g.fill(); };
const pedraDe = (c, x, y, l, a, clara = '#8a7a90', escura = '#2a2440') => { const { g } = c; g.fillStyle = c.reta(x - l * .4, y - a, x + l * .3, y + a * .4, [[0, clara], [1, escura]]); caminho(g, [[x - l * .5, y + a * .1], [x - l * .42, y - a * .72], [x - l * .16, y - a], [x + l * .2, y - a * .97], [x + l * .43, y - a * .66], [x + l * .52, y + a * .1], [x + l * .2, y + a * .24], [x - l * .26, y + a * .22]]); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,230,200,.22)'; g.lineWidth = 4; caminho(g, [[x - l * .42, y - a * .72], [x - l * .16, y - a], [x + l * .2, y - a * .97], [x + l * .43, y - a * .66]]); g.stroke(); g.strokeStyle = 'rgba(10,8,24,.4)'; caminho(g, [[x - l * .16, y - a], [x - l * .06, y - a * .4], [x - l * .14, y + a * .1]]); g.stroke(); };

/** O caminho sobe em voltas e passa pelos oito pontos de `NA_MONTANHA`. */
const PATAMARES = [[288, 1218], [792, 1120], [384, 966], [840, 826], [432, 686], [768, 553], [504, 399], [648, 196]];
const MONTANHA_DO_YOGA = c => {
  const { g, W, H, sorte } = c; c.ceu([[0, '#0d1246'], [.24, '#33307e'], [.48, '#8a5490'], [.7, '#e88f7e'], [1, '#ffd49a']], 1100); c.estrelas(210, 420); solDe(c, 648, 130, 46);
  c.com({ globalCompositeOperation: 'lighter' }, () => { for (let i = 0; i < 20; i++) { const a = c.TAU * i / 20 + .1; g.fillStyle = c.roda(648, 130, 560, [[0, 'rgba(255,226,160,.2)'], [1, 'rgba(255,226,160,0)']]); g.beginPath(); g.moveTo(648, 130); g.arc(648, 130, 560, a, a + .09); g.fill(); } });
  for (const [x, y, w, h, cor, a] of [[200, 420, 620, 90, '#ffb0a0', .16], [1050, 520, 620, 80, '#ffd0a0', .18], [140, 700, 520, 80, '#ffe0c0', .16]]) c.nuvem(x, y, w, h, cor, a);
  c.morro(900, 90, 260, '#8a5a8c', '#4a3870'); c.nevoa(940, 90, '#ffd6b8', .24);
  // A montanha, com o lado da luz e o da sombra.
  const contorno = [[648, 190], [560, 300], [500, 350], [430, 470], [356, 560], [318, 690], [230, 800], [196, 930], [96, 1060], [30, 1200], [-20, 1300], [-20, H], [W + 20, H], [W + 20, 1230], [1130, 1120], [1056, 960], [980, 880], [950, 760], [880, 650], [846, 520], [770, 420], [724, 290]];
  g.fillStyle = c.reta(200, 300, 1000, 1100, [[0, '#b07a9a'], [.4, '#6d5590'], [.75, '#3b356e'], [1, '#1b1c48']]); caminho(g, contorno); g.closePath(); g.fill();
  g.save(); caminho(g, contorno); g.closePath(); g.clip();
  g.fillStyle = 'rgba(16,16,58,.34)'; caminho(g, [[648, 190], [690, 420], [640, 600], [740, 780], [690, 980], [800, 1180], [760, H], [W + 20, H], [W + 20, 1000], [900, 600], [760, 380]]); g.closePath(); g.fill();
  for (let i = 0; i < 90; i++) { const y = sorte(330, 1300), meio = 640, l = (y - 180) * .56, x = meio + sorte(-l, l), t = sorte(24, 92); g.strokeStyle = x < meio ? 'rgba(255,206,180,.13)' : 'rgba(10,10,46,.2)'; g.lineWidth = sorte(3, 9); caminho(g, [[x, y], [x + sorte(-22, 6), y + t * .5], [x + sorte(-40, 26), y + t]]); g.stroke(); }
  // A neve do alto.
  g.fillStyle = c.reta(560, 200, 760, 460, [[0, '#ffffff'], [.6, '#f6dce6'], [1, '#b8a4d0']]); caminho(g, [[648, 180], [540, 320], [470, 420], [520, 400], [548, 452], [590, 392], [632, 470], [668, 398], [716, 456], [744, 392], [800, 452], [730, 290]]); g.closePath(); g.fill();
  g.restore(); c.nevoa(700, 70, '#ffe2cc', .17); c.nevoa(1010, 90, '#ffd9c4', .17);
  // O caminho aceso: larga embaixo, fina em cima.
  const curva = () => { g.beginPath(); g.moveTo(520, H); g.bezierCurveTo(420, 1330, 330, 1290, ...PATAMARES[0]); for (let i = 1; i < 8; i++) { const [ax, ay] = PATAMARES[i - 1], [bx, by] = PATAMARES[i], s = bx > ax ? 1 : -1; g.bezierCurveTo(ax - s * 60, ay - (ay - by) * .55, bx + s * 70, by + (ay - by) * .5, bx, by); } };
  g.lineCap = 'round'; for (const [l, cor] of [[40, 'rgba(20,14,46,.4)'], [24, '#d9a777'], [13, '#ffe6b4']]) { g.strokeStyle = cor; g.lineWidth = l; curva(); g.stroke(); } c.com({ globalCompositeOperation: 'lighter' }, () => { g.strokeStyle = 'rgba(255,214,140,.18)'; g.lineWidth = 64; curva(); g.stroke(); });
  PATAMARES.forEach(([x, y], i) => { const k = 1 - i * .075; g.fillStyle = 'rgba(16,12,40,.45)'; g.beginPath(); g.ellipse(x, y + 26 * k, 88 * k, 24 * k, 0, 0, c.TAU); g.fill(); g.fillStyle = c.reta(x - 80, 0, x + 80, 0, [[0, '#8a6a8c'], [.5, '#f6cfa4'], [1, '#7a5a88']]); g.beginPath(); g.ellipse(x, y + 16 * k, 80 * k, 20 * k, 0, 0, c.TAU); g.fill(); c.brilho(x, y, 110 * k, '#ffe2a0', .5); });
  // Ao pé dela: pinheiros, casas acesas e alguém que começa a subir.
  for (let i = 0; i < 46; i++) { const x = sorte(-20, W + 20), y = sorte(1270, 1400), h = sorte(60, 130); if (Math.abs(x - 470) < 110) continue; g.fillStyle = i % 3 ? '#1c2a50' : '#2a3a5c'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x, y - h + k * h * .24); g.lineTo(x - h * (.15 + k * .07), y - h * .56 + k * h * .28); g.lineTo(x + h * (.15 + k * .07), y - h * .56 + k * h * .28); g.fill(); } }
  for (const [x, y, s] of [[950, 1310, 1], [1070, 1340, 1.15]]) { g.fillStyle = '#4a3050'; g.fillRect(x - 38 * s, y - 50 * s, 76 * s, 50 * s); g.fillStyle = '#8a4a50'; caminho(g, [[x - 52 * s, y - 48 * s], [x, y - 92 * s], [x + 52 * s, y - 48 * s]]); g.fill(); g.fillStyle = '#ffdf94'; g.fillRect(x - 12 * s, y - 36 * s, 22 * s, 24 * s); c.brilho(x, y - 24 * s, 70 * s, '#ffc870', .6); }
  pessoa(c, 474, 1370, 118, '#c8603c', '#ffd9a0'); c.fim(.5);
};

const CENAS_DOS_PASSOS = {
  outros: c => {
    const { g, H } = c; c.ceu(AURORA_DO_YOGA, 640); solDe(c, 610, 520, 40); c.morro(610, 50, 220, '#a8687e', '#5a4478'); c.nevoa(630, 70, '#ffe0c0', .3); chaoDe(c, 690, '#6a6a78', '#1c2040');
    g.fillStyle = c.reta(60, 0, 250, 0, [[0, '#2a1a30'], [.6, '#6a4048'], [1, '#c88a68']]); g.beginPath(); g.moveTo(90, 760); g.bezierCurveTo(150, 640, 110, 420, 80, 300); g.lineTo(150, 290); g.bezierCurveTo(200, 430, 210, 640, 262, 764); g.fill(); g.strokeStyle = '#5a3440'; g.lineWidth = 30; g.lineCap = 'round'; for (const p of [[[120, 380], [220, 250], [360, 220]], [[110, 330], [60, 210], [-20, 170]], [[130, 320], [190, 180], [230, 90]]]) { caminho(g, p); g.stroke(); }
    for (let i = 0; i < 300; i++) { const a = c.sorte(0, c.TAU), r = Math.sqrt(c.sorte(0, 1)), x = 180 + Math.cos(a) * r * 330, y = 170 + Math.sin(a) * r * 170; g.fillStyle = ['#3c5a50', '#5a7a58', '#c89a58', '#f0c878'][i % 4]; g.globalAlpha = .85; g.beginPath(); g.ellipse(x, y, c.sorte(14, 26), c.sorte(8, 14), a, 0, c.TAU); g.fill(); } g.globalAlpha = 1;
    // Duas pessoas, e um pão que passa de uma para a outra.
    pessoa(c, 470, 800, 390, '#7a3f6c', '#ffc89a'); pessoa(c, 800, 806, 410, '#2c6474', '#ffdca8'); g.lineWidth = 30; g.strokeStyle = '#a8607e'; caminho(g, [[506, 560], [560, 600], [616, 590]]); g.stroke(); g.strokeStyle = '#5a98a0'; caminho(g, [[764, 554], [716, 598], [660, 590]]); g.stroke();
    c.brilho(638, 566, 130, '#ffe2a0', .85); g.fillStyle = c.roda(626, 552, 60, [[0, '#ffe2a8'], [.6, '#d08a44'], [1, '#7a4420']]); g.beginPath(); g.ellipse(638, 566, 48, 30, 0, 0, c.TAU); g.fill(); g.strokeStyle = 'rgba(255,240,200,.8)'; g.lineWidth = 5; for (const x of [618, 638, 658]) { caminho(g, [[x - 7, 556], [x + 7, 572]]); g.stroke(); }
    c.grama(0, 1200, 800, H, 460, 26, '#8a8a70', '#20244a'); c.fim(.6);
  },
  comigo: c => {
    const { g } = c; c.ceu([[0, '#3a2450'], [1, '#7a4a5c']], 560); c.pedras(0, 0, 1200, 560, 110, '#7a5a78', '#3a2850');
    // A janela, por onde o dia entra.
    g.fillStyle = '#3a2028'; g.fillRect(396, 50, 408, 420); g.save(); g.beginPath(); g.rect(420, 74, 360, 372); g.clip(); g.fillStyle = c.reta(0, 74, 0, 446, [[0, '#6a7ad0'], [.5, '#f0a8a0'], [1, '#ffe2a8']]); g.fillRect(420, 74, 360, 372); solDe(c, 640, 330, 32); c.morro(380, 24, 90, '#a87890', '#6a5a80', { x0: 420, x1: 780, pe: 450 }); g.restore(); g.fillStyle = '#3a2028'; g.fillRect(592, 74, 16, 372); g.fillRect(420, 250, 360, 14); mesaDe(c, 560, '#a8744a', '#3a1c18');
    c.com({ globalCompositeOperation: 'lighter' }, () => { g.fillStyle = c.reta(0, 470, 0, 900, [[0, 'rgba(255,214,150,.4)'], [1, 'rgba(255,200,130,.05)']]); caminho(g, [[420, 560], [780, 560], [980, 900], [240, 900]]); g.fill(); });
    // O tapete enrolado, o livro aberto, a tigela de água e as flores.
    g.fillStyle = c.reta(0, 640, 0, 800, [[0, '#8ad0c0'], [.5, '#3f8f8c'], [1, '#17484e']]); g.beginPath(); g.roundRect(80, 650, 350, 140, 60); g.fill(); g.fillStyle = '#2a6a6c'; g.beginPath(); g.ellipse(410, 720, 44, 70, 0, 0, c.TAU); g.fill(); g.strokeStyle = '#a6e0d0'; g.lineWidth = 6; for (const r of [1, .7, .42]) { g.beginPath(); g.ellipse(410, 720, 38 * r, 62 * r, 0, 0, c.TAU); g.stroke(); } g.strokeStyle = DOURADO; g.lineWidth = 12; for (const x of [160, 300]) { g.beginPath(); g.ellipse(x, 720, 18, 70, 0, Math.PI * .5, Math.PI * 1.5, true); g.stroke(); }
    g.fillStyle = '#5a2a30'; caminho(g, [[520, 800], [600, 690], [900, 690], [980, 800]]); g.fill(); g.fillStyle = '#fff2d8'; g.beginPath(); g.moveTo(750, 700); g.quadraticCurveTo(690, 672, 612, 690); g.lineTo(540, 788); g.quadraticCurveTo(650, 766, 750, 800); g.fill(); g.fillStyle = '#f2dcb8'; g.beginPath(); g.moveTo(750, 700); g.quadraticCurveTo(810, 672, 888, 690); g.lineTo(960, 788); g.quadraticCurveTo(850, 766, 750, 800); g.fill(); g.strokeStyle = 'rgba(110,70,60,.45)'; g.lineWidth = 4; for (let i = 0; i < 5; i++) { caminho(g, [[606 - i * 11, 706 + i * 15], [724 - i * 3, 714 + i * 15]]); g.stroke(); caminho(g, [[776 + i * 3, 714 + i * 15], [894 + i * 11, 706 + i * 15]]); g.stroke(); }
    g.fillStyle = c.reta(960, 0, 1160, 0, [[0, '#7a4a28'], [.4, '#f0c070'], [1, '#6a3a1c']]); g.beginPath(); g.moveTo(958, 610); g.bezierCurveTo(970, 700, 1010, 716, 1060, 716); g.bezierCurveTo(1110, 716, 1150, 700, 1162, 610); g.fill(); g.fillStyle = '#9adcea'; g.beginPath(); g.ellipse(1060, 610, 102, 22, 0, 0, c.TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 4; g.beginPath(); g.ellipse(1060, 610, 52, 10, 0, 0, c.TAU); g.stroke(); c.peca('flores', 190, 640, 210, { sombra: .3 }); c.fim(.6);
  },
  postura: c => {
    c.ceu(AURORA_DO_YOGA, 660); c.estrelas(80, 240); solDe(c, 600, 430, 120); c.com({ globalCompositeOperation: 'lighter' }, () => { for (const [r, a] of [[250, .34], [330, .2], [420, .12]]) { c.g.strokeStyle = `rgba(255,232,180,${a})`; c.g.lineWidth = 4; c.g.beginPath(); c.g.arc(600, 430, r, 0, c.TAU); c.g.stroke(); } });
    c.morro(620, 56, 240, '#9a5f84', '#4a3a74'); c.agua(680, 900, '#c88a8c', '#2a2a5e', 700, { forca: 1 }); pedraDe(c, 600, 800, 560, 130); sentado(c, 600, 690, 430, '#b0452f', '#ffd08a'); c.nevoa(700, 40, '#ffe6c8', .2); c.fim(.6);
  },
  folego: c => {
    const { g, sorte } = c; c.ceu([[0, '#123a6a'], [.6, '#4a9ab8'], [1, '#c8ecdc']], 720); c.nuvem(260, 180, 560, 90, '#ffffff', .2); c.nuvem(960, 280, 520, 80, '#ffffff', .2); c.morro(640, 50, 220, '#4a8a98', '#245a72'); c.nevoa(660, 70, '#e6fff6', .3); chaoDe(c, 730, '#4a8a78', '#12363e');
    // O ar que entra, azul, e o que sai, claro, em duas voltas largas.
    c.com({ globalCompositeOperation: 'lighter', lineCap: 'round' }, () => { for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const k = i * 17, cor = s < 0 ? '#9ae8ff' : '#fff2c0'; for (const [l, a] of [[15, .07], [4, .6]]) { g.strokeStyle = c.css(cor, a * (1 - i / 15)); g.lineWidth = l; g.beginPath(); g.moveTo(600 + s * 12, 440 + i * 2); g.bezierCurveTo(600 + s * (150 + k), 430 - k * .3, 600 + s * (190 + k * 1.3), 150 - k * .35, 600 + s * (330 + k * 1.1), 210 - k * .5); g.bezierCurveTo(600 + s * (450 + k), 270, 600 + s * (430 + k), 420 + k * .4, 600 + s * (330 + k), 400 + k * .5); g.stroke(); } } });
    for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, x = 600 + s * sorte(180, 560), y = sorte(90, 520), a = sorte(0, c.TAU); g.fillStyle = s < 0 ? '#c8f4dc' : '#ffe6a0'; g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(-15, 0); g.quadraticCurveTo(0, -11, 15, 0); g.quadraticCurveTo(0, 11, -15, 0); g.fill(); g.restore(); }
    c.brilho(600, 560, 260, '#e8fff8', .55); sentado(c, 600, 800, 460, '#2f7a90', '#e8fff0'); c.grama(0, 1200, 800, 900, 420, 26, '#7ac0a0', '#143e44'); c.fim(.5);
  },
  recolher: c => {
    const { g, W, H, sorte } = c; c.ceu([[0, '#0a0c2e'], [.6, '#2c2a6a'], [1, '#7a5a90']], 520);
    // Lá longe, a cidade acesa e os sinais que chamam.
    for (let i = 0; i < 26; i++) { const x = i * 48 - 10, h = sorte(90, 270); g.fillStyle = i % 2 ? '#1a1c4c' : '#23265c'; g.fillRect(x, 520 - h, 46, h); for (let k = 0; k < h / 26 - 1; k++) for (const d of [9, 27]) if (sorte(0, 1) > .4) { g.fillStyle = ['#ffd27a', '#ff9a8a', '#9ad8ff'][k % 3]; g.fillRect(x + d, 532 - h + k * 26, 9, 12); } } c.com({ globalCompositeOperation: 'lighter' }, () => { for (const [x, y, cor] of [[200, 210, '#ff8aa0'], [980, 190, '#8ad0ff'], [620, 130, '#ffd27a']]) for (const r of [30, 60, 92, 126]) { g.strokeStyle = c.css(cor, .6 - r / 260); g.lineWidth = 5; g.beginPath(); g.arc(x, y, r, 0, c.TAU); g.stroke(); } });
    c.nevoa(520, 70, '#c8a0d0', .3); g.fillStyle = c.reta(0, 500, 0, H, [[0, '#8a7a9c'], [.3, '#b89a90'], [1, '#4a3a58']]); g.fillRect(0, 520, W, H - 520); for (let i = 0; i < 30; i++) { g.strokeStyle = 'rgba(255,232,210,.14)'; g.lineWidth = 4; const y = 550 + i * 12; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(300, y - 14, 800, y + 16, W, y - 4); g.stroke(); }
    // A tartaruga recolhida, com a luz por dentro do casco.
    g.fillStyle = 'rgba(20,12,36,.5)'; g.beginPath(); g.ellipse(600, 800, 350, 40, 0, 0, c.TAU); g.fill(); c.brilho(600, 640, 420, '#ffd890', .5); const casco = () => { g.beginPath(); g.moveTo(290, 780); g.bezierCurveTo(300, 540, 460, 440, 600, 440); g.bezierCurveTo(740, 440, 900, 540, 910, 780); g.quadraticCurveTo(600, 820, 290, 780); g.closePath(); };
    casco(); g.fillStyle = c.roda(540, 540, 420, [[0, '#a8d088'], [.5, '#4f8a5c'], [1, '#173a40']]); g.fill(); g.save(); casco(); g.clip(); g.lineJoin = 'round'; for (const [l, cor] of [[17, 'rgba(16,44,44,.75)'], [5, '#ffe6a0']]) { g.strokeStyle = cor; g.lineWidth = l; caminho(g, [[510, 560], [690, 560], [740, 660], [680, 750], [520, 750], [460, 660]]); g.closePath(); g.stroke(); for (const p of [[[510, 560], [470, 460]], [[690, 560], [730, 460]], [[740, 660], [900, 650]], [[460, 660], [300, 650]], [[520, 750], [490, 830]], [[680, 750], [710, 830]]]) { caminho(g, p); g.stroke(); } } g.restore();
    g.fillStyle = '#6a8a58'; g.beginPath(); g.moveTo(280, 772); g.quadraticCurveTo(600, 840, 920, 772); g.lineTo(906, 806); g.quadraticCurveTo(600, 866, 294, 806); g.fill(); for (const [x, s] of [[362, 1], [838, -1]]) { g.fillStyle = '#4a7050'; g.beginPath(); g.ellipse(x, 806, 56, 22, s * .12, 0, c.TAU); g.fill(); } g.fillStyle = '#0e2428'; g.beginPath(); g.ellipse(600, 800, 78, 32, 0, 0, c.TAU); g.fill(); for (const x of [574, 626]) { g.fillStyle = '#ffe6a0'; g.beginPath(); g.ellipse(x, 800, 12, 5, 0, 0, c.TAU); g.fill(); } c.fim(.65);
  },
  concentrar: c => {
    const { g, sorte } = c; c.ceu([[0, '#050614'], [.6, '#14102c'], [1, '#2a1630']], 640); mesaDe(c, 640, '#5a3a34', '#140a14');
    c.com({ globalCompositeOperation: 'lighter' }, () => { for (let i = 0; i < 44; i++) { const a = c.TAU * i / 44 + sorte(-.03, .03), r = sorte(480, 700); g.strokeStyle = c.reta(600 + Math.cos(a) * r, 360 + Math.sin(a) * r * .8, 600, 360, [[0, 'rgba(150,140,255,0)'], [1, 'rgba(255,220,150,.5)']]); g.lineWidth = sorte(2, 6); caminho(g, [[600 + Math.cos(a) * r, 360 + Math.sin(a) * r * .8], [600 + Math.cos(a) * 130, 360 + Math.sin(a) * 130]]); g.stroke(); } for (const [r, a] of [[118, .8], [180, .45], [252, .25], [336, .14]]) { g.strokeStyle = `rgba(255,220,150,${a})`; g.lineWidth = 4; g.beginPath(); g.arc(600, 360, r, 0, c.TAU); g.stroke(); } });
    c.brilho(600, 370, 380, '#ffc870', .7); vela(c, 600, 780, 300, { chama: .62 }); c.brilho(600, 360, 120, '#fff6d8', .7); c.vagalumes(14, 160, 140, 1040, 560); c.fim(.75);
  },
  meditar: c => {
    const { g, sorte } = c; c.ceu([[0, '#1c1238'], [.6, '#4a2850'], [1, '#6a3a44']], 660); c.brilho(600, 420, 560, '#ffb060', .5); mesaDe(c, 660, '#8a5638', '#241210');
    // O jarro inclinado e o fio de óleo, sem falha, até a tigela.
    g.save(); g.translate(392, 246); g.rotate(.62); g.fillStyle = c.reta(-130, 0, 130, 0, [[0, '#4a2818'], [.4, '#e09a58'], [.62, '#b06a38'], [1, '#3a1c14']]); g.beginPath(); g.moveTo(-54, -150); g.lineTo(60, -150); g.bezierCurveTo(50, -100, 128, -70, 128, 20); g.bezierCurveTo(128, 110, 60, 150, 0, 150); g.bezierCurveTo(-60, 150, -128, 110, -128, 20); g.bezierCurveTo(-128, -70, -48, -100, -54, -150); g.fill(); g.strokeStyle = '#b06a38'; g.lineWidth = 24; g.beginPath(); g.moveTo(-48, -128); g.bezierCurveTo(-170, -130, -190, 10, -116, 30); g.stroke(); g.fillStyle = '#ffd98a'; g.beginPath(); g.ellipse(3, -150, 58, 15, 0, 0, c.TAU); g.fill(); g.strokeStyle = 'rgba(255,226,160,.7)'; g.lineWidth = 6; for (const y of [-20, 20]) { g.beginPath(); g.moveTo(-124, y); g.quadraticCurveTo(0, y + 36, 124, y); g.stroke(); } g.restore();
    const fio = () => { g.beginPath(); g.moveTo(508, 156); g.bezierCurveTo(596, 150, 640, 250, 642, 420); g.lineTo(642, 690); }; c.com({ lineCap: 'round' }, () => { for (const [l, cor] of [[46, 'rgba(255,190,90,.2)'], [22, '#c8812c'], [15, '#ffc85c'], [5, '#fff8dc']]) { g.strokeStyle = cor; g.lineWidth = l; fio(); g.stroke(); } });
    g.fillStyle = 'rgba(8,4,12,.5)'; g.beginPath(); g.ellipse(642, 820, 250, 36, 0, 0, c.TAU); g.fill(); g.fillStyle = c.reta(420, 0, 864, 0, [[0, '#2a3a5c'], [.36, '#8ab0d0'], [.6, '#4a6a94'], [1, '#1a2444']]); g.beginPath(); g.moveTo(414, 680); g.bezierCurveTo(430, 780, 530, 820, 642, 820); g.bezierCurveTo(754, 820, 854, 780, 870, 680); g.fill(); g.fillStyle = '#c8dcea'; g.beginPath(); g.ellipse(642, 680, 230, 48, 0, 0, c.TAU); g.fill(); g.fillStyle = c.roda(642, 680, 230, [[0, '#fff0b0'], [.4, '#ffc658'], [1, '#a8661c']]); g.beginPath(); g.ellipse(642, 682, 212, 38, 0, 0, c.TAU); g.fill(); g.strokeStyle = 'rgba(255,250,220,.8)'; for (const r of [40, 92, 150]) { g.lineWidth = 4; g.beginPath(); g.ellipse(642, 684, r, r * .18, 0, 0, c.TAU); g.stroke(); } c.brilho(642, 676, 190, '#ffe2a0', .6); for (let i = 0; i < 18; i++) c.brilho(sorte(480, 900), sorte(200, 640), sorte(5, 13), '#ffe6b0', .5); c.fim(.65);
  },
  uniao: c => {
    const { g, sorte } = c; c.ceu([[0, '#060822'], [.5, '#1f1c58'], [.8, '#5a3a86'], [1, '#c87a9a']]); c.estrelas(320, 880); for (const [x, y, w, h, cor, a] of [[300, 260, 760, 200, '#5a6ad8', .13], [900, 360, 760, 220, '#c86ab0', .12], [600, 640, 1000, 160, '#ffb090', .13]]) c.nuvem(x, y, w, h, cor, a); c.agua(760, 900, '#5a3f8a', '#121238', 620, { forca: .9 });
    // O corpo é da mesma matéria do céu, com um sol no peito.
    c.com({ globalCompositeOperation: 'lighter' }, () => { for (const [r, a] of [[250, .5], [330, .3], [420, .18], [520, .1]]) { g.strokeStyle = `rgba(255,226,170,${a})`; g.lineWidth = 4; g.beginPath(); g.arc(600, 480, r, 0, c.TAU); g.stroke(); } }); c.brilho(600, 480, 520, '#ffd6a0', .5);
    const corpo = [600, 780, 560]; g.save(); corpoSentado(g, ...corpo); g.clip(); g.fillStyle = c.roda(600, 510, 380, [[0, '#ffdca0'], [.28, '#e07a90'], [.6, '#4a3aa0'], [1, '#101444']]); g.fillRect(200, 100, 800, 720); for (let i = 0; i < 150; i++) { g.fillStyle = `rgba(255,255,255,${sorte(.3, 1)})`; g.beginPath(); g.arc(sorte(280, 920), sorte(340, 800), sorte(1, 3.6), 0, c.TAU); g.fill(); } g.restore();
    cabecaSentada(g, ...corpo); g.fillStyle = c.reta(0, 200, 0, 380, [[0, '#8a8af0'], [1, '#e08ab0']]); g.fill(); c.com({ globalCompositeOperation: 'lighter' }, () => { g.strokeStyle = 'rgba(255,244,214,.85)'; g.lineWidth = 4; corpoSentado(g, ...corpo); g.stroke(); }); solDe(c, 600, 510, 26); c.vagalumes(24, 180, 180, 1020, 720, '#fff0c8'); c.fim(.5);
  },
};

/** O palco da saudação: a varanda de pedra diante do vale. O Sol e a figura são da página. */
const VARANDA_DO_SOL = c => {
  const { g, W, H } = c; c.ceu([[0, '#1a2468'], [.35, '#5a4c9a'], [.62, '#d87e8e'], [.82, '#ffb87e'], [1, '#ffe2a8']], 660); c.estrelas(70, 200); for (const [x, y, w, h, a] of [[250, 200, 620, 60, .18], [820, 130, 560, 50, .16], [500, 360, 700, 50, .2]]) c.nuvem(x, y, w, h, '#ffd6c0', a);
  c.morro(560, 80, 250, '#a8688c', '#6a4c86'); c.nevoa(590, 70, '#ffe0c4', .34); c.morro(640, 50, 190, '#6a4a7e', '#3c3266'); c.nevoa(680, 60, '#ffd6b8', .24); c.morro(720, 30, 150, '#3f3768', '#26264e');
  g.fillStyle = c.reta(0, 770, 0, H, [[0, '#c89a86'], [.2, '#8a6a7c'], [1, '#2a2446']]); g.fillRect(0, 778, W, H - 778); g.fillStyle = 'rgba(255,232,196,.75)'; g.fillRect(0, 776, W, 5); g.strokeStyle = 'rgba(30,20,50,.35)'; g.lineWidth = 4; for (const x of [-60, 130, 320, 500, 700, 880, 1070, 1260]) { caminho(g, [[x * .7 + 180, 780], [x, H]]); g.stroke(); } caminho(g, [[0, 838], [W, 838]]); g.stroke();
  // O tapete, onde a figura pisa.
  g.fillStyle = c.reta(0, 800, 0, 880, [[0, '#5ab0a4'], [1, '#1f5a60']]); caminho(g, [[190, 808], [1010, 808], [1070, 872], [130, 872]]); g.closePath(); g.fill(); g.strokeStyle = 'rgba(230,255,240,.55)'; g.lineWidth = 4; caminho(g, [[208, 816], [992, 816], [1040, 864], [160, 864]]); g.closePath(); g.stroke(); c.fim(.35);
};

const quadroDoYoga = (w, h, pintar) => ({ w, h, pintar });
export const CENAS_DO_YOGA = { montanha: quadroDoYoga(1200, 1400, MONTANHA_DO_YOGA), saudacao: quadroDoYoga(1200, 900, VARANDA_DO_SOL), ...Object.fromEntries(Object.entries(CENAS_DOS_PASSOS).map(([id, pintar]) => [id, quadroDoYoga(1200, 900, pintar)])) };
