/**
 * Os rostos das oito musas do Ateliê (ADR-022), de perfil, como camafeus. Desenho próprio, num quadro de 200 por 200;
 * a moldura redonda é do app. Cada musa tem perfil, tom de pele, penteado, coroa e um atributo que a faz reconhecer.
 */
export const T = '#101827', OURO = '#e8cf95', LATAO = '#b08d4c', LUZ = '#f7e9c4';
export const risco = (d, cor, l = 1.4, op = 1) => `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${l}" stroke-linecap="round" stroke-linejoin="round"${op < 1 ? ` opacity="${op}"` : ''}/>`;
export const cheio = (d, cor, borda = '', l = 1.2) => `<path d="${d}" fill="${cor}"${borda ? ` stroke="${borda}" stroke-width="${l}" stroke-linejoin="round"` : ''}/>`;
export const bola = (x, y, r, cor, borda = '', l = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${cor}"${borda ? ` stroke="${borda}" stroke-width="${l}"` : ''}/>`;
export const em = (x, y, g, s, corpo) => `<g transform="translate(${x} ${y}) rotate(${g}) scale(${s})">${corpo}</g>`;

const PERFIS = {
  reto: 'M108 58C113 64 115 72 117 80C120 88 125 95 127 101C127 104 122 105 119 106C119 109 123 110 123 113C122 115 119 115 118 116C120 118 122 119 121 122C120 125 117 125 117 128C119 133 118 139 112 142C106 144 99 143 95 146',
  cheio: 'M106 58C113 63 117 70 116 80C118 87 124 92 127 98C129 102 125 106 120 106C121 108 127 109 127 113C126 116 122 116 120 117C123 118 126 120 125 124C123 128 118 127 118 130C120 135 118 141 111 143C105 145 99 143 95 146',
  risonho: 'M107 58C115 63 118 71 116 80C117 86 124 90 128 95C128 99 123 102 119 104C119 107 124 108 124 111C122 113 116 113 113 113C116 116 122 117 121 121C120 124 117 125 118 128C120 133 117 140 111 142C105 144 99 143 95 146',
  forte: 'M109 58C114 64 117 71 117 77C122 82 128 91 128 101C127 105 122 105 119 107C119 110 122 111 122 114C121 116 118 116 117 117C119 119 120 120 120 123C119 126 117 126 117 129C121 133 120 141 113 144C106 146 99 144 95 147',
};
const COLO = 'C93 154 95 166 101 174C112 181 128 184 138 196L146 250L26 250L36 204C38 190 50 182 60 176C67 168 67 152 64 138C54 120 60 70 82 58Z';

/** O busto com pele, sombra do pescoço, veste, olho, orelha e boca. */
function busto({ perfil, pele, sombra, traco, veste, dobra, labio, olho = 'aberto', orelha = true, batom = '#b8695c' }) {
  const olhos = { aberto: cheio('M105 95C108 91 113 90 117 93C113 97 109 98 105 95Z', '#fffaf0') + bola(112.6, 93.8, 2.3, traco) + risco('M104 95C107 90 113 89 118 92.500', traco, 1.7),
    fechado: risco('M105 93C108 97 113 97 117 93', traco, 1.8) + risco('M108 96L107 98.500M112 96.500L112 99', traco, 1), alegre: risco('M105 96C108 90 114 90 117 95', traco, 1.9) + risco('M104 100C107 102 110 102 112 101', traco, .8, .5) };
  return cheio(PERFIS[perfil] + COLO, pele) + cheio('M66 134C68 152 68 168 60 177C76 180 90 176 97 168C92 160 92 152 95 146C84 146 74 142 66 134Z', sombra) +
    cheio('M24 250C32 204 46 183 64 178C80 191 108 192 124 183C140 190 148 204 152 250Z', veste) + ['M61 180C74 200 100 206 129 188', 'M50 187C66 212 104 220 139 199', 'M40 200C60 226 110 234 146 215'].map(d => risco(d, dobra, 1.6)).join('') +
    olhos[olho] + risco('M103 87C107 82 113 82 118 85', traco, 1.9) + risco('M120 101C117 101 117 103 118 104.500', traco, 1) + (labio ? cheio(labio, batom) : '') +
    (orelha ? cheio('M83 104C82 98 87 95 90 98C93 102 89 110 86 111C84 110 84 107 83 104Z', pele, traco, 1) + bola(87, 116, 2.6, OURO, traco, .8) : '');
}
// Dois lábios finos e o canto da boca, sempre num tom próximo da pele.
const BOCA = { reto: 'M118.5 109C121 110 122.6 111 122.6 113C121 114.600 118.500 115 117 115.500L113 115C115 113 117 111 118.500 109ZM117.500 116.500C119.500 118 121 120 120.600 121.800C117.500 121.800 115 119 113.500 116Z',
  cheio: 'M120.5 107.500C123.500 108.500 126.400 110 126.400 112.800C124 115 121 116 119 116.500L114 115.500C116 113 118.500 110 120.500 107.500ZM119.500 117.500C122 119 124.800 121 124.400 123.600C120.500 124.500 117 121 114.500 116.800Z',
  risonho: 'M119 105.500C122 107 123.700 109 123.500 110.800C120 112.500 115 112 111 109C114 110 117 108.500 119 105.500ZM114 113.500C117 116 121 117.500 120.600 120.500C116.500 120.800 113 117 110.500 111.500Z',
  forte: 'M118.8 109.500C121 110.500 121.800 112 121.600 113.600C120 115.400 118 116 116.600 116.300L112.500 115.500C114.500 113.500 117 111.500 118.800 109.500ZM117 117.300C119 119 120 121 119.600 122.700C116.500 122.700 114 120 112.800 116.600Z' };

export const folha = (x, y, g, t, cor, borda = T) => em(x, y, g, 1, cheio(`M0 0Q${t * .5} ${-t * .38} ${t} 0Q${t * .5} ${t * .38} 0 0Z`, cor, borda, .7) + risco(`M1 0L${t * .75} 0`, borda, .6, .6));
const hera = (x, y, g, s, cor) => em(x, y, g, s, cheio('M0 0C-3 -5 -9 -6 -9 -11C-6 -12 -4 -11 -3 -10C-3 -15 -1 -18 0 -20C1 -18 3 -15 3 -10C4 -11 6 -12 9 -11C9 -6 3 -5 0 0Z', cor, T, .8) + risco('M0 -1L0 -14', T, .7, .6));
const parra = (x, y, g, s, cor) => em(x, y, g, s, cheio('M0 0C-5 1 -9 -2 -8 -6C-12 -7 -13 -12 -9 -14C-8 -18 -3 -18 0 -21C3 -18 8 -18 9 -14C13 -12 12 -7 8 -6C9 -2 5 1 0 0Z', cor, T, .8) + risco('M0 -1L0 -15M0 -5L-6 -11M0 -5L6 -11', T, .7, .6));
export const rosa = (x, y, r, cor) => bola(x, y, r, cor, T, .8) + risco(`M${x - r * .6} ${y}A${r * .6} ${r * .6} 0 1 1 ${x + r * .4} ${y + r * .45}M${x - r * .2} ${y + r * .1}A${r * .28} ${r * .28} 0 1 1 ${x + r * .2} ${y + r * .15}`, '#5d1526', .9);
const uvas = (x, y, cor) => [[0, 0], [5, 0], [10, 1], [2, 5], [7, 5], [4, 10], [8, 10], [6, 15]].map(([a, b]) => bola(x + a, y + b, 3.1, cor, T, .7)).join('');
const arco = [[104, 57, 200], [96, 51, 192], [86, 48, 180], [76, 49, 165], [67, 54, 148], [60, 62, 132], [55, 71, 118]];

const flauta = (x, y) => risco(`M121 114L${x} ${y}`, T, 8) + risco(`M121 114L${x} ${y}`, OURO, 5.4) + [.4, .53, .66, .79].map(k => bola(121 + (x - 121) * k, 114 + (y - 114) * k, 1.3, T)).join('');
export const mascara = (x, y, g, triste) => em(x, y, g, .84, cheio('M-20 -26C-10 -33 10 -33 20 -26C24 -8 20 14 0 30C-20 14 -24 -8 -20 -26Z', LUZ, T, 1.6) + risco('M-19 -24C-8 -30 8 -30 19 -24', LATAO, 3) +
  (triste ? cheio('M-15 -8C-12 -14 -7 -15 -4 -10C-7 -6 -12 -5 -15 -8ZM15 -8C12 -14 7 -15 4 -10C7 -6 12 -5 15 -8Z', T) + risco('M-16 -14C-12 -19 -8 -20 -4 -18M16 -14C12 -19 8 -20 4 -18', T, 1.8) + cheio('M-9 15C-7 5 7 5 9 15C4 11 -4 11 -9 15Z', T)
    : cheio('M-15 -9C-12 -15 -6 -15 -4 -9C-8 -12 -12 -12 -15 -9ZM15 -9C12 -15 6 -15 4 -9C8 -12 12 -12 15 -9Z', T) + risco('M-16 -17C-12 -21 -7 -21 -4 -18M16 -17C12 -21 7 -21 4 -18', T, 1.8) + cheio('M-13 4C-7 9 7 9 13 4C11 18 5 22 0 22C-5 22 -11 18 -13 4Z', T)) + risco('M0 -8L-3 1L2 2', LATAO, 1.5));
export const lira = (x, y, g, s) => em(x, y, g, s, risco('M-9 20C-26 8 -22 -14 -13 -28M9 20C26 8 22 -14 13 -28', T, 7.5) + risco('M-9 20C-26 8 -22 -14 -13 -28M9 20C26 8 22 -14 13 -28', OURO, 4.6) + risco('M-19 -22L19 -22', T, 6) + risco('M-19 -22L19 -22', LATAO, 3.6) +
  [-7, -2.3, 2.3, 7].map(a => risco(`M${a} -21L${a * .7} 18`, LUZ, .9)).join('') + cheio('M-14 16C-8 11 8 11 14 16C13 27 7 31 0 31C-7 31 -13 27 -14 16Z', LATAO, T, 1.3));
export const coruja = (x, y, s) => em(x, y, 0, s, cheio('M-14 -14C-15 -22 -11 -25 -9 -22C-4 -25 4 -25 9 -22C11 -25 15 -22 14 -14C18 4 14 22 0 26C-14 22 -18 4 -14 -14Z', '#cbb68a', T, 1.5) + bola(-6, -12, 5.6, LUZ, T, 1.2) + bola(6, -12, 5.6, LUZ, T, 1.2) + bola(-5.5, -12, 2.4, T) + bola(5.5, -12, 2.4, T) + cheio('M-2 -8L2 -8L0 -3Z', LATAO, T, .8) +
  [0, 6, 12].map(k => risco(`M-8 ${k}q4 4 8 0q4 4 8 0`, '#7a6236', 1.2)).join(''));

const cachos = (pontos, cor, luz) => pontos.map(([x, y, r]) => bola(x, y, r, cor, luz, 1)).join('') + pontos.map(([x, y, r]) => risco(`M${x - r * .45} ${y + r * .2}A${r * .5} ${r * .5} 0 1 1 ${x + r * .35} ${y + r * .35}`, luz, 1, .8)).join('');

export const ROSTOS = {
  euterpe: { fundo: '#1c2c50', pele: '#f3dcb8', veste: '#dfc081', dobra: '#8a6a34', cabeca: () => busto({ perfil: 'reto', pele: '#f3dcb8', sombra: '#d3b48a', traco: '#5a3f24', veste: '#dfc081', dobra: '#8a6a34', labio: '' }) +
    cheio('M109 59C106 48 92 40 78 43C62 46 51 60 50 78C43 76 32 80 29 91C26 104 35 114 46 113C52 112 56 109 58 105C62 114 63 124 66 133C71 136 77 134 79 129C76 121 78 113 84 108C82 103 84 96 90 95C92 88 98 82 105 78C110 74 112 66 109 59Z', '#a8793a', T, 1) +
    ['M106 60C94 56 78 60 70 72C64 82 62 94 64 106', 'M108 66C98 64 86 68 79 78C73 87 70 98 71 112', 'M107 73C98 74 90 80 86 88C81 95 79 104 77 116', 'M34 92C38 86 46 86 49 92C52 99 46 106 40 104C36 102 36 97 40 96'].map(d => risco(d, '#5b3c17', 1.4)).join('') +
    arco.map(([x, y, a]) => folha(x, y, a + 38, 15, OURO) + folha(x, y, a - 38, 14, '#c9a45c')).join(''), objeto: () => flauta(172, 146) + flauta(164, 164) },

  polimnia: { fundo: '#35284f', pele: '#dba878', veste: '#cfc7e4', dobra: '#7a6ba4', cabeca: () => busto({ perfil: 'cheio', pele: '#dba878', sombra: '#b98455', traco: '#4a2a17', veste: '#cfc7e4', dobra: '#7a6ba4', labio: BOCA.cheio, batom: '#a9604c', olho: 'fechado', orelha: false }) +
    cheio('M108 58C96 62 84 76 80 94C77 108 78 124 81 138C86 136 88 126 86 114C88 98 96 84 112 74C114 68 112 62 108 58Z', '#3b2418', '#8b6240', .8) + risco('M108 63C96 70 87 84 84 100M110 69C100 76 92 88 88 100', '#a87a52', 1) +
    cheio('M113 60C110 40 90 31 70 36C46 43 36 66 36 94C36 134 30 168 14 214L22 250L66 250C78 214 82 176 80 140C74 118 78 94 92 76C98 68 106 62 113 60Z', '#ece6f7', T, 1.2) +
    ['M104 52C80 46 58 62 54 96C52 136 48 178 34 236', 'M98 60C78 66 66 88 66 116C66 156 62 196 50 244', 'M88 72C76 88 72 108 73 132C74 160 72 190 64 224'].map(d => risco(d, '#9d8fc4', 1.5)).join('') + risco('M113 60C106 62 98 68 92 76C78 94 74 118 80 140C82 176 78 214 66 250', OURO, 2.6),
    objeto: () => ['M136 108C142 104 142 116 136 112', 'M146 100C156 96 156 122 146 116', 'M157 92C172 90 172 128 157 122'].map(d => risco(d.replace(/^M(\d+) (\d+)C.*$/, (_, x, y) => `M${x} ${y}q7 ${(113 - Number(y))} 0 ${2 * (113 - Number(y))}`), OURO, 2.4)).join('') },

  terpsicore: { fundo: '#12494a', pele: '#7d4e31', veste: '#e2735c', dobra: '#8f3a2a', cabeca: () => risco('M62 84C40 90 34 108 14 104M60 90C44 104 36 122 16 126', T, 8) + risco('M62 84C40 90 34 108 14 104M60 90C44 104 36 122 16 126', '#e2735c', 5.4) +
    busto({ perfil: 'cheio', pele: '#7d4e31', sombra: '#5c3620', traco: '#24120a', veste: '#e2735c', dobra: '#8f3a2a', labio: BOCA.cheio, batom: '#9a4f42' }) +
    cheio('M107 59C98 52 84 52 74 60C62 70 58 88 61 106C64 118 66 126 70 131C76 130 78 120 84 109C82 102 84 97 90 95C93 88 100 82 107 78C113 73 112 65 107 59Z', '#23140f', '#8f6a4d', 1) +
    ['M104 63C90 62 76 72 70 90', 'M106 69C94 70 82 80 77 98', 'M106 74C96 78 88 86 84 98'].map(d => risco(d, '#8f6a4d', 1, .8)).join('') +
    cachos([[54, 62, 14], [48, 44, 14], [60, 30, 14], [78, 24, 14], [92, 32, 12], [66, 46, 14], [82, 42, 13], [70, 60, 11]], '#2b1812', '#96704f') + risco('M106 60C92 52 76 58 62 84', T, 7.5) + risco('M106 60C92 52 76 58 62 84', '#e2735c', 5) + risco('M104 58C92 53 78 59 66 78', '#ffc3ae', 1, .8), objeto: () => lira(150, 158, 12, .78) },

  melpomene: { fundo: '#4a1a2c', pele: '#f0d3bd', veste: '#8e2f45', dobra: '#e0a0a8', cabeca: () => cheio('M80 50C56 52 44 74 44 104C44 140 38 176 22 212L34 250L82 250C90 214 84 176 78 146Z', '#1d1216', '#8d5a63', 1) + busto({ perfil: 'forte', pele: '#f0d3bd', sombra: '#cfa38c', traco: '#3c1620', veste: '#8e2f45', dobra: '#e0a0a8', labio: BOCA.forte }) +
    cheio('M110 59C106 47 90 41 76 45C56 52 48 76 49 104C50 140 48 176 38 214C52 220 64 212 70 196C78 172 74 146 76 128C78 118 80 112 85 108C83 102 85 96 91 94C94 87 101 82 107 78C113 73 113 66 110 59Z', '#271820', '#9a6770', 1) +
    ['M106 62C88 58 70 72 65 100C62 134 62 170 52 208', 'M108 69C92 70 78 84 74 108C70 140 70 170 62 200', 'M96 52C72 52 58 74 57 104C57 140 55 172 45 206'].map(d => risco(d, '#9a6770', 1.2, .9)).join('') +
    uvas(50, 74, '#8b5aa8') + [[103, 60, -10, 1], [90, 55, -26, 1.05], [76, 58, -50, 1.05], [64, 68, -74, 1]].map(([x, y, g, s], i) => parra(x, y, g, s, i % 2 ? '#7fa05a' : '#a4bf72')).join(''), objeto: () => mascara(151, 158, 10, true) },

  talia: { fundo: '#2f4420', pele: '#ecbd8f', veste: '#e9b04a', dobra: '#94601a', cabeca: () => busto({ perfil: 'risonho', pele: '#ecbd8f', sombra: '#c78f60', traco: '#54290f', veste: '#e9b04a', dobra: '#94601a', labio: BOCA.risonho, olho: 'alegre' }) + bola(107, 106, 4.5, '#e0805a').replace('/>', ' opacity=".45"/>') +
    cachos([[66, 122, 10], [60, 108, 12], [54, 92, 13], [54, 75, 13], [62, 60, 13], [76, 51, 13], [91, 50, 12], [102, 57, 9], [70, 100, 11], [68, 84, 13], [80, 70, 13], [94, 68, 11], [78, 88, 9], [74, 112, 9]], '#c4622d', '#6d2c0e') + cheio('M83 104C82 98 87 95 90 98C93 102 89 110 86 111C84 110 84 107 83 104Z', '#ecbd8f', '#54290f', 1) + bola(87, 116, 2.6, OURO, '#54290f', .8) +
    [[107, 62, 20], [97, 56, 2], [85, 53, -14], [72, 56, -36], [62, 65, -58], [55, 78, -80]].map(([x, y, g], i) => hera(x, y, g, .86, i % 2 ? '#8fbf5a' : '#5f9a45')).join(''), objeto: () => mascara(151, 158, 10, false) },

  caliope: { fundo: '#1a3d5c', pele: '#9c6540', veste: '#6fb0cf', dobra: '#245a78', cabeca: () => busto({ perfil: 'cheio', pele: '#9c6540', sombra: '#754528', traco: '#2c150a', veste: '#6fb0cf', dobra: '#245a78', labio: BOCA.cheio, batom: '#8a4437' }) +
    [0, 1, 2, 3].map(i => em(74, 52, -26, 1, `<ellipse cx="${-14 + i * 9}" cy="${-4 - Math.sin((i + .5) / 4 * 3.14) * 5}" rx="8" ry="11.500" fill="#2f1b12" stroke="#a17850" stroke-width="1.200" transform="rotate(${-22 + i * 16} ${-14 + i * 9} 0)"/>`)).join('') +
    cheio('M108 59C100 50 86 48 75 54C61 63 56 82 59 102C62 116 65 125 70 131C76 130 78 119 84 109C82 102 84 97 90 95C93 88 100 82 107 78C113 73 112 65 108 59Z', '#2a1810', '#a17850', 1) +
    [0, 1, 2, 3, 4].map(i => risco(`M${106 - i * 3} ${61 + i * 4.500}C${92 - i * 3} ${60 + i * 6} ${78 - i * 2} ${72 + i * 6} ${70 - i} ${88 + i * 7}`, '#a17850', 1.6)).join('') +
    risco('M108 59C95 48 72 52 60 78', T, 6.4) + risco('M108 59C95 48 72 52 60 78', OURO, 4) + [[100, 53], [88, 50.500], [76, 55], [66, 66]].map(([x, y]) => bola(x, y, 2.6, '#6fb0cf', T, .8)).join(''),
    objeto: () => em(149, 160, 9, .84, cheio('M-20 -26L20 -26L20 26L-20 26Z', '#8a5a2e', T, 1.6) + cheio('M-15 -21L15 -21L15 21L-15 21Z', '#f1ddac', T, .8) + [-13, -6, 1, 8].map((y, i) => risco(`M-10 ${y}L${[10, 6, 9, 0][i]} ${y}`, '#7b5a2c', 1.7)).join('')) + em(157, 164, 34, .84, cheio('M-2.500 6L-2.500 -40L2.500 -40L2.500 6L0 14Z', OURO, T, 1.1)) },

  erato: { fundo: '#56264a', pele: '#d29a6c', veste: '#e79bb0', dobra: '#94405c', cabeca: () => cheio('M78 50C54 54 44 78 46 106C48 132 34 146 34 170C34 190 26 200 20 214L60 236C80 200 86 170 78 140Z', '#4a2316', '#c08058', 1) + busto({ perfil: 'reto', pele: '#d29a6c', sombra: '#ab7043', traco: '#451f10', veste: '#e79bb0', dobra: '#94405c', labio: BOCA.reto }) +
    cheio('M109 59C104 46 88 42 74 47C54 56 48 80 52 106C55 126 44 140 46 160C48 176 60 182 60 198C60 210 54 218 50 226C68 226 84 212 84 192C84 172 72 164 73 146C74 130 80 120 85 109C83 102 85 96 91 94C95 87 101 82 107 78C113 73 113 66 109 59Z', '#5b2c1b', '#c98d64', 1) +
    ['M106 63C86 60 68 76 65 102C63 126 56 142 58 158C61 174 72 182 72 200', 'M107 71C92 72 78 88 75 108C71 126 65 140 66 154C68 168 78 178 77 196', 'M92 50C68 54 56 78 58 104'].map(d => risco(d, '#d39a70', 1.3, .9)).join('') +
    [[70, 61, 20], [83, 46, 200], [98, 47, 230], [58, 80, 100]].map(([x, y, g]) => folha(x, y, g, 15, '#7fa86a')).join('') + rosa(103, 57, 7.5, '#e8688a') + rosa(89, 52, 8.5, '#f3a0b4') + rosa(74, 56, 8.5, '#e8688a') + rosa(62, 68, 8, '#f3a0b4') + rosa(55, 82, 6.5, '#e8688a'), objeto: () => lira(151, 158, 12, .78) },

  'atena-ergane': { fundo: '#463613', pele: '#dfb184', veste: '#e4d6ae', dobra: '#8a7a45', cabeca: () => cheio('M70 110C56 130 58 160 44 190C52 204 70 200 78 186C86 168 82 146 80 130Z', '#4b3222', '#b58c5c', 1) + risco('M72 122C64 144 66 166 56 188M78 128C74 148 76 168 68 188', '#b58c5c', 1.1) + busto({ perfil: 'forte', pele: '#dfb184', sombra: '#b98557', traco: '#41260f', veste: '#e4d6ae', dobra: '#8a7a45', labio: BOCA.forte }) +
    cheio('M107 60C98 66 86 84 82 106C80 116 78 124 74 130C68 124 66 112 68 98Z', '#4b3222', '#b58c5c', 1) +
    cheio('M118 44C128 22 104 4 74 8C40 14 22 44 26 82C28 104 22 122 12 136C32 134 46 116 46 92C44 62 56 40 80 36C96 34 108 38 118 44Z', '#a8372e', T, 1.4) + Array.from({ length: 9 }, (_, i) => { const a = -1.15 - i * .27; return risco(`M${(82 + Math.cos(a) * 42).toFixed(1)} ${(76 + Math.sin(a) * 40).toFixed(1)}L${(82 + Math.cos(a) * 60).toFixed(1)} ${(76 + Math.sin(a) * 64).toFixed(1)}`, '#e58a72', 1.4, .8); }).join('') +
    cheio('M126 58C122 40 104 32 84 34C58 38 44 60 47 90C49 108 55 118 64 124C70 116 70 102 76 90C84 76 98 68 112 68C118 68 124 64 126 58Z', '#cda250', T, 1.6) + risco('M121 58C112 48 96 43 82 46C64 51 55 68 58 92', '#fbe6ab', 2.2) + risco('M112 68C98 68 84 76 76 90C70 102 70 116 64 124', '#7c5a1f', 1.8) + cheio('M108 50C100 48 92 50 87 56C94 60 103 58 108 50Z', T), objeto: () => coruja(151, 160, 1.02) },
};

/** O rosto pronto, num quadro de 200 por 200 (a cena vai de y 6 a y 206 do desenho). */
export const rosto = id => { const r = ROSTOS[id]; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 6 200 200"><rect y="6" width="200" height="200" fill="${r.fundo}"/>${bola(108, 100, 74, '#ffffff').replace('/>', ' opacity=".05"/>')}${r.cabeca()}${r.objeto()}</svg>`; };
