/** As medidas do vidro do espelho vivo e a escrita a dedo na névoa. Sem three, para a tela poder usar antes de o 3D chegar. */

/** Em unidades da cena: os raios do oval, o quanto dela cabe no palco e a altura para onde a câmera olha. */
export const VIDRO = { rx: 1.12, ry: 1.38, altura: 4.5, largura: 3.5, meio: .3 } as const;

export interface Dedo { x: number; y: number }

/** Onde o toque cai no vidro, ou nulo se caiu fora dele. `x` e `y` são do canto do palco. */
export function noVidro(x: number, y: number, largura: number, altura: number): Dedo | null {
  const escala = Math.min(altura / VIDRO.altura, largura / VIDRO.largura);
  const ponto = { x: (x - largura / 2) / escala, y: (altura / 2 - y) / escala + VIDRO.meio };
  return Math.hypot(ponto.x / VIDRO.rx, ponto.y / VIDRO.ry) <= 1 ? ponto : null;
}

/** Os algarismos como um dedo os faz: poucos traços, em caixas de 0 a 1 (y para baixo). */
const TRACOS: Readonly<Record<string, readonly (readonly (readonly [number, number])[])[]>> = {
  '0': [[[.52, .04], [.12, .3], [.14, .78], [.5, .97], [.86, .74], [.86, .28], [.5, .04]]], '1': [[[.28, .24], [.56, .04], [.54, .96]]], '2': [[[.16, .26], [.42, .04], [.8, .2], [.72, .5], [.14, .95], [.88, .92]]],
  '3': [[[.18, .12], [.54, .03], [.82, .22], [.46, .46], [.86, .7], [.5, .97], [.14, .84]]], '4': [[[.6, .04], [.12, .64], [.9, .62]], [[.68, .4], [.64, .97]]], '5': [[[.82, .06], [.28, .07], [.22, .44], [.62, .4], [.86, .68], [.54, .96], [.14, .86]]],
  '6': [[[.7, .04], [.24, .4], [.16, .76], [.5, .97], [.84, .74], [.56, .5], [.2, .66]]], '7': [[[.12, .08], [.86, .06], [.42, .97]]], '8': [[[.5, .48], [.18, .24], [.5, .03], [.82, .24], [.5, .48], [.14, .76], [.5, .97], [.86, .76], [.5, .48]]],
  '9': [[[.8, .3], [.46, .5], [.18, .28], [.5, .04], [.82, .28], [.74, .7], [.46, .97]]], '+': [[[.5, .3], [.5, .78]], [[.24, .54], [.76, .54]]],
  // O dia chegou: uma estrela de quatro pontas, de um traço só.
  '*': [[[.5, 0], [.58, .4], [1, .5], [.58, .6], [.5, 1], [.42, .6], [0, .5], [.42, .4], [.5, 0]]],
};

/** Escreve em verde na tela dada, com o traço de um dedo. */
export function escreverNoVidro(tela: HTMLCanvasElement, texto: string) {
  const c = tela.getContext('2d'); if (!c) return;
  const L = tela.width, A = tela.height; c.clearRect(0, 0, L, A); if (!texto) return;
  const sinais = [...texto].filter(sinal => TRACOS[sinal]), alto = A * (sinais.length > 2 ? .25 : .33), largo = alto * .66, passo = largo * 1.24, x0 = L / 2 - (passo * (sinais.length - 1) + largo) / 2, y0 = A * .55;
  c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#0f0'; c.lineWidth = L * .06;
  sinais.forEach((sinal, i) => {
    const reto = sinal === '*' || sinal === '+';
    for (const traco of TRACOS[sinal]) {
      const p = traco.map(([x, y]) => [x0 + i * passo + x * largo, y0 + y * alto + (i % 2 ? 3 : 0)] as const); c.beginPath(); c.moveTo(p[0][0], p[0][1]);
      if (reto || p.length < 4) p.slice(1).forEach(([x, y]) => c.lineTo(x, y));
      else { for (let k = 1; k < p.length - 1; k++) c.quadraticCurveTo(p[k][0], p[k][1], (p[k][0] + p[k + 1][0]) / 2, (p[k][1] + p[k + 1][1]) / 2); c.lineTo(p[p.length - 1][0], p[p.length - 1][1]); }
      c.stroke();
    }
  });
}
