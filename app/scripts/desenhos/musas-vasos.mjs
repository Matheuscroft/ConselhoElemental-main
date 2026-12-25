/**
 * As oito musas de corpo inteiro, como figuras de vaso grego: uma pose por arte. A cabeça é a mesma do camafeu
 * (musas-rostos.mjs), então pele, penteado e coroa combinam sempre. Quadro de 200 por 250.
 */
import { LATAO, LUZ, OURO, ROSTOS, T, bola, cheio, coruja, em, folha, lira, mascara, risco, rosa } from './musas-rostos.mjs';

/** Onde o cabelo comprido termina, para o busto do camafeu não aparecer por cima da veste. */
const COMPRIDOS = { polimnia: 'L78 178L78 240L-20 240', melpomene: 'L72 178L70 196L58 210L38 216L-20 216', erato: 'L78 178L78 250L-20 250', 'atena-ergane': 'L78 178L78 150L-20 150' };
/** A cabeça do camafeu em escala, com a base do pescoço em (x, y). */
const cabeca = (id, x, y, g = 0) => `<clipPath id="pescoco-${id}"><path d="M-20 -10L170 -10L170 150L104 150L100 178${COMPRIDOS[id] ?? 'L78 178L-20 178'}Z"/></clipPath><g transform="translate(${x} ${y}) rotate(${g}) scale(.3) translate(-82 -172)"><g clip-path="url(#pescoco-${id})">${ROSTOS[id].cabeca()}</g></g>`;
const membro = (d, pele, l = 7) => risco(d, T, l + 2.4) + risco(d, pele, l);
const pe = (x, y, pele) => cheio(`M${x} ${y - 6}C${x + 4} ${y - 5} ${x + 14} ${y - 4} ${x + 16} ${y}L${x - 3} ${y}Z`, pele, T, 1) + risco(`M${x - 3} ${y + .5}L${x + 17} ${y + .5}`, LATAO, 2);
const dobras = (linhas, cor) => linhas.map(d => risco(d, cor, 1.3)).join('');
const cinto = (d, cor = OURO) => risco(d, T, 4.6) + risco(d, cor, 2.6);
const EM_PE = 'M78 90C71 97 68 108 68 119C67 134 65 142 61 156C55 176 52 194 50 209C74 213 100 213 122 209C121 188 117 166 111 146C108 134 110 124 110 114C110 102 106 94 100 89C93 93 85 93 78 90Z';
const DOBRAS_EM_PE = ['M76 126C76 154 66 184 62 209', 'M85 127C86 156 80 186 77 211', 'M94 127C97 156 96 186 94 211', 'M102 125C108 152 110 182 109 210'];
const CINTO_EM_PE = 'M68 120C80 126 98 126 110 121';

const POSES = {
  euterpe: (p, v, d) => cheio('M74 94C62 106 54 132 38 152C34 164 34 178 38 188C50 180 60 160 68 146Z', '#a8793a', T) + risco('M66 112C58 134 48 152 42 176', '#5b3c17', 1.2) + pe(66, 215, p) + pe(100, 215, p) + cheio(EM_PE, v, T) + dobras(DOBRAS_EM_PE, d) + cinto(CINTO_EM_PE) +
    membro('M82 96C92 112 108 112 126 90', p) + cabeca('euterpe', 90, 88) + [[158, 88], [152, 102]].map(([x, y]) => risco(`M103 70L${x} ${y}`, T, 5) + risco(`M103 70L${x} ${y}`, OURO, 3)).join('') + membro('M98 96C108 108 120 104 134 85', p) + bola(126, 89, 4.2, p, T) + bola(135, 84, 4.2, p, T),

  polimnia: (p, v, d) => pe(68, 215, p) + pe(100, 215, p) + cheio(EM_PE, v, T) + dobras(DOBRAS_EM_PE, d) + membro('M100 97C112 104 128 98 146 82', p) + bola(148, 80, 4.4, p, T) + cabeca('polimnia', 90, 88, -8) +
    cheio('M70 86C54 104 44 146 38 196C52 204 66 204 76 200C76 184 90 166 112 158C116 148 114 138 108 130C96 134 86 126 84 112C80 104 76 94 70 86Z', '#ece6f7', T) + dobras(['M66 104C56 134 50 168 48 198', 'M72 120C68 144 62 172 60 202', 'M84 134C80 154 74 172 72 188', 'M108 136C96 146 84 156 78 172'], '#9d8fc4') +
    membro('M78 100C82 116 92 118 102 108', p) + bola(103, 106, 4.4, p, T) + ['M120 62q5 7 1 14', 'M130 54q9 12 2 24', 'M141 46q13 16 3 32'].map(x => risco(x, OURO, 2.2)).join(''),

  terpsicore: (p, v, d) => risco('M60 62C34 58 26 90 44 104C58 116 40 138 22 128', T, 6.4) + risco('M60 62C34 58 26 90 44 104C58 116 40 138 22 128', '#ffc3ae', 4) + membro('M78 178C70 192 54 200 38 192', p) + membro('M96 184C98 196 98 204 97 211', p) + pe(96, 215, p) + cheio('M40 194C32 194 26 188 24 182L31 180C34 186 38 188 43 189Z', p, T, 1) +
    membro('M82 95C72 88 64 78 60 62', p) + bola(60, 60, 4.4, p, T) + cheio('M78 90C72 98 72 110 75 121C64 142 40 158 20 164C28 180 44 178 54 186C66 182 76 194 90 190C104 196 114 186 126 188C134 180 146 182 152 170C132 162 116 142 108 121C111 108 107 96 100 89C93 93 85 93 78 90Z', v, T) +
    dobras(['M78 126C68 148 50 164 34 172', 'M84 128C80 152 70 172 62 183', 'M92 128C94 154 92 174 90 189', 'M99 127C108 150 118 170 124 187', 'M105 124C116 146 130 162 144 172'], d) + cinto('M75 121C86 127 98 127 108 122') + cabeca('terpsicore', 90, 88, 6) + lira(146, 88, 16, .82) + membro('M99 96C112 106 124 106 134 100', p) + bola(136, 99, 4.4, p, T),

  melpomene: (p, v, d) => pe(68, 215, p) + pe(102, 215, p) + cheio('M76 90C60 104 48 150 34 210C46 216 60 214 68 210C74 176 82 140 84 112Z', '#5d1a2d', T) + dobras(['M70 108C60 142 52 180 46 210', 'M78 112C70 146 62 182 58 211'], '#a85065') + cheio(EM_PE, v, T) + dobras(DOBRAS_EM_PE, d) + cinto(CINTO_EM_PE) +
    membro('M80 97C70 112 72 128 84 136', p) + bola(86, 137, 4.4, p, T) + cabeca('melpomene', 90, 88, 3) + membro('M99 96C110 112 124 114 136 106', p) + mascara(148, 98, 8, true) + bola(137, 107, 4.4, p, T),

  talia: (p, v, d) => risco('M140 214L140 66C140 50 160 48 160 62C160 70 152 72 149 67', T, 6.4) + risco('M140 214L140 66C140 50 160 48 160 62C160 70 152 72 149 67', '#a9743a', 4) + membro('M80 162C78 180 70 194 58 204', p) + membro('M98 162C106 178 112 192 114 208', p) + cheio('M50 198C54 192 62 190 68 194L60 210C54 212 46 210 42 206Z', '#8a4d22', T, 1) + cheio('M107 192L119 189L120 206C126 208 132 210 133 215L108 215Z', '#8a4d22', T, 1) +
    cheio('M78 90C71 98 69 108 70 120C68 136 62 154 56 168C64 174 70 168 78 173C86 178 92 170 100 174C108 177 114 169 122 168C118 152 112 136 109 120C111 108 107 96 100 89C93 93 85 93 78 90Z', v, T) + dobras(['M77 126C76 144 70 160 67 170', 'M86 127C87 146 86 162 84 174', 'M95 127C99 146 102 162 104 174', 'M103 124C108 142 112 156 115 169'], d) + cinto('M70 120C82 126 98 126 109 121', '#8fbf5a') +
    membro('M99 97C112 110 126 108 139 100', p) + bola(140, 100, 4.6, p, T) + cabeca('talia', 90, 88, -5) + membro('M81 97C66 104 54 96 46 82', p) + mascara(42, 66, -14, false) + bola(46, 86, 4.4, p, T),

  caliope: (p, v, d) => risco('M52 82C46 104 52 130 60 152M58 154C56 176 48 196 38 212M112 156C116 176 122 192 130 200', T, 7) + risco('M52 82C46 104 52 130 60 152M58 154C56 176 48 196 38 212M106 156C108 176 104 196 96 212', T, 7) + risco('M52 82C46 104 52 130 60 152M58 154C56 176 48 196 38 212M106 156C108 176 104 196 96 212', '#a9743a', 4.4) + risco('M52 154L116 154', T, 8) + risco('M52 154L116 154', '#a9743a', 5.4) + risco('M46 82L60 82', T, 6.500) + risco('M46 82L60 82', '#a9743a', 4) +
    pe(120, 215, p) + pe(132, 215, p) + cheio('M78 90C70 100 67 116 66 132C64 144 66 152 76 153L110 154C114 174 112 194 108 210C122 213 138 213 150 209C150 186 148 160 140 144C132 135 118 136 107 131C110 118 108 100 100 89C93 93 85 93 78 90Z', v, T) + dobras(['M72 140C92 146 116 142 134 150', 'M78 150C96 150 112 148 122 156C128 172 126 194 122 211', 'M134 150C140 168 140 192 137 211'], d) + cinto('M67 126C80 132 96 134 107 130') +
    cabeca('caliope', 90, 88, 10) + em(130, 122, -24, 1, cheio('M-18 -13L18 -13L18 13L-18 13Z', '#8a5a2e', T, 1.4) + cheio('M-14 -9.500L14 -9.500L14 9.500L-14 9.500Z', '#f1ddac', T, .7) + [-5, 0, 5].map((y, i) => risco(`M-10 ${y}L${[9, 6, 1][i]} ${y}`, '#7b5a2c', 1.3)).join('')) + membro('M82 98C84 120 100 134 118 131', p) + bola(120, 130, 4.2, p, T) + membro('M99 96C112 104 124 104 134 104', p) + risco('M142 92L132 119', T, 4) + risco('M142 92L132 119', OURO, 2.2) + bola(137, 104, 4.2, p, T),

  erato: (p, v, d) => pe(66, 215, p) + pe(100, 215, p) + cheio(EM_PE, v, T) + dobras(DOBRAS_EM_PE, d) + cinto(CINTO_EM_PE, '#e8688a') + cabeca('erato', 90, 88, 5) + membro('M82 98C88 118 104 124 122 120', p) + lira(136, 98, 8, 1.05) + membro('M100 96C110 104 120 102 131 94', p) + bola(133, 93, 4.4, p, T) + bola(123, 119, 4.4, p, T) +
    [[150, 140, 20], [160, 160, 70], [146, 176, 130], [164, 190, 40], [152, 206, 10], [36, 200, 160], [44, 184, 80]].map(([x, y, g], i) => folha(x, y, g, 9, i % 2 ? '#f3a0b4' : '#e8688a')).join('') + rosa(30, 211, 6, '#e8688a') + rosa(162, 212, 6, '#f3a0b4'),

  'atena-ergane': (p, v, d) => pe(68, 215, p) + pe(100, 215, p) + cheio(EM_PE, v, T) + dobras(DOBRAS_EM_PE, d) + cheio('M76 91C70 100 69 108 70 116C82 122 98 122 110 116C110 104 106 94 100 89C93 93 85 93 76 91Z', '#cda250', T) + [0, 1, 2, 3, 4].map(i => risco(`M${74 + i * 8} 108q4 6 8 0`, '#7c5a1f', 1.2)).join('') + cinto(CINTO_EM_PE, '#a8372e') + cabeca('atena-ergane', 90, 88, 0) +
    risco('M146 128L142 44', T, 5.4) + risco('M146 128L142 44', '#a9743a', 3.2) + cheio('M142 40C152 46 156 62 150 76C146 82 138 82 134 76C130 62 134 46 142 40Z', '#f4ecd8', T) + ['M136 56C142 60 148 58 152 54', 'M134 66C141 70 148 68 153 64', 'M137 75C142 78 147 76 150 73'].map(x => risco(x, '#b9a77c', 1.3)).join('') + membro('M99 97C112 114 130 114 144 104', p) + bola(145, 103, 4.4, p, T) +
    risco('M136 76C126 92 124 108 124 134L124 178', '#f4ecd8', 1.5) + membro('M81 98C84 124 104 136 122 132', p) + bola(123, 131, 4.2, p, T) + cheio('M124 172C131 180 131 188 124 198C117 188 117 180 124 172Z', '#f4ecd8', T) + risco('M124 196L124 206M118 199L130 199', T, 4.400) + risco('M124 196L124 206M118 199L130 199', '#a9743a', 2.4) + coruja(160, 194, .82),
};

const grega = y => risco(Array.from({ length: 12 }, (_, i) => `M${21.5 + i * 13.5} ${y + 8}v-7h9v5h-5v-2.4`).join(''), LATAO, 1.4);
/** A musa inteira, na sua moldura. As cores da veste vêm do camafeu. */
export const vaso = id => { const { fundo, pele, veste, dobra } = ROSTOS[id];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 250"><rect x="5" y="5" width="190" height="240" rx="3" fill="${fundo}" stroke="${LATAO}" stroke-width="2.4"/><ellipse cx="96" cy="130" rx="74" ry="92" fill="${LUZ}" opacity=".06"/>${grega(12)}${grega(230)}<path d="M16 222H184" stroke="${LATAO}" stroke-width="1.6"/><g transform="translate(2 6)">${POSES[id](pele, veste, dobra)}</g></svg>`; };
