 

import * as T from 'three';
/* Bordado desenhado por código: cada traço é um fio grosso com meio alto e pontas finas. A textura guarda onde há fio e a altura dele.
   Canais: R e G = primeira peça (fio, altura); B e A = segunda peça. */

const amostra = (f: any, n: any) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));
/** curva lisa por pontos [x,y] */

export const passa = (L: any, n = 60) => amostra((t: any) => {
  const m = L.length - 1,
    x = t * m,
    i = Math.min(m - 1, Math.floor(x)),
    f = x - i,
    p = (k: any) => L[Math.max(0, Math.min(m, k))],
    a = p(i - 1),
    b = p(i),
    c = p(i + 1),
    d = p(i + 2);
  return [0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f));
}, n);
/** voluta: sai de `a` apontando para `ang` e enrola para o lado `s` */

export const voluta = (a: any, ang: any, r: any, s = 1, voltas = 1.35, n = 70) => {
  const c = [a[0] + Math.cos(ang + s * Math.PI / 2) * r, a[1] + Math.sin(ang + s * Math.PI / 2) * r], t0 = ang - s * Math.PI / 2;
  return amostra((t: any) => {
    const th = t0 + s * t * voltas * Math.PI * 2, q = r * (1 - .80 * Math.pow(t, .82));
    return [c[0] + Math.cos(th) * q, c[1] + Math.sin(th) * q];
  }, n);
};

class Pano {
  [chave: string]: any;
  constructor(L: any, A: any, k: any, x0: any, y1: any) {
    const fazer = () => {
      const c = document.createElement('canvas');
      c.width = L;
      c.height = A;
      const g: any = c.getContext('2d', { willReadFrequently: true });
      g.fillStyle = '#000';
      g.fillRect(0, 0, L, A);
      return g;
    };
    this.fio = fazer();
    this.alt = fazer();
    this.L = L;
    this.A = A;
    this.X = (x: any) => (x - x0) * k;
    this.Y = (y: any) => (y1 - y) * k;
    this.k = k;
  }

  forma(pts: any, larg: any, dobra: any) { // contorno de um traço com largura variável; `dobra` encolhe para dentro

    const n = pts.length, E = [], D = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)],
        b = pts[Math.min(n - 1, i + 1)],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        w = larg(i / (n - 1)) * dobra / 2,
        nx = -(b[1] - a[1]) / l * w,
        ny = (b[0] - a[0]) / l * w;
      E.push([pts[i][0] + nx, pts[i][1] + ny]);
      D.push([pts[i][0] - nx, pts[i][1] - ny]);
    }
    return E.concat(D.reverse());
  }

  pinta(g: any, P: any, cor: any) {
    g.fillStyle = cor;
    g.beginPath();
    P.forEach((p: any, i: any) => i ? g.lineTo(this.X(p[0]), this.Y(p[1])) : g.moveTo(this.X(p[0]), this.Y(p[1])));
    g.closePath();
    g.fill();
  }

  traco(pts: any, larg: any) {
    const f = typeof larg === 'function' ? larg : () => larg;
    this.pinta(this.fio, this.forma(pts, f, 1), '#fff');
    [[1.08, 70], [.86, 120], [.64, 170], [.42, 212], [.20, 250]].forEach(([d, c]) => this.pinta(this.alt, this.forma(pts, f, d), `rgb(${c},${c},${c})`));
  }

  bola(p: any, r: any) {
    const c = (g: any, q: any, v: any) => {
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.beginPath();
      g.arc(this.X(p[0]), this.Y(p[1]), q * this.k, 0, 7);
      g.fill();
    };
    c(this.fio, r, 255);
    [[1.05, 90], [.8, 150], [.55, 205], [.28, 250]].forEach(([d, v]) => c(this.alt, r * d, v));
  }
  /** folha de `a` até `b`, gorda no meio, com nervura */

  folha(a: any, b: any, gorda: any, curva = 0) {
    const nx = -(b[1] - a[1]),
      ny = b[0] - a[0],
      m = [(a[0] + b[0]) / 2 + nx * curva, (a[1] + b[1]) / 2 + ny * curva],
      P = passa([a, m, b], 26);
    this.traco(P, (t: any) => gorda * Math.pow(Math.sin(Math.PI * Math.pow(t, .80)), .85));
    const N = this.forma(P.slice(3, -5), () => gorda * .10, 1);
    this.pinta(this.alt, N, 'rgb(96,96,96)');
  }

}

const junta = (a: any, b: any) => {
  const L = a.L,
    A = a.A,
    d = new Uint8Array(L * A * 4),
    q = [a.fio, a.alt, b?.fio, b?.alt].map(g => g ? g.getImageData(0, 0, L, A).data : null);
  for (let y = 0; y < A; y++) for (let x = 0; x < L; x++) {
    const o = ((A - 1 - y) * L + x) * 4, i = (y * L + x) * 4;
    for (let k = 0; k < 4; k++) d[o + k] = q[k] ? q[k][i] : 0;
  }
  return d;
};

const textura = (d: any, L: any, A: any, repete: any) => {
  const t = new T.DataTexture(d, L, A, T.RGBAFormat, T.UnsignedByteType);
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.wrapS = repete ? T.RepeatWrapping : T.ClampToEdgeWrapping;
  t.needsUpdate = true;
  return t;
};

/** Volutas em chama: a peça 1 é a asa da gola vista de frente; a peça 2, o peito. Medidas em dm, no lado +x. */

export const JANELA_V = { x0: .30, x1: 1.80, y0: -2.60, y1: -1.10 };

export function volutas() {
  const N = 1024, J = JANELA_V, k = N / (J.x1 - J.x0), a = new Pano(N, N, k, J.x0, J.y1), b = new Pano(N, N, k, 0, J.y1 - .55);

  {
    const g = .030,
      st = passa([[.690, -2.035], [.735, -1.905], [.840, -1.800], [.985, -1.765], [1.120, -1.700], [1.260, -1.600], [1.430, -1.570], [1.575, -1.560]], 90);
    a.traco(st, (t: any) => g * (.55 + .75 * Math.sin(Math.PI * Math.pow(t, .8))) * (t > .9 ? 1 - (t - .9) * 6 : 1));

    a.traco(voluta([.745, -1.895], 1.70, .098, -1, 1.30), (t: any) => .026 * (1 - .55 * t));
    a.traco(voluta([1.02, -1.752], -.10, .090, -1, 1.25), (t: any) => .025 * (1 - .55 * t));
    a.traco(voluta([1.135, -1.692], 1.05, .066, 1, 1.25), (t: any) => .022 * (1 - .5 * t));
    a.traco(voluta([1.33, -1.585], -.35, .060, -1, 1.2), (t: any) => .020 * (1 - .5 * t));
    a.traco(voluta([.86, -1.795], 1.15, .060, 1, 1.15), (t: any) => .020 * (1 - .5 * t));

    for (const [p, q, w, c] of ([
      [[.700, -1.995], [.655, -1.900], .030, .18],
      [[.715, -1.960], [.790, -1.990], .028, -.2],
      [[.800, -1.838], [.880, -1.905], .034, -.2],
      [[.915, -1.780], [.905, -1.660], .034, .22],
      [[1.075, -1.725], [1.055, -1.600], .032, .2],
      [[1.20, -1.640], [1.275, -1.745], .034, -.2],
      [[1.245, -1.612], [1.225, -1.505], .030, .2],
      [[1.43, -1.570], [1.52, -1.655], .030, -.2],
      [[1.455, -1.568], [1.545, -1.512], .026, .2],
      [[1.575, -1.560], [1.665, -1.545], .030, 0]
    ] as any)) a.folha(p, q, w, c);

    for (const [x, y, r] of [[.625, -1.845, .010], [.640, -1.705, .012], [.700, -1.625, .009], [.815, -1.640, .010], [.965, -1.590, .010], [1.045, -1.960, .010], [.930, -1.960, .009], [1.155, -1.520, .009], [1.315, -1.800, .010], [1.40, -1.500, .008], [1.60, -1.640, .009]]) a.bola([x, y], r);
  }

  {
    const g = .026,
      st = passa([[.055, -2.53], [.085, -2.40], [.185, -2.30], [.315, -2.235], [.395, -2.150], [.520, -2.105], [.650, -2.150]], 80);
    b.traco(st, (t: any) => g * (.6 + .7 * Math.sin(Math.PI * t)));

    b.traco(passa([[.055, -2.53], [.048, -2.66], [.090, -2.80], [.070, -2.95], [.045, -3.08]], 50), (t: any) => .024 * (1 - .45 * t));
    for (const [y, s] of [[-2.60, 1], [-2.76, 1], [-2.90, 1]]) b.folha([.058, y], [.150, y + .075], .030, -.18 * s);
    b.traco(voluta([.088, -2.79], -.55, .050, 1, 1.2), (t: any) => .018 * (1 - .5 * t));
    b.traco(voluta([.20, -2.292], .35, .070, -1, 1.25), (t: any) => .022 * (1 - .5 * t));
    b.traco(voluta([.335, -2.215], 1.25, .052, 1, 1.2), (t: any) => .020 * (1 - .5 * t));
    b.traco(voluta([.560, -2.108], -.30, .060, -1, 1.25), (t: any) => .020 * (1 - .5 * t));
    b.traco(voluta([.085, -2.41], 1.45, .046, 1, 1.1), (t: any) => .018 * (1 - .5 * t));

    for (const [p, q, w, c] of ([
      [[.130, -2.345], [.225, -2.410], .030, -.2],
      [[.270, -2.255], [.375, -2.325], .032, -.2],
      [[.405, -2.145], [.405, -2.045], .028, .2],
      [[.440, -2.125], [.545, -2.215], .030, -.2],
      [[.650, -2.150], [.745, -2.205], .028, -.1]
    ] as any)) b.folha(p, q, w, c);

    for (const [x, y, r] of [[.265, -2.460, .009], [.330, -2.405, .008], [.460, -2.280, .009], [.62, -2.285, .008], [.70, -2.075, .008]]) b.bola([x, y], r);
  }

  return textura(junta(a, b), N, N, false);
}
/** Ramo que se repete: um passo do desenho (haste em onda, duas folhas e botões), para correr ao longo de uma borda. x de 0 a 1 repete; y de 0 a 1 atravessa. */

export const PASSO = .30, FAIXA = .34;

export function ramo() {
  const N = 512,
    A = 512,
    k = N / PASSO,
    a = new Pano(N, A, k, 0, FAIXA / 2 + (A / k - FAIXA) / 2),
    P = PASSO,
    on = (x: any) => .0075 * Math.sin(x / P * Math.PI * 2);

  a.traco(amostra((t: any) => {
    const x = mixa(-.08, P + .08, t);
    return [x, on(x)];
  }, 90), () => .0125);
  for (const d of [-P, 0, P]) for (const k of [0, 1, 2]) {
    const x = d + k * P / 3;
    for (const l of [1, -1]) {
      const y = on(x + .006 * l);
      a.folha([x + .004, y + l * .007], [x + .078, y + l * .088], .043, -.13 * l);
      a.traco(passa([[x + .050, on(x + .05)], [x + .082, on(x + .06) + l * .034], [x + .088, l * .052]], 16), .0055);
      a.bola([x + .0895, l * .062], .0088);
    }
  }

  return textura(junta(a, null), N, A, true);
}

const mixa = (a: any, b: any, t: any) => a + (b - a) * t;
