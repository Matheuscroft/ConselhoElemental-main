/**
 * As cenas do I Ching: cada trigrama pintado duas vezes, no alto e embaixo. A página põe uma sobre a outra, e assim 16 pinturas dão as 64
 * paisagens, sem repetir. A de baixo se desfaz no alto (máscara em CSS), então o primeiro quinto dela fica calmo. Usam o cenário de
 * `cenas-da-bruxaria.mjs` e os picos, pinheiros e nuvens de `cenas-do-taoismo.mjs`. Nenhuma foto nem arte de terceiros.
 */
const L = 1200, A = 500, meia = pintar => ({ w: L, h: A, pintar });
/** Um raio que se abre em galhos. `sobe` faz dele uma raiz de luz, da terra para o alto. */
const raio = (c, x, y0, y1, { larg = 9, cor = '#ffe9a8', halo = '#c9a2ff', galhos = 4, abre = 60 } = {}) => {
  const { g, sorte } = c, passos = 11, pts = Array.from({ length: passos + 1 }, (_, i) => [x + (i ? sorte(-1, 1) * abre * .5 : 0) + (i / passos) * sorte(-.4, .4) * abre, y0 + (y1 - y0) * i / passos]);
  const traco = (lista, w, tom, borra) => c.com({ globalCompositeOperation: 'lighter', lineCap: 'round', lineJoin: 'round', strokeStyle: tom, lineWidth: w, ...(borra ? { filter: `blur(${borra}px)` } : {}) }, () => { g.beginPath(); lista.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); });
  traco(pts, larg * 4, c.css(halo, .5), 14); traco(pts, larg * 1.6, c.css(cor, .7), 4); traco(pts, larg * .7, '#fffdf0');
  for (let i = 0; i < galhos; i++) { const p = pts[2 + (i * 2) % (passos - 3)], lado = i % 2 ? 1 : -1, sent = Math.sign(y1 - y0), ramo = Array.from({ length: 6 }, (_, k) => [p[0] + lado * k * abre * sorte(.35, .75), p[1] + sent * k * Math.abs(y1 - y0) * sorte(.04, .09)]); traco(ramo, larg * 1.6, c.css(halo, .4), 8); traco(ramo, larg * .42, c.css(cor, .95)); }
};
/** Riscos de vento: fitas longas que se enrolam no fim. */
const lufada = (c, x, y, comp, s, cor = '#eafff0', a = .55) => { const { g } = c; g.save(); g.lineCap = 'round'; for (const [w, tom, alfa] of [[s * .3, '#0d2a2c', a * .4], [s * .17, cor, a]]) { g.strokeStyle = c.css(tom, alfa); g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + comp * .3, y - s * 1.1, x + comp * .6, y + s * .9, x + comp, y - s * .2); for (let i = 1; i <= 26; i++) { const t = i / 26, ang = Math.PI / 2 - t * Math.PI * 2.6, r = s * (1 - t * .78); g.lineTo(x + comp + Math.cos(ang) * r, y - s * 1.2 + Math.sin(ang) * r); } g.stroke(); } g.restore(); };
const folhaSolta = (c, x, y, s, cor) => { const { g } = c; g.save(); g.translate(x, y); g.rotate(c.sorte(-.9, .6)); g.fillStyle = c.reta(-s, 0, s, 0, [[0, c.css(c.mistura(cor, '#ffffff', .4))], [1, cor]]); g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * .55, s, 0); g.quadraticCurveTo(0, s * .55, -s, 0); g.fill(); g.restore(); };
/** Bambu que o vento verga: colmos com nós e folhas em leque. */
const bambu = (c, x, y, h, verga, larg, cor) => { const { g, sorte } = c, em = t => [x + verga * t * t, y - h * t]; g.save(); g.lineCap = 'butt'; for (let i = 0; i < 9; i++) { const [a, b] = em(i / 9), [d, e] = em((i + .94) / 9), w = larg * (1 - i / 16); g.strokeStyle = c.reta(a - w, 0, a + w, 0, [[0, c.css(c.mistura(cor, '#f4ffd8', .5))], [.5, cor], [1, c.css(c.mistura(cor, '#04120e', .6))]]); g.lineWidth = w; g.beginPath(); g.moveTo(a, b); g.lineTo(d, e); g.stroke(); }
  for (let i = 0; i < 34; i++) { const t = sorte(.3, 1), [a, b] = em(t), s = h * sorte(.07, .13), ang = sorte(-.2, .7); g.save(); g.translate(a, b); g.rotate(ang); g.fillStyle = c.css(c.mistura(cor, i % 2 ? '#d8f0a8' : '#0a2a22', sorte(.1, .5))); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s * .5, -s * .16, s, 0); g.quadraticCurveTo(s * .5, s * .12, 0, 0); g.fill(); g.restore(); } g.restore(); };
/** Uma onda que se enrola, com a crista de espuma. */
const vaga = (c, x, y, s, lado = 1) => { const { g, sorte } = c; g.save(); g.translate(x, y); g.scale(s * lado, s); g.fillStyle = c.reta(0, -120, 0, 90, [[0, '#7fc6e8'], [.4, '#2c74b4'], [1, '#0c2c5e']]); g.beginPath(); g.moveTo(-230, 90); g.bezierCurveTo(-150, 60, -120, -80, 10, -120); g.bezierCurveTo(90, -136, 130, -78, 96, -40); g.bezierCurveTo(104, -84, 52, -92, 30, -58); g.bezierCurveTo(4, -14, 60, 60, 210, 90); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(214,240,255,.55)'; g.lineWidth = 4; for (let i = 0; i < 6; i++) { const k = i * 17; g.beginPath(); g.moveTo(-200 + k * 1.5, 88); g.bezierCurveTo(-120 + k, 50, -90 + k * .8, -50 + k * .5, 14 + k * .16, -100 + k * .62); g.stroke(); }
  for (let i = 0; i < 90; i++) { const t = sorte(0, 1), ang = -2.5 + t * 3.5, r = 66 + sorte(-12, 16); g.fillStyle = `rgba(244,251,255,${sorte(.45, .95)})`; g.beginPath(); g.arc(38 + Math.cos(ang) * r, -62 + Math.sin(ang) * r * .9, sorte(3, 11), 0, 7); g.fill(); } g.restore(); };
/** Socalcos de plantio: faixas curvas, claras na beira. */
const socalcos = (c, y0, y1, n, claro, escuro) => { const { g } = c; for (let i = 0; i < n; i++) { const t = i / (n - 1), y = y0 + (y1 - y0) * t ** 1.25, amp = 10 + 34 * t, f = c.onda(3); g.beginPath(); g.moveTo(0, c.H); for (let x = 0; x <= c.W; x += 8) g.lineTo(x, y + f(x / 330 + i) * amp); g.lineTo(c.W, c.H); g.closePath(); g.fillStyle = c.reta(0, y - amp, 0, y + 90, [[0, c.css(c.mistura(escuro, claro, .95 - (i % 3) * .2))], [1, escuro]]); g.fill(); g.strokeStyle = 'rgba(255,240,190,.6)'; g.lineWidth = 1.5 + t * 2.5; g.beginPath(); for (let x = 0; x <= c.W; x += 8) g.lineTo(x, y + f(x / 330 + i) * amp); g.stroke();
  c.com({ globalAlpha: .55 }, () => { for (let k = 0; k < 130; k++) { const x = c.sorte(0, c.W), py = y + f(x / 330 + i) * amp + c.sorte(4, 14 + 22 * t); g.strokeStyle = k % 2 ? '#f4dc8c' : '#6a7c34'; g.lineWidth = 1.2 + t * 1.6; g.beginPath(); g.moveTo(x, py); g.lineTo(x + c.sorte(-3, 5), py - 5 - 12 * t); g.stroke(); } }); } };
const nuvens = (c, y, cor, a, n = 5, h = 90) => { for (let i = 0; i < n; i++) c.nuvem((i + .5) * L / n + c.sorte(-60, 60), y + c.sorte(-24, 24), 420, h, cor, a, 34); };

export const CENAS_DO_ICHING = {
  'cima-ceu': meia(c => {
    const { g } = c; c.ceu([[0, '#0a1032'], [.6, '#26357c'], [1, '#5a63ae']]); c.estrelas(420, 500);
    // O disco com furo, o bi de jade: na China antiga, sinal do céu.
    c.brilho(600, 210, 420, '#ffe2a0', .5); g.save(); g.shadowColor = 'rgba(255,214,130,.8)'; g.shadowBlur = 50; g.fillStyle = c.roda(560, 170, 210, [[0, '#fff4cc'], [.5, '#f0cf86'], [1, '#a9782e']]); g.beginPath(); g.arc(600, 210, 132, 0, c.TAU); g.arc(600, 210, 46, 0, c.TAU, true); g.fill(); g.restore();
    g.strokeStyle = 'rgba(110,66,20,.4)'; g.lineWidth = 3; for (const r of [122, 57]) { g.beginPath(); g.arc(600, 210, r, 0, c.TAU); g.stroke(); } for (let i = 0; i < 48; i++) { const a = i / 48 * c.TAU, r = i % 2 ? 78 : 102; g.fillStyle = 'rgba(255,250,224,.75)'; g.beginPath(); g.arc(600 + Math.cos(a) * r, 210 + Math.sin(a) * r, 4.6, 0, c.TAU); g.fill(); }
    for (const [x, y, s, d] of [[190, 190, 1.25, 1], [1010, 170, 1.35, -1], [330, 350, .95, -1], [860, 350, 1, 1]]) caracol(c, x, y, s, d, '#f4eed8', .7); nuvens(c, 470, '#8b93d2', .3); c.fim(.35);
  }),
  'baixo-ceu': meia(c => {
    const { g } = c; c.ceu([[0, '#4a54a0'], [.3, '#1c2868'], [1, '#070b26']]); c.estrelas(700, 500);
    // O céu visto de cima: um rio de estrelas que gira.
    c.com({ globalCompositeOperation: 'lighter' }, () => { for (let i = 0; i < 1500; i++) { const t = i / 1500, a = t * 9 + (i % 3) * 2.094, r = 20 + t * 560, x = 600 + Math.cos(a) * r + c.sorte(-24, 24), y = 330 + Math.sin(a) * r * .36 + c.sorte(-12, 12); g.fillStyle = i % 4 ? `rgba(168,184,255,${.5 * (1 - t) + .08})` : `rgba(255,226,160,${.8 * (1 - t) + .12})`; g.beginPath(); g.arc(x, y, c.sorte(1, 3.6), 0, 7); g.fill(); } });
    c.brilho(600, 330, 260, '#ffe2a0', .75); c.brilho(600, 330, 80, '#fffbe6', .9); nuvens(c, 70, '#a7aee4', .24, 5, 70); caracol(c, 170, 420, 1.2, 1, '#f4eed8', .6); caracol(c, 1040, 420, 1.2, -1, '#f4eed8', .6); c.fim(.45);
  }),
  'cima-lago': meia(c => {
    const { g } = c; c.ceu([[0, '#103a52'], [.5, '#3f8c98'], [1, '#a8dcd2']], 260); c.lua(850, 105, 48, { fase: .5, halo: .9 }); for (const [y, a, cor] of [[215, 40, '#4c8f98'], [240, 22, '#2f6c7c']]) c.morro(y, a, 190, cor, '#8cc8c4', { pe: 275 }); c.nevoa(250, 60, '#d9f4ec', .34);
    c.agua(262, 500, '#8fd2cc', '#1c6478', 850, { forca: .9 });
    // Juncos e uma garça.
    for (const [x0, n, lado] of [[90, 26, 1], [1090, 22, -1]]) for (let i = 0; i < n; i++) { const x = x0 + c.sorte(-90, 90), h = c.sorte(130, 280); g.strokeStyle = i % 3 ? '#2d6a58' : '#8ec07c'; g.lineWidth = c.sorte(4, 8); g.lineCap = 'round'; g.beginPath(); g.moveTo(x, 480); g.quadraticCurveTo(x + 6 * lado, 480 - h * .6, x + c.sorte(14, 60) * lado, 480 - h); g.stroke(); if (i % 5 === 0) { g.strokeStyle = '#7a4a2c'; g.lineWidth = 13; g.beginPath(); g.moveTo(x + 24 * lado, 480 - h * .8); g.lineTo(x + 32 * lado, 480 - h * 1.04); g.stroke(); } }
    g.save(); g.translate(330, 372); g.strokeStyle = '#20343c'; g.lineWidth = 4; for (const d of [-7, 9]) { g.beginPath(); g.moveTo(d, -40); g.lineTo(d + 3, 26); g.stroke(); } g.fillStyle = c.reta(-50, 0, 50, 0, [[0, '#ffffff'], [1, '#a9c6cc']]); curva(g, [[-62, -52], [-20, -92], [34, -84], [46, -58], [20, -36], [-30, -34]]); g.fill(); g.strokeStyle = '#f4fbfb'; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(32, -72); g.bezierCurveTo(74, -92, 18, -128, 50, -158); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(52, -161, 11, 0, 7); g.fill(); g.fillStyle = '#e2a23c'; g.beginPath(); g.moveTo(58, -167); g.lineTo(98, -156); g.lineTo(58, -153); g.fill(); g.strokeStyle = '#1c2c38'; g.lineWidth = 4; g.beginPath(); g.moveTo(50, -170); g.lineTo(24, -174); g.stroke(); g.restore(); c.fim(.3);
  }),
  'baixo-lago': meia(c => {
    const { g } = c; c.agua(0, 500, '#7cc6c4', '#0e4258', 600, { forca: .8 });
    for (const [x, y, r] of [[180, 270, 92], [330, 390, 126], [930, 300, 104], [1080, 420, 132], [610, 440, 104], [760, 210, 58], [440, 200, 52]]) { g.save(); g.translate(x, y); g.scale(1, .38); g.fillStyle = 'rgba(4,26,40,.4)'; g.beginPath(); g.arc(6, 22, r, 0, 7); g.fill(); g.fillStyle = c.roda(-r * .3, -r * .3, r * 1.5, [[0, '#9ed08c'], [.6, '#3f8a68'], [1, '#1c5248']]); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, .5, 6.1); g.closePath(); g.fill(); g.strokeStyle = 'rgba(214,246,190,.45)'; g.lineWidth = 3; for (let i = 0; i < 11; i++) { const a = .6 + i * .53; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r * .92, Math.sin(a) * r * .92); g.stroke(); } g.restore(); }
    lotus(c, 352, 384, 150); lotus(c, 940, 296, 118); lotus(c, 1100, 424, 92, '#fff0f4', '#e07a9c');
    // Duas carpas que se seguem.
    for (const [x, y, gira, cor] of [[760, 350, -.25, '#ff8a3c'], [570, 258, 2.95, '#fff1dc']]) { g.save(); g.translate(x, y); g.rotate(gira); g.scale(1, .62); g.shadowColor = 'rgba(3,24,40,.55)'; g.shadowBlur = 18; g.shadowOffsetY = 16; g.fillStyle = c.reta(0, -26, 0, 26, [[0, c.css(c.mistura(cor, '#ffffff', .35))], [1, c.css(c.mistura(cor, '#7a1c10', .3))]]); g.beginPath(); g.moveTo(74, 0); g.bezierCurveTo(48, -34, -20, -32, -66, -6); g.quadraticCurveTo(-96, -40, -126, -34); g.quadraticCurveTo(-104, 0, -126, 34); g.quadraticCurveTo(-96, 36, -66, 6); g.bezierCurveTo(-20, 32, 48, 34, 74, 0); g.fill(); g.shadowBlur = 0; g.fillStyle = cor === '#ff8a3c' ? 'rgba(255,246,226,.85)' : 'rgba(232,84,44,.9)'; for (const [a, b, r] of [[14, -8, 15], [-28, 6, 12]]) { g.beginPath(); g.ellipse(a, b, r * 1.3, r * .8, .3, 0, 7); g.fill(); } g.restore(); }
    c.fim(.42);
  }),
  'cima-fogo': meia(c => {
    const { g } = c; c.ceu([[0, '#4a1030'], [.45, '#c0422c'], [1, '#ffbf6a']]); c.brilho(600, 260, 560, '#ffd27a', .7);
    // O Sol, com labaredas em volta.
    for (const [r, n, tom, a] of [[226, 22, '#ff7a2c', .55], [188, 18, '#ffb648', .75]]) { g.fillStyle = c.css(tom, a); g.beginPath(); for (let i = 0; i <= n; i++) { const t = i / n * c.TAU, t2 = (i + .5) / n * c.TAU; if (!i) g.moveTo(600 + Math.cos(t) * r * .66, 240 + Math.sin(t) * r * .66); g.quadraticCurveTo(600 + Math.cos(t2 - .1) * r * .72, 240 + Math.sin(t2 - .1) * r * .72, 600 + Math.cos(t2) * r, 240 + Math.sin(t2) * r); const t3 = (i + 1) / n * c.TAU; g.quadraticCurveTo(600 + Math.cos(t2 + .06) * r * .72, 240 + Math.sin(t2 + .06) * r * .72, 600 + Math.cos(t3) * r * .66, 240 + Math.sin(t3) * r * .66); } g.fill(); }
    g.fillStyle = c.roda(570, 205, 190, [[0, '#fffdea'], [.5, '#ffe28a'], [1, '#ff9d3c']]); g.beginPath(); g.arc(600, 240, 122, 0, 7); g.fill();
    for (const [x, y, s, d] of [[180, 160, 1.3, 1], [1020, 190, 1.4, -1], [310, 390, 1, -1], [900, 400, 1.05, 1]]) caracol(c, x, y, s, d, '#ffe9c0', .75); nuvens(c, 480, '#ff9a5a', .3); c.fim(.35);
  }),
  'baixo-fogo': meia(c => {
    c.ceu([[0, '#a03a2c'], [.4, '#5a1626'], [1, '#1c0814']]); c.brilho(600, 440, 620, '#ff7a2c', .55); lenha(c, 330, 870, 478); lenha(c, 60, 360, 492); lenha(c, 840, 1140, 492); fogueira(c, 380, 820, 470, 300); fogueira(c, 90, 330, 492, 170); fogueira(c, 870, 1110, 492, 180); for (let i = 0; i < 60; i++) c.brilho(c.sorte(80, 1120), c.sorte(90, 420), c.sorte(4, 12), '#ffc860', .9); c.fim(.42);
  }),
  'cima-trovao': meia(c => {
    const { g } = c; c.ceu([[0, '#120c2c'], [.6, '#3a2c66'], [1, '#6c5690']]); for (const [y, cor, a, h] of [[90, '#1c1640', .6, 150], [170, '#4c3f80', .42, 120], [70, '#7d6cb8', .3, 90]]) nuvens(c, y, cor, a, 6, h); c.brilho(560, 200, 380, '#cdb0ff', .5);
    raio(c, 560, 130, 500, { larg: 12, galhos: 6, abre: 86 }); raio(c, 910, 150, 430, { larg: 6, galhos: 3, abre: 60 }); raio(c, 250, 150, 400, { larg: 5, galhos: 3, abre: 56 });
    // Os tambores do trovão, em roda, como nas pinturas antigas.
    for (const [x, y, r] of [[150, 110, 44], [330, 66, 38], [880, 66, 38], [1050, 110, 44]]) { g.save(); g.translate(x, y); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 22; g.fillStyle = '#8c2c30'; g.beginPath(); g.ellipse(0, 9, r, r * .94, 0, 0, 7); g.fill(); g.shadowBlur = 0; g.fillStyle = c.roda(-r * .3, -r * .3, r * 1.4, [[0, '#fff3cf'], [1, '#d8a860']]); g.beginPath(); g.arc(0, 0, r * .86, 0, 7); g.fill(); g.strokeStyle = '#f0cf86'; g.lineWidth = 4; g.stroke(); g.fillStyle = 'rgba(140,44,48,.85)'; for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * 2.094); g.beginPath(); g.arc(0, -r * .3, r * .2, 0, 7); g.moveTo(r * .2, -r * .3); g.quadraticCurveTo(r * .34, r * .06, 0, r * .1); g.quadraticCurveTo(r * .1, -r * .1, 0, -r * .12); g.fill(); g.restore(); } g.restore(); }
    c.fim(.38);
  }),
  'baixo-trovao': meia(c => {
    const { g } = c; c.ceu([[0, '#6a5488'], [.28, '#33274e'], [1, '#100a1c']]); const alto = c.morro(150, 26, 170, '#4c3c5e', '#120b1c');
    for (let i = 0; i < 260; i++) { const x = c.sorte(0, L), y = c.sorte(180, 500), s = c.sorte(6, 26); g.fillStyle = i % 2 ? 'rgba(10,6,20,.4)' : 'rgba(150,124,176,.16)'; g.beginPath(); g.ellipse(x, y, s, s * .5, c.sorte(-.5, .5), 0, 7); g.fill(); }
    // A força que sobe pela terra: raízes de luz e um broto.
    c.brilho(600, 440, 420, '#c9a2ff', .5); c.brilho(600, 480, 220, '#ffe08a', .8); raio(c, 600, 500, 190, { larg: 9, galhos: 7, abre: 84 }); raio(c, 360, 500, 260, { larg: 7, galhos: 4, abre: 70 }); raio(c, 850, 500, 250, { larg: 7, galhos: 4, abre: 70 }); raio(c, 130, 500, 330, { larg: 5, galhos: 2, abre: 50 }); raio(c, 1080, 500, 320, { larg: 5, galhos: 2, abre: 50 });
    const y = alto(600); c.brilho(600, y - 20, 120, '#d8ffb0', .6); g.strokeStyle = '#9ed46c'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(600, y + 24); g.quadraticCurveTo(592, y - 16, 602, y - 46); g.stroke(); for (const [d, s] of [[-1, 50], [1, 60]]) { g.fillStyle = d < 0 ? '#c4f08c' : '#8ecb5c'; g.beginPath(); g.moveTo(602, y - 42); g.quadraticCurveTo(602 + d * s * .4, y - 94, 602 + d * s, y - 74); g.quadraticCurveTo(602 + d * s * .7, y - 34, 602, y - 42); g.fill(); } c.fim(.4);
  }),
  'cima-vento': meia(c => {
    c.ceu([[0, '#17493f'], [.55, '#5ea07e'], [1, '#d4e6ae']]); c.brilho(300, 120, 420, '#fff6c4', .4); c.morro(420, 40, 210, '#4c8a70', '#8fbf90', { pe: 500 }); nuvens(c, 130, '#e6f6dc', .2, 5, 70);
    for (const [x, y, h, v] of [[120, 520, 330, 1], [1010, 540, 360, 1]]) pinho(c, x, y, h, v, '#255c44');
    for (const [x, y, w, s] of [[150, 150, 420, 42], [470, 250, 480, 52], [90, 350, 380, 38], [720, 120, 300, 34], [560, 400, 400, 40]]) lufada(c, x, y, w, s, '#f6fff0', .72);
    for (let i = 0; i < 44; i++) folhaSolta(c, c.sorte(40, 1160), c.sorte(60, 460), c.sorte(8, 19), i % 3 ? '#4c9a5c' : '#e2b84c'); c.fim(.32);
  }),
  'baixo-vento': meia(c => {
    c.ceu([[0, '#a9cf9c'], [.4, '#3f7c62'], [1, '#0c2c28']]); c.brilho(520, 120, 380, '#f4ffd0', .35);
    for (let i = 0; i < 16; i++) bambu(c, 20 + i * 74 + c.sorte(-16, 16), 520, c.sorte(330, 420), c.sorte(70, 130), 13, '#3f7a56'); c.nevoa(300, 160, '#cfeec4', .2);
    for (const [x, h, v] of [[80, 480, 190], [250, 440, 170], [560, 470, 200], [820, 450, 170], [1010, 480, 150]]) bambu(c, x, 530, h, v, 27, '#6fae5c'); for (const [x, y, w, s] of [[60, 210, 460, 40], [520, 330, 440, 44]]) lufada(c, x, y, w, s, '#f6fff0', .6); c.grama(0, L, 440, 520, 420, 60, '#a8d47c', '#123c30'); for (let i = 0; i < 26; i++) folhaSolta(c, c.sorte(40, 1160), c.sorte(110, 430), c.sorte(9, 18), i % 3 ? '#a4d47c' : '#f0c860'); c.fim(.42);
  }),
  'cima-agua': meia(c => {
    const { g } = c; c.ceu([[0, '#0c2048'], [.5, '#2c5c98'], [1, '#7fb0d2']]); for (const [y, cor, a, h] of [[80, '#1b3868', .6, 150], [150, '#5c8cc0', .4, 120], [70, '#bcd8ee', .32, 80]]) nuvens(c, y, cor, a, 6, h); for (const [x, y, s, d] of [[200, 130, 1.3, 1], [600, 105, 1.5, -1], [1000, 135, 1.3, -1]]) caracol(c, x, y, s, d, '#eaf5ff', .75);
    // A chuva, em fios que caem de lado.
    g.save(); g.lineCap = 'round'; for (let i = 0; i < 520; i++) { const x = c.sorte(-40, 1240), y = c.sorte(190, 500), h = c.sorte(26, 84); g.strokeStyle = `rgba(224,242,255,${c.sorte(.16, .62)})`; g.lineWidth = c.sorte(1.2, 3.4); g.beginPath(); g.moveTo(x, y); g.lineTo(x - h * .2, y + h); g.stroke(); } g.restore(); c.nevoa(480, 70, '#cfe6f6', .3); c.fim(.35);
  }),
  'baixo-agua': meia(c => {
    const { g } = c; c.agua(0, 500, '#5c9cc8', '#071c40', 600, { forca: .35 });
    // O desfiladeiro: dois paredões e a corrente entre eles.
    for (const d of [-1, 1]) { const m = 600, pts = [[m + d * 640, 40], [m + d * 440, 70], [m + d * 400, 180], [m + d * 460, 290], [m + d * 380, 400], [m + d * 420, 520], [m + d * 660, 540]]; curva(g, pts); g.fillStyle = c.reta(m + d * 380, 0, m + d * 640, 0, [[0, '#46607c'], [.4, '#1c2e48'], [1, '#070f20']]); g.fill(); g.save(); curva(g, pts); g.clip(); for (let i = 0; i < 60; i++) { const x = m + d * c.sorte(380, 640), y = c.sorte(50, 480); g.strokeStyle = i % 3 ? 'rgba(4,10,22,.4)' : 'rgba(168,200,226,.28)'; g.lineWidth = c.sorte(2, 7); g.beginPath(); g.moveTo(x, y); g.lineTo(x + c.sorte(-12, 12), y + c.sorte(30, 90)); g.stroke(); } g.restore(); }
    vaga(c, 420, 250, .8, 1); vaga(c, 800, 290, .95, -1); vaga(c, 560, 400, 1.25, 1); for (let i = 0; i < 130; i++) { g.fillStyle = `rgba(240,250,255,${c.sorte(.3, .85)})`; g.beginPath(); g.arc(c.sorte(200, 1000), c.sorte(120, 470), c.sorte(1.6, 6), 0, 7); g.fill(); } c.nevoa(500, 60, '#d6ecf8', .3); c.fim(.45);
  }),
  'cima-montanha': meia(c => {
    c.ceu([[0, '#1c3c58'], [.55, '#6ea2a4'], [1, '#e4e2c0']]); c.brilho(830, 130, 380, '#fff0c0', .5); for (const [x, w, h] of [[90, 230, 260], [330, 200, 300], [1120, 240, 290], [900, 210, 270]]) pico(c, x, 500, w, h, { claro: '#9cc4be', escuro: '#4a7c84', arvores: 0 }); c.nevoa(400, 120, '#e6f0ea', .36); for (const [x, w, h] of [[240, 260, 350], [990, 270, 360], [600, 360, 450]]) pico(c, x, 520, w, h, { claro: '#a8d0b8', escuro: '#1c4650', arvores: 6 }); c.nevoa(470, 90, '#eef6ee', .42); caracol(c, 420, 240, .9, 1, '#f4f8ee', .7); caracol(c, 800, 290, .9, -1, '#f4f8ee', .7); c.fim(.3);
  }),
  'baixo-montanha': meia(c => {
    const { g } = c; c.ceu([[0, '#a9c9c0'], [.4, '#4c8086'], [1, '#102c38']]); for (const [x, w, h] of [[70, 300, 340], [350, 260, 300], [1130, 300, 350], [870, 260, 310]]) pico(c, x, 520, w, h, { claro: '#8fbab0', escuro: '#2c5a64', arvores: 2 }); c.nevoa(390, 130, '#dcece6', .34); for (const [x, w, h] of [[210, 330, 300], [1000, 340, 310], [600, 460, 400]]) pico(c, x, 560, w, h, { claro: '#8fc4a0', escuro: '#143a40', arvores: 7 });
    // Um caminho de degraus e um portal.
    for (let i = 0; i < 15; i++) { const t = i / 14, x = 600 + Math.sin(t * 5) * 60 * (1 - t * .4), y = 496 - t * 190, w = 46 - 30 * t; g.fillStyle = c.reta(0, y - 6, 0, y + 6, [[0, '#f0e4bc'], [1, '#7c8a72']]); g.fillRect(x - w / 2, y - 5, w, 8 - 4 * t); } g.save(); g.translate(600, 300); g.fillStyle = '#a03a34'; for (const d of [-20, 14]) g.fillRect(d, -36, 7, 40); g.fillStyle = '#24504e'; g.beginPath(); g.moveTo(-40, -34); g.quadraticCurveTo(0, -46, 42, -34); g.lineTo(30, -50); g.lineTo(-28, -50); g.fill(); g.restore(); c.brilho(600, 280, 60, '#ffc66a', .6); c.nevoa(490, 50, '#dcece6', .3); c.fim(.42);
  }),
  'cima-terra': meia(c => {
    c.ceu([[0, '#6a4a4c'], [.4, '#d49a5c'], [1, '#f4dc98']], 260); c.brilho(600, 190, 480, '#fff0b8', .6); for (const [y, a, cor] of [[190, 34, '#b88a58'], [222, 24, '#a07c44']]) c.morro(y, a, 230, cor, '#d8b468', { pe: 300 }); socalcos(c, 250, 460, 7, '#f0cf6a', '#8a7a34');
    c.copa(900, 236, 74, 60, '#c8c05c', '#4c5a24', { n: 420, tam: 10 }); c.copa(975, 246, 48, 40, '#c8c05c', '#4c5a24', { n: 260, tam: 9 }); c.haste([[900, 300], [902, 270], [900, 240]], 14, 11, '#5a3c24'); c.fim(.3);
  }),
  'baixo-terra': meia(c => {
    const { g } = c; c.ceu([[0, '#e8cc84'], [1, '#6c5a2c']]); socalcos(c, 60, 470, 9, '#dcc062', '#4c5626');
    // Uma casa pequena e um boi que pasta.
    g.save(); g.translate(300, 250); g.shadowColor = 'rgba(30,20,8,.5)'; g.shadowBlur = 18; g.fillStyle = '#e8d3a4'; g.fillRect(-62, -52, 124, 58); g.shadowBlur = 0; g.fillStyle = '#6a3c28'; g.fillRect(-14, -36, 28, 42); g.fillStyle = c.reta(0, -112, 0, -46, [[0, '#c08c4c'], [1, '#6c4a28']]); g.beginPath(); g.moveTo(-90, -44); g.quadraticCurveTo(-40, -66, -34, -112); g.lineTo(34, -112); g.quadraticCurveTo(40, -66, 90, -44); g.closePath(); g.fill(); g.restore(); c.copa(196, 214, 54, 58, '#a8b454', '#34461e', { n: 360, tam: 10 }); c.haste([[196, 280], [198, 250], [196, 224]], 14, 11, '#5a3c24');
    g.save(); g.translate(880, 330); g.shadowColor = 'rgba(30,20,8,.55)'; g.shadowBlur = 20; g.shadowOffsetY = 8; g.fillStyle = c.reta(0, -90, 0, 20, [[0, '#a87c54'], [1, '#4c3020']]); for (const x of [-62, -40, 36, 56]) g.fillRect(x, -24, 14, 56); curva(g, [[-84, -62], [-40, -92], [40, -88], [84, -70], [80, -26], [20, -12], [-60, -14], [-88, -34]]); g.fill(); curva(g, [[72, -78], [112, -70], [142, -34], [134, -14], [112, -20], [82, -44]]); g.fill(); g.shadowBlur = 0; g.strokeStyle = '#f0e0b8'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(96, -70); g.quadraticCurveTo(86, -92, 102, -100); g.moveTo(114, -66); g.quadraticCurveTo(130, -84, 146, -78); g.stroke(); g.fillStyle = '#1c100a'; g.beginPath(); g.arc(118, -46, 4, 0, 7); g.fill(); g.strokeStyle = '#4c3020'; g.lineWidth = 6; g.beginPath(); g.moveTo(-84, -56); g.quadraticCurveTo(-106, -30, -98, 2); g.stroke(); g.restore(); c.grama(0, L, 430, 520, 460, 44, '#d8c860', '#3c4a1e'); c.fim(.4);
  }),
};
