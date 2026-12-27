/**
 * As duas figuras da página A energia do mundo: a paisagem com os nove nomes e o caminho da luz, do Sol ao passo. Entram no bloco do som, de quem usam as pessoas e o atabaque;
 * a árvore, o raio, o trigo e a fogueira vêm das outras páginas. Os lugares batem com `guias/energia.ts`. Desenho nosso.
 */
const enche = (c, pts, cor) => { const { g } = c; g.fillStyle = cor; g.beginPath(); pts.forEach(p => p.length === 2 ? g.lineTo(...p) : g.bezierCurveTo(...p)); g.closePath(); g.fill(); };
const bola = (c, x, y, r, claro, escuro) => { const { g } = c; g.fillStyle = c.roda(x - r * .35, y - r * .35, r * 1.5, [[0, claro], [1, escuro]]); g.beginPath(); g.arc(x, y, r, 0, c.TAU); g.fill(); };
/** Uma fita de aurora: riscos em pé que ondulam. */
const aurora = (c, x0, x1, y, amp, alto, cor) => c.com({ globalCompositeOperation: 'lighter', filter: 'blur(5px)' }, () => { const { g } = c; for (let x = x0; x < x1; x += 5) { const t = (x - x0) / (x1 - x0), yy = y + Math.sin(t * 7) * amp + t * 40, h = alto * (.6 + .4 * Math.sin(t * 19) ** 2), a = Math.sin(t * Math.PI) * .3; g.fillStyle = c.reta(0, yy - h, 0, yy + 26, [[0, c.css(cor, 0)], [.8, c.css(cor, a)], [1, c.css('#d8ffe8', a * .4)]]); g.fillRect(x, yy - h, 7, h + 26); } });
/** A carpa de pano que enche com o vento. */
const carpa = (c, x, y, l, h, cor, funda, sobe = 0) => { const { g } = c, corpo = [[x, y - h / 2], [x + l * .35, y - h * .72 - sobe * .3, x + l * .6, y - h * .1 - sobe, x + l * .82, y - h * .2 - sobe], [x + l, y - h * .52 - sobe], [x + l * .94, y - sobe], [x + l, y + h * .4 - sobe], [x + l * .82, y + h * .14 - sobe], [x + l * .6, y + h * .5 - sobe, x + l * .35, y + h * .5 - sobe * .3, x, y + h / 2]];
  enche(c, corpo, c.reta(0, y - h * .6 - sobe, 0, y + h * .5, [[0, c.css(c.mistura(cor, '#ffffff', .4))], [.5, cor], [1, funda]])); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { const xx = x + l * (.26 + i * .13), yy = y - sobe * (.2 + i * .2); g.beginPath(); g.arc(xx - 10, yy, h * .26, -1, 1); g.stroke(); }
  g.fillStyle = '#2a1c30'; g.beginPath(); g.ellipse(x + 1, y, 7, h * .48, 0, 0, c.TAU); g.fill(); bola(c, x + l * .13, y - h * .16, h * .15, '#ffffff', '#e8e0f0'); bola(c, x + l * .135, y - h * .16, h * .075, '#3a2a40', '#000000'); };
const vela = (c, x, y, s) => { const { g } = c; g.save(); g.translate(x, y); g.scale(s, s); enche(c, [[-6, -150], [70, -120, 78, -50, 60, -22], [-6, -26]], c.reta(-6, 0, 80, 0, [[0, '#fffaf0'], [1, '#d8b88a']])); enche(c, [[-14, -132], [-52, -90, -62, -50, -58, -26], [-14, -26]], c.reta(-60, 0, -14, 0, [[0, '#e8cfa8'], [1, '#fff4e0']])); g.fillStyle = '#5a3426'; g.fillRect(-13, -160, 7, 146); enche(c, [[-84, -16], [90, -20], [66, 14], [0, 26, -40, 20, -62, 10]], c.reta(0, -20, 0, 22, [[0, '#a86a44'], [1, '#4a2620']])); g.restore(); };
const folhaViva = (c, x, y, l, gira, claro = '#c8ec78', escuro = '#2a7a48') => { const { g } = c; g.save(); g.translate(x, y); g.rotate(gira); enche(c, [[0, 0], [l * .2, -l * .34, l * .7, -l * .34, l, 0], [l * .7, l * .3, l * .2, l * .3, 0, 0]], c.reta(0, -l * .3, 0, l * .3, [[0, claro], [.5, c.css(c.mistura(claro, escuro, .5))], [1, escuro]])); g.strokeStyle = 'rgba(240,255,200,.7)'; g.lineCap = 'round'; g.lineWidth = Math.max(2, l * .018); g.beginPath(); g.moveTo(0, 0); g.lineTo(l * .94, 0); g.stroke(); g.lineWidth = Math.max(1, l * .009); for (let i = 1; i < 7; i++) for (const k of [-1, 1]) { g.beginPath(); g.moveTo(l * i * .125, 0); g.quadraticCurveTo(l * (i * .125 + .08), k * l * .1, l * (i * .125 + .13), k * l * .2 * Math.sin(i / 7 * Math.PI)); g.stroke(); } g.restore(); };
const relampago = (c, pts, w) => c.com({ globalCompositeOperation: 'lighter', lineJoin: 'round', lineCap: 'round' }, () => { const { g } = c; for (const [k, cor] of [[4.6, 'rgba(120,150,255,.2)'], [2.2, 'rgba(180,206,255,.4)'], [.9, '#ffffff']]) { g.strokeStyle = cor; g.lineWidth = w * k; g.beginPath(); pts.forEach(p => g.lineTo(...p)); g.stroke(); } });
const sobrePe = (c, x, y, w) => { c.g.fillStyle = 'rgba(8,8,30,.4)'; c.g.beginPath(); c.g.ellipse(x, y, w, w * .16, 0, 0, c.TAU); c.g.fill(); };

const energiaCenas = {
  /** Cada nome no que se sente: vapor, carpa ao vento, sopro, vela, árvore, trovão, tambor, planetas e aurora. */
  paisagem: { w: 1200, h: 1500, pintar(c) { const { g } = c, { sorte } = c;
    c.ceu([[0, '#0a1040'], [.3, '#2c2a7a'], [.55, '#8a4e98'], [.8, '#f0987e'], [1, '#ffd8a0']], 690); c.estrelas(420, 460); c.brilho(420, 680, 520, '#ffc890', .55);
    // A alma do mundo: os caminhos dos planetas em volta de uma luz.
    c.brilho(564, 135, 330, '#ffe8b0', .5); c.com({ globalCompositeOperation: 'lighter' }, () => { for (let i = 0; i < 4; i++) { g.strokeStyle = `rgba(255,232,184,${.62 - i * .1})`; g.lineWidth = 3; g.beginPath(); g.ellipse(564, 135, 78 + i * 44, 27 + i * 17, -.12, 0, c.TAU); g.stroke(); } });
    for (const [i, a, r, cor] of [[0, 2.6, 9, '#e8d8c8'], [0, 5.4, 11, '#ffd0a0'], [1, .5, 13, '#9ac8ff'], [2, 3.7, 12, '#ff9a7a'], [2, 1.6, 9, '#d8c8ff'], [3, 5.9, 18, '#f0c890'], [3, 2.7, 15, '#e8d090']]) bola(c, 564 + Math.cos(a) * (78 + i * 44), 135 + Math.sin(a) * (27 + i * 17) - Math.cos(a) * (78 + i * 44) * .12, r, '#ffffff', cor);
    bola(c, 564, 135, 34, '#ffffff', '#ffc860');
    aurora(c, -30, 480, 330, 34, 200, '#3affa0'); aurora(c, 0, 420, 420, 24, 110, '#8a6aff');
    // O mar, a ilha e a tempestade.
    c.agua(690, 900, '#e8a094', '#2a4a90', 420, { forca: 1.2 }); enche(c, [[860, 694], [930, 640, 950, 590, 1000, 560], [1040, 556], [1090, 600, 1120, 650, 1200, 676], [1200, 694]], c.reta(0, 556, 0, 694, [[0, '#4a4a80'], [1, '#2a2a5a']]));
    for (const [x, y, w, h, cor, a] of [[990, 330, 470, 130, '#1c1c4a', .85], [1080, 270, 380, 120, '#34346c', .7], [900, 300, 300, 90, '#4a4484', .6], [1000, 240, 320, 70, '#8a7ab8', .4]]) c.nuvem(x, y, w, h, cor, a, 60);
    c.brilho(990, 420, 230, '#a8b8ff', .3); relampago(c, [[1000, 372], [962, 440], [1004, 452], [960, 520], [996, 530], [972, 592]], 8); relampago(c, [[962, 440], [916, 474], [930, 500], [888, 540]], 4); relampago(c, [[1090, 366], [1120, 420], [1096, 440], [1124, 500]], 4); c.com({ lineCap: 'round' }, () => { g.strokeStyle = 'rgba(190,206,255,.26)'; g.lineWidth = 2.4; for (let i = 0; i < 90; i++) { const x = sorte(800, 1200), y = sorte(400, 640); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 9, y + 34); g.stroke(); } });
    vela(c, 706, 752, 1.12); vento(c, 440, 640, 170, 2, '255,244,226', .9);
    // Os campos.
    c.morro(840, 22, 300, '#6a8a6a', '#24484c', { pe: 1500 }); c.morro(910, 26, 360, '#7aa864', '#1e4a40', { pe: 1500 });
    // As carpas, no mastro.
    g.fillStyle = c.reta(86, 0, 100, 0, [[0, '#e8c088'], [1, '#6a4030']]); g.fillRect(88, 520, 12, 460); bola(c, 94, 514, 15, '#fff0b8', '#d8923a'); carpa(c, 102, 580, 260, 66, '#38507c', '#141c44', 18); carpa(c, 102, 664, 236, 60, '#e85a4a', '#7a1c3a', 10); carpa(c, 102, 742, 186, 48, '#4aa0c8', '#1c3a7a', 14);
    // A árvore que o vento dobra.
    g.save(); g.transform(1, 0, -.24, 1, 236, 0); arvore(c, 1062, 985, .6, { n: 460, claro: '#d8e07a', escuro: '#2a5a4a' }); g.restore(); for (let i = 0; i < 22; i++) folhaViva(c, sorte(700, 930), sorte(700, 930), sorte(12, 22), sorte(-.6, .6), '#ffe08a', '#a86a3a'); vento(c, 800, 830, 130, 2, '255,255,240', .8);
    c.grama(0, 1200, 960, 1500, 2600, 34, '#c8dc80', '#24583f');
    // A panela no fogo, e o vapor.
    sobrePe(c, 252, 1392, 150); lenha(c, 150, 354, 1388); fogueira(c, 170, 334, 1378, 64); g.fillStyle = c.reta(130, 0, 374, 0, [[0, '#9a8a94'], [.3, '#5a4c60'], [1, '#1c1428']]); g.beginPath(); g.moveTo(140, 1212); g.bezierCurveTo(124, 1350, 200, 1364, 252, 1364); g.bezierCurveTo(304, 1364, 380, 1350, 364, 1212); g.fill(); g.fillStyle = '#c8bcc4'; g.beginPath(); g.ellipse(252, 1212, 118, 25, 0, 0, c.TAU); g.fill(); g.fillStyle = '#fffaf0'; g.beginPath(); g.ellipse(252, 1213, 100, 18, 0, 0, c.TAU); g.fill(); for (let i = 0; i < 90; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#e4d8c8'; g.beginPath(); g.ellipse(252 + sorte(-88, 88), 1211 + sorte(-11, 11), 6, 3, sorte(0, 3), 0, c.TAU); g.fill(); }
    for (const [dx, a] of [[-44, .3], [8, .36], [52, .28]]) c.fumaca([[252 + dx, 1206], [240 + dx, 1130], [270 + dx, 1070], [246 + dx, 990]], 56, '#fff4e4', a);
    // Quem respira.
    c.brilho(600, 1010, 240, '#fff0c0', .5); sentado(c, 600, 1180, 1.12, '#f0e4d0', { baixo: '#5a5aa0' }); vento(c, 636, 958, 96, 2, '214,240,255', .62);
    // O tambor, com folhas ao pé.
    sobrePe(c, 960, 1400, 130); for (const [a, l] of [[-2.7, 150], [-2.3, 130], [-.5, 140], [-.9, 120], [-3, 120], [-.15, 126]]) folhaViva(c, 960 + Math.cos(a) * 44, 1394, l, a, '#a8e080', '#1e6a44'); atabaque(c, 960, 1396, 250, 156, '#c8743c', '#fff0d8'); c.brilho(960, 1130, 150, '#ffd890', .28); c.com({ globalCompositeOperation: 'lighter' }, () => { for (let i = 0; i < 4; i++) { g.strokeStyle = `rgba(255,226,160,${.6 - i * .13})`; g.lineWidth = 6 - i; g.beginPath(); g.ellipse(960, 1140 - i * 20, 74 + i * 26, 20 + i * 7, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); } }); } },

  /** Sol, folha, pão, corpo e passo. O fio de luz é da página. */
  caminho: { w: 1200, h: 900, pintar(c) { const { g } = c, { sorte } = c;
    c.ceu([[0, '#3a7ac8'], [.5, '#9ad0e8'], [1, '#ffecc0']], 640); c.brilho(168, 180, 460, '#ffe890', .55); raios(c, 168, 180, 26, 620, '#fff4c8', .1); bola(c, 168, 180, 84, '#ffffff', '#ffc040'); for (const [x, y, w] of [[620, 130, 300], [1060, 210, 280], [380, 420, 240]]) c.nuvem(x, y, w, 60, '#ffffff', .5, 40);
    c.morro(560, 24, 320, '#8ab890', '#3a7468', { pe: 900 }); c.morro(630, 16, 420, '#c8c870', '#5a7a48', { pe: 900 }); trigo(c, 0, 1200, 650, 720, 520, 96);
    g.fillStyle = c.reta(0, 740, 0, 900, [[0, '#e0b888'], [1, '#8a5a4a']]); g.beginPath(); g.moveTo(700, 900); g.bezierCurveTo(760, 800, 900, 770, 1200, 752); g.lineTo(1200, 900); g.fill();
    // O ramo, com a folha maior.
    c.haste([[250, 760], [300, 620], [330, 520], [352, 400]], 20, 8, '#5a8a48'); for (const [x, y, l, a] of [[290, 650, 190, -2.7], [306, 604, 170, .12], [330, 520, 160, -2.5], [350, 410, 130, -1.2]]) folhaViva(c, x, y, l, a); c.brilho(420, 450, 190, '#f8ffb0', .55); folhaViva(c, 322, 480, 260, -.2, '#e0ff90', '#2f9050'); for (let i = 0; i < 9; i++) { const x = 470 + sorte(-30, 100), y = 350 + sorte(-60, 60), r = sorte(5, 12); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r, 0, c.TAU); g.stroke(); }
    // O pão na tábua, com trigo.
    g.save(); g.translate(-40, 116); g.scale(.92, .92); sobrePe(c, 684, 792, 180); g.fillStyle = c.reta(0, 742, 0, 796, [[0, '#c88a58'], [1, '#6a3c2c']]); g.beginPath(); g.roundRect(510, 748, 350, 40, 18); g.fill(); g.fillStyle = c.reta(0, 630, 0, 762, [[0, '#ffd890'], [.5, '#d88a3c'], [1, '#7a3c20']]); g.beginPath(); g.moveTo(560, 752); g.bezierCurveTo(526, 650, 620, 618, 690, 622); g.bezierCurveTo(790, 624, 832, 670, 806, 752); g.closePath(); g.fill(); g.lineCap = 'round'; for (const x of [622, 682, 742]) { g.strokeStyle = '#8a4a24'; g.lineWidth = 16; g.beginPath(); g.moveTo(x - 20, 690); g.quadraticCurveTo(x, 656, x + 28, 650); g.stroke(); g.strokeStyle = '#ffe8b8'; g.lineWidth = 9; g.stroke(); } g.restore();
    // Quem anda.
    sobrePe(c, 976, 808, 120); c.brilho(950, 560, 260, '#ffe0a0', .5); pessoaQueSeMove(c, 972, 806, 1.66, { roupa: '#f4e4cc', calca: '#4a5a96', pele: '#9a5c3e', inclina: .04, luz: '#fff0c0', bracos: [[[-44, 46], [-70, 96]], [[46, 40], [80, 78]]], pernas: [[[-30, 70], [-66, 138]], [[34, 66], [52, 146]]] });
    for (const [x, y] of [[1060, 846], [1112, 826], [1160, 838]]) { g.fillStyle = 'rgba(110,60,50,.4)'; g.beginPath(); g.ellipse(x, y, 17, 8, -.2, 0, c.TAU); g.fill(); } } },
};
export const CENAS_DA_ENERGIA = energiaCenas;
