/**
 * Os cinco elementos chineses, no mesmo pincel das ervas: bambu, lanterna, montanha, sino e onda.
 * Tudo é desenhado por conta num canvas de 1000 por 1000. Ângulo em graus: 0 aponta para cima e cresce no sentido do relógio.
 */
const sombra = g => { g.shadowColor = 'rgba(4,8,14,.5)'; g.shadowBlur = 30; g.shadowOffsetY = 14; };
const faixa = (d, x0, x1, paradas) => { const t = d.g.createLinearGradient(x0, 0, x1, 0); paradas.forEach(([onde, cor]) => t.addColorStop(onde, cor)); return t; };

export const FASES = {
  /** Bambu: três colmos com nós e folhas. */
  madeira(d) {
    const { g } = d;
    for (const [x, topo, w, inclina] of [[350, 210, 74, -34], [640, 130, 82, 40], [500, 40, 92, 0]]) {
      const nos = 5, alto = (960 - topo) / nos;
      for (let i = 0; i < nos; i++) {
        const y1 = 960 - i * alto, y0 = y1 - alto + 8, dx = t => x + inclina * ((960 - t) / 900) ** 1.4, a = dx(y1), b = dx(y0), meia = w / 2 * (1 - i * .045);
        g.save(); sombra(g); g.beginPath(); g.moveTo(a - meia, y1); g.quadraticCurveTo((a + b) / 2 - meia * .86, (y0 + y1) / 2, b - meia, y0); g.quadraticCurveTo(b, y0 - 12, b + meia, y0); g.quadraticCurveTo((a + b) / 2 + meia * .86, (y0 + y1) / 2, a + meia, y1); g.quadraticCurveTo(a, y1 + 12, a - meia, y1); g.closePath();
        g.fillStyle = faixa(d, a - meia, a + meia, [[0, '#2d5c33'], [.28, '#b6dc84'], [.55, '#7fb35a'], [1, '#234a2c']]); g.fill(); g.restore();
        d.haste([[b - meia, y0 + 2], [b, y0 - 8], [b + meia, y0 + 2]], 9, 9, '#d8e6a4');
      }
    }
    for (const [x, y, lado, tam] of [[345, 520, -1, 1], [664, 440, 1, 1.05], [500, 330, -1, .95], [505, 200, 1, 1.05], [330, 360, -1, .8], [680, 270, 1, .85]]) {
      const [dx, dy] = d.rumo(lado * 58), px = x + dx * 110 * tam, py = y + dy * 110 * tam; d.haste([[x, y], [(x + px) / 2, (y + py) / 2 - 8], [px, py]], 8, 4, '#7fa352');
      for (const [a, c] of [[lado * 108, 260], [lado * 74, 240], [lado * 140, 220]]) d.folha(px, py, a, c * tam, 52 * tam, { forma: 'lanca', claro: '#a8d67c', escuro: '#24552f', curva: lado * 16, nervuras: 0, vinco: .6 });
    }
  },
  /** Lanterna de papel, acesa. */
  fogo(d) {
    const { g } = d, halo = g.createRadialGradient(500, 440, 60, 500, 440, 470); halo.addColorStop(0, 'rgba(255,150,70,.5)'); halo.addColorStop(.7, 'rgba(255,120,60,.12)'); halo.addColorStop(1, 'rgba(255,120,60,0)'); g.fillStyle = halo; g.fillRect(20, -40, 960, 960);
    d.haste([[500, 20], [500, 90], [500, 160]], 9, 9, '#c79a46');
    g.save(); sombra(g); g.beginPath(); g.ellipse(500, 440, 350, 262, 0, 0, 7); const papel = g.createRadialGradient(500, 470, 20, 500, 440, 350); papel.addColorStop(0, '#ffe9a6'); papel.addColorStop(.3, '#ff9a47'); papel.addColorStop(.68, '#dd3a2a'); papel.addColorStop(1, '#7d1420'); g.fillStyle = papel; g.fill(); g.restore();
    g.save(); g.beginPath(); g.ellipse(500, 440, 350, 262, 0, 0, 7); g.clip(); for (const rx of [70, 150, 225, 290]) { g.beginPath(); g.ellipse(500, 440, rx, 262, 0, 0, 7); g.strokeStyle = 'rgba(110,16,20,.5)'; g.lineWidth = 7; g.stroke(); g.beginPath(); g.ellipse(497, 440, rx - 4, 262, 0, 0, 7); g.strokeStyle = 'rgba(255,214,150,.35)'; g.lineWidth = 3; g.stroke(); } g.beginPath(); g.ellipse(330, 330, 90, 44, -.5, 0, 7); g.fillStyle = 'rgba(255,240,215,.2)'; g.fill(); g.restore();
    for (const y of [160, 676]) { g.save(); sombra(g); g.beginPath(); g.roundRect(388, y, 224, 48, 14); g.fillStyle = faixa(d, 388, 612, [[0, '#7a4a16'], [.3, '#ffe59a'], [.55, '#d8a03c'], [1, '#6d3f12']]); g.fill(); g.restore(); }
    d.bola(500, 768, 34, '#e0b04a'); for (let i = 0; i < 26; i++) { const x = -44 + i * 3.6; d.haste([[500 + x * .5, 796], [500 + x * .9, 880], [500 + x * 1.25 + d.sorte(-4, 4), 978 + d.sorte(-10, 10)]], 6, 4, i % 3 ? '#d23a2e' : '#f0744c'); }
  },
  /** Um morro de terraços de arroz, com uma árvore no alto. */
  terra(d) {
    const { g } = d, degraus = 7;
    for (let i = 0; i < degraus; i++) {
      const k = i / (degraus - 1), rx = 450 - 340 * k ** .9, ry = rx * .27, x = 500 + Math.sin(i * 1.7) * 24, y = 800 - i * 92, alto = 96;
      const borda = (dy, n = 60) => Array.from({ length: n + 1 }, (_, p) => { const a = p / n * Math.PI * 2, r = 1 + .035 * Math.sin(a * 3 + i * 2) + .02 * Math.sin(a * 7 + i); return [x + Math.cos(a) * rx * r, y + dy + Math.sin(a) * ry * r]; });
      const cima = borda(0), baixo = borda(alto), traca = pts => { pts.forEach(p => g.lineTo(...p)); g.closePath(); };
      g.save(); sombra(g); g.beginPath(); traca([...baixo.slice(0, 31), ...cima.slice(0, 31).reverse()]); g.fillStyle = faixa(d, x - rx, x + rx, [[0, '#7a4c22'], [.3, '#c98f48'], [.6, '#9b6430'], [1, '#4f2f15']]); g.fill(); g.restore();
      g.save(); g.beginPath(); traca([...baixo.slice(0, 31), ...cima.slice(0, 31).reverse()]); g.clip(); for (let n = 0; n < 60; n++) { const px = d.sorte(x - rx, x + rx), py = y + d.sorte(0, ry + alto); g.beginPath(); g.ellipse(px, py, d.sorte(4, 14), d.sorte(3, 7), 0, 0, 7); g.fillStyle = n % 2 ? 'rgba(255,222,170,.16)' : 'rgba(50,26,8,.2)'; g.fill(); } g.restore();
      const tom = g.createLinearGradient(x - rx, y - ry, x + rx * .6, y + ry); tom.addColorStop(0, i % 2 ? '#d8e08a' : '#ffe6a0'); tom.addColorStop(1, i % 2 ? '#7f9a44' : '#cf9a3c'); g.beginPath(); traca(cima); g.fillStyle = tom; g.fill(); g.strokeStyle = 'rgba(255,248,214,.6)'; g.lineWidth = 5; g.stroke();
      g.save(); g.beginPath(); traca(cima); g.clip(); for (let n = 0; n < rx * .55; n++) { const a = d.sorte(.05, 3.09), q = d.sorte(.72, .97), px = x + Math.cos(a) * rx * q, py = y + Math.sin(a) * ry * q; d.haste([[px, py], [px + 1, py - 9], [px + d.sorte(-4, 4), py - 19]], 4, 2, i % 2 ? '#6f9440' : '#e0b04a'); } g.restore();
    }
    const y = 800 - 6 * 92; d.haste([[505, y + 6], [498, y - 60], [520, y - 130]], 26, 12, '#6b4427'); for (const [x, dy, r] of [[440, -150, 84], [590, -150, 84], [515, -205, 100], [505, -130, 80]]) for (let i = 0; i < 16; i++) d.folha(x, y + dy, i * 22.5 + 8, r * d.sorte(.8, 1.05), 40, { forma: 'oval', claro: '#a9cf74', escuro: '#2c5a30', nervuras: 0, sombra: .22 });
  },
  /** Sino de bronze claro, com os botões em fileira. */
  metal(d) {
    const { g } = d, prata = [[0, '#3d4759'], [.16, '#aab6c9'], [.32, '#ffffff'], [.5, '#c3cddc'], [.78, '#74819a'], [1, '#2c3546']];
    g.save(); sombra(g); g.beginPath(); g.arc(500, 130, 74, 0, Math.PI * 2); g.moveTo(540, 130); g.arc(500, 130, 40, 0, Math.PI * 2, true); g.fillStyle = faixa(d, 420, 580, prata); g.fill('evenodd'); g.restore();
    const corpo = () => { g.beginPath(); g.moveTo(330, 236); g.quadraticCurveTo(500, 168, 670, 236); g.bezierCurveTo(716, 430, 742, 640, 812, 850); g.quadraticCurveTo(500, 700, 188, 850); g.bezierCurveTo(258, 640, 284, 430, 330, 236); g.closePath(); };
    g.save(); g.beginPath(); g.ellipse(500, 838, 306, 74, 0, 0, 7); g.fillStyle = '#1c2432'; g.fill(); g.restore(); d.bola(500, 868, 48, '#8794ab');
    g.save(); sombra(g); corpo(); g.fillStyle = faixa(d, 200, 800, prata); g.fill(); g.restore();
    g.save(); corpo(); g.clip(); for (const [y, w] of [[300, 8], [322, 4], [560, 8], [582, 4], [716, 8]]) { g.beginPath(); g.moveTo(180, y + 70); g.quadraticCurveTo(500, y - 58, 820, y + 70); g.strokeStyle = 'rgba(38,48,66,.6)'; g.lineWidth = w; g.stroke(); g.beginPath(); g.moveTo(180, y + 78); g.quadraticCurveTo(500, y - 50, 820, y + 78); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; g.stroke(); } g.restore();
    for (const linha of [0, 1, 2]) for (const s of [-1, 1]) for (const k of [0, 1, 2]) { const x = 500 + s * (62 + k * (48 + linha * 3)), y = 364 + linha * 62 + ((x - 500) / 150) ** 2 * 11; d.bola(x, y, 19, '#dfe6f0', { brilho: .9 }); }
    g.save(); g.beginPath(); g.ellipse(500, 640, 46, 40, 0, 0, 7); g.fillStyle = faixa(d, 454, 546, [[0, '#6a7891'], [.4, '#f4f7fb'], [1, '#6a7891']]); g.fill(); g.lineWidth = 5; g.strokeStyle = 'rgba(38,48,66,.6)'; g.stroke(); g.restore();
  },
  /** Uma onda que se dobra, com espuma. */
  agua(d) {
    const { g } = d; const corpo = () => { g.beginPath(); g.moveTo(60, 860); g.bezierCurveTo(130, 420, 380, 110, 690, 170); g.bezierCurveTo(860, 206, 930, 340, 880, 470); g.bezierCurveTo(850, 380, 780, 330, 690, 350); g.bezierCurveTo(560, 380, 520, 520, 590, 640); g.bezierCurveTo(660, 760, 820, 790, 950, 800); g.quadraticCurveTo(940, 900, 860, 920); g.quadraticCurveTo(450, 990, 60, 860); g.closePath(); };
    g.save(); sombra(g); corpo(); const t = g.createLinearGradient(300, 140, 620, 940); t.addColorStop(0, '#a9dcf4'); t.addColorStop(.35, '#4a93d6'); t.addColorStop(.75, '#1f4f9c'); t.addColorStop(1, '#14305f'); g.fillStyle = t; g.fill(); g.restore();
    g.save(); corpo(); g.clip(); for (let i = 0; i < 13; i++) { const k = i * 30; g.beginPath(); g.moveTo(40 + k * 1.15, 900); g.bezierCurveTo(140 + k, 480 + k * .55, 380 + k * .55, 170 + k * .72, 700 + k * .1, 190 + k * .5); g.strokeStyle = i % 2 ? 'rgba(225,244,255,.4)' : 'rgba(12,34,78,.32)'; g.lineWidth = i % 2 ? 7 : 10; g.stroke(); } for (const y of [800, 850, 900]) { g.beginPath(); g.moveTo(520, y - 60); g.bezierCurveTo(660, y + 20, 800, y - 10, 960, y - 8); g.strokeStyle = 'rgba(225,244,255,.35)'; g.lineWidth = 7; g.stroke(); } g.restore();
    const borda = t => { const b = (p, q, r, s) => (1 - t) ** 3 * p + 3 * (1 - t) ** 2 * t * q + 3 * (1 - t) * t * t * r + t ** 3 * s; return [b(420, 560, 850, 880), b(236, 110, 160, 470)]; };
    // Espuma em nuvem: primeiro a sombra azulada, depois o branco, para os montinhos se juntarem.
    const montes = [...Array.from({ length: 52 }, (_, i) => { const [x, y] = borda(i / 51); return [x + d.sorte(-12, 14), y + d.sorte(-12, 12), d.sorte(20, 42) * (.62 + i / 75)]; }), ...Array.from({ length: 40 }, (_, i) => [70 + i * 22.5 + d.sorte(-8, 8), 900 + Math.sin(i / 39 * Math.PI) * 40 + d.sorte(-10, 10), d.sorte(18, 34)])];
    const bolha = (x, y, r, cor) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = cor; g.fill(); };
    g.save(); sombra(g); for (const [x, y, r] of montes) bolha(x + 4, y + 7, r + 3, '#7fb2dc'); g.restore(); for (const [x, y, r] of montes) bolha(x, y, r, '#d9eefb'); for (const [x, y, r] of montes) bolha(x - r * .14, y - r * .18, r * .78, '#ffffff');
    for (const [x, y, r] of [[850, 540, 22], [905, 600, 15], [820, 610, 12], [955, 440, 16], [945, 525, 11], [770, 470, 11]]) d.bola(x, y, r, '#cfe9fa', { sombra: .2 });
  },
};
