/**
 * As cenas da página da Magia do Caos: a estrela de oito setas, que é o índice, uma para cada seta e seis para os lados do dado.
 * Usam o cenário de `cenas-da-bruxaria.mjs` e a figura e as luzes de `cenas-da-teosofia.mjs`. Nenhuma foto, marca ou personagem de terceiros.
 */
const OITO = ['#f0b23c', '#ff8e2c', '#f0402c', '#d0509a', '#a458f0', '#4a7dff', '#38c8c0', '#58cf7a'];
const cheia = (g, cor, tracar) => { g.fillStyle = cor; g.beginPath(); tracar(g); g.closePath(); g.fill(); };
/** Uma pessoa pintada de uma vez, com a luz de cima para baixo. `desenhar` usa branco; a cor entra depois. */
const silhueta = (c, desenhar, cima, baixo, { halo, y0 = 0, y1 = c.H, borra = 40 } = {}) => { const tela = telaNova(c), k = tela.getContext('2d'); k.fillStyle = k.strokeStyle = '#fff'; k.lineJoin = 'round'; desenhar(k); k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = c.reta(0, y0, 0, y1, [[0, cima], [1, baixo]]); k.fillRect(0, 0, c.W, c.H); c.com({}, () => { if (halo) { c.g.shadowColor = halo; c.g.shadowBlur = borra; } c.g.drawImage(tela, 0, 0); }); };
/** Uma seta facetada: metade na luz, metade na sombra, com fio dourado. */
const flecha = (c, x, y, ang, comp, larg, cor) => {
  const { g } = c, h = larg * 1.9, cab = comp - larg * 2.3; g.save(); g.translate(x, y); g.rotate(ang); g.shadowColor = c.css(cor, .8); g.shadowBlur = 34;
  const contorno = k => { k.moveTo(0, -larg * .34); k.lineTo(cab, -larg * .42); k.lineTo(cab - larg * .5, -h * .78); k.lineTo(comp, 0); k.lineTo(cab - larg * .5, h * .78); k.lineTo(cab, larg * .42); k.lineTo(0, larg * .34); };
  cheia(g, cor, contorno); g.shadowBlur = 0; g.save(); g.beginPath(); contorno(g); g.clip();
  g.fillStyle = c.reta(0, 0, comp, 0, [[0, '#fff8e0'], [.3, c.css(c.mistura(cor, '#ffffff', .45))], [1, c.css(c.mistura(cor, '#ffffff', .2))]]); g.fillRect(-10, -h, comp + 20, h);
  g.fillStyle = c.reta(0, 0, comp, 0, [[0, '#ffe6b0'], [.3, c.css(c.mistura(cor, '#0a0618', .22))], [1, c.css(c.mistura(cor, '#0a0618', .5))]]); g.fillRect(-10, 0, comp + 20, h); g.restore();
  g.strokeStyle = '#ffe2a0'; g.lineWidth = 3.5; g.beginPath(); contorno(g); g.closePath(); g.stroke(); g.restore();
};
const PONTOS_DO_DADO = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]] };
/** Um dado de três faces à vista. `faces`: os números do alto, da esquerda e da direita. */
const dado = (c, x, y, r, faces, { claro = '#fff4dc', escuro = '#8a6a8c', ponto = '#3a1c40', gira = 0 } = {}) => {
  const { g } = c, u = r, v = r * .56; c.com({ filter: `blur(${r * .1}px)` }, () => { g.fillStyle = 'rgba(4,2,12,.6)'; g.beginPath(); g.ellipse(x + r * .1, y + r * 1.12, r * 1.1, r * .34, 0, 0, c.TAU); g.fill(); }); g.save(); g.translate(x, y); g.rotate(gira);
  const face = (base, a, b, cor0, cor1, n) => {
    const p = (s, t) => [base[0] + a[0] * s + b[0] * t, base[1] + a[1] * s + b[1] * t]; g.fillStyle = c.reta(...p(0, 0), ...p(1, 1), [[0, cor0], [1, cor1]]); g.strokeStyle = 'rgba(255,240,214,.75)'; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath(); for (const q of [[0, 0], [1, 0], [1, 1], [0, 1]]) g.lineTo(...p(...q)); g.closePath(); g.fill(); g.stroke();
    for (const [s, t] of PONTOS_DO_DADO[n]) { g.save(); g.translate(...p(.5 + s * .26, .5 + t * .26)); g.transform(a[0] / u, a[1] / u, b[0] / u, b[1] / u, 0, 0); g.fillStyle = ponto; g.beginPath(); g.arc(0, 0, r * .1, 0, c.TAU); g.fill(); g.restore(); }
  };
  face([-u, -v], [u, v], [u, -v], claro, c.css(c.mistura(claro, escuro, .2)), faces[0]); face([-u, -v], [u, v], [0, r * 1.12], c.css(c.mistura(claro, escuro, .35)), c.css(c.mistura(claro, escuro, .7)), faces[1]); face([0, 0], [u, -v], [0, r * 1.12], c.css(c.mistura(claro, escuro, .7)), escuro, faces[2]); g.restore();
};
/** Uma tira ou folha de papel com o que vai escrito. */
const papel = (c, x, y, w, h, gira, texto, { tam = 34, tinta = '#3a2630', cor = '#f4e6c6' } = {}) => {
  const { g } = c; g.save(); g.translate(x, y); g.rotate(gira); g.shadowColor = 'rgba(2,2,12,.6)'; g.shadowBlur = 20; g.shadowOffsetY = 10; g.fillStyle = c.reta(-w / 2, -h / 2, w / 2, h / 2, [[0, c.css(c.mistura(cor, '#ffffff', .4))], [1, c.css(c.mistura(cor, '#8a6a4c', .35))]]);
  g.beginPath(); g.moveTo(-w / 2, -h / 2 + 2); for (let i = 1; i <= 8; i++) g.lineTo(-w / 2 + w * i / 8, -h / 2 + c.sorte(-2, 2)); g.lineTo(w / 2, h / 2); for (let i = 7; i >= 0; i--) g.lineTo(-w / 2 + w * i / 8, h / 2 + c.sorte(-2, 2)); g.closePath(); g.fill(); g.shadowColor = 'transparent';
  if (texto) { g.fillStyle = tinta; g.font = `${tam}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(texto, 0, 2); } g.restore();
};
/** Um ajudante: corpo de luz com ponta, dois olhos e uma marca no peito. */
const ajudante = (c, x, y, s, cor, marca, inclina = 0) => {
  const { g } = c, claro = c.mistura(cor, '#ffffff', .62), escuro = '#1c1430'; c.brilho(x, y - 90 * s, 230 * s, cor, .6); g.save(); g.translate(x, y); g.scale(s, s); g.rotate(inclina); g.shadowColor = cor; g.shadowBlur = 40; g.fillStyle = c.roda(-22, -128, 190, [[0, '#ffffff'], [.34, c.css(claro)], [1, c.css(cor)]]);
  g.beginPath(); g.moveTo(10, -262); g.bezierCurveTo(6, -210, 92, -190, 92, -92); g.bezierCurveTo(92, -30, 56, 0, 0, 0); g.bezierCurveTo(-56, 0, -92, -30, -92, -92); g.bezierCurveTo(-92, -180, -18, -190, 10, -262); g.fill(); g.shadowBlur = 0;
  for (const l of [-1, 1]) { g.fillStyle = c.css(claro); g.beginPath(); g.ellipse(l * 92, -78, 22, 13, l * -.6, 0, c.TAU); g.fill(); g.fillStyle = escuro; g.beginPath(); g.ellipse(l * 28, -124, 9, 14, 0, 0, c.TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(l * 28 + 3, -129, 3.6, 0, c.TAU); g.fill(); }
  g.strokeStyle = escuro; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.arc(0, -106, 9, .3, Math.PI - .3); g.stroke(); g.strokeStyle = c.css(c.mistura(cor, escuro, .6)); g.lineWidth = 6; g.lineJoin = 'round'; g.beginPath(); marca(g); g.stroke(); g.restore();
};
const ligar = (t, pts) => pts.forEach((p, i) => t[i ? 'lineTo' : 'moveTo'](...p));
/** O sigilo de "eu durmo bem", já pronto: o mesmo em duas cenas. */
const selo = (t, x, y, s) => { const p = (a, b) => [x + a * s, y + b * s]; ligar(t, [p(-70, -120), p(-70, 110), p(10, 110)]); t.moveTo(...p(-70, -5)); t.lineTo(...p(70, -5)); t.moveTo(...p(-70, -120)); t.bezierCurveTo(...p(110, -120), ...p(110, 110), ...p(-70, 110)); ligar(t, [p(-120, 150), p(0, -170), p(120, 150)]); t.moveTo(...p(26, -205)); t.arc(...p(0, -205), 26 * s, 0, 7); };

export const CENAS_DO_CAOS = {
  /** O índice: as luzes batem com `SETAS` em `lib/altar/guias/caos.ts`, num raio de 400 em volta de (600, 690). */
  estrela: { w: 1200, h: 1400, pintar(c) {
    const { g, sorte } = c, X = 600, Y = 690; c.ceu([[0, '#080a24'], [.5, '#1c1448'], [1, '#0a0a22']]); c.estrelas(460, 1400);
    c.camada(26, k => { for (let i = 0; i < 460; i++) { const t = sorte(), a = i % 2 * Math.PI + t * 7.4, r = 90 + t * 640 + sorte(-50, 50); k.fillStyle = c.css(OITO[(i % 2 * 4 + (t * 5 | 0)) % 8], .16 * (1.15 - t)); k.beginPath(); k.ellipse(X + Math.cos(a) * r, Y + Math.sin(a) * r * 1.06, sorte(30, 100), sorte(16, 44), a + 1.5, 0, c.TAU); k.fill(); } });
    for (let i = 0; i < 90; i++) { const t = sorte(), a = i % 2 * Math.PI + t * 7.4 + sorte(-.2, .2), r = 90 + t * 640; c.brilho(X + Math.cos(a) * r, Y + Math.sin(a) * r, sorte(5, 15), OITO[i % 8], .9); }
    c.brilho(X, Y, 520, '#ffd890', .3); luzes(c, '#ffd890', 3, t => t.arc(X, Y, 300, 0, c.TAU), { a: .4 }); luzes(c, '#ffd890', 2, t => t.arc(X, Y, 552, 0, c.TAU), { a: .3 });
    for (const i of [1, 3, 5, 7, 0, 2, 4, 6]) flecha(c, X, Y, -Math.PI / 2 + i * Math.PI / 4, i % 2 ? 500 : 530, i % 2 ? 44 : 50, OITO[i]);
    // A esfera do meio.
    c.brilho(X, Y, 260, '#fff0c0', .8); g.fillStyle = c.roda(X - 34, Y - 40, 150, [[0, '#ffffff'], [.3, '#ffeab0'], [.66, '#c87a3c'], [1, '#3c1840']]); g.beginPath(); g.arc(X, Y, 104, 0, c.TAU); g.fill();
    g.save(); g.beginPath(); g.arc(X, Y, 104, 0, c.TAU); g.clip(); c.com({ globalCompositeOperation: 'lighter', filter: 'blur(5px)' }, () => { for (let i = 0; i < 26; i++) { const y = Y - 104 + i * 8.4; g.strokeStyle = c.css(OITO[i % 8], .5); g.lineWidth = sorte(3, 11); g.beginPath(); g.moveTo(X - 120, y); g.bezierCurveTo(X - 50, y - sorte(10, 60), X + 40, y + sorte(10, 60), X + 120, y); g.stroke(); } }); g.restore();
    g.strokeStyle = '#ffe2a0'; g.lineWidth = 4; g.beginPath(); g.arc(X, Y, 104, 0, c.TAU); g.stroke(); c.fim(.5);
  } },

  /** A frase no papel, as letras que sobem e o sigilo aceso. */
  sigilos: { w: 1200, h: 900, pintar(c) {
    const { g, sorte } = c, FRASE = 'eu durmo bem'; c.ceu([[0, '#0a0c26'], [1, '#2c1c48']]); c.estrelas(150, 520); c.brilho(600, 300, 560, '#f0a840', .3); c.nuvem(600, 330, 900, 220, '#6a4a9a', .14);
    c.tabua(0, 660, 1200, 240, '#7a4c34', '#241420'); g.fillStyle = 'rgba(255,214,150,.35)'; g.fillRect(0, 660, 1200, 3); c.brilho(600, 740, 420, '#ffb050', .24);
    luzes(c, '#ffc850', 12, t => selo(t, 600, 322, 1.05), { a: 1, borra: 16 }); luzes(c, '#ffd890', 3, t => t.arc(600, 300, 278, 0, c.TAU), { a: .7 });
    for (let i = 0; i < 70; i++) { const a = sorte(0, c.TAU), r = sorte(200, 330); c.brilho(600 + Math.cos(a) * r, 300 + Math.sin(a) * r, sorte(5, 15), '#ffd070', .8); }
    for (const [l, x, y, a] of [['D', 430, 640, -.3], ['R', 520, 606, .2], ['M', 646, 622, -.12], ['O', 742, 650, .3], ['B', 330, 590, .24], ['E', 856, 590, -.22], ['U', 588, 668, .1]]) { g.save(); g.translate(x, y); g.rotate(a); g.font = 'bold 60px Georgia, serif'; g.textAlign = 'center'; g.shadowColor = '#ffb040'; g.shadowBlur = 22; g.fillStyle = '#ffeabc'; g.fillText(l, 0, 0); g.restore(); }
    papel(c, 600, 790, 560, 140, -.02, ''); g.save(); g.translate(600, 798); g.rotate(-.02); g.font = '54px Georgia, serif'; g.fillStyle = '#3a2030'; g.textAlign = 'left';
    const onde = n => g.measureText(FRASE.slice(0, n)).width - g.measureText(FRASE).width / 2; g.fillText(FRASE, onde(0), 8); g.strokeStyle = '#b0402c'; g.lineWidth = 5; g.lineCap = 'round'; for (const i of [4, 10, 11]) { g.beginPath(); g.moveTo(onde(i) + 1, 14); g.lineTo(onde(i + 1) - 1, -26); g.stroke(); } g.restore();
    c.peca('vela', 170, 850, 130); c.peca('oleo', 1040, 846, 110); c.peca('cristal-de-rocha', 942, 868, 90); c.fim(.5);
  } },

  /** Uns óculos sobre a paisagem: cada lente mostra um mundo. */
  crenca: { w: 1200, h: 900, pintar(c) {
    const { g, sorte } = c; c.ceu([[0, '#5a6a8c'], [.6, '#a8a4b0'], [1, '#d8c8b8']], 620); const longe = c.morro(480, 60, 220, '#7c8498', '#565e78'); c.mata(longe, 0, 1200, 40, '#5a627c', 18); g.fillStyle = c.reta(0, 600, 0, 900, [[0, '#6a6c74'], [1, '#2c2c38']]); g.fillRect(0, 600, 1200, 300);
    const lente = (x, pinta) => { g.save(); g.beginPath(); g.arc(x, 400, 236, 0, c.TAU); g.clip(); pinta(); g.fillStyle = c.reta(x - 200, 180, x + 200, 620, [[0, 'rgba(255,255,255,.3)'], [.3, 'rgba(255,255,255,.04)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(x - 240, 160, 480, 480); g.restore(); };
    // Tudo tem espírito.
    lente(318, () => {
      g.fillStyle = c.reta(0, 160, 0, 640, [[0, '#0a1a3c'], [.5, '#1c5a6a'], [1, '#12302c']]); g.fillRect(70, 150, 500, 500); c.estrelas(90, 400, 80, 560); for (let i = 0; i < 5; i++) luzes(c, ['#7affc0', '#8ab4ff', '#d88aff'][i % 3], 7, t => { t.moveTo(80, 250 + i * 22); t.bezierCurveTo(200, 170 + i * 26, 380, 330 + i * 12, 560, 220 + i * 24); }, { a: .4, borra: 14 });
      const m = c.morro(520, 30, 120, '#164a4a', '#0a2228', { x0: 60, x1: 580, pe: 660 }); c.mata(m, 70, 570, 170, '#0c2c30', 34); for (const [x, y] of [[160, 480], [250, 450], [345, 470], [430, 440], [500, 490]]) for (const s of [-1, 1]) { c.brilho(x + s * 11, y, 20, '#ffe88a', .9); g.fillStyle = '#fffbd8'; g.beginPath(); g.ellipse(x + s * 11, y, 5, 8, 0, 0, c.TAU); g.fill(); } c.vagalumes(24, 90, 330, 550, 620);
    });
    // Só o que se mede.
    lente(882, () => {
      g.fillStyle = c.reta(0, 160, 0, 640, [[0, '#f0dca8'], [1, '#c07a48']]); g.fillRect(640, 150, 500, 500); g.strokeStyle = 'rgba(90,40,30,.28)'; g.lineWidth = 2; for (let i = 0; i < 26; i++) { g.beginPath(); g.moveTo(640 + i * 20, 150); g.lineTo(640 + i * 20, 650); g.moveTo(640, 150 + i * 20); g.lineTo(1140, 150 + i * 20); g.stroke(); }
      const engrenagem = (x, y, r, n, cor, giro) => { g.save(); g.translate(x, y); g.rotate(giro); g.shadowColor = 'rgba(50,20,20,.55)'; g.shadowBlur = 16; g.shadowOffsetY = 8; g.fillStyle = c.reta(-r, -r, r, r, [[0, c.css(c.mistura(cor, '#ffffff', .5))], [1, c.css(c.mistura(cor, '#2a1018', .45))]]); g.beginPath(); for (let i = 0; i < n * 4; i++) { const a = i / (n * 4) * c.TAU, q = i % 4 < 2 ? r : r * .82; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.moveTo(r * .42, 0); g.arc(0, 0, r * .42, 0, c.TAU, true); g.fill('evenodd'); g.restore(); };
      engrenagem(810, 330, 116, 14, '#c89040', .1); engrenagem(978, 440, 84, 10, '#8c9cb0', .3); engrenagem(828, 540, 78, 10, '#b86a3c', 0); engrenagem(1010, 270, 54, 8, '#d0a860', 0);
    });
    for (const [w, cor] of [[34, '#2a1420'], [24, '#c89040'], [8, '#ffe6a8']]) { g.strokeStyle = cor; g.lineWidth = w; g.lineCap = 'round'; for (const x of [318, 882]) { g.beginPath(); g.arc(x, 400, 244, 0, c.TAU); g.stroke(); } g.beginPath(); g.moveTo(556, 360); g.quadraticCurveTo(600, 300, 644, 360); g.moveTo(78, 350); g.lineTo(-20, 300); g.moveTo(1122, 350); g.lineTo(1220, 300); g.stroke(); }
    dado(c, 600, 742, 74, [1, 3, 5], { gira: -.08 }); for (let i = 0; i < 20; i++) c.brilho(sorte(480, 720), sorte(660, 860), sorte(4, 12), '#ffe6b0', .8); c.fim(.5);
  } },

  /** O calmo e o agitado, com a mesma luz no peito. */
  gnose: { w: 1200, h: 900, pintar(c) {
    const { g, sorte } = c, meio = (t, x) => { t.moveTo(640, 0); t.bezierCurveTo(540, 260, 680, 560, 570, 900); if (x !== undefined) { t.lineTo(x, 900); t.lineTo(x, 0); } };
    g.save(); g.beginPath(); meio(g, 0); g.clip(); c.ceu([[0, '#081436'], [.6, '#2a5a94'], [1, '#8cb8d8']], 560); c.estrelas(200, 420, 0, 640); c.lua(170, 170, 62); c.morro(540, 30, 190, '#2c4a7a', '#1a3058', { x1: 660 }); c.agua(560, 900, '#5a90bc', '#0c1c44', 300, { x1: 680, forca: 1.4 }); for (let i = 0; i < 6; i++) { g.strokeStyle = `rgba(214,236,255,${.5 - i * .07})`; g.lineWidth = 3; g.beginPath(); g.ellipse(300, 790, 190 + i * 52, 26 + i * 12, 0, 0, c.TAU); g.stroke(); } g.restore();
    g.save(); g.beginPath(); meio(g, 1200); g.clip(); g.fillStyle = c.reta(0, 0, 0, 900, [[0, '#24081e'], [.5, '#8c2018'], [1, '#f08428']]); g.fillRect(500, 0, 700, 900); for (let i = 0; i < 22; i++) { const a = i / 22 * c.TAU + sorte(-.1, .1); g.fillStyle = `rgba(255,${120 + sorte(0, 100) | 0},50,.1)`; g.beginPath(); g.moveTo(890, 430); g.lineTo(890 + Math.cos(a) * 800, 430 + Math.sin(a) * 800); g.lineTo(890 + Math.cos(a + .13) * 800, 430 + Math.sin(a + .13) * 800); g.fill(); }
    g.fillStyle = c.reta(0, 770, 0, 900, [[0, '#5a1c1c'], [1, '#1c0814']]); g.beginPath(); g.ellipse(890, 880, 480, 110, 0, 0, c.TAU); g.fill(); for (const [x, h] of [[640, 70], [1130, 90], [1060, 50]]) c.chama(x, 860, h, .7); for (let i = 0; i < 90; i++) c.brilho(sorte(600, 1200), sorte(60, 860), sorte(3, 11), '#ffc060', .9); g.restore();
    luzes(c, '#ffe6b0', 5, t => meio(t), { a: .9, borra: 12 }); figura(c, 300, 790, 1.12, { cima: '#f4fbff', baixo: '#3c6ca8', halo: '#a8d8ff' });
    // Quem dança.
    silhueta(c, k => {
      k.translate(890, 830); k.scale(1.12, 1.12); membro(k, [[10, -230], [-30, -140], [-24, -14]], 62, 26); membro(k, [[-24, -14], [-62, -4]], 22, 12); membro(k, [[24, -230], [110, -200], [96, -96]], 62, 26); membro(k, [[96, -96], [140, -82]], 20, 10);
      mancha(k, [[-36, -400], [56, -412], [66, -330], [58, -260], [76, -200], [10, -178], [-44, -206], [-30, -270], [-42, -340]]); membro(k, [[-30, -386], [-110, -420], [-150, -520]], 36, 18); membro(k, [[52, -396], [136, -400], [196, -484]], 36, 18); k.beginPath(); k.ellipse(20, -462, 34, 43, .24, 0, 7); k.fill(); membro(k, [[16, -424], [12, -396]], 30, 34); membro(k, [[14, -498], [-40, -512], [-86, -470], [-128, -478]], 40, 6); mancha(k, [[-44, -230], [80, -222], [150, -130], [60, -120], [20, -150], [-60, -116], [-116, -140]]);
    }, '#fff2c0', '#8c1c1c', { halo: '#ffb040', y0: 230, y1: 830 });
    c.brilho(300, 540, 90, '#ffffff', .8); c.brilho(906, 480, 100, '#fff0b0', .8); c.fim(.42);
  } },

  /** Uma bancada com quatro ajudantes, cada um com o seu trabalho. */
  servidores: { w: 1200, h: 900, pintar(c) {
    const { g, sorte } = c, janela = () => { g.beginPath(); g.roundRect(700, 80, 330, 390, 160); }; c.ceu([[0, '#120c2c'], [1, '#3c2450']]); g.save(); janela(); g.clip(); g.fillStyle = c.reta(780, 90, 780, 470, [[0, '#0c1c48'], [1, '#4a6ab0']]); g.fillRect(700, 80, 330, 390); c.estrelas(70, 440, 700, 1030); c.lua(890, 210, 46); g.restore(); g.strokeStyle = '#6a4238'; g.lineWidth = 16; janela(); g.moveTo(865, 80); g.lineTo(865, 470); g.moveTo(700, 290); g.lineTo(1030, 290); g.stroke();
    c.tabua(90, 330, 480, 22, '#8a5a3c', '#3c2028'); c.peca('livro', 180, 332, 130); c.peca('pote', 300, 332, 84); c.peca('moeda', 400, 334, 62); c.peca('chave', 500, 334, 90);
    c.tabua(0, 700, 1200, 200, '#8a5636', '#281420'); g.fillStyle = 'rgba(255,220,160,.4)'; g.fillRect(0, 700, 1200, 4); c.brilho(560, 640, 520, '#ffb868', .28);
    ajudante(c, 206, 790, .86, '#6a8cff', t => t.arc(-4, -52, 20, .7, 5.4), -.05); ajudante(c, 470, 838, 1.12, '#ffb03c', t => ligar(t, [[8, -78], [-14, -50], [10, -50], [-10, -22]]), .03); ajudante(c, 752, 800, .92, '#48d08c', t => { t.arc(0, -52, 20, 0, 7); t.moveTo(0, -66); t.lineTo(0, -52); t.lineTo(10, -46); }, -.03); ajudante(c, 1000, 842, 1, '#e868b8', t => { t.arc(-12, -58, 12, 0, 7); t.moveTo(-2, -52); t.lineTo(26, -34); t.moveTo(14, -42); t.lineTo(20, -52); }, .06);
    c.peca('vela', 612, 748, 60); for (let i = 0; i < 60; i++) c.brilho(sorte(60, 1140), sorte(460, 860), sorte(4, 12), OITO[i % 8], .8); c.fim(.5);
  } },

  /** A roda das oito cores. As luzes batem com `CORES_DO_CAOS`, num raio de 400 em volta do meio. A de cima, a octarina, muda de tom. */
  cores: { w: 1200, h: 1200, pintar(c) {
    const { g, sorte } = c, CORES = ['#c4a4ff', '#ff8e2c', '#f0402c', '#a040e8', '#5a4c80', '#3f7dff', '#2fbf6c', '#ffd23c']; g.fillStyle = c.roda(600, 600, 700, [[0, '#241c50'], [1, '#080818']]); g.fillRect(0, 0, 1200, 1200); c.estrelas(200, 1200);
    c.camada(30, k => { for (let i = 0; i < 900; i++) { const a = sorte(0, c.TAU), q = ((a / c.TAU * 8 + .5) | 0) % 8, r = 250 + Math.sqrt(sorte()) * 330; k.fillStyle = c.css(q === 0 ? ['#a8f06a', '#b478ff', '#ffd2f4'][i % 3] : q === 4 ? '#0a0812' : CORES[q], q === 4 ? .5 : .28); k.beginPath(); k.ellipse(600 + Math.cos(a - Math.PI / 2) * r, 600 + Math.sin(a - Math.PI / 2) * r, sorte(30, 84), sorte(18, 50), a, 0, c.TAU); k.fill(); } });
    CORES.forEach((cor, i) => {
      const a = -Math.PI / 2 + i * Math.PI / 4, x = 600 + Math.cos(a) * 400, y = 600 + Math.sin(a) * 400, luz = i === 4 ? '#a898d0' : cor; c.brilho(x, y, 170, luz, i === 4 ? .4 : .7); luzes(c, luz, 4, t => { t.moveTo(600 + Math.cos(a) * 130, 600 + Math.sin(a) * 130); t.lineTo(600 + Math.cos(a) * 310, 600 + Math.sin(a) * 310); }, { a: .7 }); c.bola(x, y, 84, i === 4 ? '#241c34' : cor, { sombra: .5 });
      if (!i) { g.save(); g.beginPath(); g.arc(x, y, 84, 0, c.TAU); g.clip(); c.com({ globalCompositeOperation: 'lighter', filter: 'blur(9px)' }, () => { for (let j = 0; j < 14; j++) { const alto = y - 84 + j * 13; g.strokeStyle = ['rgba(150,255,90,.55)', 'rgba(150,80,255,.6)', 'rgba(255,190,90,.4)'][j % 3]; g.lineWidth = 9; g.beginPath(); g.moveTo(x - 90, alto); g.bezierCurveTo(x - 30, alto - 46, x + 30, alto + 44, x + 90, alto); g.stroke(); } }); g.restore(); }
      g.strokeStyle = 'rgba(255,232,180,.85)'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 86, 0, c.TAU); g.stroke();
    });
    c.brilho(600, 600, 210, '#ffe8b8', .7); CORES.forEach((cor, i) => flecha(c, 600, 600, -Math.PI / 2 + i * Math.PI / 4, i % 2 ? 128 : 146, 13, cor)); c.bola(600, 600, 32, '#ffd890'); c.fim(.3);
  } },

  /** Uma estante que virou altar: capa, disco, controle e revista. A figura pode ser qualquer pessoa. */
  pop: { w: 1200, h: 900, pintar(c) {
    const { g, sorte } = c; c.ceu([[0, '#180a38'], [.7, '#4c1c6c'], [1, '#1c0c30']]); g.fillStyle = 'rgba(255,120,200,.14)'; for (let j = 0; j < 16; j++) for (let i = 0; i < 22; i++) { g.beginPath(); g.arc(i * 58 + j % 2 * 29, j * 44, 4 + j * .8, 0, c.TAU); g.fill(); }
    luzes(c, '#ff5cb0', 9, t => t.arc(600, 350, 270, 0, c.TAU), { a: 1, borra: 18 }); luzes(c, '#4cd8ff', 9, t => t.arc(600, 350, 236, 0, c.TAU), { a: 1, borra: 18 }); c.brilho(600, 350, 300, '#ff9ad0', .4); luzes(c, '#ffe07a', 4, t => { for (let i = 0; i < 24; i++) { const a = i / 24 * c.TAU, r = i % 2 ? 330 : 360; t.moveTo(600 + Math.cos(a) * 300, 350 + Math.sin(a) * 300); t.lineTo(600 + Math.cos(a) * r, 350 + Math.sin(a) * r); } }, { a: .8, borra: 6 });
    c.tabua(0, 660, 1200, 46, '#9a5c48', '#4c2438'); g.fillStyle = c.reta(0, 706, 0, 900, [[0, '#24102c'], [1, '#100818']]); g.fillRect(0, 706, 1200, 194);
    silhueta(c, k => { k.beginPath(); k.moveTo(576, 268); k.bezierCurveTo(660, 280, 800, 360, 852, 560); k.bezierCurveTo(790, 540, 760, 600, 700, 566); k.bezierCurveTo(670, 610, 620, 600, 590, 620); k.closePath(); k.fill(); }, '#ff7a5c', '#8c1440', { halo: '#ff5c8c', y0: 260, y1: 620, borra: 24 });
    silhueta(c, k => { k.translate(590, 662); membro(k, [[-24, -210], [-54, -110], [-58, -8]], 58, 30); membro(k, [[24, -210], [60, -110], [66, -8]], 58, 30); mancha(k, [[-74, -392], [0, -404], [74, -392], [66, -300], [46, -230], [52, -190], [0, -172], [-52, -190], [-46, -230], [-66, -300]]); membro(k, [[-66, -376], [-122, -310], [-60, -246]], 38, 24); membro(k, [[66, -376], [122, -310], [60, -246]], 38, 24); k.beginPath(); k.ellipse(0, -446, 34, 43, 0, 0, 7); k.fill(); membro(k, [[0, -410], [0, -388]], 28, 40); }, '#ffe6f4', '#3c2468', { halo: '#ffffff', y0: 180, y1: 662, borra: 20 });
    luzes(c, '#c03c8c', 5, t => { for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 13 : 30; t[i ? 'lineTo' : 'moveTo'](590 + Math.cos(a) * r, 336 + Math.sin(a) * r); } }, { a: 1, borra: 6 });
    g.save(); g.translate(238, 556); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 20; g.fillStyle = '#120c1c'; g.beginPath(); g.arc(0, 0, 108, 0, c.TAU); g.fill(); g.shadowBlur = 0; for (let r = 40; r < 106; r += 6) { g.strokeStyle = `rgba(210,190,255,${r % 18 === 4 ? .32 : .1})`; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r, 0, c.TAU); g.stroke(); } g.fillStyle = '#4cd8ff'; g.beginPath(); g.arc(0, 0, 36, 0, c.TAU); g.fill(); g.fillStyle = '#120c1c'; g.beginPath(); g.arc(0, 0, 6, 0, c.TAU); g.fill(); g.restore();
    papel(c, 984, 540, 180, 244, .08, '', { cor: '#ffe28a' }); g.save(); g.translate(984, 540); g.rotate(.08); for (const [cor, ...q] of [['#e8406c', -78, -108, 156, 66], ['#3c8cf0', -78, -34, 74, 140], ['#48c88c', 4, -34, 74, 66], ['#ff9a3c', 4, 40, 74, 66]]) { g.fillStyle = cor; g.fillRect(...q); } g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 20; i++) { const a = i / 20 * c.TAU, r = i % 2 ? 22 : 40; g.lineTo(Math.cos(a) * r * 1.5, -76 + Math.sin(a) * r * .66); } g.closePath(); g.fill(); g.restore();
    g.save(); g.translate(600, 796); g.shadowColor = '#4cd8ff'; g.shadowBlur = 24; g.fillStyle = c.reta(0, -60, 0, 60, [[0, '#8c7cd8'], [1, '#2c2058']]); g.beginPath(); g.moveTo(-90, -50); g.lineTo(90, -50); g.bezierCurveTo(158, -50, 176, 66, 128, 66); g.bezierCurveTo(98, 66, 84, 26, 54, 26); g.lineTo(-54, 26); g.bezierCurveTo(-84, 26, -98, 66, -128, 66); g.bezierCurveTo(-176, 66, -158, -50, -90, -50); g.fill(); g.shadowBlur = 0; g.fillStyle = '#120c24'; g.fillRect(-104, -22, 48, 14); g.fillRect(-87, -39, 14, 48); for (const [cor, x, y] of [['#ff5c6c', 80, -32], ['#ffe07a', 98, -15], ['#5cd88c', 80, 2], ['#4cd8ff', 62, -15]]) { g.fillStyle = cor; g.beginPath(); g.arc(x, y, 9, 0, c.TAU); g.fill(); } g.restore();
    for (const x of [388, 812]) { g.fillStyle = c.reta(x - 16, 0, x + 16, 0, [[0, '#ffe6d0'], [1, '#c88aa0']]); g.fillRect(x - 15, 600, 30, 60); c.chama(x, 598, 34, .5); } for (let i = 0; i < 40; i++) c.brilho(sorte(0, 1200), sorte(0, 640), sorte(4, 12), ['#ff8ac8', '#7ae0ff', '#ffe07a'][i % 3], .8); c.fim(.46);
  } },

  /** Tiras de papel que saem de uma cartola. */
  acaso: { w: 1200, h: 900, pintar(c) {
    const { g, sorte } = c; c.ceu([[0, '#0c1c30'], [1, '#2c4a5c']]); c.brilho(600, 420, 640, '#58d8c0', .28); c.camada(20, k => { for (let i = 0; i < 160; i++) { const t = i / 160, a = t * 13, r = 40 + t * 460; k.fillStyle = c.css(OITO[i % 8], .2); k.beginPath(); k.ellipse(600 + Math.cos(a) * r, 520 - t * 420 + Math.sin(a) * r * .3, 60, 22, a, 0, c.TAU); k.fill(); } }); c.tabua(0, 730, 1200, 170, '#7a5240', '#201828'); g.fillStyle = 'rgba(200,255,240,.3)'; g.fillRect(0, 730, 1200, 3);
    for (const [t, x, y, a] of [['a porta', 230, 180, -.2], ['de manhã', 470, 100, .1], ['ainda respira', 800, 120, .16], ['devagar', 1020, 232, -.24], ['um gato', 150, 360, .22], ['no bolso', 392, 262, -.12], ['quase', 640, 216, .06], ['a chuva', 850, 330, .2], ['sabe', 1060, 430, -.1], ['o caminho', 280, 474, .14], ['de volta', 940, 540, -.16]]) papel(c, x, y, t.length * 19 + 46, 60, a, t);
    // A cartola, de boca para cima.
    c.com({ filter: 'blur(14px)' }, () => { g.fillStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.ellipse(600, 846, 210, 30, 0, 0, c.TAU); g.fill(); }); g.fillStyle = c.reta(440, 0, 760, 0, [[0, '#4c4468'], [.35, '#241e38'], [1, '#0c0a16']]); g.beginPath(); g.moveTo(446, 580); g.bezierCurveTo(470, 680, 460, 780, 452, 830); g.quadraticCurveTo(600, 872, 748, 830); g.bezierCurveTo(740, 780, 730, 680, 754, 580); g.fill();
    g.fillStyle = '#b03c5c'; g.beginPath(); g.moveTo(449, 596); g.quadraticCurveTo(600, 652, 751, 596); g.lineTo(744, 646); g.quadraticCurveTo(600, 700, 458, 646); g.fill(); g.fillStyle = c.reta(360, 0, 840, 0, [[0, '#6a6088'], [.5, '#2c2444'], [1, '#141020']]); g.beginPath(); g.ellipse(600, 580, 236, 54, 0, 0, c.TAU); g.fill(); g.fillStyle = '#0a0812'; g.beginPath(); g.ellipse(600, 576, 156, 32, 0, 0, c.TAU); g.fill(); c.brilho(600, 560, 200, '#7affdc', .6); papel(c, 552, 540, 130, 52, -.5, 'talvez'); papel(c, 672, 520, 104, 52, .42, 'hoje');
    // A tesoura.
    g.save(); g.translate(1000, 806); g.rotate(.24); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 14; g.shadowOffsetY = 8; for (const s of [-1, 1]) { g.save(); g.rotate(s * .2); g.fillStyle = c.reta(0, -14, 0, 14, [[0, '#f4f8ff'], [1, '#7a88a0']]); g.beginPath(); g.moveTo(14, -10); g.lineTo(-180, -2 * s); g.lineTo(14, 13); g.fill(); g.strokeStyle = '#e0a040'; g.lineWidth = 13; g.beginPath(); g.ellipse(66, s * 14, 44, 26, 0, 0, c.TAU); g.stroke(); g.restore(); } g.fillStyle = '#ffe6a8'; g.beginPath(); g.arc(6, 0, 8, 0, c.TAU); g.fill(); g.restore();
    papel(c, 236, 820, 210, 56, .06, 'e depois'); for (let i = 0; i < 46; i++) c.brilho(sorte(100, 1100), sorte(60, 800), sorte(4, 12), '#a8ffe8', .8); c.fim(.48);
  } },

  /** Um caderno honesto: o que veio e o que não veio, sob uma lente que aumenta um erro. */
  resultados: { w: 1200, h: 900, pintar(c) {
    const { g, sorte } = c; c.tabua(0, 0, 1200, 900, '#6a4634', '#241620', 60); c.brilho(560, 380, 720, '#ffc878', .34); g.save(); g.translate(600, 450); g.rotate(-.03); g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 40; g.shadowOffsetY = 20; g.fillStyle = '#5a2438'; g.beginPath(); g.roundRect(-476, -326, 952, 652, 18); g.fill(); g.shadowColor = 'transparent';
    for (const s of [-1, 1]) { g.fillStyle = c.reta(s * 10, 0, s * 452, 0, [[0, '#bca888'], [.16, '#f4e8cc'], [1, '#fdf4de']]); g.beginPath(); g.moveTo(0, -296); g.quadraticCurveTo(s * 220, -326, s * 452, -300); g.lineTo(s * 452, 300); g.quadraticCurveTo(s * 220, 276, 0, 304); g.fill(); }
    g.fillStyle = '#4a2c3c'; g.font = 'italic 46px Georgia, serif'; g.textAlign = 'left'; ['pedi', 'fiz', 'veio?'].forEach((t, i) => g.fillText(t, [-420, -270, -128][i], -232)); g.strokeStyle = 'rgba(120,80,90,.5)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-430, -206 + i * 84); g.lineTo(-24, -212 + i * 84); g.stroke(); } g.lineCap = 'round';
    for (let i = 0; i < 5; i++) { const y = -164 + i * 84, f = c.onda(4), sim = i % 2 === 0; g.strokeStyle = 'rgba(70,40,60,.75)'; g.lineWidth = 4; for (const [a, b] of [[-420, -300], [-270, -160]]) { g.beginPath(); for (let x = a; x < b; x += 5) g.lineTo(x, y + f(x / 15) * 9); g.stroke(); } g.strokeStyle = sim ? '#2c8c5c' : '#b8482c'; g.lineWidth = 9; g.beginPath(); if (sim) ligar(g, [[-108, y - 2], [-90, y + 16], [-54, y - 26]]); else { g.moveTo(-104, y - 20); g.lineTo(-62, y + 18); g.moveTo(-62, y - 20); g.lineTo(-104, y + 18); } g.stroke(); }
    g.lineWidth = 7; g.strokeStyle = '#6a3c78'; g.beginPath(); selo(g, 226, -60, .86); g.stroke(); g.restore();
    g.save(); g.translate(880, 640); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 24; g.shadowOffsetY = 14; g.strokeStyle = '#5a3420'; g.lineWidth = 36; g.lineCap = 'round'; g.beginPath(); g.moveTo(108, 98); g.lineTo(230, 204); g.stroke(); g.shadowColor = 'transparent'; g.fillStyle = '#fdf6e4'; g.beginPath(); g.arc(0, 0, 134, 0, c.TAU); g.fill(); g.strokeStyle = '#b8482c'; g.lineWidth = 20; g.beginPath(); g.moveTo(-48, -48); g.lineTo(48, 48); g.moveTo(48, -48); g.lineTo(-48, 48); g.stroke();
    g.fillStyle = c.reta(-100, -100, 100, 100, [[0, 'rgba(190,230,255,.55)'], [.5, 'rgba(200,230,255,.08)'], [1, 'rgba(160,200,240,.3)']]); g.beginPath(); g.arc(0, 0, 134, 0, c.TAU); g.fill(); for (const [w, cor] of [[26, '#6a4018'], [16, '#e0aa50'], [5, '#fff0c0']]) { g.strokeStyle = cor; g.lineWidth = w; g.beginPath(); g.arc(0, 0, 140, 0, c.TAU); g.stroke(); } g.restore();
    c.peca('ametista', 1110, 170, 130); c.haste([[70, 850], [180, 800], [330, 720]], 16, 5, '#e8b04c'); for (let i = 0; i < 16; i++) c.brilho(sorte(100, 1100), sorte(40, 860), sorte(4, 11), '#ffe2a0', .6); c.fim(.6);
  } },

  // ---------- os seis lados do dado ----------
  'olhar-vivo': { w: 960, h: 960, pintar(c) {
    const { g } = c; c.ceu([[0, '#081c30'], [.6, '#1c6a68'], [1, '#0c2c2c']]); c.estrelas(110, 460); c.lua(740, 190, 66); const m = c.morro(720, 24, 170, '#1a4c44', '#0a2224'); c.mata(m, 0, 960, 210, '#0e3436', 48);
    g.fillStyle = c.reta(390, 0, 580, 0, [[0, '#8c6648'], [.4, '#6a4a34'], [1, '#2c1c1c']]); g.beginPath(); g.moveTo(350, 960); g.bezierCurveTo(420, 860, 400, 700, 424, 520); g.lineTo(548, 520); g.bezierCurveTo(572, 700, 552, 860, 626, 960); g.fill(); for (let i = 0; i < 12; i++) { const x = 432 + i * 10, f = c.onda(3); g.strokeStyle = i % 2 ? 'rgba(30,16,12,.35)' : 'rgba(230,190,140,.16)'; g.lineWidth = 3; g.beginPath(); for (let y = 540; y < 950; y += 12) g.lineTo(x + f(y / 90) * 8, y); g.stroke(); } for (const [a, b] of [[210, 470], [330, 360], [640, 350], [764, 480]]) c.haste([[480, 600], [(480 + a) / 2, 540], [a, b]], 58, 14, '#5c4030'); c.copa(480, 340, 360, 220, '#7cd890', '#134840', { n: 2200, tam: 20 });
    for (const s of [-1, 1]) { c.brilho(484 + s * 38, 672, 52, '#ffe07a', 1); g.fillStyle = '#fff8cc'; g.beginPath(); g.ellipse(484 + s * 38, 672, 15, 21, s * .2, 0, c.TAU); g.fill(); g.fillStyle = '#3a2418'; g.beginPath(); g.ellipse(484 + s * 38, 675, 6, 11, 0, 0, c.TAU); g.fill(); } g.strokeStyle = '#2c1810'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.arc(484, 722, 28, .3, Math.PI - .3); g.stroke();
    c.grama(0, 960, 850, 960, 520, 46, '#7cc88c', '#143c38'); c.peca('coruja', 742, 510, 104); for (const [x, y] of [[150, 730], [250, 680], [712, 700], [850, 740]]) for (const s of [-1, 1]) c.brilho(x + s * 9, y, 17, '#a8ffd0', 1); c.vagalumes(40, 40, 360, 920, 900); c.fim(.4);
  } },
  'olhar-plano': { w: 960, h: 960, pintar(c) {
    const { sorte } = c; c.ceu([[0, '#100c34'], [1, '#402a6c']]); c.estrelas(260, 960); c.brilho(480, 470, 480, '#ffd070', .32); const nos = []; for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) { const k = Math.max(0, 1 - Math.hypot(i - 3, j - 3) / 4.8); nos.push([480 + (i - 3) * 138 + Math.sin(j * 1.3) * 26 * k, 470 + (j - 3) * 138 + Math.cos(i * 1.2) * 26 * k]); }
    luzes(c, '#ffd880', 3, t => { for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) { const p = nos[j * 7 + i]; for (const [vale, q] of [[i < 6, 1], [j < 6, 7], [i < 6 && j < 6 && (i + j) % 2, 8]]) if (vale) { t.moveTo(...p); t.lineTo(...nos[j * 7 + i + q]); } } }, { a: .55, borra: 7 }); nos.forEach(([x, y], i) => { c.brilho(x, y, 32, '#ffe9a8', .8); c.bola(x, y, i % 3 ? 6 : 10, '#fff0bc', { sombra: 0 }); });
    // Um fio de cor que passa por entre os outros.
    luzes(c, '#ff5c8c', 12, t => { t.moveTo(-20, 800); t.bezierCurveTo(230, 850, 200, 520, 400, 560); t.bezierCurveTo(640, 610, 560, 300, 720, 300); t.bezierCurveTo(840, 300, 860, 150, 980, 120); }, { a: 1, borra: 14 }); for (let i = 0; i < 26; i++) c.brilho(sorte(0, 960), sorte(0, 960), sorte(5, 12), '#ffd0e0', .7); c.fim(.5);
  } },
  'olhar-medir': { w: 960, h: 960, pintar(c) {
    const { g } = c; g.fillStyle = c.reta(0, 0, 960, 960, [[0, '#1c3c5c'], [1, '#0c1c34']]); g.fillRect(0, 0, 960, 960); for (let i = 0; i <= 32; i++) { g.strokeStyle = i % 4 ? 'rgba(160,210,240,.13)' : 'rgba(180,226,250,.32)'; g.lineWidth = 2; g.beginPath(); g.moveTo(i * 30, 0); g.lineTo(i * 30, 960); g.moveTo(0, i * 30); g.lineTo(960, i * 30); g.stroke(); } c.brilho(480, 420, 460, '#8cd8ff', .24);
    luzes(c, '#c8ecff', 3, t => { t.arc(480, 430, 300, 0, c.TAU); t.moveTo(480, 100); t.lineTo(480, 760); t.moveTo(150, 430); t.lineTo(810, 430); }, { a: .8, borra: 5 }); c.brilho(480, 430, 200, '#ffb860', .5); c.folha(480, 640, 0, 430, 300, { forma: 'larga', claro: '#a8e08c', escuro: '#2c6c48', nervuras: 9 });
    g.strokeStyle = '#ffd890'; g.lineWidth = 3; g.fillStyle = '#ffe9bc'; g.font = '34px Georgia, serif'; g.textAlign = 'center'; for (const [x, y, a, b, t] of [[560, 330, 806, 220, '8,4 cm'], [410, 420, 160, 280, 'nervura'], [500, 632, 800, 660, '23 °C']]) { g.beginPath(); g.moveTo(x, y); g.lineTo(a, b); g.stroke(); g.beginPath(); g.arc(x, y, 7, 0, c.TAU); g.fill(); g.fillText(t, a, b - 14); }
    g.save(); g.translate(480, 852); g.rotate(-.03); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 20; g.shadowOffsetY = 10; g.fillStyle = c.reta(0, -44, 0, 44, [[0, '#ffdc8c'], [1, '#b87434']]); g.fillRect(-400, -44, 800, 88); g.shadowColor = 'transparent'; g.strokeStyle = '#5a3018'; g.lineWidth = 3; for (let i = 0; i <= 40; i++) { g.beginPath(); g.moveTo(-390 + i * 19.5, -44); g.lineTo(-390 + i * 19.5, i % 5 ? -24 : -6); g.stroke(); } g.fillStyle = '#5a3018'; for (let i = 1; i < 8; i++) g.fillText(String(i), -390 + i * 97.5, 28); g.restore(); c.fim(.5);
  } },
  'olhar-vazio': { w: 960, h: 960, pintar(c) {
    const { g, sorte } = c; g.fillStyle = c.reta(0, 0, 0, 960, [[0, '#4a4668'], [.74, '#8c84a4'], [.75, '#6c6488'], [1, '#2c2848']]); g.fillRect(0, 0, 960, 960); c.brilho(480, 440, 560, '#fff0e0', .4); c.com({ filter: 'blur(16px)' }, () => { g.fillStyle = 'rgba(20,14,50,.5)'; g.beginPath(); g.ellipse(490, 872, 300, 28, 0, 0, c.TAU); g.fill(); });
    // Uma tela em branco, e o primeiro traço.
    for (const [a, b] of [[430, 270], [530, 690], [480, 480]]) c.haste([[a, 150], [(a + b) / 2, 520], [b, 880]], 20, 20, '#8a5c40'); g.save(); g.shadowColor = 'rgba(20,10,50,.6)'; g.shadowBlur = 30; g.shadowOffsetY = 14; g.fillStyle = '#fffdf8'; g.fillRect(200, 210, 560, 480); g.restore();
    for (let i = 0; i < 46; i++) { const d = (i - 23) * 2.5; g.strokeStyle = c.css(OITO[(i / 6 | 0) % 8], .66); g.lineWidth = sorte(3, 9); g.lineCap = 'round'; g.beginPath(); g.moveTo(268 + sorte(-10, 10), 560 + d); g.bezierCurveTo(400, 300 + d, 470, 640 + d, 632 + sorte(-34, 34), 380 + d); g.stroke(); } g.strokeStyle = '#8a5c40'; g.lineWidth = 12; g.strokeRect(200, 210, 560, 480);
    c.haste([[850, 120], [770, 230], [690, 338]], 20, 14, '#c0603c'); c.folha(700, 324, 216, 74, 34, { forma: 'petala', claro: '#8af0c0', escuro: '#1c6c5c', nervuras: 9 }); for (let i = 0; i < 24; i++) { g.fillStyle = c.css(OITO[i % 8], .7); g.beginPath(); g.arc(sorte(540, 860), sorte(780, 910), sorte(3, 11), 0, c.TAU); g.fill(); } c.fim(.4);
  } },
  'olhar-jogo': { w: 960, h: 960, pintar(c) {
    const { g, sorte } = c, p = (u, v) => [480 + (u - .5) * 880 * (.5 + v * .64), 460 + v * 470]; c.ceu([[0, '#241048'], [1, '#6c2c70']]); c.estrelas(140, 480); c.brilho(480, 460, 460, '#ffa860', .3);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const a = (j / 8) ** 1.2, b = ((j + 1) / 8) ** 1.2; g.fillStyle = c.css((i + j) % 2 ? c.mistura('#3c1c4c', '#7a3c6c', b) : c.mistura('#c89a78', '#ffe6c0', b)); g.beginPath(); for (const q of [p(i / 8, a), p((i + 1) / 8, a), p((i + 1) / 8, b), p(i / 8, b)]) g.lineTo(...q); g.closePath(); g.fill(); }
    const peao = (x, y, s, cor) => { c.com({ filter: `blur(${8 * s}px)` }, () => { g.fillStyle = 'rgba(10,2,20,.6)'; g.beginPath(); g.ellipse(x + 14 * s, y, 74 * s, 20 * s, 0, 0, c.TAU); g.fill(); }); g.fillStyle = c.reta(x - 60 * s, 0, x + 60 * s, 0, [[0, c.css(c.mistura(cor, '#ffffff', .55))], [.45, cor], [1, c.css(c.mistura(cor, '#120418', .6))]]); g.beginPath(); g.moveTo(x - 62 * s, y); g.quadraticCurveTo(x - 60 * s, y - 34 * s, x - 34 * s, y - 42 * s); g.quadraticCurveTo(x - 16 * s, y - 100 * s, x - 22 * s, y - 150 * s); g.lineTo(x + 22 * s, y - 150 * s); g.quadraticCurveTo(x + 16 * s, y - 100 * s, x + 34 * s, y - 42 * s); g.quadraticCurveTo(x + 60 * s, y - 34 * s, x + 62 * s, y); g.quadraticCurveTo(x, y + 26 * s, x - 62 * s, y); g.fill(); c.bola(x, y - 178 * s, 40 * s, cor, { sombra: .2 }); };
    peao(330, 610, .8, '#4cc8e8'); peao(680, 650, .9, '#58d088'); peao(300, 800, 1.24, '#f0503c'); dado(c, 640, 800, 92, [6, 2, 4], { gira: .1, escuro: '#9a5c80' });
    for (const [x, y, a] of [[230, 220, -.3], [480, 160, .05], [730, 230, .3]]) { g.save(); g.translate(x, y); g.rotate(a); g.shadowColor = '#ffb060'; g.shadowBlur = 26; g.fillStyle = '#fff0d4'; g.beginPath(); g.roundRect(-64, -92, 128, 184, 14); g.fill(); g.shadowBlur = 0; g.strokeStyle = '#a04870'; g.lineWidth = 5; g.beginPath(); g.roundRect(-52, -80, 104, 160, 9); g.stroke(); for (let i = 0; i < 8; i++) { const b = i * Math.PI / 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(b) * 34, Math.sin(b) * 34); g.stroke(); } g.restore(); }
    for (let i = 0; i < 30; i++) c.brilho(sorte(0, 960), sorte(60, 900), sorte(4, 12), '#ffd8a0', .8); c.fim(.44);
  } },
  'olhar-ligado': { w: 960, h: 960, pintar(c) {
    const { g, sorte } = c, N = 16, X = 510, Y = 490, ponto = (i, r) => { const k = i % N, a = k / N * c.TAU, q = 455 * (1 + Math.sin(k * 2.4) * .08); return [X + Math.cos(a) * r * q, Y + Math.sin(a) * r * q]; }; g.fillStyle = c.reta(0, 0, 0, 960, [[0, '#14304c'], [.6, '#3c7c84'], [1, '#e0b478']]); g.fillRect(0, 0, 960, 960); c.com({ filter: 'blur(24px)' }, () => { for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${i % 2 ? '255,226,160' : '150,226,200'},.14)`; g.beginPath(); g.arc(sorte(0, 960), sorte(0, 960), sorte(30, 90), 0, c.TAU); g.fill(); } });
    c.haste([[-20, 120], [240, 60], [560, 90], [980, 20]], 30, 18, '#5c4030'); c.haste([[60, 980], [40, 640], [90, 300], [60, 60]], 34, 22, '#5c4030'); for (const [x, y, a] of [[250, 66, 160], [700, 74, 190], [66, 420, 80], [70, 700, 60]]) c.folha(x, y, a, 110, 54, { claro: '#a8d884', escuro: '#2c5c44' });
    luzes(c, '#f4fbff', 2.4, t => { for (let i = 0; i < N; i++) { t.moveTo(X, Y); t.lineTo(...ponto(i, 1.05)); } for (let j = 1; j <= 9; j++) for (let i = 0; i < N; i++) { const a = ponto(i, j / 9.5), b = ponto(i + 1, j / 9.5); t.moveTo(...a); t.quadraticCurveTo((a[0] + b[0]) / 2 * .93 + X * .07, (a[1] + b[1]) / 2 * .93 + Y * .07, ...b); } }, { a: .75, borra: 5 });
    for (let j = 1; j <= 9; j++) for (let i = 0; i < N; i++) if (sorte() > .24) { const [x, y] = ponto(i, j / 9.5), r = sorte(6, 14); c.brilho(x, y, r * 2.6, '#ffffff', .5); c.bola(x, y, r, OITO[(i + j) % 8], { sombra: .1 }); } c.brilho(X, Y, 100, '#fff4d0', .8); c.fim(.4);
  } },
};
