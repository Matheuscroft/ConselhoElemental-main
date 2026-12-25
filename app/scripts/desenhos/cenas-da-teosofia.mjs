/**
 * As cenas da página da Teosofia: os sete corpos numa figura só, que é o índice, uma para cada corpo, dez formas-pensamento, o emblema,
 * os sete raios e a viagem da alma. Usam o cenário de `cenas-da-bruxaria.mjs`. A figura não tem rosto: qualquer pessoa cabe nela.
 * As formas-pensamento são desenhos novos, feitos a partir do que o livro de 1901 descreve, e não cópias das pranchas dele.
 */
const CORES = { fisico: '#e0a368', eterico: '#b9b2e2', astral: '#f0709a', mental: '#ffd454', causal: '#6fdcc4', budico: '#6ca6ff', atmico: '#fff0cc' };
const telaNova = c => { const tela = document.createElement('canvas'); tela.width = c.W; tela.height = c.H; return tela; };

/** Uma linha que engrossa e afina, por pontos ligados em curva. */
const membro = (k, pts, w0, w1) => { k.lineCap = 'round'; const n = 40, em = t => { const s = Math.min(.9999, t) * (pts.length - 1), i = s | 0, f = s - i, P = j => pts[Math.max(0, Math.min(pts.length - 1, j))], q = d => .5 * (2 * P(i)[d] + (P(i + 1)[d] - P(i - 1)[d]) * f + (2 * P(i - 1)[d] - 5 * P(i)[d] + 4 * P(i + 1)[d] - P(i + 2)[d]) * f * f + (3 * P(i)[d] - P(i - 1)[d] - 3 * P(i + 1)[d] + P(i + 2)[d]) * f ** 3); return [q(0), q(1)]; }; for (let i = 0; i < n; i++) { k.lineWidth = w0 + (w1 - w0) * i / n; k.beginPath(); k.moveTo(...em(i / n)); k.lineTo(...em((i + 1) / n)); k.stroke(); } };
const mancha = (k, pts) => { k.beginPath(); pts.forEach(([a, b], i) => { const [e, f] = pts[(i + 1) % pts.length]; if (!i) k.moveTo((a + e) / 2, (b + f) / 2); else k.quadraticCurveTo(a, b, (a + e) / 2, (b + f) / 2); }); k.closePath(); k.fill(); };
const espelho = meia => [...meia, ...meia.map(([a, b]) => [-a, b]).reverse()];

/** Alguém sentado de pernas cruzadas. `x` é o meio, `y` é o chão; com `s` 1, tem 402 de altura e 420 de largura. */
const PARTES = [
  ['calca', k => { for (const s of [-1, 1]) membro(k, [[s * 34, -46], [s * 116, -58], [s * 186, -34]], 74, 46); }],
  ['calca', k => { membro(k, [[-184, -30], [-96, -8], [34, -16]], 42, 32); }], ['calca', k => { membro(k, [[184, -30], [96, -4], [-40, -10]], 42, 32); }],
  ['pele', k => { for (const s of [-1, 1]) { k.beginPath(); k.ellipse(s * 48, -10, 32, 12, s * .08, 0, 7); k.fill(); } }],
  ['pele', k => { mancha(k, espelho([[15, -330], [16, -302], [26, -290], [46, -282], [30, -262]])); }],
  ['roupa', k => { mancha(k, espelho([[6, -276], [28, -290], [58, -282], [88, -262], [84, -222], [66, -168], [56, -112], [62, -56], [54, -34]])); }],
  ['roupa', k => { for (const s of [-1, 1]) membro(k, [[s * 76, -254], [s * 98, -196], [s * 114, -148]], 42, 34); }],
  ['pele', k => { for (const s of [-1, 1]) { membro(k, [[s * 114, -146], [s * 134, -104], [s * 156, -70]], 27, 17); k.beginPath(); k.ellipse(s * 164, -60, 20, 10, s * .5, 0, 7); k.fill(); } }],
  ['pele', k => { k.beginPath(); k.ellipse(0, -350, 35, 45, 0, 0, 7); k.fill(); }],
  ['cabelo', k => { k.beginPath(); k.ellipse(0, -362, 38, 40, 0, Math.PI, 0); k.quadraticCurveTo(36, -372, 20, -378); k.quadraticCurveTo(0, -384, -20, -378); k.quadraticCurveTo(-36, -372, -38, -362); k.fill(); k.beginPath(); k.ellipse(0, -405, 15, 13, 0, 0, 7); k.fill(); }],
];
const figura = (c, x, y, s, { pele = '#c98a64', roupa = '#7a4a5c', calca = '#4a3c5c', cabelo = '#2a1a24', luz = '#ffe2b0', cima, baixo, alfa = 1, halo, borra = 0 } = {}) => {
  const tela = telaNova(c), t = tela.getContext('2d'), lavada = !!cima;
  for (const [tipo, desenhar] of PARTES) {
    const parte = telaNova(c), k = parte.getContext('2d'); k.translate(x, y); k.scale(s, s); k.fillStyle = k.strokeStyle = '#fff'; desenhar(k); k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'source-in';
    if (lavada) k.fillStyle = c.reta(0, y - 410 * s, 0, y, [[0, cima], [1, baixo]]); else { const cor = { pele, roupa, calca, cabelo }[tipo]; k.fillStyle = c.reta(x - 160 * s, y - 380 * s, x + 170 * s, y, [[0, c.css(c.mistura(cor, luz, .42))], [.42, cor], [1, c.css(c.mistura(cor, '#070818', .55))]]); } k.fillRect(0, 0, c.W, c.H);
    // O fio de luz que separa uma parte da outra.
    t.save(); t.shadowColor = lavada ? c.css(baixo, .7) : 'rgba(6,4,16,.6)'; t.shadowBlur = 9 * s; t.shadowOffsetY = 3 * s; t.drawImage(parte, 0, 0); t.restore();
  }
  c.com({ globalAlpha: alfa, filter: borra ? `blur(${borra}px)` : 'none' }, () => { if (halo) { c.g.shadowColor = halo; c.g.shadowBlur = 46 * s; } c.g.drawImage(tela, 0, 0); if (halo) c.g.drawImage(tela, 0, 0); });
};
/** Um corpo de luz: oval, mais aceso na borda. */
const ovo = (c, x, y, rx, ry, cor, { a = .3, fio = .9, larg = 5 } = {}) => { const { g } = c, dentro = () => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, c.TAU); };
  g.save(); g.translate(x, y); g.scale(1, ry / rx); g.globalCompositeOperation = 'lighter'; g.fillStyle = c.roda(0, 0, rx, [[0, c.css(cor, 0)], [.55, c.css(cor, a * .16)], [.86, c.css(cor, a * .55)], [1, c.css(cor, a)]]); g.beginPath(); g.arc(0, 0, rx, 0, c.TAU); g.fill(); g.restore();
  c.com({ globalCompositeOperation: 'lighter', filter: `blur(${larg * 2.4}px)` }, () => { g.strokeStyle = c.css(cor, fio * .7); g.lineWidth = larg * 3; dentro(); g.stroke(); }); c.com({}, () => { g.strokeStyle = c.css(c.mistura(cor, '#ffffff', .35), fio); g.lineWidth = larg * .55; dentro(); g.stroke(); }); };
const pontinhos = (c, n, x, y, rx, ry, cor, de = 0) => { for (let i = 0; i < n; i++) { const a = c.sorte(0, c.TAU), q = Math.sqrt(c.sorte(de, 1)); c.brilho(x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q, c.sorte(5, 16), cor, c.sorte(.4, .95)); } };
/** Linhas de luz finas, com um brilho por baixo. */
const luzes = (c, cor, w, tracar, { a = .9, borra = 9 } = {}) => { const { g } = c; c.camada(borra, k => { k.strokeStyle = c.css(cor, a * .8); k.lineWidth = w * 2.8; k.lineCap = 'round'; k.beginPath(); tracar(k); k.stroke(); }); g.save(); g.strokeStyle = c.css(c.mistura(cor, '#ffffff', .4), a); g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); tracar(g); g.stroke(); g.restore(); };
const lotus = (c, x, y, r, claro, escuro) => { for (const [k, n, abre] of [[1, 9, 78], [.86, 7, 58], [.66, 5, 34]]) for (let i = 0; i < n; i++) { const a = -abre + 2 * abre * i / (n - 1); c.folha(x, y, a, r * k * (1 - Math.abs(a) / 300), r * .36, { forma: 'petala', claro, escuro, nervuras: 5, veia: .16, vinco: .2, sombra: .3 }); } };

/** O fundo das formas-pensamento: a mesma noite para todas, para a cor falar. */
const noite = (c, cor) => { const { g } = c; g.fillStyle = c.roda(480, 480, 700, [[0, c.css(c.mistura('#141a3c', cor, .16))], [.6, '#0e1230'], [1, '#070918']]); g.fillRect(0, 0, 960, 960); c.estrelas(120, 960); c.brilho(480, 480, 470, cor, .2); };
/** Um corpo de cor macia: muitas manchas somadas dentro de uma forma. */
const vapor = (c, n, cores, onde, tam, { borra = 16, a = .3 } = {}) => c.camada(borra, k => { for (let i = 0; i < n; i++) { const [x, y, f = 1] = onde(i / n, i), r = tam * f * c.sorte(.6, 1.3); k.fillStyle = c.css(cores[i % cores.length], a * c.sorte(.5, 1)); k.beginPath(); k.ellipse(x, y, r, r * c.sorte(.6, 1), c.sorte(0, 3), 0, c.TAU); k.fill(); } });
const seta = (g, pts) => { g.beginPath(); pts.forEach((p, i) => i ? p.length === 2 ? g.lineTo(...p) : p.length === 4 ? g.quadraticCurveTo(...p) : g.bezierCurveTo(...p) : g.moveTo(...p)); g.closePath(); };

export const CENAS_DA_TEOSOFIA = {
  /** O índice: as posições batem com `CORPOS_DA_TEOSOFIA` em `lib/altar/guias/teosofia.ts`. */
  corpos: { w: 1200, h: 1400, pintar(c) {
    const { g } = c; c.ceu([[0, '#070922'], [.45, '#171a4a'], [.8, '#33285e'], [1, '#140f2c']]); c.estrelas(420, 1400); c.nuvem(260, 300, 700, 170, '#4a56b8', .16); c.nuvem(960, 1010, 700, 180, '#9a4a90', .17); c.nuvem(900, 260, 520, 120, '#3a8a98', .12);
    c.brilho(600, 690, 700, '#ffe9bc', .16); ovo(c, 600, 690, 500, 565, CORES.atmico, { a: .2, larg: 6 }); for (let i = 0; i < 48; i++) { const a = i / 48 * c.TAU, r = i % 2 ? 1.05 : 1.1; c.com({ globalCompositeOperation: 'lighter' }, () => { g.strokeStyle = 'rgba(255,240,204,.3)'; g.lineWidth = 3; g.beginPath(); g.moveTo(600 + Math.cos(a) * 508, 690 + Math.sin(a) * 573); g.lineTo(600 + Math.cos(a) * 500 * r, 690 + Math.sin(a) * 565 * r); g.stroke(); }); }
    ovo(c, 600, 690, 430, 490, CORES.budico, { a: .34 }); pontinhos(c, 46, 600, 690, 428, 488, '#a8ccff', .78);
    ovo(c, 600, 690, 360, 415, CORES.causal, { a: .3 }); for (let i = 0; i < 28; i++) { const a = i / 28 * c.TAU; c.bola(600 + Math.cos(a) * 360, 690 + Math.sin(a) * 415, i % 4 ? 5 : 9, '#8ff0da', { sombra: 0 }); }
    ovo(c, 600, 690, 292, 345, CORES.mental, { a: .34 }); c.com({ globalCompositeOperation: 'lighter' }, () => { g.strokeStyle = 'rgba(255,222,120,.22)'; g.lineWidth = 2; for (let j = 0; j < 6; j++) { g.beginPath(); for (let i = 0; i <= 3; i++) { const a = -Math.PI / 2 + i * c.TAU / 3 + j * Math.PI / 9; g.lineTo(600 + Math.cos(a) * 288, 690 + Math.sin(a) * 341); } g.stroke(); } });
    g.save(); g.beginPath(); g.ellipse(600, 690, 232, 280, 0, 0, c.TAU); g.clip(); vapor(c, 90, ['#ff5c8c', '#ff9a5c', '#6a7cff', '#62d08a', '#c868e0'], () => { const a = c.sorte(0, c.TAU), q = c.sorte(.72, 1); return [600 + Math.cos(a) * 228 * q, 690 + Math.sin(a) * 276 * q]; }, 44, { a: .24, borra: 18 }); g.restore(); ovo(c, 600, 690, 232, 280, CORES.astral, { a: .22 });
    c.com({ filter: 'blur(14px)' }, () => { g.fillStyle = 'rgba(4,4,18,.6)'; g.beginPath(); g.ellipse(600, 884, 214, 22, 0, 0, c.TAU); g.fill(); }); figura(c, 600, 878, 1.09, { cima: '#e6e0ff', baixo: '#a79fe0', alfa: .34, borra: 5, halo: '#b9b2e2' }); figura(c, 600, 870, .98, { roupa: '#b0705a', calca: '#5c4a78' }); c.brilho(600, 650, 90, '#ffe2a8', .5); c.fim(.4);
  } },

  /** O corpo que se toca: manhã, chão, pão e água. */
  fisico: { w: 1200, h: 900, pintar(c) {
    const { g } = c; c.ceu([[0, '#5a86b4'], [.55, '#f0c79a'], [1, '#ffe6b8']], 560); c.brilho(930, 330, 520, '#ffe2a0', .8); g.fillStyle = '#fff6d6'; g.beginPath(); g.arc(930, 330, 58, 0, c.TAU); g.fill(); c.nuvem(340, 170, 560, 54, '#fff0e0', .34); c.morro(500, 40, 210, '#a89a9c', '#8a8490'); const m = c.morro(560, 26, 180, '#7a9a78', '#4c7258'); c.mata(m, 0, 1200, 54, '#5a7f62', 16); c.morro(640, 16, 320, '#b4a85c', '#4a4a2c'); c.grama(0, 1200, 660, 900, 1500, 42, '#e4d67a', '#5a6a34');
    c.copa(70, 330, 190, 170, '#a8bc5c', '#2e5038', { n: 1400, tam: 17 }); c.haste([[60, 800], [74, 560], [66, 380]], 70, 46, '#6a4a3a'); c.copa(110, 270, 150, 100, '#c4cc6c', '#3a5c3c', { n: 700, tam: 16 });
    c.com({ filter: 'blur(12px)' }, () => { g.fillStyle = 'rgba(30,20,20,.5)'; g.beginPath(); g.ellipse(610, 818, 300, 26, 0, 0, c.TAU); g.fill(); }); figura(c, 600, 812, 1.36, { pele: '#b9774f', roupa: '#d8a24c', calca: '#47607c', cabelo: '#2c1a18', luz: '#ffe9b8' }); c.peca('pao', 236, 862, 190); c.peca('calice', 940, 856, 96); c.peca('terra', 1070, 866, 140); c.peca('manjericao', 1070, 812, 150); c.grama(280, 900, 858, 900, 260, 34, '#e4d67a', '#5a6a34'); c.fim(.34);
  } },

  /** O duplo cinza-violeta e os rios de vitalidade que ele leva. */
  eterico: { w: 1200, h: 900, pintar(c) {
    const { g, sorte } = c; c.ceu([[0, '#12122e'], [.6, '#38346a'], [1, '#6a6296']], 700); c.estrelas(170, 420); c.nuvem(300, 260, 620, 80, '#8a84c4', .2); c.nuvem(950, 380, 560, 70, '#a49ad8', .18); const m = c.morro(600, 34, 200, '#2e2c5a', '#17162f'); c.mata(m, 0, 1200, 70, '#232148', 18); c.nevoa(660, 80, '#c4bdf0', .28); g.fillStyle = c.reta(0, 700, 0, 900, [[0, '#2a2850'], [1, '#0e0d20']]); g.fillRect(0, 716, 1200, 184);
    for (const [e, a] of [[1.62, .16], [1.52, .24], [1.42, .34]]) figura(c, 600, 806 + (e - 1.3) * 60, e, { cima: '#ece8ff', baixo: '#9d95dc', alfa: a, borra: 7, halo: '#b9b2e2' }); figura(c, 600, 806, 1.3, { cima: '#4c4678', baixo: '#231f44' });
    // Os rios: do alto da cabeça ao chão, pelos braços e pelas pernas.
    const Y = v => 806 + v * 1.3, X = v => 600 + v * 1.3; for (const [w, cor, k] of [[3.2, '#f4f0ff', 1], [2, '#c9c0ff', .55], [2, '#c9c0ff', 1.5]]) for (const s of [-1, 1]) { luzes(c, cor, w, t => { t.moveTo(X(0), Y(-396)); t.bezierCurveTo(X(s * 10 * k), Y(-330), X(s * 26 * k), Y(-290), X(s * 60), Y(-262)); t.bezierCurveTo(X(s * 98), Y(-230), X(s * (104 + 6 * k)), Y(-140), X(s * 160), Y(-62)); }, { borra: 6 }); luzes(c, cor, w, t => { t.moveTo(X(0), Y(-330)); t.bezierCurveTo(X(s * 14 * k), Y(-240), X(s * 20 * k), Y(-130), X(s * 40), Y(-62)); t.bezierCurveTo(X(s * 90), Y(-46 - 10 * k), X(s * 150), Y(-50), X(s * 178), Y(-34)); }, { borra: 6 }); }
    for (let i = 0; i < 60; i++) { const y = sorte(-390, -40), x = sorte(-1, 1) * (y < -300 ? 20 : 70); c.brilho(X(x), Y(y), sorte(6, 15), '#efeaff', .8); } c.brilho(600, Y(-200), 230, '#d8d0ff', .4); for (const [x, l] of [[150, 200], [1050, 200]]) { c.brilho(x, 740, 190, '#c4bcff', .4); c.peca('lavanda', x, 868, l, { tom: '#d4ccff' }); } c.fim(.5);
  } },

  /** O corpo que sente: um mar que muda de cor. */
  astral: { w: 1200, h: 900, pintar(c) {
    const { g, sorte } = c; c.ceu([[0, '#1a1040'], [.5, '#7a3a86'], [.85, '#f07a80'], [1, '#ffb47a']], 600); c.estrelas(110, 280); c.agua(560, 900, '#b85c90', '#1c1650', 600, { forca: 1.3 });
    for (let i = 0; i < 9; i++) { const y = 610 + i * 34; c.com({ globalCompositeOperation: 'lighter' }, () => { g.strokeStyle = ['rgba(255,150,170,.3)', 'rgba(255,200,130,.26)', 'rgba(140,160,255,.3)'][i % 3]; g.lineWidth = 4 + i * .9; g.beginPath(); for (let x = 0; x <= 1200; x += 12) g.lineTo(x, y + Math.sin(x / (70 + i * 14) + i * 2) * (8 + i * 2.4)); g.stroke(); }); }
    g.save(); g.beginPath(); g.ellipse(600, 470, 372, 412, 0, 0, c.TAU); g.clip(); vapor(c, 190, ['#ff5c8c', '#ffa04e', '#6f7cff', '#5fd48e', '#d06aec', '#ffd666'], i => { const a = i * c.TAU * 5, q = .5 + .5 * sorte(.2, 1); return [600 + Math.cos(a) * 356 * q, 470 + Math.sin(a) * 396 * q]; }, 62, { a: .32, borra: 22 }); g.restore();
    for (const [cor, k, f] of [['#ff9ab8', .86, 0], ['#ffc98a', .72, 2], ['#a8b4ff', .94, 4], ['#a6efc0', .62, 5]]) luzes(c, cor, 3, t => { for (let i = 0; i <= 90; i++) { const a = f + i / 90 * c.TAU * .72, r = k * (1 + .06 * Math.sin(a * 5)); t[i ? 'lineTo' : 'moveTo'](600 + Math.cos(a) * 360 * r, 470 + Math.sin(a) * 400 * r); } }, { a: .7 });
    ovo(c, 600, 470, 372, 412, CORES.astral, { a: .2 }); figura(c, 600, 742, 1.22, { cima: '#ffe4ec', baixo: '#7c3c8c', halo: '#ff86a8' }); c.brilho(600, 470, 130, '#ffd2dc', .7); c.vagalumes(26, 120, 120, 1080, 700, '#ffd0c4'); c.peca('quartzo-rosa', 150, 872, 130); c.peca('buzio', 1050, 872, 140); c.fim(.46);
  } },

  /** O corpo que pensa: linhas claras, formas simples e uma ordem que se percebe. */
  mental: { w: 1200, h: 900, pintar(c) {
    const { g, sorte } = c; c.ceu([[0, '#0e1c3e'], [.6, '#2a5078'], [1, '#e8b862']], 760); c.estrelas(200, 520); c.brilho(600, 440, 640, '#ffd860', .34); g.fillStyle = c.reta(0, 740, 0, 900, [[0, '#6a5430'], [1, '#1c1a24']]); g.fillRect(0, 744, 1200, 156); g.fillStyle = 'rgba(255,230,160,.4)'; g.fillRect(0, 744, 1200, 4);
    ovo(c, 600, 460, 380, 416, CORES.mental, { a: .36 });
    const pol = (x, y, r, n, giro, cor, w = 3) => luzes(c, cor, w, t => { for (let i = 0; i <= n; i++) { const a = giro + i / n * c.TAU; t[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } }, { a: .75, borra: 6 }); for (let i = 0; i < 6; i++) pol(600, 460, 330, 3, i * Math.PI / 9, '#ffe07a', 1.6); pol(600, 460, 352, 12, 0, '#fff0b0', 2);
    for (const [x, y, r, n, giro] of [[196, 230, 62, 3, -Math.PI / 2], [1010, 210, 56, 4, Math.PI / 4], [150, 500, 48, 5, -Math.PI / 2], [1056, 500, 58, 6, 0], [330, 96, 34, 8, 0], [880, 92, 38, 40, 0]]) { pol(x, y, r, n, giro, '#ffe9a0', 4); c.brilho(x, y, r * 1.6, '#ffe07a', .4); }
    for (const pts of [[[196, 230], [330, 96], [600, 60], [880, 92], [1010, 210]], [[196, 230], [150, 500]], [[1010, 210], [1056, 500]]]) luzes(c, '#ffe9b8', 1.6, t => pts.forEach((p, i) => t[i ? 'lineTo' : 'moveTo'](...p)), { a: .5, borra: 5 }); for (let i = 0; i < 40; i++) { const a = i / 40 * c.TAU; c.brilho(600 + Math.cos(a) * 352, 460 + Math.sin(a) * 352, sorte(5, 11), '#fff4c4', .8); }
    figura(c, 600, 760, 1.22, { cima: '#fffbe0', baixo: '#b07c2c', halo: '#ffd454' }); c.brilho(600, 330, 130, '#fff2b0', .5); c.peca('livro', 176, 872, 230); c.peca('citrino', 1040, 868, 130); c.peca('papel', 912, 876, 130); c.fim(.42);
  } },

  /** O corpo que guarda: uma árvore clara, com um fruto para cada vida. */
  causal: { w: 1200, h: 900, pintar(c) {
    const { g, sorte } = c; c.ceu([[0, '#061a2a'], [.6, '#12484e'], [1, '#3a8a7c']], 760); c.estrelas(240, 560); c.nevoa(700, 80, '#a8f0dc', .24); g.fillStyle = c.reta(0, 730, 0, 900, [[0, '#1c5a54'], [1, '#061820']]); g.beginPath(); g.moveTo(0, 770); g.quadraticCurveTo(600, 706, 1200, 770); g.lineTo(1200, 900); g.lineTo(0, 900); g.fill(); c.grama(0, 1200, 750, 900, 1000, 32, '#7ce0c0', '#124440');
    // A árvore por trás, que é o próprio corpo: os galhos chegam à borda.
    const galho = (x, y, a, l, w, n) => { const [dx, dy] = c.rumo(a), v = sorte(-.12, .12) * l, x2 = x + dx * l, y2 = y + dy * l; luzes(c, '#9cf0da', Math.max(1.4, w), t => { t.moveTo(x, y); t.quadraticCurveTo(x + dx * l * .5 + dy * v, y + dy * l * .5 - dx * v, x2, y2); }, { a: .62, borra: 7 }); if (!n) { pontas.push([x2, y2]); return; } for (const s of n % 2 ? [-1, 1] : [-1, .15, 1]) galho(x2, y2, a + s * sorte(22, 34), l * sorte(.68, .8), w * .66, n - 1); }, pontas = [];
    galho(600, 640, 0, 190, 13, 3); for (const s of [-1, 1]) galho(600, 560, s * 46, 190, 9, 2); ovo(c, 600, 430, 430, 390, CORES.causal, { a: .3 });
    pontas.forEach(([x, y], i) => { const cor = ['#ffd878', '#ff9a86', '#8ff0da', '#b8a4ff', '#fff0c0'][i % 5]; c.brilho(x, y, 40, cor, .7); c.bola(x, y, 11, cor, { sombra: 0 }); }); figura(c, 600, 806, 1.02, { cima: '#e8fff6', baixo: '#1c6a62', halo: '#6fdcc4' }); c.brilho(600, 580, 100, '#d8fff0', .7); c.vagalumes(22, 80, 560, 1120, 820, '#c8ffe8'); c.peca('jade', 220, 868, 120); c.peca('malaquita', 990, 868, 130); c.fim(.5);
  } },

  /** O corpo da união: muitas pessoas, um fio só. */
  budico: { w: 1200, h: 900, pintar(c) {
    const { g, sorte } = c; c.ceu([[0, '#070f34'], [.6, '#1c3c8a'], [1, '#7ab0f0']], 640); c.estrelas(260, 520); c.brilho(600, 420, 620, '#7ab4ff', .4); c.agua(610, 900, '#5a90dc', '#0a1644', 600, { forca: 1.5 });
    const gente = [[150, 690, .42], [330, 652, .36], [880, 652, .36], [1056, 690, .42], [70, 806, .62], [1130, 806, .62], [300, 806, .56], [900, 806, .56]], peito = (x, y, s) => [x, y - 215 * s], centro = peito(600, 770, 1.06);
    for (const p of gente) { const [x, y] = peito(...p); luzes(c, '#bcd8ff', 2.4, t => { t.moveTo(...centro); t.quadraticCurveTo((x + centro[0]) / 2, Math.min(y, centro[1]) - 150, x, y); }, { a: .75 }); } for (let i = 0; i < gente.length; i++) for (const j of [i + 2, i + 3]) if (gente[j]) { const a = peito(...gente[i]), b = peito(...gente[j]); luzes(c, '#8ab8ff', 1.3, t => { t.moveTo(...a); t.quadraticCurveTo((a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 60, ...b); }, { a: .4, borra: 5 }); }
    for (const r of [170, 250, 330, 410]) ovo(c, 600, 430, r, r, CORES.budico, { a: .1, fio: .5, larg: 3 }); for (const p of gente) { figura(c, ...p, { cima: '#e6f0ff', baixo: '#3462b8', halo: '#8ab8ff', alfa: .92 }); c.brilho(...peito(...p), 60 * p[2] + 26, '#fff2c8', .85); }
    lotus(c, 600, 838, 260, '#f4f8ff', '#6a8ee0'); figura(c, 600, 770, 1.06, { cima: '#ffffff', baixo: '#5a8ae0', halo: '#9cc4ff' }); c.brilho(...centro, 110, '#fff4d0', .75); for (let i = 0; i < 40; i++) c.brilho(sorte(0, 1200), sorte(80, 640), sorte(5, 13), '#dceaff', .7); c.fim(.46);
  } },

  /** O corpo da vontade: quase só luz. */
  atmico: { w: 1200, h: 900, pintar(c) {
    const { g, sorte } = c; g.fillStyle = c.roda(600, 400, 820, [[0, '#ffe9b4'], [.2, '#f0b868'], [.46, '#a0623c'], [.74, '#3c2850'], [1, '#0c0a24']]); g.fillRect(0, 0, 1200, 900); c.estrelas(260, 900);
    c.com({ globalCompositeOperation: 'lighter', filter: 'blur(5px)' }, () => { for (let i = 0; i < 90; i++) { const a = i / 90 * c.TAU + sorte(-.02, .02), l = sorte(420, 820), w = sorte(.004, .018); g.fillStyle = c.roda(600, 400, l, [[0, 'rgba(255,240,200,.2)'], [1, 'rgba(255,220,150,0)']]); g.beginPath(); g.moveTo(600, 400); g.lineTo(600 + Math.cos(a - w) * l, 400 + Math.sin(a - w) * l); g.lineTo(600 + Math.cos(a + w) * l, 400 + Math.sin(a + w) * l); g.fill(); } });
    for (const [r, n] of [[210, 12], [290, 24], [374, 36]]) for (let i = 0; i < n; i++) { const a = i / n * c.TAU; c.folha(600 + Math.cos(a) * r, 400 + Math.sin(a) * r, a * 180 / Math.PI + 90, 74 - r * .07, 26 - r * .02, { forma: 'petala', claro: '#fffaf0', escuro: '#e0a458', nervuras: 0, vinco: .1, sombra: 0 }); }
    c.brilho(600, 400, 430, '#ffe2a0', .34); c.nuvem(280, 830, 760, 90, '#ffe6c0', .4); c.nuvem(930, 840, 760, 90, '#ffdcb4', .4); figura(c, 600, 720, 1.24, { cima: '#ffffff', baixo: '#d88c48', halo: '#fff6dc' }); c.brilho(600, 480, 120, '#ffffff', .8); c.brilho(600, 200, 90, '#ffffff', .7); c.vagalumes(46, 90, 60, 1110, 820, '#fff0c4'); c.fim(.5);
  } },

  /** Afeto sem direção: uma nuvem cor-de-rosa que gira devagar. */
  'forma-afeto': { w: 960, h: 960, pintar(c) {
    noite(c, '#ff8fb4'); vapor(c, 240, ['#ff8fb4', '#ffb4cc', '#f0648f', '#ffd2e0'], t => { const a = t * c.TAU * 3, r = 60 + 230 * t * c.sorte(.7, 1.1); return [480 + Math.cos(a) * r * 1.15, 480 + Math.sin(a) * r * .8, 1.2 - t * .5]; }, 74, { a: .3, borra: 20 });
    for (let j = 0; j < 4; j++) luzes(c, '#ffd0e0', 2.4, t => { for (let i = 0; i <= 80; i++) { const k = i / 80, a = j * 1.6 + k * 4.2, r = 50 + 240 * k; t[i ? 'lineTo' : 'moveTo'](480 + Math.cos(a) * r * 1.15, 480 + Math.sin(a) * r * .8); } }, { a: .4, borra: 10 }); c.brilho(480, 480, 180, '#fff0f4', .6); c.fim(.4);
  } },
  /** Proteção: asas que saem de um centro de sol. */
  'forma-protecao': { w: 960, h: 960, pintar(c) {
    noite(c, '#ffb08f'); for (const s of [-1, 1]) for (let f = 2; f >= 0; f--) for (let i = 0; i < 9; i++) { const t = i / 8, a = s * (26 + t * 84 + f * 5), l = (330 - f * 74) * (1 - t * .42); c.folha(480 + s * 34, 520, a, l, 62 - f * 8, { forma: 'petala', claro: ['#ffe2ea', '#ffc0d2', '#ff9ab8'][f], escuro: ['#e87c9c', '#d85c86', '#c04878'][f], nervuras: 8, veia: .14, curva: -s * 26, vinco: .18, sombra: .3 }); }
    c.brilho(480, 510, 330, '#ffdf96', .7); for (const [k, cor] of [[1, '#ffd878'], [.68, '#ffeeb8'], [.36, '#ffffff']]) c.com({ filter: 'blur(9px)' }, () => { c.g.fillStyle = cor; c.g.beginPath(); c.g.ellipse(480, 520, 64 * k, 116 * k, 0, 0, c.TAU); c.g.fill(); }); c.vagalumes(20, 160, 160, 800, 840, '#ffe6b8'); c.fim(.4);
  } },
  /** Devoção decidida: uma ponta azul que sobe. */
  'forma-devocao': { w: 960, h: 960, pintar(c) {
    const { g } = c; noite(c, '#5a9cff'); c.camada(26, k => { k.fillStyle = 'rgba(80,150,255,.7)'; seta(k, [[480, 90], [560, 420, 660, 640, 700, 820], [600, 770, 540, 760, 480, 790], [420, 760, 360, 770, 260, 820], [300, 640, 400, 420, 480, 90]]); k.fill(); });
    for (const [k, cima, baixo] of [[1, '#d8ecff', '#1c4cc0'], [.7, '#f0f8ff', '#3c78e8'], [.4, '#ffffff', '#8cbcff']]) { g.save(); g.translate(480, 800); g.scale(k, .4 + k * .6); g.fillStyle = c.reta(0, -710, 0, 10, [[0, cima], [1, baixo]]); g.globalAlpha = .82; seta(g, [[0, -710], [70, -390, 160, -170, 206, 0], [120, -40, 60, -44, 0, -10], [-60, -44, -120, -40, -206, 0], [-160, -170, -70, -390, 0, -710]]); g.fill(); g.restore(); }
    for (const s of [-1, -.5, 0, .5, 1]) luzes(c, '#cfe6ff', 2, t => { t.moveTo(480 + s * 170, 778); t.quadraticCurveTo(480 + s * 90, 420, 480, 100); }, { a: .55, borra: 6 }); c.brilho(480, 110, 150, '#eaf5ff', .9); c.fim(.4);
  } },
  /** A vontade de entender: um saca-rolhas amarelo que avança. */
  'forma-curiosidade': { w: 960, h: 960, pintar(c) {
    noite(c, '#ffd454'); const p = t => { const a = t * c.TAU * 5.5, r = 132 * (1 - t) ** .8 + 4, u = [.75, -.66], n = [.66, .75], k = Math.cos(a) * r, d = Math.sin(a) * r * .42; return [230 + t * 575 + n[0] * k + u[0] * d, 706 - t * 506 + n[1] * k + u[1] * d, Math.sin(a)]; };
    const N = 900, pts = Array.from({ length: N }, (_, i) => [...p(i / N), i / N]); for (const frente of [false, true]) { if (frente) c.brilho(520, 450, 300, '#ffe68a', .24); for (let i = 1; i < N; i++) { const [x, y, z, t] = pts[i]; if ((z > 0) !== frente) continue; const [a, b] = pts[i - 1]; c.g.lineCap = 'round'; for (const [k, cor] of [[1, c.mistura('#8a5a10', '#ffb020', .5 + z * .5)], [.62, c.mistura('#d89020', '#ffe060', .5 + z * .5)], [.24, '#fff8d0']]) { c.g.strokeStyle = c.css(cor); c.g.lineWidth = (34 * (1 - t) + 9) * k; c.g.beginPath(); c.g.moveTo(a, b); c.g.lineTo(x, y); c.g.stroke(); } } }
    c.brilho(802, 200, 130, '#fffbe0', .95); c.vagalumes(18, 120, 120, 860, 860, '#ffeaa0'); c.fim(.4);
  } },
  /** Simpatia por todos: linhas verdes em folha, com rosa entre elas. */
  'forma-simpatia': { w: 960, h: 960, pintar(c) {
    noite(c, '#6fe08c'); vapor(c, 120, ['#ff9ab8', '#ffc0d0'], () => { const y = c.sorte(-1, 1), w = Math.cos(y * 1.5) * 210; return [480 + c.sorte(-1, 1) * w, 480 + y * 340]; }, 52, { a: .24, borra: 24 });
    for (let i = -9; i <= 9; i++) { const k = i / 9; luzes(c, Math.abs(i) % 3 ? '#6fe08c' : '#b8ffc8', Math.abs(i) === 9 ? 5 : 2.6, t => { t.moveTo(480, 130); t.bezierCurveTo(480 + k * 420, 300, 480 + k * 380, 660, 480, 840); }, { a: .82, borra: 8 }); } for (const s of [-1, 1]) for (let i = 0; i < 5; i++) luzes(c, '#a4f4b8', 2, t => { const y = 270 + i * 105; t.moveTo(480, y + 60); t.quadraticCurveTo(480 + s * 120, y + 50, 480 + s * (215 - Math.abs(i - 2) * 34), y - 20); }, { a: .55, borra: 6 }); c.brilho(480, 480, 200, '#ffe0ea', .55); c.fim(.4);
  } },
  /** Ambição boa: um projétil laranja que sobe, com ganchos que já puxam o que quer. */
  'forma-ambicao': { w: 960, h: 960, pintar(c) {
    const { g } = c; noite(c, '#ff9a3c'); for (const s of [-1, 1]) for (const [y, l] of [[600, 200], [500, 165], [410, 125]]) { for (const [w, cor] of [[34, '#b04c10'], [22, '#f08024'], [8, '#ffd08a']]) { g.strokeStyle = cor; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(480 + s * 50, y); g.bezierCurveTo(480 + s * (90 + l * .5), y + 20, 480 + s * (70 + l), y - 50, 480 + s * (40 + l), y - 130); g.quadraticCurveTo(480 + s * (30 + l), y - 168, 480 + s * (l - 6), y - 150); g.stroke(); } }
    c.camada(22, k => { k.fillStyle = 'rgba(255,140,40,.7)'; seta(k, [[480, 110], [620, 330, 600, 620, 560, 820], [480, 780, 400, 820], [360, 620, 340, 330, 480, 110]]); k.fill(); }); for (const [k, a, b] of [[1, '#ffd49a', '#c0540c'], [.66, '#ffe8c0', '#f08424'], [.32, '#fffaf0', '#ffc878']]) { g.save(); g.translate(480, 800); g.scale(k, .5 + k * .5); g.fillStyle = c.reta(0, -690, 0, 0, [[0, a], [1, b]]); seta(g, [[0, -690], [132, -470, 112, -180, 76, 10], [0, -34, -76, 10], [-112, -180, -132, -470, 0, -690]]); g.fill(); g.restore(); } c.brilho(480, 130, 130, '#fff0d0', .85); c.fim(.4);
  } },
  /** A raiva que explode: um estouro vermelho, vazio no meio. */
  'forma-raiva': { w: 960, h: 960, pintar(c) {
    const { g, sorte } = c; noite(c, '#ff3c28'); for (const [n, r0, r1, w, cor, a] of [[34, 90, 400, 44, '#8c1410', .8], [30, 80, 350, 30, '#e8301c', .9], [24, 76, 270, 18, '#ff7a30', .95], [16, 74, 180, 9, '#ffd090', .9]]) c.com({ filter: `blur(${w > 30 ? 7 : 2}px)` }, () => { for (let i = 0; i < n; i++) { const an = i / n * c.TAU + sorte(-.07, .07), l = r0 + (r1 - r0) * sorte(.6, 1.1), k = w / 480, m = (r0 + l) / 2, v = sorte(-.06, .06); g.fillStyle = c.css(cor, a); g.beginPath(); g.moveTo(480 + Math.cos(an - k) * r0, 480 + Math.sin(an - k) * r0); g.lineTo(480 + Math.cos(an - k * .9 + v) * m, 480 + Math.sin(an - k * .9 + v) * m); g.lineTo(480 + Math.cos(an) * l, 480 + Math.sin(an) * l); g.lineTo(480 + Math.cos(an + k * .7 + v) * m, 480 + Math.sin(an + k * .7 + v) * m); g.lineTo(480 + Math.cos(an + k) * r0, 480 + Math.sin(an + k) * r0); g.fill(); } });
    g.fillStyle = c.roda(480, 480, 116, [[0, '#0a0410'], [.7, 'rgba(26,6,16,.96)'], [1, 'rgba(60,8,10,0)']]); g.beginPath(); g.arc(480, 480, 116, 0, c.TAU); g.fill(); for (let i = 0; i < 40; i++) { const a = sorte(0, c.TAU), r = sorte(300, 450); c.brilho(480 + Math.cos(a) * r, 480 + Math.sin(a) * r, sorte(6, 16), '#ff8a50', .9); } c.fim(.4);
  } },
  /** O ciúme que vigia: uma serpente verde-parda de cabeça erguida. */
  'forma-ciume': { w: 960, h: 960, pintar(c) {
    const { g } = c; noite(c, '#7a8a3c'); const P = [[250, 800], [560, 830], [760, 740], [640, 640], [370, 660], [270, 560], [420, 480], [620, 470], [640, 330], [500, 250], [440, 230]], em = t => { const s = Math.min(.9999, t) * (P.length - 1), i = s | 0, f = s - i, Q = j => P[Math.max(0, Math.min(P.length - 1, j))]; return [0, 1].map(d => .5 * (2 * Q(i)[d] + (Q(i + 1)[d] - Q(i - 1)[d]) * f + (2 * Q(i - 1)[d] - 5 * Q(i)[d] + 4 * Q(i + 1)[d] - Q(i + 2)[d]) * f * f + (3 * Q(i)[d] - Q(i - 1)[d] - 3 * Q(i + 1)[d] + Q(i + 2)[d]) * f ** 3)); }, larg = t => 74 * Math.min(1, t * 2.4 + .1) * (1 - Math.max(0, t - .7) * .9);
    const N = 420; g.lineCap = 'round'; c.com({ shadowColor: 'rgba(0,0,10,.7)', shadowBlur: 26, shadowOffsetY: 14 }, () => { g.strokeStyle = '#1e240e'; for (let i = 0; i < N; i += 3) { g.lineWidth = larg(i / N) + 6; g.beginPath(); g.moveTo(...em(i / N)); g.lineTo(...em((i + 4) / N)); g.stroke(); } }); for (const [k, dy, cor] of [[1, 0, '#4c5420'], [.72, -.1, '#7a8434'], [.38, -.22, '#b4b458']]) for (let i = 0; i < N; i++) { const t = i / N, w = larg(t), [a, b] = em(t), [d, e] = em(t + 1 / N); g.strokeStyle = c.css(c.mistura(cor, '#7a4a24', .25 + .25 * Math.sin(i * .32))); g.lineWidth = w * k; g.beginPath(); g.moveTo(a, b + dy * w); g.lineTo(d, e + dy * w); g.stroke(); }
    g.save(); g.translate(424, 228); g.rotate(-.12); g.fillStyle = c.reta(0, -44, 0, 44, [[0, '#c0bc62'], [.5, '#7a8434'], [1, '#383e16']]); g.beginPath(); g.moveTo(50, -30); g.bezierCurveTo(10, -60, -60, -44, -112, -4); g.bezierCurveTo(-70, 34, 0, 48, 50, 30); g.closePath(); g.fill(); g.fillStyle = '#ffdf70'; g.beginPath(); g.ellipse(-42, -16, 13, 9, .2, 0, c.TAU); g.fill(); g.fillStyle = '#14100a'; g.beginPath(); g.ellipse(-42, -16, 3.4, 9, 0, 0, c.TAU); g.fill(); g.strokeStyle = '#d8402c'; g.lineWidth = 5; g.beginPath(); g.moveTo(-112, -2); g.lineTo(-160, 6); g.lineTo(-184, -8); g.moveTo(-160, 6); g.lineTo(-182, 24); g.stroke(); g.restore(); c.brilho(382, 212, 80, '#ffe68a', .5); c.fim(.42);
  } },
  /** O susto: meias-luas quebradas, do cinza ao vermelho. */
  'forma-medo': { w: 960, h: 960, pintar(c) {
    const { g, sorte } = c; noite(c, '#a8b4c4'); for (let i = 0; i < 26; i++) { const t = i / 25, x = 480 + Math.sin(i * 2.4) * (70 + 230 * t) + sorte(-26, 26), y = 800 - t * 640 + sorte(-20, 20), r = 104 - 54 * t, cor = t < .55 ? c.mistura('#5c6474', '#c8d2de', sorte(.2, 1)) : c.mistura('#a8b0bc', '#e8402c', (t - .5) * 1.9); g.save(); g.translate(x, y); g.rotate(sorte(0, c.TAU)); g.shadowColor = c.css(cor, .8); g.shadowBlur = 24; g.fillStyle = c.reta(-r, -r, r, r, [[0, c.css(c.mistura(cor, '#ffffff', .45))], [1, c.css(c.mistura(cor, '#0a0c1c', .35))]]); g.beginPath(); g.arc(0, 0, r, .2, Math.PI * sorte(.8, 1.15)); g.quadraticCurveTo(-r * .06, r * .86, r * Math.cos(.2), r * Math.sin(.2)); g.closePath(); g.fill(); g.restore(); }
    c.nevoa(820, 120, '#a8b4c4', .2); c.fim(.46);
  } },
  /** A cobiça: garras de um verde turvo, viradas para baixo. */
  'forma-cobica': { w: 960, h: 960, pintar(c) {
    const { g } = c; noite(c, '#5c7a3c'); vapor(c, 130, ['#4c5c2c', '#6a7436', '#3c4424', '#7a6a34'], () => [480 + c.sorte(-1, 1) * 300, 280 + c.sorte(-1, 1) * 110], 70, { a: .5, borra: 18 });
    [[-290, 560, 26], [-176, 660, 18], [-60, 720, 6], [64, 712, -6], [180, 650, -18], [292, 550, -26]].forEach(([dx, y, v]) => { const x0 = 480 + dx * .78, x1 = 480 + dx + v; for (const [k, cor] of [[1, '#2a3216'], [.76, '#5c6c2c'], [.4, '#98a04c']]) { g.fillStyle = cor; const w = 40 * k; g.beginPath(); g.moveTo(x0 - w, 270); g.bezierCurveTo(x0 - w * 1.2, 430, x1 - w * 1.5, y - 90, x1 + v * .8, y + 60); g.quadraticCurveTo(x1 + w * .7 + v, y - 40, x1 + w * .8, y - 130); g.bezierCurveTo(x1 + w, y - 230, x0 + w * 1.3, 400, x0 + w, 270); g.closePath(); g.fill(); } g.fillStyle = 'rgba(236,232,170,.7)'; g.beginPath(); g.ellipse(x1 + v * .5, y - 4, 5, 34, -v * .02, 0, c.TAU); g.fill(); }); vapor(c, 90, ['#4c5c2c', '#6a7436', '#3c4424', '#7a6a34'], () => [480 + c.sorte(-1, 1) * 310, 285 + c.sorte(-1, 1) * 46], 62, { a: .6, borra: 14 }); c.brilho(480, 860, 170, '#ffd46a', .5); c.peca('moeda', 480, 900, 130); c.fim(.46);
  } },

  /** O emblema, sem a suástica, que a página explica. As posições batem com `EMBLEMA`. */
  emblema: { w: 1200, h: 1200, pintar(c) {
    const { g } = c; g.fillStyle = c.roda(600, 600, 860, [[0, '#2c3a78'], [.55, '#171c4a'], [1, '#080a20']]); g.fillRect(0, 0, 1200, 1200); c.estrelas(240, 1200); c.brilho(600, 630, 520, '#ffdf9a', .3);
    const OURO = ['#fff0c0', '#e0ae54', '#8a5c24'], cx = 600, cy = 640, R = 370;
    // Os dois triângulos, um claro e um escuro, passando um por cima do outro.
    const tri = (s, r) => [0, 1, 2].map(i => { const a = -Math.PI / 2 * s + i * c.TAU / 3; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }), lado = (pts, i, a = 0, b = 1) => { const p = pts[i], q = pts[(i + 1) % 3], m = t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; return [m(a), m(b)]; }, faixa = ([p, q], cores) => { for (const [w, cor] of [[46, cores[2]], [36, cores[1]], [12, cores[0]]]) { g.strokeStyle = cor; g.lineWidth = w; g.lineCap = 'butt'; g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); } };
    const cima = tri(1, 300), baixo = tri(-1, 300), AZUL = ['#a8c4ff', '#3c5cb8', '#141e54']; g.save(); g.shadowColor = 'rgba(0,0,10,.6)'; g.shadowBlur = 20; for (const [pts, cores] of [[baixo, AZUL], [cima, OURO]]) for (const [w, cor] of [[46, cores[2]], [36, cores[1]], [12, cores[0]]]) { g.strokeStyle = cor; g.lineWidth = w; g.lineJoin = 'miter'; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); g.stroke(); g.shadowColor = 'transparent'; } g.restore(); for (let i = 0; i < 3; i++) faixa(lado(baixo, i, .24, .42), AZUL);
    // O ankh.
    c.brilho(cx, cy, 200, '#fff0c0', .55); for (const [w, cor] of [[34, OURO[2]], [25, OURO[1]], [9, OURO[0]]]) { g.strokeStyle = cor; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.ellipse(cx, cy - 62, 40, 54, 0, 0, c.TAU); g.moveTo(cx, cy - 6); g.lineTo(cx, cy + 116); g.moveTo(cx - 66, cy + 14); g.lineTo(cx + 66, cy + 14); g.stroke(); }
    // A serpente que morde a própria cauda, com escamas.
    const N = 540, ini = -Math.PI / 2 + .2, vão = c.TAU - .2, larg = t => 58 * Math.min(1, .26 + t * 2.2), onde = t => { const a = ini + vão * t; return [cx + Math.cos(a) * R, cy + Math.sin(a) * R, a]; }; g.save(); g.lineCap = 'round'; g.shadowColor = 'rgba(0,0,10,.7)'; g.shadowBlur = 26; g.shadowOffsetY = 12; g.strokeStyle = '#0c3a34'; for (let i = 0; i < N; i += 3) { g.lineWidth = larg(i / N) + 6; g.beginPath(); g.moveTo(...onde(i / N).slice(0, 2)); g.lineTo(...onde((i + 4) / N).slice(0, 2)); g.stroke(); } g.restore();
    for (let i = 0; i < 230; i++) { const t = i / 230, [x, y, a] = onde(t), w = larg(t); g.save(); g.translate(x, y); g.rotate(a); for (let k = -2; k <= 2; k++) { const u = k / 2.5, luz = .5 - (Math.cos(a) * u + Math.sin(a) * u + .2) * .4 - Math.abs(u) * .24; g.fillStyle = c.css(c.mistura('#0e4a40', '#9cf0c4', luz)); g.strokeStyle = 'rgba(4,28,26,.6)'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(u * w * .5, (k % 2) * 4, w * .13, 9, 0, 0, c.TAU); g.fill(); g.stroke(); } g.restore(); }
    const [hx, hy] = onde(1); g.save(); g.translate(hx, hy); g.rotate(.06); g.fillStyle = c.reta(0, -46, 0, 46, [[0, '#a8f4cc'], [.5, '#2c8a70'], [1, '#0c3a34']]); g.beginPath(); g.moveTo(-58, -30); g.bezierCurveTo(-16, -58, 50, -46, 96, -6); g.bezierCurveTo(56, 38, -10, 50, -58, 30); g.closePath(); g.fill(); g.strokeStyle = '#0c3a34'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#ffe07a'; g.beginPath(); g.ellipse(22, -16, 12, 9, 0, 0, c.TAU); g.fill(); g.fillStyle = '#140c08'; g.beginPath(); g.ellipse(22, -16, 3.4, 9, 0, 0, c.TAU); g.fill(); g.restore();
    // O Om, no alto.
    c.brilho(600, 132, 170, '#ffe2a0', .7); g.save(); g.font = '170px "Nirmala UI", "Mangal", "Noto Sans Devanagari", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c.reta(0, 60, 0, 210, [[0, OURO[0]], [.6, OURO[1]], [1, OURO[2]]]); g.shadowColor = 'rgba(0,0,10,.7)'; g.shadowBlur = 16; g.fillText('ॐ', 600, 136); g.restore();
    // O lema, letra por letra, na curva da faixa.
    g.fillStyle = c.reta(0, 1080, 0, 1170, [[0, OURO[1]], [1, OURO[2]]]); g.beginPath(); g.moveTo(240, 1090); g.quadraticCurveTo(600, 1140, 960, 1090); g.lineTo(960, 1138); g.quadraticCurveTo(600, 1188, 240, 1138); g.closePath(); g.fill(); g.strokeStyle = OURO[0]; g.lineWidth = 3; g.stroke(); const LEMA = 'NÃO HÁ RELIGIÃO SUPERIOR À VERDADE'; g.font = '600 26px Georgia, serif'; g.fillStyle = '#2c1a10'; g.textAlign = 'left'; g.textBaseline = 'middle'; const folga = 2.4, inteiro = [...LEMA].reduce((s, l) => s + g.measureText(l).width + folga, 0); let x = 600 - inteiro / 2; for (const l of LEMA) { const lar = g.measureText(l).width, t = (x + lar / 2 - 240) / 720; g.save(); g.translate(x + lar / 2, 1114 + 100 * t * (1 - t)); g.rotate((100 - 200 * t) / 720); g.fillText(l, -lar / 2, 0); g.restore(); x += lar + folga; } c.fim(.5);
  } },

  /** Uma luz que se abre em sete. */
  raios: { w: 1200, h: 900, pintar(c) {
    const { g } = c; c.ceu([[0, '#0a0c28'], [1, '#241c4c']]); c.estrelas(240, 900); const SETE = ['#ff5a5a', '#ff9a3c', '#ffe05a', '#5cd884', '#4cc4e8', '#5c7cff', '#b46cf0'];
    c.camada(3, k => { SETE.forEach((cor, i) => { const a = Math.PI + (i + .5) / 7 * Math.PI, w = Math.PI / 14 * .94, r = 860; k.fillStyle = c.roda(600, 760, r, [[0, c.css(cor, .96)], [.5, c.css(cor, .62)], [1, c.css(cor, 0)]]); k.beginPath(); k.moveTo(600, 760); k.lineTo(600 + Math.cos(a - w) * r, 760 + Math.sin(a - w) * r); k.lineTo(600 + Math.cos(a + w) * r, 760 + Math.sin(a + w) * r); k.fill(); }); });
    SETE.forEach((cor, i) => { const a = Math.PI + (i + .5) / 7 * Math.PI, x = 600 + Math.cos(a) * 500, y = 760 + Math.sin(a) * 500; c.brilho(x, y, 110, cor, .8); c.bola(x, y, 34, cor, { sombra: .3 }); }); const m = c.morro(800, 20, 240, '#1c1a44', '#0a0a1e'); c.mata(m, 0, 440, 60, '#14143a', 16); c.mata(m, 780, 1200, 60, '#14143a', 16); figura(c, 600, 838, .74, { cima: '#ffffff', baixo: '#8c7cd8', halo: '#fff4d8' }); c.brilho(600, 690, 110, '#ffffff', .6); c.fim(.44);
  } },

  /** A viagem: um rio em volta, com o que se deixa em cada margem. */
  viagem: { w: 1200, h: 900, pintar(c) {
    const { g, sorte } = c; c.ceu([[0, '#0a1034'], [.36, '#4a3a86'], [.62, '#f0a07a'], [1, '#ffe2b0']], 560); c.estrelas(220, 300); c.brilho(600, 500, 460, '#ffd88a', .7); g.fillStyle = '#fff4d0'; g.beginPath(); g.arc(600, 470, 62, 0, c.TAU); g.fill(); c.morro(520, 40, 200, '#8a6a9a', '#5a4a80'); const m = c.morro(566, 24, 170, '#5a5088', '#2c2c58'); c.mata(m, 0, 1200, 46, '#3a3668', 15); c.agua(590, 900, '#e0a088', '#1c1c54', 600, { forca: 1.6 });
    for (const s of [-1, 1]) { g.fillStyle = c.reta(0, 640, 0, 900, [[0, '#5a7a58'], [1, '#142430']]); g.beginPath(); g.moveTo(600 + s * 640, 610); g.bezierCurveTo(600 + s * 420, 640, 600 + s * 460, 760, 600 + s * 250, 910); g.lineTo(600 + s * 640, 910); g.closePath(); g.fill(); c.grama(s < 0 ? 0 : 900, s < 0 ? 300 : 1200, 700, 900, 420, 40, '#a8c87c', '#26443c'); }
    // O barco e quem viaja, com uma luz só.
    g.save(); g.shadowColor = 'rgba(0,0,20,.6)'; g.shadowBlur = 24; g.shadowOffsetY = 12; g.fillStyle = c.reta(0, 730, 0, 830, [[0, '#a8744a'], [1, '#3c2028']]); g.beginPath(); g.moveTo(370, 724); g.bezierCurveTo(440, 846, 760, 846, 830, 724); g.bezierCurveTo(760, 768, 440, 768, 370, 724); g.fill(); g.restore(); figura(c, 600, 778, .66, { cima: '#fff6e0', baixo: '#a86a5c', halo: '#ffe2a8' }); g.fillStyle = c.reta(0, 760, 0, 836, [[0, '#8a5c3c'], [1, '#34202c']]); g.beginPath(); g.moveTo(388, 742); g.bezierCurveTo(470, 800, 730, 800, 812, 742); g.bezierCurveTo(740, 846, 460, 846, 388, 742); g.fill();
    // As vidas, em luzes no céu, de um lado ao outro.
    for (let i = 0; i < 11; i++) { const t = i / 10, a = Math.PI + t * Math.PI, x = 600 + Math.cos(a) * 500, y = 470 + Math.sin(a) * 370; c.brilho(x, y, 46, i % 2 ? '#ffd88a' : '#c8b8ff', .8); c.bola(x, y, 9, i % 2 ? '#ffe6a8' : '#dcd0ff', { sombra: 0 }); } luzes(c, '#ffe6b8', 2, t => t.arc(600, 470, 1, 0, 0) || t.ellipse(600, 470, 500, 370, 0, Math.PI, c.TAU), { a: .45, borra: 6 });
    c.peca('lanterna', 110, 850, 110); c.peca('flores', 1090, 862, 170); for (let i = 0; i < 26; i++) { g.save(); g.translate(sorte(330, 870), sorte(800, 890)); g.rotate(sorte(0, 6)); g.fillStyle = 'rgba(255,214,190,.8)'; g.beginPath(); g.ellipse(0, 0, 9, 4, 0, 0, c.TAU); g.fill(); g.restore(); } c.fim(.46);
  } },
};
