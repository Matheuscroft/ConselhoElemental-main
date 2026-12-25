/**
 * As cenas da página da Wicca: o altar, que é o índice, uma para cada peça, as cinco faces da Deusa e do Deus e o círculo visto do alto.
 * Usam o cenário, o fogo e a lenha de `cenas-da-bruxaria.mjs`. A Deusa e o Deus aparecem na paisagem, sem rosto: cada um os imagina.
 */
/** Uma árvore por galhos que se dividem. Devolve as pontas, para pôr folha, flor ou neve. */
const arvore = (c, x, y, comp, larg, cor, { abre = 27, niveis = 6, ang = 0 } = {}) => {
  const pontas = [], cresce = (x, y, a, l, w, n) => { const [dx, dy] = c.rumo(a), v = c.sorte(-.13, .13) * l, x2 = x + dx * l, y2 = y + dy * l; c.haste([[x, y], [x + dx * l * .5 + dy * v, y + dy * l * .5 - dx * v], [x2, y2]], w, w * .68, cor); if (!n || l < 12) { pontas.push([x2, y2, a]); return; } for (const s of [-1, 1]) cresce(x2, y2, a + s * abre * c.sorte(.6, 1.25), l * c.sorte(.68, .84), w * .66, n - 1); if (n < niveis && c.sorte() < .4) pontas.push([x2, y2, a]); };
  cresce(x, y, ang, comp, larg, niveis); return pontas;
};
/** O cervo do Deus, de pé, virado para a direita. `x` é o meio e `y`, o chão. */
const cervo = (c, x, y, s, corpo, fio, espelha = false) => {
  const { g } = c, forma = pts => { g.beginPath(); pts.forEach(([a, b], i) => { const [e, f] = pts[(i + 1) % pts.length]; if (!i) g.moveTo((a + e) / 2, (b + f) / 2); else g.quadraticCurveTo(a, b, (a + e) / 2, (b + f) / 2); }); g.closePath(); };
  g.save(); g.translate(x, y); g.scale(espelha ? -s : s, s); g.lineCap = 'round'; g.lineJoin = 'round';
  g.fillStyle = c.css(c.mistura(corpo, '#04060f', .45)); for (const pe of [[[-25, -40], [-26, -22], [-24, -1], [-24, 0], [-19, 0], [-19, -1], [-19, -22], [-12, -40]], [[11, -40], [13, -20], [12, -1], [12, 0], [17, 0], [17, -1], [18, -20], [22, -40]]]) { forma(pe); g.fill(); }
  forma([[38, -60], [43, -76], [49, -87], [58, -84], [66, -83], [68, -88], [62, -93], [53, -99], [47, -101], [39, -108], [41, -98], [33, -88], [18, -70], [-8, -65], [-30, -69], [-41, -64], [-45, -53], [-40, -55], [-40, -42], [-35, -29], [-40, -22], [-38, -2], [-38, 0], [-32, 0], [-32, -2], [-32, -21], [-26, -32], [-18, -37], [8, -35], [20, -33], [22, -20], [21, -2], [21, 0], [27, 0], [27, -2], [28, -20], [32, -38], [38, -48]]);
  g.fillStyle = c.reta(0, -108, 0, 0, [[0, c.css(c.mistura(corpo, fio, .5))], [.45, corpo], [1, c.css(c.mistura(corpo, '#04060f', .4))]]); g.fill(); g.strokeStyle = fio; g.globalAlpha = .6; g.lineWidth = 1; g.stroke(); g.globalAlpha = 1;
  // O pescoço mais claro, a barriga e a cauda.
  g.fillStyle = c.css(c.mistura(corpo, fio, .5), .55); forma([[38, -78], [44, -72], [38, -56], [30, -46], [26, -56], [30, -70]]); g.fill(); forma([[-44, -60], [-40, -63], [-37, -54], [-41, -46], [-45, -52]]); g.fill();
  // A galhada: duas hastes que se abrem como uma lira, com as pontas para cima.
  const curva = pts => u => [0, 1].map(k => (1 - u) ** 3 * pts[0][k] + 3 * (1 - u) ** 2 * u * pts[1][k] + 3 * (1 - u) * u * u * pts[2][k] + u ** 3 * pts[3][k]);
  const galho = (pts, w0, w1) => { const p = curva(pts); for (const [cor, k, dx] of [[c.css(c.mistura(corpo, '#04060f', .35)), 1, 0], [fio, .42, -.25]]) { g.strokeStyle = cor; for (let i = 0; i < 24; i++) { g.lineWidth = (w0 + (w1 - w0) * i / 24) * k; g.beginPath(); g.moveTo(p(i / 24)[0] + dx * w0, p(i / 24)[1]); g.lineTo(p((i + 1) / 24)[0] + dx * w0, p((i + 1) / 24)[1]); g.stroke(); } } return p; };
  for (const [lado, x0] of [[1, 49], [-1, 45]]) { const v = (a, b) => [x0 + lado * a, -101 - b], haste = galho([v(0, 0), v(20, 6), v(36, 26), v(22, 58)], 4.6, 1.8); for (const [u, a, b] of [[.12, 7, 15], [.38, 2, 21], [.62, -4, 22], [.82, 10, 14]]) { const [x, y] = haste(u); galho([[x, y], [x + lado * a * .9, y - b * .25], [x + lado * a, y - b * .6], [x + lado * a * .7, y - b]], 2.8, 1); } }
  g.fillStyle = '#fff2cf'; g.beginPath(); g.arc(54, -92.5, 1.1, 0, 7); g.fill(); g.restore();
};
/** A toalha do altar: o tampo em perspectiva e a barra que cai. */
const toalha = (c, [x0, x1, y0], [x2, x3, y1], pe, claro, escuro) => {
  const { g } = c, chao = () => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y0); g.lineTo(x3, y1); g.lineTo(x2, y1); g.closePath(); };
  g.save(); g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 50; g.shadowOffsetY = 20; g.fillStyle = escuro; g.fillRect(x2, y1 - 2, x3 - x2, pe - y1); g.restore();
  g.save(); g.beginPath(); g.moveTo(x2, y1); g.lineTo(x3, y1); for (let x = x3; x >= x2; x -= 8) g.lineTo(x, pe + 9 * Math.sin((x - x2) / 23)); g.closePath(); g.clip(); g.fillStyle = c.reta(0, y1, 0, pe, [[0, claro], [.12, escuro], [1, c.css(c.mistura(escuro, '#04050c', .5))]]); g.fillRect(x2, y1, x3 - x2, pe - y1 + 12); for (let x = x2; x < x3; x += 46) { g.fillStyle = c.reta(x, 0, x + 46, 0, [[0, 'rgba(255,240,255,.1)'], [.5, 'rgba(0,0,10,.26)'], [1, 'rgba(255,240,255,.04)']]); g.fillRect(x, y1, 46, pe - y1 + 12); }
  g.strokeStyle = 'rgba(238,200,120,.75)'; g.lineWidth = 4; for (const d of [16, 26]) { g.beginPath(); for (let x = x2; x <= x3; x += 8) g.lineTo(x, pe - d + 9 * Math.sin((x - x2) / 23)); g.stroke(); } g.restore();
  chao(); g.fillStyle = c.reta(0, y0, 0, y1, [[0, escuro], [1, claro]]); g.fill(); g.save(); chao(); g.clip(); const m = (x0 + x1) / 2, h = y1 - y0; c.brilho(m, y0 + h * .3, h * 1.7, '#ffcf8a', .3); g.strokeStyle = 'rgba(238,200,120,.4)'; g.lineWidth = 3; for (const k of [.9, .84]) { g.beginPath(); g.moveTo(m + (x0 - m) * k, y0 + h * .06); g.lineTo(m + (x1 - m) * k, y0 + h * .06); g.lineTo(m + (x3 - m) * k, y1 - h * .07); g.lineTo(m + (x2 - m) * k, y1 - h * .07); g.closePath(); g.stroke(); } g.restore();
};
const acesa = (c, nome, x, y, larg) => { const alt = c.peca(nome, x, y, larg); c.chama(x + larg * .02, y - alt * .985, larg * .34); return alt; };
const pedraDoChao = (c, x, y, w, t) => { const { g } = c; g.fillStyle = 'rgba(2,6,16,.5)'; g.beginPath(); g.ellipse(x + 3, y + w * .2, w * 1.02, w * .66, 0, 0, c.TAU); g.fill(); g.fillStyle = c.roda(x - w * .3, y - w * .3, w * 1.7, [[0, c.css(c.mistura('#8990b4', '#d8d6e4', t))], [.6, '#5c6288'], [1, '#262b4c']]); g.beginPath(); g.ellipse(x, y, w, w * .66, t * .6 - .3, 0, c.TAU); g.fill(); };
const petalas = (c, n, cor, x0, y0, x1, y1) => { const { g, sorte } = c; for (let i = 0; i < n; i++) { g.save(); g.translate(sorte(x0, x1), sorte(y0, y1)); g.rotate(sorte(0, c.TAU)); g.fillStyle = c.css(cor, sorte(.5, .95)); g.beginPath(); g.ellipse(0, 0, sorte(5, 10), sorte(2, 5), 0, 0, c.TAU); g.fill(); g.restore(); } };

export const CENAS_DA_WICCA = {
  /** O índice: as posições batem com `PECAS_DO_ALTAR` em `lib/altar/guias/wicca.ts`. */
  altar: { w: 1200, h: 1400, pintar(c) {
    const { g, sorte } = c; c.ceu([[0, '#070b22'], [.35, '#1c2258'], [.55, '#4a3f7c'], [1, '#6a5688']], 700); c.estrelas(230, 420); c.lua(600, 150, 92); c.nuvem(410, 210, 460, 36, '#6a6eb8', .22); c.nuvem(830, 120, 380, 30, '#5a5eaa', .2);
    const m = c.morro(470, 30, 160, '#232a5c', '#141c40'); c.mata(m, 0, 1200, 130, '#1a2150', 20); c.nevoa(560, 60, '#b8a8e8', .2);
    g.fillStyle = c.reta(0, 560, 0, 1400, [[0, '#20404a'], [1, '#0a1820']]); g.fillRect(0, 560, 1200, 840); c.grama(0, 1200, 570, 700, 700, 26, '#5a9484', '#16323c');
    for (const s of [-1, 1]) { const x = s < 0 ? 40 : 1160, pontas = arvore(c, x, 640, 190, 62, '#3a2c44', { ang: -s * 7, niveis: 5, abre: 25 }); for (const [a, b] of pontas) if (b < 470) c.copa(a, b, 58, 46, '#4c8c84', '#14303e', { n: 90, tam: 13 }); }
    toalha(c, [150, 1050, 600], [50, 1150, 962], 1104, '#54407e', '#2b2050');
    c.peca('lua-tripla', 600, 612, 150, { sombra: .5 }); c.brilho(600, 330, 420, '#ffcf8a', .22); acesa(c, 'castical-lua', 490, 652, 128); acesa(c, 'castical-sol', 710, 652, 128);
    c.peca('livro', 236, 770, 236); c.peca('pentaculo', 600, 846, 236); c.peca('varinha', 966, 780, 236); c.peca('incenso', 840, 676, 100); c.fumaca([[836, 590], [820, 500], [870, 410], [830, 300]], 40, '#d6ccff', .14); c.peca('flores', 356, 670, 130);
    c.peca('calice', 324, 966, 112); c.brilho(324, 816, 90, '#a8c8ff', .4); c.peca('athame', 866, 1000, 246); c.peca('pao', 600, 962, 158); c.peca('ametista', 478, 938, 70); c.peca('citrino', 726, 934, 58);
    c.brilho(384, 1300, 330, '#ff7a2a', .4); for (let i = 0; i < 13; i++) { const a = i / 13 * c.TAU; if (Math.sin(a) < .2) pedraDoChao(c, 384 + Math.cos(a) * 200, 1330 + Math.sin(a) * 44, 30, sorte()); } lenha(c, 270, 500, 1348); fogueira(c, 286, 482, 1346, 96); c.peca('caldeirao', 384, 1330, 222, { sombra: 0 }); fogueira(c, 300, 470, 1366, 44); for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI; pedraDoChao(c, 384 + Math.cos(a) * 206, 1338 + Math.sin(a) * 38, 32, sorte()); }
     c.peca('vassoura', 1010, 1380, 190, { gira: 14, tom: '#e6d6dc' }); c.peca('lanterna', 756, 1370, 110); c.brilho(756, 1300, 220, '#ffb45a', .5);
    c.grama(0, 1200, 1330, 1420, 420, 54, '#4a8876', '#0c222c'); c.vagalumes(24, 40, 520, 1160, 1300); c.fim(.6);
  } },

  /** Duas luzes numa janela, com a Lua de um lado e o Sol do outro. */
  velas: { w: 1200, h: 900, pintar(c) {
    const { g } = c; g.fillStyle = c.reta(0, 0, 1200, 0, [[0, '#0a1034'], [.46, '#3a2c68'], [.56, '#8a4a5a'], [1, '#e0924a']]); g.fillRect(0, 0, 1200, 900); c.estrelas(170, 560, 0, 560); c.lua(230, 210, 88); c.brilho(980, 240, 520, '#ffd27a', .75); c.brilho(980, 240, 150, '#fff6d8', 1); g.fillStyle = '#fff7dc'; g.beginPath(); g.arc(980, 240, 78, 0, c.TAU); g.fill();
    c.nuvem(520, 330, 560, 44, '#7a5a98', .3); c.nuvem(900, 400, 520, 36, '#ffc890', .3); const m = c.morro(560, 44, 200, '#3a2a58', '#1a1434'); c.mata(m, 0, 1200, 90, '#241a40', 18); c.nevoa(610, 50, '#ffcfa8', .18);
    c.tabua(0, 700, 1200, 200, '#8a5a48', '#2a1826', 44); g.fillStyle = 'rgba(255,222,170,.3)'; g.fillRect(0, 700, 1200, 5); c.brilho(600, 430, 560, '#ffb45a', .3);
    acesa(c, 'castical-lua', 440, 842, 215); acesa(c, 'castical-sol', 760, 842, 215); c.peca('lua-tripla', 600, 862, 170); c.peca('pedra-da-lua', 236, 850, 116); c.peca('citrino', 970, 852, 120); c.peca('flores', 1096, 838, 170); c.peca('perola', 116, 846, 100); c.fim(.5);
  } },

  /** O livro aberto numa escrivaninha. */
  livro: { w: 1200, h: 900, pintar(c) {
    const { g } = c; c.pedras(0, 0, 1200, 640, 120, '#5a4a70', '#1e1834'); c.brilho(860, 380, 560, '#ff9a4a', .32); for (const y of [210]) { c.tabua(60, y, 700, 30, '#8a5c4c', '#38202e', 10); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(60, y + 30, 700, 12); } [['pote', 140, 110], ['oleo', 260, 80], ['terra', 390, 120], ['lapis-lazuli', 520, 90], ['espelho', 660, 100]].forEach(([n, x, l]) => c.peca(n, x, 218, l, { tom: '#b8a8d4' }));
    c.tabua(0, 600, 1200, 300, '#8a5a42', '#28161e', 60); g.fillStyle = 'rgba(255,214,150,.26)'; g.fillRect(0, 600, 1200, 5);
    // As duas páginas, com escrita e pequenos desenhos.
    g.save(); g.translate(530, 700); g.save(); g.shadowColor = 'rgba(0,0,0,.65)'; g.shadowBlur = 34; g.shadowOffsetY = 18; g.fillStyle = '#5a2a44'; g.beginPath(); g.roundRect(-404, -170, 808, 330, 14); g.fill(); g.restore();
    for (const s of [-1, 1]) { g.save(); g.scale(s, 1); for (let i = 5; i >= 0; i--) { g.fillStyle = i ? (i % 2 ? '#cdb48a' : '#e6d2a8') : c.reta(0, 0, 390, 0, [[0, '#a98a62'], [.1, '#ecdcb8'], [.5, '#fbf1d6'], [1, '#e6d2a6']]); g.beginPath(); g.moveTo(0, -150 + i * 2); g.bezierCurveTo(90, -186 + i * 2, 260, -170 + i * 2, 388 + i * 2, -158 + i * 2); g.lineTo(388 + i * 2, 138 + i * 2); g.bezierCurveTo(260, 124 + i * 2, 90, 110 + i * 2, 0, 146 + i * 2); g.closePath(); g.fill(); } g.restore(); }
    g.strokeStyle = 'rgba(74,38,60,.75)'; g.lineWidth = 3; for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { if (s < 0 ? i < 5 : i > 5) continue; const y = -112 + i * 26, x0 = s < 0 ? -350 : 50, w = 300 * c.sorte(.7, 1); g.beginPath(); for (let k = 0, livre = true; k <= w; k += 1.5) { const vao = Math.sin(k * .085 + i * 2) > .82, p = [x0 + k + 3 * Math.cos(k * .42), y - 6 * Math.sin((k / 300) * Math.PI) + (3 + 3 * Math.sin(k * .11 + i)) * Math.sin(k * .42 + i)]; if (vao) livre = true; else if (livre) { g.moveTo(...p); livre = false; } else g.lineTo(...p); } g.stroke(); }
    g.lineWidth = 4; g.strokeStyle = '#7a3a6a'; g.beginPath(); g.arc(-200, -62, 58, 0, c.TAU); g.stroke(); g.beginPath(); for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + i * 4 * Math.PI / 5; g.lineTo(-200 + Math.cos(a) * 58, -62 + Math.sin(a) * 58); } g.stroke(); for (let i = 0; i < 5; i++) { const x = 80 + i * 64, k = [-.9, -.4, 0, .4, .9][i]; g.fillStyle = '#7a3a6a'; g.beginPath(); g.arc(x, 76, 20, 0, c.TAU); g.fill(); if (k) { g.fillStyle = '#f6e8c8'; g.beginPath(); g.arc(x + k * 26, 76, 20, 0, c.TAU); g.fill(); g.strokeStyle = '#7a3a6a'; g.lineWidth = 2; g.beginPath(); g.arc(x, 76, 20, 0, c.TAU); g.stroke(); } } g.restore();
     acesa(c, 'castical-sol', 1010, 780, 190); c.peca('ametista', 1120, 850, 120); c.peca('chave', 90, 860, 90, { gira: 30 }); c.brilho(1010, 430, 300, '#ffc46a', .3); c.fim(.6);
  } },

  /** O disco sobre a pedra, no chão da mata. */
  pentaculo: { w: 1200, h: 900, pintar(c) {
    const { g, sorte } = c; c.ceu([[0, '#12283a'], [.5, '#2f5a56'], [1, '#6a8a5a']], 520); c.brilho(780, 160, 520, '#ffe6a0', .5); for (const [x, w] of [[90, 90], [300, 54], [1010, 70], [1140, 100]]) { c.haste([[x, 640], [x + 8, 300], [x - 6, -20]], w, w * .8, '#4a3a34'); } for (let x = -20; x < 1240; x += 92) c.copa(x, sorte(20, 90), 120, 90, '#7ab06a', '#1c4438', { n: 420, tam: 18 }); c.nevoa(470, 80, '#dcecc0', .22);
    c.com({ globalCompositeOperation: 'lighter', filter: 'blur(18px)' }, () => { for (const [x, w] of [[760, 80], [900, 60], [620, 50]]) { g.fillStyle = c.reta(x, 0, x - 160, 700, [[0, 'rgba(255,240,180,.3)'], [1, 'rgba(255,240,180,0)']]); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w - 120, 720); g.lineTo(x - 240, 720); g.fill(); } });
    g.fillStyle = c.reta(0, 500, 0, 900, [[0, '#4a6a3c'], [.5, '#2c4028'], [1, '#141c14']]); g.beginPath(); g.moveTo(0, 540); g.quadraticCurveTo(600, 480, 1200, 540); g.lineTo(1200, 900); g.lineTo(0, 900); g.fill(); c.grama(0, 1200, 530, 760, 1100, 34, '#9cc870', '#2a4a2c');
    pedraDoChao(c, 600, 760, 420, .4); for (let i = 0; i < 500; i++) { const a = sorte(0, c.TAU), q = Math.sqrt(sorte()); g.fillStyle = i % 2 ? 'rgba(130,170,90,.4)' : 'rgba(20,28,40,.2)'; g.beginPath(); g.ellipse(600 + Math.cos(a) * q * 400, 750 + Math.sin(a) * q * 250, sorte(4, 22), sorte(2, 9), 0, 0, c.TAU); g.fill(); }
    c.peca('pentaculo', 600, 852, 560); c.peca('terra', 176, 850, 200); c.peca('sal', 1030, 850, 170); c.peca('malaquita', 330, 872, 110); c.peca('jade', 884, 880, 96); c.grama(0, 210, 850, 920, 130, 80, '#8cc068', '#1e3420'); c.grama(990, 1200, 850, 920, 130, 80, '#8cc068', '#1e3420'); c.vagalumes(16, 100, 300, 1100, 640, '#fff0a0'); c.fim(.5);
  } },

  /** Vento da manhã no alto do morro. */
  varinha: { w: 1200, h: 900, pintar(c) {
    const { g, sorte } = c; c.ceu([[0, '#3a5a9c'], [.5, '#9ab4d8'], [.8, '#ffd8b0'], [1, '#ffe8c8']], 640); c.brilho(280, 560, 620, '#ffe2a0', .7); for (const [x, y, w, h] of [[300, 180, 560, 70], [860, 120, 620, 80], [980, 330, 480, 54], [520, 400, 620, 46]]) c.nuvem(x, y, w, h, '#fff4ec', .34, 60);
    c.camada(2.4, k => { for (let i = 0; i < 9; i++) { const y = 150 + i * 62, x = sorte(-60, 200), l = sorte(700, 1000); k.strokeStyle = `rgba(255,255,255,${sorte(.3, .65)})`; k.lineWidth = sorte(3, 7); k.beginPath(); k.moveTo(x, y); k.bezierCurveTo(x + l * .35, y - 70, x + l * .6, y + 60, x + l, y - 20); k.bezierCurveTo(x + l + 90, y - 50, x + l + 60, y - 110, x + l + 10, y - 90); k.bezierCurveTo(x + l - 30, y - 74, x + l - 10, y - 44, x + l + 14, y - 52); k.stroke(); } });
    for (const [x, y, s] of [[760, 230, 1], [840, 196, .8], [900, 250, .7], [690, 180, .6]]) { g.strokeStyle = '#3a4468'; g.lineWidth = 6 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 40 * s, y - 8 * s); g.quadraticCurveTo(x - 18 * s, y - 24 * s, x, y); g.quadraticCurveTo(x + 18 * s, y - 24 * s, x + 40 * s, y - 8 * s); g.stroke(); }
    c.morro(600, 36, 220, '#7a90a8', '#5a7088'); c.morro(660, 30, 260, '#6a9070', '#2c4a40'); c.grama(0, 1200, 690, 900, 1500, 50, '#d8e08a', '#3a6a48');
    petalas(c, 60, '#fff0f4', 40, 120, 1160, 800); c.peca('varinha', 600, 840, 620, { sombra: .4 }); c.peca('incenso', 180, 850, 190); c.fumaca([[172, 690], [220, 560], [330, 480], [420, 340], [620, 250]], 70, '#ffffff', .24); c.peca('flores', 1040, 862, 210); c.peca('salvia-branca', 960, 872, 130, { gira: 66 }); c.fim(.36);
  } },

  /** Uma fonte na pedra, ao entardecer. */
  calice: { w: 1200, h: 900, pintar(c) {
    const { g, sorte } = c; c.ceu([[0, '#1a2456'], [.6, '#6a5a9c'], [1, '#f0a090']], 480); c.estrelas(90, 260); c.lua(900, 150, 54, { fase: .84, escuro: '#3a3c78' }); const m = c.morro(420, 50, 190, '#3c4a80', '#242e5c'); c.mata(m, 0, 1200, 100, '#2a3464', 18); c.agua(470, 900, '#8a7ab8', '#122a5c', 600, { forca: 1.2 });
    // A queda d'água e as pedras de um lado e do outro.
    c.camada(3, k => { for (let i = 0; i < 130; i++) { const x = 600 + sorte(-90, 90); k.strokeStyle = `rgba(226,240,255,${sorte(.15, .6)})`; k.lineWidth = sorte(2, 8); k.beginPath(); k.moveTo(x, 236 + sorte(-6, 6)); k.bezierCurveTo(x + 4, 330, x * 1.02 - 12, 460, x + sorte(-26, 26), 566); k.stroke(); } }); c.nevoa(570, 60, '#e6f0ff', .34, 16);
    for (const s of [-1, 1]) for (const [a, b, w] of [[130, 270, 92], [190, 360, 110], [160, 470, 104], [290, 300, 120], [310, 430, 140], [240, 540, 110], [430, 380, 150], [450, 520, 160]]) pedraDoChao(c, 600 + s * a, b, w, sorte()); for (const s of [-1, 1]) for (const [a, b] of [[230, 246], [350, 250], [470, 310]]) c.copa(600 + s * a, b, 96, 54, '#7ab8a0', '#1e4454', { n: 300, tam: 14 });
    for (let i = 0; i < 7; i++) { g.strokeStyle = `rgba(230,240,255,${.46 - i * .055})`; g.lineWidth = 4 - i * .3; g.beginPath(); g.ellipse(600, 800, 150 + i * 62, 26 + i * 15, 0, 0, c.TAU); g.stroke(); } pedraDoChao(c, 600, 830, 210, .6);
    c.peca('calice', 600, 822, 250); c.brilho(600, 520, 190, '#b8d8ff', .55); c.vagalumes(16, 380, 420, 820, 720, '#d8ecff'); c.peca('buzio', 250, 870, 150, { tom: '#e6e2f8' }); c.peca('perola', 390, 876, 74); c.peca('flores', 950, 866, 180); petalas(c, 26, '#ffd8e4', 80, 640, 1120, 860); c.fim(.5);
  } },

  /** A lâmina diante da brasa. */
  athame: { w: 1200, h: 900, pintar(c) {
    const { g, sorte } = c; c.ceu([[0, '#12081e'], [.6, '#4a1a2c'], [1, '#a03c22']], 640); c.estrelas(120, 320); const m = c.morro(500, 50, 170, '#3a1424', '#1e0c18'); c.mata(m, 0, 1200, 120, '#260e1c', 20); g.fillStyle = c.reta(0, 600, 0, 900, [[0, '#3a1a1c'], [1, '#120810']]); g.fillRect(0, 600, 1200, 300);
    c.brilho(600, 560, 620, '#ff6a22', .5); for (let i = 0; i < 12; i++) { const a = Math.PI + i / 11 * Math.PI; pedraDoChao(c, 600 + Math.cos(a) * 330, 650 + Math.sin(a) * 60, 52, sorte()); } lenha(c, 380, 820, 660); fogueira(c, 380, 820, 660, 330); for (let i = 0; i < 12; i++) { const a = i / 11 * Math.PI; pedraDoChao(c, 600 + Math.cos(a) * 340, 664 + Math.sin(a) * 66, 56, sorte()); }
    c.fumaca([[600, 300], [560, 200], [650, 110], [600, 10]], 110, '#ffb890', .12); g.fillStyle = c.reta(0, 730, 0, 900, [[0, '#6a3a34'], [1, '#1c0e16']]); g.beginPath(); g.moveTo(0, 796); g.quadraticCurveTo(600, 762, 1200, 796); g.lineTo(1200, 900); g.lineTo(0, 900); g.fill(); for (let i = 0; i < 400; i++) { g.fillStyle = i % 2 ? 'rgba(255,170,110,.12)' : 'rgba(10,2,8,.25)'; g.beginPath(); g.ellipse(sorte(0, 1200), sorte(770, 900), sorte(6, 40), sorte(2, 7), 0, 0, c.TAU); g.fill(); }
    // Deitada: a peça já vem na diagonal, e aqui ela se endireita.
    c.com({ filter: 'blur(9px)' }, () => { g.fillStyle = 'rgba(4,0,6,.75)'; g.beginPath(); g.ellipse(610, 846, 300, 17, 0, 0, c.TAU); g.fill(); }); c.peca('athame', 600, 818, 410, { gira: -44, meio: true }); c.peca('granada', 110, 880, 110); c.peca('rubi', 222, 888, 70); c.peca('cornalina', 1000, 880, 104); c.peca('olho-de-tigre', 1112, 886, 90); c.fim(.6);
  } },

  /** O caldeirão ao ar livre, com a noite em volta. */
  caldeirao: { w: 1200, h: 900, pintar(c) {
    const { g, sorte } = c; c.ceu([[0, '#081428'], [.6, '#16405a'], [1, '#3a7a78']], 560); c.estrelas(200, 400); c.lua(230, 160, 62, { fase: .08 }); const m = c.morro(440, 50, 180, '#174052', '#0e2836'); c.mata(m, 0, 1200, 150, '#11303f', 22); g.fillStyle = c.reta(0, 580, 0, 900, [[0, '#1e4a48'], [1, '#081a20']]); g.fillRect(0, 580, 1200, 320); c.grama(0, 1200, 590, 780, 900, 32, '#5aa088', '#143a3c'); c.brilho(600, 720, 620, '#ff8a3a', .42);
    for (let i = 0; i < 12; i++) { const a = Math.PI + i / 11 * Math.PI; pedraDoChao(c, 600 + Math.cos(a) * 310, 800 + Math.sin(a) * 56, 50, sorte()); } lenha(c, 400, 800, 820); fogueira(c, 420, 780, 812, 190);
    c.camada(3, k => { for (let i = 0; i < 90; i++) { const t = i / 90, a = t * 12, r = 40 + 150 * t; k.fillStyle = c.css(c.mistura('#ffd08a', '#8affd0', t), .5 * (1 - t)); k.beginPath(); k.ellipse(600 + Math.cos(a) * r * .8, 400 - t * 380 + Math.sin(a) * 26, 22 + 30 * t, 14 + 16 * t, a, 0, c.TAU); k.fill(); } }); c.fumaca([[600, 440], [560, 330], [660, 220], [580, 110], [640, 0]], 130, '#c8f0e0', .2);
    c.peca('caldeirao', 600, 780, 470, { sombra: 0 }); fogueira(c, 450, 750, 850, 74); for (let i = 0; i < 12; i++) { const a = i / 11 * Math.PI; pedraDoChao(c, 600 + Math.cos(a) * 320, 820 + Math.sin(a) * 58, 54, sorte()); } c.vagalumes(40, 380, 40, 820, 460, '#c8ffe0'); c.peca('papel', 190, 860, 150); c.peca('pilao', 1010, 860, 190); c.peca('arruda', 330, 874, 130, { gira: 58 }); c.peca('coruja', 1080, 560, 120, { tom: '#bcd0dc', sombra: 0 }); c.haste([[930, 566], [1080, 556], [1210, 520]], 22, 34, '#2e2a34'); c.fim(.58);
  } },

  /** A porta de casa, varrida e aberta. */
  vassoura: { w: 1200, h: 900, pintar(c) {
    const { g } = c; c.pedras(0, 0, 1200, 760, 128, '#b8a08c', '#4a3a48'); c.tabua(0, 740, 1200, 160, '#a87850', '#4a2c28', 36); g.fillStyle = 'rgba(255,226,170,.34)'; g.fillRect(0, 740, 1200, 5);
    const vao = (d = 0) => { g.beginPath(); g.moveTo(400 - d, 742); g.lineTo(400 - d, 330); g.bezierCurveTo(410 - d, 60 - d, 790 + d, 60 - d, 800 + d, 330); g.lineTo(800 + d, 742); g.closePath(); }; vao(34); g.fillStyle = '#5a3a30'; g.fill(); vao(24); g.fillStyle = '#8a5c44'; g.fill(); g.save(); vao(); g.clip(); c.ceu([[0, '#7ab8dc'], [.6, '#ffe6b8'], [1, '#fff2d0']], 560); c.brilho(690, 250, 330, '#fff0b0', .8); const m = c.morro(500, 30, 120, '#8ab088', '#5a8a64'); c.mata(m, 380, 820, 60, '#6a9a78', 14); c.morro(580, 14, 160, '#a8cc7a', '#5a9058'); c.grama(390, 810, 600, 760, 420, 34, '#d8ec8a', '#4a8a50'); g.fillStyle = c.reta(0, 580, 0, 742, [[0, '#f0dcb0'], [1, '#c8a078']]); g.beginPath(); g.moveTo(590, 582); g.lineTo(612, 582); g.lineTo(720, 742); g.lineTo(480, 742); g.fill(); g.restore();
    // A folha da porta, aberta para dentro.
    g.save(); g.beginPath(); g.moveTo(400, 742); g.lineTo(400, 300); g.bezierCurveTo(370, 180, 290, 110, 230, 120); g.lineTo(230, 800); g.closePath(); g.clip(); c.tabua(230, 100, 175, 710, '#7a4c62', '#3a2038', 4); for (let x = 268; x < 400; x += 38) { g.fillStyle = 'rgba(10,2,14,.4)'; g.fillRect(x, 100, 5, 710); } g.restore(); c.bola(382, 520, 13, '#e6b860');
    c.com({ globalCompositeOperation: 'lighter', filter: 'blur(14px)' }, () => { g.fillStyle = 'rgba(255,230,160,.34)'; g.beginPath(); g.moveTo(410, 744); g.lineTo(792, 744); g.lineTo(700, 900); g.lineTo(200, 900); g.fill(); });
    const alho = [[960, 150], [1040, 190]]; for (const [x, y] of alho) { c.peca('lavanda', x, y + 220, 150, { gira: 180, meio: false }); g.fillStyle = '#c89a5a'; g.fillRect(x - 12, y + 6, 24, 16); } c.peca('vassoura', 940, 862, 270, { gira: 6, sombra: .6 }); c.peca('manjericao', 160, 860, 190); c.peca('terra', 160, 880, 150); c.peca('sal', 640, 880, 120); petalas(c, 26, '#ffe9a8', 300, 760, 900, 890); c.fim(.42);
  } },

  /** A Donzela: amanhecer de primavera, a Lua crescente e a árvore em flor. A crescente acende à esquerda, como se vê do Sul. */
  donzela: { w: 1200, h: 900, pintar(c) {
    const { g, sorte } = c; c.ceu([[0, '#4a5aa8'], [.45, '#c89ac8'], [.8, '#ffc8c0'], [1, '#ffe6c8']], 640); c.estrelas(50, 200); c.lua(330, 190, 74, { fase: .87, halo: .8, escuro: '#8a7cba' }); c.nuvem(780, 260, 620, 54, '#ffe0e8', .3); c.nuvem(330, 380, 540, 40, '#fff0e6', .3); c.morro(560, 40, 210, '#a89ac8', '#8a8ab8'); const m = c.morro(610, 30, 180, '#7a9aa0', '#4a7a78'); c.mata(m, 0, 700, 44, '#5a8488', 16); c.brilho(120, 600, 460, '#ffe0a8', .5);
    c.morro(680, 20, 300, '#a8cc88', '#3a7a5c'); c.grama(0, 1200, 700, 900, 1500, 42, '#dcf0a0', '#3c8460');
    const pontas = arvore(c, 880, 800, 200, 66, '#6a4a58', { niveis: 6, abre: 28 }); for (const [x, y] of pontas) for (let i = 0; i < 2; i++) c.flor(x + sorte(-26, 26), y + sorte(-22, 22), sorte(13, 22), 5, { claro: '#fff4f8', escuro: '#e888b0', miolo: '#ffd86a', giro: sorte(0, 72) }); c.grama(820, 960, 790, 836, 130, 46, '#dcf0a0', '#3c8460'); petalas(c, 90, '#ffd0e0', 200, 380, 1160, 880);
    for (let i = 0; i < 46; i++) { const x = sorte(20, 1180), y = sorte(760, 890), cor = [['#fff8c8', '#e8c040'], ['#f0e0ff', '#a070d0'], ['#ffffff', '#c8c0e0']][i % 3]; c.flor(x, y, sorte(10, 18), 6, { claro: cor[0], escuro: cor[1], miolo: '#ffce54', giro: sorte(0, 60), achata: .8 }); }
    // Uma lebre pequena olha a Lua.
    g.fillStyle = '#7a5a5c'; for (const [x, y, a, b, r] of [[330, 822, 46, 36, -.15], [292, 784, 25, 22, 0], [280, 738, 8, 32, -.16], [302, 738, 8, 32, .14], [312, 852, 34, 10, 0]]) { g.beginPath(); g.ellipse(x, y, a, b, r, 0, c.TAU); g.fill(); } g.fillStyle = '#e8c0b8'; for (const [x, r] of [[280, -.16], [302, .14]]) { g.beginPath(); g.ellipse(x, 740, 4, 22, r, 0, c.TAU); g.fill(); } g.fillStyle = '#fff4ee'; g.beginPath(); g.arc(374, 830, 13, 0, c.TAU); g.fill(); g.fillStyle = '#1e1018'; g.beginPath(); g.arc(282, 780, 4, 0, c.TAU); g.fill(); c.fim(.34);
  } },

  /** A Mãe: a Lua cheia sobre o campo maduro. */
  mae: { w: 1200, h: 900, pintar(c) {
    const { g, sorte } = c; c.ceu([[0, '#141c4c'], [.5, '#4a4a90'], [.85, '#c07a88'], [1, '#f0a870']], 580); c.estrelas(140, 330); c.lua(600, 300, 170, { halo: 1.2 }); c.nuvem(240, 380, 460, 40, '#c890b0', .26); c.nuvem(980, 340, 460, 38, '#a888c0', .26); const m = c.morro(520, 34, 200, '#3a3a6c', '#2a2c54'); c.mata(m, 0, 1200, 60, '#2c2e58', 15); c.brilho(600, 560, 640, '#ffc88a', .3);
    g.fillStyle = c.reta(0, 560, 0, 900, [[0, '#c89a4a'], [.5, '#8a5c2c'], [1, '#3a2220']]); g.fillRect(0, 565, 1200, 335);
    // O trigo, em fileiras: de longe para perto.
    for (let f = 0; f < 7; f++) { const y = 610 + f * 46, h = 46 + f * 22, n = 95 - f * 9; for (let i = 0; i < n; i++) { const x = sorte(-10, 1210); if (f > 3 && Math.abs(x - 600) < 300) continue; const v = sorte(-.16, .24) * h, a = [x + v, y - h]; g.strokeStyle = c.css(c.mistura('#6a4420', '#e6b85c', sorte(.3, 1))); g.lineWidth = 1.4 + f * .4; g.beginPath(); g.moveTo(x, y + 20); g.quadraticCurveTo(x, y - h * .5, ...a); g.stroke(); for (let k = 0; k < 7; k++) for (const s of [-1, 1]) { const t = k / 7; g.fillStyle = c.css(c.mistura('#c88a34', '#ffe9a0', sorte())); g.beginPath(); g.ellipse(a[0] - v * .22 * t + s * (2 + f * .55), a[1] + t * h * .34, 1.8 + f * .55, 3.4 + f * .9, s * .5, 0, c.TAU); g.fill(); } } }
    c.brilho(600, 760, 380, '#ffc46a', .35); c.peca('mesa', 600, 960, 640, { sombra: .8 }); c.peca('caldeirao', 600, 806, 230); c.peca('pao', 420, 806, 220); c.peca('calice', 770, 796, 108); for (const [x, y, r, cor] of [[690, 814, 30, '#d8443c'], [842, 806, 30, '#e8862c'], [880, 822, 26, '#c83a50'], [330, 826, 24, '#7a3a8a'], [306, 812, 22, '#8a48a0'], [352, 810, 20, '#6a3080']]) c.bola(x, y, r, cor); for (const [x, y, r] of [[300, 640, 40], [232, 700, 46], [350, 716, 34], [900, 640, 40], [968, 704, 46], [852, 712, 32], [120, 640, 30], [1080, 650, 30]]) c.flor(x, y, r, 11, { claro: '#ffe48a', escuro: '#e0902a', miolo: '#7a4420', raioDoMiolo: .36 }); c.vagalumes(24, 60, 460, 1140, 760, '#ffe6a0'); c.fim(.5);
  } },

  /** A Anciã: inverno, a Lua que mingua e uma luz acesa na encruzilhada. */
  ancia: { w: 1200, h: 900, pintar(c) {
    const { g, sorte } = c; c.ceu([[0, '#060918'], [.55, '#1c2450'], [1, '#5a5a90']], 620); c.estrelas(280, 480); c.lua(860, 180, 78, { fase: .12, halo: 1 }); c.nuvem(400, 300, 620, 40, '#5a6098', .2); const m = c.morro(520, 60, 170, '#2a3264', '#1c2350'); c.mata(m, 0, 1200, 70, '#1e2654', 16); c.nevoa(590, 60, '#c8d0f4', .22);
    g.beginPath(); g.moveTo(0, 640); g.quadraticCurveTo(500, 580, 1200, 650); g.lineTo(1200, 900); g.lineTo(0, 900); g.closePath(); g.fillStyle = c.reta(0, 600, 0, 900, [[0, '#a8b4dc'], [.5, '#6a76ac'], [1, '#2c3464']]); g.fill(); for (let i = 0; i < 300; i++) { g.fillStyle = i % 2 ? 'rgba(236,242,255,.14)' : 'rgba(30,38,90,.14)'; g.beginPath(); g.ellipse(sorte(0, 1200), sorte(650, 900), sorte(20, 90), sorte(3, 10), 0, 0, c.TAU); g.fill(); }
    // Três caminhos que se encontram.
    for (const [x, y] of [[240, 625], [980, 632], [600, 910]]) { g.strokeStyle = 'rgba(50,54,104,.6)'; g.lineCap = 'round'; for (let i = 0; i < 24; i++) { const t = i / 24, u = (i + 1) / 24, p = k => [600 + (x - 600) * k, 730 + (y - 730) * k + Math.sin(k * 3) * 10]; g.lineWidth = y > 700 ? 80 + 70 * t : 66 - 52 * t; g.beginPath(); g.moveTo(...p(t)); g.lineTo(...p(u)); g.stroke(); } }
    const pontas = arvore(c, 210, 760, 210, 74, '#241c30', { niveis: 6, abre: 30, ang: 6 }); for (const [x, y] of pontas) { g.fillStyle = 'rgba(232,240,255,.75)'; g.beginPath(); g.ellipse(x, y - 3, 9, 4, 0, 0, c.TAU); g.fill(); } arvore(c, 1120, 690, 130, 40, '#2a223a', { niveis: 5, ang: -8 }); for (const [x, y, r] of [[196, 790, 100], [1122, 712, 64]]) { g.fillStyle = c.roda(x - 20, y - 14, r * 1.3, [[0, '#eef3ff'], [1, '#8492c4']]); g.beginPath(); g.ellipse(x, y, r, r * .28, 0, 0, c.TAU); g.fill(); } c.peca('coruja', 348, 500, 116, { tom: '#c4c8ec', sombra: 0 });
    pedraDoChao(c, 660, 760, 118, .7); c.peca('lanterna', 640, 744, 170); c.brilho(640, 630, 470, '#ffb45a', .6); c.com({ globalCompositeOperation: 'lighter', filter: 'blur(24px)' }, () => { g.fillStyle = 'rgba(255,170,80,.26)'; g.beginPath(); g.ellipse(640, 790, 330, 80, 0, 0, c.TAU); g.fill(); }); c.peca('chave', 780, 828, 100, { gira: 24 }); c.peca('caldeirao', 960, 850, 200, { tom: '#c8ccf0' }); for (let i = 0; i < 170; i++) { g.fillStyle = `rgba(240,246,255,${sorte(.3, .95)})`; g.beginPath(); g.arc(sorte(0, 1200), sorte(0, 900), sorte(1.2, 4.6), 0, c.TAU); g.fill(); } c.fim(.58);
  } },

  /** O Rei do Carvalho: o cervo sob a árvore, no alto do verão. */
  carvalho: { w: 1200, h: 900, pintar(c) {
    const { g, sorte } = c; c.ceu([[0, '#3a86b8'], [.6, '#a8d8c8'], [1, '#fff0b8']], 600); c.brilho(980, 250, 560, '#ffdf80', .7); g.fillStyle = '#fffbe0'; g.beginPath(); g.arc(980, 250, 74, 0, c.TAU); g.fill(); c.nuvem(640, 130, 420, 44, '#ffffff', .4); c.morro(540, 40, 230, '#8ab8a0', '#6aa088'); const m = c.morro(590, 24, 180, '#6a9a68', '#4a7a50'); c.mata(m, 420, 1200, 56, '#4a8260', 15); c.morro(660, 20, 320, '#b8d06a', '#3a7040'); c.grama(0, 1200, 680, 900, 1600, 44, '#f0ec80', '#3c7c44');
    const pontas = arvore(c, 270, 800, 180, 120, '#5a4034', { niveis: 5, abre: 34, ang: 4 }); for (const [x, y] of pontas) c.copa(x, y, 92, 74, '#c0d860', '#2c6038', { n: 200, tam: 17 }); for (let i = 0; i < 26; i++) { const [x, y] = pontas[i % pontas.length], a = x + sorte(-70, 70), b = y + sorte(-40, 60); c.bola(a, b + 10, 9, '#c89a48', { achata: 1.3 }); g.fillStyle = '#7a5428'; g.beginPath(); g.ellipse(a, b + 1, 10, 6, 0, 0, c.TAU); g.fill(); }
    c.com({ globalCompositeOperation: 'lighter', filter: 'blur(16px)' }, () => { for (const [x, w] of [[640, 60], [760, 90], [900, 60]]) { g.fillStyle = c.reta(980, 250, x - 100, 880, [[0, 'rgba(255,244,180,.32)'], [1, 'rgba(255,244,180,0)']]); g.beginPath(); g.moveTo(960, 250); g.lineTo(1000, 250); g.lineTo(x + w, 880); g.lineTo(x - w, 880); g.fill(); } });
    c.grama(170, 380, 790, 900, 460, 60, '#e0e878', '#3c7c44'); c.brilho(740, 560, 340, '#fff0a0', .3); cervo(c, 740, 836, 3.3, '#8a5430', '#ffe2a0'); c.grama(560, 940, 826, 870, 260, 46, '#f0ec80', '#3c7c44'); for (let i = 0; i < 30; i++) c.flor(sorte(420, 1190), sorte(780, 890), sorte(10, 18), 7, { claro: '#fff6b0', escuro: '#e8a82c', miolo: '#a05a20', achata: .8 }); c.fim(.34);
  } },

  /** O Rei do Azevinho: o mesmo cervo na mata de inverno, com azevinho em volta. */
  azevinho: { w: 1200, h: 900, pintar(c) {
    const { g, sorte } = c; c.ceu([[0, '#0a1230'], [.6, '#2c4270'], [1, '#8a9ac0']], 620); c.estrelas(200, 420); c.lua(330, 190, 60, { fase: .1 }); for (const [y, cor, h] of [[500, '#33487a', 190], [580, '#263a66', 250]]) { const m = c.morro(y, 24, 200, cor, cor); c.mata(m, 0, 1200, h, cor, 40); c.nevoa(y + 60, 50, '#d0dcf4', .2); }
    g.beginPath(); g.moveTo(0, 690); g.quadraticCurveTo(620, 640, 1200, 700); g.lineTo(1200, 900); g.lineTo(0, 900); g.closePath(); g.fillStyle = c.reta(0, 650, 0, 900, [[0, '#dce6fa'], [.5, '#98a8d0'], [1, '#48588c']]); g.fill(); for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.2)' : 'rgba(60,76,130,.12)'; g.beginPath(); g.ellipse(sorte(0, 1200), sorte(700, 900), sorte(20, 80), sorte(3, 9), 0, 0, c.TAU); g.fill(); }
    c.brilho(560, 560, 380, '#dce8ff', .45); cervo(c, 540, 836, 3.3, '#4a3a4c', '#e6eeff', true);
    // Os galhos de azevinho, nos dois cantos.
    const ramo = (x, y, a, n) => { const [dx, dy] = c.rumo(a), l = c.haste([[x, y], [x + dx * n * 26, y + dy * n * 26 + 16], [x + dx * n * 52, y + dy * n * 52]], 13, 5, '#4a3630'); for (let i = 0; i < n; i++) { const p = l((i + .6) / n); for (const s of [-1, 1]) c.folha(p.x, p.y, p.ang + s * (54 + sorte(-10, 10)), 96, 52, { forma: 'oval', claro: '#5aa86c', escuro: '#0e3a2c', serra: .46, dentes: 5, veia: .4 }); if (i % 2) for (const [a, b] of [[-12, 4], [12, -4], [2, 16]]) c.bola(p.x + a, p.y + b, 13, '#d82c34'); } };
    ramo(1200, 120, 236, 7); ramo(1210, 420, 262, 5); ramo(1000, -20, 200, 5); ramo(-10, 890, 62, 7); ramo(1210, 900, 292, 7); ramo(190, 920, 24, 4); for (let i = 0; i < 150; i++) { g.fillStyle = `rgba(246,250,255,${sorte(.3, .95)})`; g.beginPath(); g.arc(sorte(0, 1200), sorte(0, 900), sorte(1.4, 5), 0, c.TAU); g.fill(); } c.fim(.5);
  } },

  /** O círculo visto do alto. Os nomes e as cores dos quatro lados vêm da tela, porque mudam de hemisfério. */
  circulo: { w: 1200, h: 1200, pintar(c) {
    const { g, sorte } = c; g.fillStyle = c.roda(600, 600, 860, [[0, '#3a6a5c'], [.5, '#22483f'], [1, '#0a1a20']]); g.fillRect(0, 0, 1200, 1200); for (let i = 0; i < 5200; i++) { const x = sorte(0, 1200), y = sorte(0, 1200), a = sorte(0, c.TAU), l = sorte(8, 22), t = Math.max(0, 1 - Math.hypot(x - 600, y - 600) / 760); g.strokeStyle = c.css(c.mistura('#14343a', '#8cc88c', t * sorte(.1, .9)), .8); g.lineWidth = sorte(1.4, 3); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    for (let i = 0; i < 90; i++) { const a = sorte(0, c.TAU), r = sorte(500, 760); c.flor(600 + Math.cos(a) * r, 600 + Math.sin(a) * r, sorte(9, 17), 6, i % 2 ? { claro: '#f4ecff', escuro: '#9a78d0', miolo: '#ffd46a' } : { claro: '#ffffff', escuro: '#b8c0e0', miolo: '#ffd46a' }); }
    c.camada(16, k => { k.strokeStyle = 'rgba(255,206,120,.85)'; k.lineWidth = 30; k.beginPath(); k.arc(600, 600, 430, 0, c.TAU); k.stroke(); }); for (let i = 0; i < 44; i++) { const a = i / 44 * c.TAU; if ((i + 1) % 11 < 3) continue; pedraDoChao(c, 600 + Math.cos(a) * 430, 600 + Math.sin(a) * 430, sorte(21, 29), sorte()); }
    g.strokeStyle = 'rgba(255,226,160,.4)'; g.lineWidth = 3; for (const r of [300, 312]) { g.beginPath(); g.arc(600, 600, r, 0, c.TAU); g.stroke(); } c.brilho(600, 600, 360, '#ffdca0', .32); c.peca('pentaculo', 600, 600, 330, { meio: true }); for (let i = 0; i < 24; i++) { const a = i / 24 * c.TAU + .13; c.flor(600 + Math.cos(a) * 214, 600 + Math.sin(a) * 214, 17, 6, { claro: '#fff4d0', escuro: '#d8a040', miolo: '#8a4a20' }); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * c.TAU, x = 600 + Math.cos(a) * 430, y = 600 + Math.sin(a) * 430; c.brilho(x, y, 230, '#ffc46a', .5); g.fillStyle = c.roda(x, y, 62, [[0, '#fff2d8'], [.8, '#d8b890'], [1, '#8a6248']]); g.beginPath(); g.arc(x, y, 58, 0, c.TAU); g.fill(); } c.vagalumes(26, 60, 60, 1140, 1140); c.fim(.62);
  } },
};
