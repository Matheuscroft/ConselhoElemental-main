/* eslint-disable prefer-const, @typescript-eslint/no-unused-vars */

import { Malha } from './materia';
import { mis, liso, prende, un, soma, esc, men, tam, cz, pt, misv, ruido1 } from './base';
import { volutas, ramo, JANELA_V, PASSO } from './bordado';
import { vesteCorpo } from './manto';
import { tinta } from './tinta';
/* Trajes de gala: alfaiataria por curvas. Cada peça é uma folha (grade) apoiada no corpo; toda borda leva galão, que esconde a costura e dá espessura. Tudo é feito no lado +x e espelhado. */

const G = Math.PI / 180;
/** Curva lisa por pontos [t, x, y, z] (tangentes pelo vizinho, passo livre). */

export const linha = (L: any) => {
  const n = L.length,
    m = L.map((a: any, i: any) => {
      const p = L[Math.max(0, i - 1)], q = L[Math.min(n - 1, i + 1)];
      if (i === 0 || i === n - 1) return [1, 2, 3].map(k => (q[k] - p[k]) / (q[0] - p[0]));
      const h0 = a[0] - p[0], h1 = q[0] - a[0];
      return [1, 2, 3].map(k => ((a[k] - p[k]) / h0 * h1 + (q[k] - a[k]) / h1 * h0) / (h0 + h1));
    });
  return (t: any) => {
    let i = 1;
    while (i < n - 1 && t > L[i][0]) i++;
    const a = L[i - 1], b = L[i], h = b[0] - a[0], x = prende((t - a[0]) / h), x2 = x * x, x3 = x2 * x;
    return [1, 2, 3].map((k, j) => (2 * x3 - 3 * x2 + 1) * a[k] + (x3 - 2 * x2 + x) * h * m[i - 1][j] + (-2 * x3 + 3 * x2) * b[k] + (x3 - x2) * h * m[i][j]);
  };
};

const plana = (L: any) => {
  const f = linha(L.map(([t, a, b]: any) => [t, a, b, 0]));
  return (t: any) => {
    const r = f(t);
    return [r[0], r[1]];
  };
};

const esp = (p: any, l: any) => [p[0] * l, p[1], p[2]];
/** Folha de pano: guarda os pontos, alisa e devolve normais. */

class Folha {
  [chave: string]: any;
  constructor(nu: any, nv: any, f: any) {
    this.nu = nu;
    this.nv = nv;
    this.q = [];
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) this.q.push(f(i / (nu - 1), j / (nv - 1), i, j));
  }

  at(i: any, j: any) { return this.q[prende(j, 0, this.nv - 1) * this.nu + prende(i, 0, this.nu - 1)]; }

  alisa(vezes: any, solta = (i: any, j: any) => i > 0 && j > 0 && i < this.nu - 1 && j < this.nv - 1, depois?: any) {
    for (let k = 0; k < vezes; k++) {
      const o = this.q.slice(), a = (i: any, j: any) => o[prende(j, 0, this.nv - 1) * this.nu + prende(i, 0, this.nu - 1)];
      for (let j = 0; j < this.nv; j++) for (let i = 0; i < this.nu; i++) if (solta(i, j)) {
        let p = esc(soma(soma(soma(a(i - 1, j), a(i + 1, j)), a(i, j - 1)), a(i, j + 1)), .25);
        p = misv(a(i, j), p, .7);
        this.q[j * this.nu + i] = depois ? depois(p, i, j) : p;
      }
    }
    return this;
  }

  n(i: any, j: any) {
    const d = cz(men(this.at(i + 1, j), this.at(i - 1, j)), men(this.at(i, j + 1), this.at(i, j - 1))), t = tam(d);
    return t < 1e-9 ? [0, 1, 0] : esc(d, 1 / t);
  }

  malha(M: any, l: any, cor = () => [0, 1, 0, 1]) {
    const { nu, nv } = this;
    return M.grade(nu, nv, (u: any, v: any) => esp(this.at(Math.round(u * (nu - 1)), Math.round(v * (nv - 1))), l), { arco: true, cor: (u: any, v: any) => (cor as any)(u, v, this.at(Math.round(u * (nu - 1)), Math.round(v * (nv - 1)))) });
  }

  coluna(i: any) { return Array.from({ length: this.nv }, (_, j) => this.at(i, j)); }
  fila(j: any) { return Array.from({ length: this.nu }, (_, i) => this.at(i, j)); }
}
/** Raio da pele de verdade em volta do eixo do pescoço, por azimute e altura. */

function mapaPele(cab: any) {
  const A = 180,
    H = 84,
    y0 = -2.65,
    y1 = -1.0,
    m = new Float32Array(A * H),
    I = cab.idx,
    Q = cab.geo.attributes.position.array;
  for (let k = 0; k < I.length; k += 3) {
    const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3;
    if (Math.max(Q[a + 1], Q[b + 1], Q[c + 1]) < y0 || Math.min(Q[a + 1], Q[b + 1], Q[c + 1]) > y1) continue;
    for (let u = 0; u <= 4; u++) for (let v = 0; v <= 4 - u; v++) {
      const w = 4 - u - v,
        x = (Q[a] * u + Q[b] * v + Q[c] * w) / 4,
        y = (Q[a + 1] * u + Q[b + 1] * v + Q[c + 1] * w) / 4,
        z = (Q[a + 2] * u + Q[b + 2] * v + Q[c + 2] * w) / 4 + .78,
        j = Math.floor((y - y0) / (y1 - y0) * H);
      if (j < 0 || j >= H) continue;
      const i = Math.floor(((Math.atan2(x, z) / Math.PI / 2 + 1) % 1) * A) % A, r = Math.hypot(x, z);
      if (r > m[j * A + i]) m[j * A + i] = r;
    }
  }

  for (let q = 0; q < 24; q++) {
    const c = m.slice();
    for (let j = 0; j < H; j++) for (let i = 0; i < A; i++) if (!c[j * A + i]) {
      let s = 0, n = 0;
      for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const J = j + a;
        if (J < 0 || J >= H) continue;
        const w = c[J * A + (i + b + A) % A];
        if (w) {
          s += w;
          n++;
        }
      }
      if (n) m[j * A + i] = s / n;
    }
  }

  {
    const c = m.slice();
    for (let j = 0; j < H; j++) for (let i = 0; i < A; i++) {
      let s = 0, n = 0;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const J = prende(j + a, 0, H - 1);
        s += c[J * A + (i + b + A) % A];
        n++;
      }
      m[j * A + i] = Math.max(s / n, c[j * A + i] * .5 + s / n * .5);
    }
  }

  return (az: any, y: any) => {
    const X = ((az / 360 + 2) % 1) * A - .5 + A,
      Y = prende((y - y0) / (y1 - y0) * H - .5, 0, H - 1.001),
      a = Math.floor(X),
      b = Math.floor(Y),
      fx = X - a,
      fy = Y - b,
      q = (i: any, j: any) => m[j * A + (i % A)];
    return mis(mis(q(a, b), q(a + 1, b), fx), mis(q(a, b + 1), q(a + 1, b + 1), fx), fy);
  };
}
/** Prepara as ferramentas comuns aos dois trajes. */

function oficina(q: any, o: any) {
  const manto = o.manto;
  const { poe, P, ang, cab } = q, pele = mapaPele(cab), azY = (p: any) => Math.atan2(p[0], p[2] + .78) / G;

  const naPele = (p: any, h: any) => {
    const r = Math.hypot(p[0], p[2] + .78), m = pele(azY(p), p[1]) + h;
    return r < m ? [p[0] * m / r, p[1], -.78 + (p[2] + .78) * m / r] : p;
  };

  const B = cab.B,
    acima = (p: any, h: any) => {
      const [az, el, r] = ang(p), m = tam(men(P(az, el, h), B));
      return r < m ? soma(B, men(p, B), m / r) : p;
    };

  const ouro = tinta('metal', o.metal || '#b08a48'), ouroFio = tinta('fio', o.fio || '#c79a4a');
  /** galão ao longo de pontos, com normais dadas */

  const galao = (pts: any, nor: any, larg: any, alt = .016, mat = {}) => {
    const n = pts.length, S = [0], M = new Malha();
    for (let i = 1; i < n; i++) S.push(S[i - 1] + tam(men(pts[i], pts[i - 1])));
    let N = nor;
    for (let k = 0; k < 3; k++) N = N.map((_: any, i: any) => un(soma(soma(N[Math.max(0, i - 1)], N[i]), N[Math.min(n - 1, i + 1)])));
    const lat = pts.map((_: any, i: any) => un(cz(N[i], un(men(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]))))),
      K = [[-1, -.55], [-1, .25], [-.84, .80], [-.44, 1], [0, .90], [.44, 1], [.84, .80], [1, .25], [1, -.55]],
      w = typeof larg === 'function' ? larg : () => larg;

    M.grade(n, 9, (u: any, v: any) => {
      const i = Math.round(u * (n - 1)), k = K[Math.round(v * 8)];
      return soma(soma(pts[i], lat[i], k[0] * w(u) / 2), N[i], k[1] * alt);
    }, { uv: (u, v) => [(K[Math.round(v * 8)][0] + 1) / 2, S[Math.round(u * (n - 1))]] });
    poe(M, { cor: ouro, rug: .50, metal: .70, galao: 1, solto: 1, ...mat });
  };

  const dois = (f: any) => { for (const l of [-1, 1]) f(l); }, vira = (L: any, l: any) => L.map((p: any) => esp(p, l));
  /** corrente fina: elos em pares, por cima do pano ou da pele */

  const corrente = (pts: any, r = .0062, elo = .021) => {
    const S = [0];
    for (let i = 1; i < pts.length; i++) S.push(S[i - 1] + tam(men(pts[i], pts[i - 1])));
    const n = Math.round(S[S.length - 1] / elo * 6), C = [];
    let k = 0;
    for (let i = 0; i <= n; i++) {
      const s = S[S.length - 1] * i / n;
      while (k < S.length - 2 && S[k + 1] < s) k++;
      C.push(misv(pts[k], pts[k + 1], (s - S[k]) / (S[k + 1] - S[k] || 1)));
    }
    const M = new Malha(), f = (i: any) => Math.cos(i * n / 6 * Math.PI);
    M.tubo(C, (t: any) => r * (1 + .34 * f(t)), (t: any) => r * (1 - .34 * f(t)), 7, [0, 1, 0, 1], [0, .2, 1]);
    poe(M, { cor: ouro.clone().multiplyScalar(1.3), rug: .44, metal: .85, solto: 1, piso: .8 });
  };
  /** colar: cai em V na frente e dá a volta no pescoço */

  const colar = (yp: any, alt: any, h: any) => {
    const D = plana([[0, yp, 0], [.16, mis(yp, alt, .42), 0], [.36, mis(yp, alt, .76), 0], [.62, alt, 0], [1, alt + .10, 0]]);
    return Array.from({ length: 141 }, (_, i) => {
      const t = i / 70 - 1, az = t * 128, y = D(Math.abs(t))[0];
      return h([Math.sin(az * G) * .1, y, -.78 + Math.cos(az * G) * .1]);
    });
  };
  /** joia: aro lavrado com contas e pedra polida. forma(a) dá o raio relativo; a=0 é o alto. */

  const joia = (c: any, n: any, R: any, forma: any, { pedra = '#7a2a2a', contas = 18, petalas = 0, corpo = 0 } = {}) => {
    const x = un(cz([0, 1, 0], n)),
      y = cz(n, x),
      em = (k: any, a: any, h: any) => {
        const f = forma(a);
        return soma(soma(soma(c, x, Math.sin(a) * k * f[0]), y, Math.cos(a) * k * f[1]), n, h);
      },
      M = new Malha(),
      J = new Malha();

    const F = [[.55, .20], [.60, .30], [.66, .33], [.72, .28], [.75, .17], [.80, .14], [.90, .17], [.97, .13], [1.02, .02], [.98, -.10]];
    M.grade(Math.max(72, contas * 6), F.length, (u: any, v: any) => {
      const a = u * Math.PI * 2,
        k = F[Math.round(v * (F.length - 1))],
        meio = k[0] > .78 && k[0] < .99 ? 1 : 0,
        conta = contas ? Math.pow(Math.abs(Math.cos(a * contas / 2)), .8) : 1,
        pet = petalas ? 1 + .12 * meio * Math.cos(a * petalas) : 1;
      return em(k[0] * R * pet * (1 + meio * .05 * (conta - .5)), a, (k[1] + meio * .10 * (conta - .4)) * R);
    }, { fecha: true });

    J.grade(48, 10, (u: any, v: any) => {
      const a = u * Math.PI * 2, t = v * Math.PI / 2;
      return em(Math.cos(t) * .585 * R, a, (.13 + Math.sin(t) * .30) * R);
    }, { fecha: true });
    poe(M, { cor: ouro, rug: .32, metal: 1, solto: 1, piso: .6, corpo });
    poe(J, { cor: tinta('pedra', pedra), rug: .08, metal: 0, trama: 4, solto: 1, piso: .6, corpo });
    return em;
  };
  /** ponto sobre a pele ou o pano, visto de frente, na posição (x,y) */

  const sobre = (x: any, y: any, hp: any, hb: any) => {
    let az = 0, r = .5;
    for (let k = 0; k < 8; k++) {
      r = pele(az, y) + hp;
      az = Math.asin(prende(x / r, -1, 1)) / G;
    }
    let p = [x, y, -.78 + r * Math.cos(az * G)];
    if (hb != null) {
      for (let k = 0; k < 4; k++) {
        const a = acima(p, hb);
        p = [x, y, p[2] + Math.max(0, tam(men(a, p)))];
      }
    }
    return p;
  };
  /** elevação em que o corpo passa pela altura y */

  const elDe = (az: any, y: any) => {
    let a = 20, b = 82;
    for (let k = 0; k < 16; k++) {
      const m = (a + b) / 2;
      if (P(az, m, 0)[1] < y) a = m; else b = m;
    }
    return (a + b) / 2;
  };

  return {
    ...q,
    manto,
    corta: manto ? { corpo: 1, corta: (x: any, y: any, z: any) => (y < -2.35 && Math.abs(x) > 2.6 * (z - B[2])) || (manto.modelo === 'gala' ? y < -1.7 && Math.abs(x) > 1.05 : Math.abs(x) > 1.5) } : {},
    pele,
    naPele,
    acima,
    galao,
    dois,
    vira,
    corrente,
    colar,
    elDe,
    joia,
    sobre,
    ouro,
    ouroFio
  };
}
/** Corpo do casaco: da borda até as costas e o braço, com dobras de tensão. `alvo` diz aonde cada fio de pano chega embaixo. */

const FUNDO = -4.6,
  desce = (p: any, t: any, abre: any) => {
    if (t <= 0) return p;
    const k = 1 + (abre < 0 ? abre * liso(0, .22, t) : abre * t);
    return [p[0] * k, mis(p[1], FUNDO, t), -.78 + (p[2] + .78) * k];
  };

const vinco = (D: any, az: any, el: any) => {
  let h = 0;
  for (const [a1, e1, a2, e2, s, A] of D) {
    const c = Math.cos(el * G) * .6 + .4,
      ax = (az - a1) * c,
      ay = el - e1,
      bx = (a2 - a1) * c,
      by = e2 - e1,
      t = prende((ax * bx + ay * by) / (bx * bx + by * by)),
      d = Math.hypot(ax - bx * t, ay - by * t);
    h += A * Math.exp(-d * d / (s * s)) * liso(0, .25, t) * mis(1, .75, t);
  }
  return h;
};

function casaco(W: any, { B, alvo, h = .13, dobras, cor, coluna, peito }: any) {
  const NU = 120, NV = 46;
  const F = new Folha(NU, NV, (u: any, v: any) => {
    const [a0, e0] = B(u),
      [a1, e1] = alvo(u),
      t = v,
      az = mis(a0, a1, t),
      el = mis(e0, e1, Math.pow(t, .92)),
      k = liso(.03, .26, t);
    return W.P(az, el, h + .02 * liso(0, .3, t) + k * (vinco(dobras, az, el) + .006 * ruido1(az / 13 + el * .05, 11) + .004 * ruido1(az / 5 - el * .11, 23)));
  }).alisa(3);

  W.dois((l: any) => {
    const M = new Malha();
    (F as any).malha(M, l, (_u: any, v: any, p: any) => [p[0] / 1.5, 1, peito ? liso(.012, .03, v) * liso(-1.75, -2.0, p[1]) : 0, (p[1] + 3.15) / 1.5]);
    const beira = F.fila(NV - 1);
    if (coluna) for (let j = NV - 2; j >= 0; j--) beira.push(F.at(NU - 1, j));
    const Q = new Folha(beira.length, 12, (_u: any, v: any, i: any) => desce(beira[i], v, .05));
    M.solda = true;
    Q.malha(M, l);
    W.poe(M, W.manto ? { ...cor, oculto: 1 } : { ...cor, ...(peito ? { bordado: 2, desenho: peito, canal: 1, cor2: W.ouroFio } : {}), cobre: 1 });
  });
  return F;
}

/** Vestido de gala: gola ampla com ponta no ombro, decote com galão, volutas em ouro e pingente em gota. */

export function gala(q: any, o: any) {
  const W = oficina(q, o),
    { P, poe, linear, galao, dois, vira, acima, naPele, fora } = W,
    veludo: any = tinta('capa', o.capa || '#431713'),
    arte = volutas();
  // blusa de seda franzida sob o decote

  {
    const D = linha([[0, 43, 0, 0], [10, 45.5, 0, 0], [24, 51, 0, 0], [42, 57.5, 0, 0], [62, 62.5, 0, 0], [100, 66, 0, 0]]),
      EL = (a: any) => D(a)[0],
      NU = 181;
    const F = new Folha(NU, 40, (u: any, v: any) => {
      const az = mis(-98, 98, u),
        e0 = EL(Math.abs(az)),
        el = mis(e0, -12, Math.pow(v, 1.12)),
        fr = Math.pow(.5 + .5 * Math.cos(az * 1.02 + 2.2 * ruido1(az / 9, 5) + v * 3 * ruido1(az / 14, 8)), 1.6);
      return naPele(P(az, el, .022 + .026 * fr * liso(.0, .10, v) * mis(1, .35, liso(.1, .8, v)) + .012 * liso(0, .2, v)), .012);
    });
    F.alisa(1, (i, j) => j > 0 && i > 0 && i < NU - 1 && j < 39);
    const M = new Malha();
    F.malha(M, 1);
    poe(M, { cor: tinta('camisa', o.camisa || '#a8967a'), rug: .62, trama: 2, pelo: .5, cobre: 1, ...W.corta });

    const b = F.fila(0),
      n = b.map((_, i) => {
        const v = un(soma(F.n(i, 1), [0, .25, .1]));
        return pt(v, men(b[i], [0, -2.55, -.78])) < 0 ? esc(v, -1) : v;
      }),
      meio = (NU - 1) / 2;
    for (const [a, z] of [[0, meio], [meio, NU - 1]]) galao(b.slice(a, z + 1), n.slice(a, z + 1), .040, .013);
  }
  // corpo de veludo, fechado no meio

  const B = plana([[0, 180, 57], [.18, 132, 56], [.36, 94, 56], [.50, 68, 52], [.63, 51, 44], [.76, 36, 35], [.88, 19, 24.5], [1, 0, 13.5]]),
    alvo = plana([[0, 180, -14], [.25, 140, -14], [.5, 100, -14], [.75, 58, -14], [1, 0, -14]]);

  const C = casaco(W, {
    B,
    alvo,
    dobras: [[93, 30, 97, -16, 3.6, .075], [99, 28, 105, -16, 3.0, -.030], [84, 26, 76, -16, 3.4, .062], [89, 24, 86, -16, 2.6, -.028], [108, 26, 117, -16, 4.2, .070], [72, 20, 63, -14, 3.4, .040], [77, 20, 69, -14, 2.4, -.022], [122, 28, 136, -12, 5.5, .055], [142, 30, 150, -14, 5, .040], [160, 30, 166, -14, 5, .030]],
    cor: { cor: veludo, rug: .9, trama: 0, pelo: 1, veludo: 1 },
    peito: arte
  });

  if (!W.manto) dois((l: any) => {
    const b = C.fila(0).slice(66), n = b.map((_, i) => esp(C.n(i + 66, 2), l));
    galao(vira(b, l), n, .046, .016); // borda do corpo

    const s = Array.from({ length: 40 }, (_, i) => {
      const t = i / 39;
      return P(mis(50, 33, t), mis(36, -14, t), .158);
    });
    galao(vira(s, l), s.map(p => {
      const a = W.ang(p);
      return esp(fora(a[0], a[1]), l);
    }), .030, .012);
  });

  if (W.manto) vesteCorpo(W, o, W.manto, {
    veludo,
    peito: arte,
    forro: tinta('forro', o.forro || '#6d1f2a'),
    saia: tinta('saia', o.saia || '#3a1a17'),
    tunica: tinta('camisa', o.camisa || '#a8967a').multiplyScalar(.55),
    calca: linear(o.calca || '#2c211c'),
    couro: linear(o.couro || '#33200f'),
    sola: linear('#140e0a')
  }); else {
    const c = Array.from({ length: 30 }, (_, i) => P(0, mis(13.5, -14, i / 29), .158));
    galao(c, c.map((_, i) => fora(0, mis(13.5, -14, i / 29))), .040, .014);
  }
  // gola: sobe junto ao pescoço e abre em asa até a ponta do ombro

  const canto = P(41, 33, .185),
    T = linha([[-.25, -.40, -1.175, -1.23], [0, 0, -1.215, -1.44], [.25, .40, -1.175, -1.23], [.50, .600, -1.190, -.79], [.66, .560, -1.36, -.53], [.82, .575, -1.68, -.32], [1, ...canto]]);

  const PT = o.ponta ?? .20,
    ponta = soma(P(88, 28, PT), [.03, PT * .30, .04]),
    E1 = linha([[-.20, ...P(-146, 24, .21)], [0, ...P(180, 25, .20)], [.20, ...P(146, 24, .21)], [.38, ...P(112, 24, .24)], [.50, ...ponta]]),
    E2 = linha([[.50, ...ponta], [.64, ...P(74, 22.5, .24)], [.80, ...P(58, 24, .20)], [.92, ...P(47, 29.5, .185)], [1, ...canto]]),
    E = (s: any) => s <= .5 ? E1(s) : E2(s);

  const NS = 161,
    NT = 30,
    A = new Folha(NS, NT, (s: any, t: any) => {
      const a = T(s),
        b = E(s),
        k = soma(misv(a, b, mis(.20, .34, liso(.55, .95, s))), [0, -Math.max(.02, Math.abs(a[1] - b[1]) * .42 + .05 * liso(1, .7, s)), 0]),
        p = soma(soma(esc(a, (1 - t) * (1 - t)), k, 2 * t * (1 - t)), b, t * t);
      const h = mis(.150, .175, liso(0, .4, t));
      return t < .02 ? p : acima(p, h);
    });
  A.alisa(5, (i, j) => j > 0 && j < NT - 1 && i < NS - 1, (p: any, i: any, _j: any) => i === 0 ? [0, p[1], p[2]] : p);

  for (let j = 1; j < NT - 1; j++) for (let i = 1; i < NS - 1; i++) {
    const s = i / (NS - 1),
      t = j / (NT - 1),
      on = .012 * Math.sin(s * 31 + 1.2 * Math.sin(s * 9)) * liso(.15, .6, t) * liso(1, .86, s) * liso(0, .08, s);
    A.q[j * NS + i] = soma(A.at(i, j), A.n(i, j), on);
  }

  dois((l: any) => {
    const M = new Malha(), J: any = JANELA_V;
    (A as any).malha(M, l, (u: any, v: any, p: any) => [(Math.abs(p[0]) - J.x0) / (J.x1 - J.x0), 1, liso(.05, .09, v) * liso(.97, .93, v) * liso(.30, .42, u), (p[1] - J.y0) / (J.y1 - J.y0)]);
    poe(M, { cor: veludo, rug: .9, trama: 0, pelo: 1, veludo: 1, bordado: 2, desenho: arte, cor2: W.ouroFio, cobre: 1 });

    const Fd = new Folha(NS, 8, (s: any, t: any, i: any) => {
      const a = A.at(i, 0),
        h = mis(.36, .004, liso(.50, .86, s)),
        d = soma(a, [-a[0] * .03 * t, -h * t, (-.78 - a[2]) * .03 * t - .02 * liso(.7, .9, s)]);
      return naPele(d, .035);
    });
    const V = new Malha();
    Fd.malha(V, l);
    poe(V, { cor: tinta('forro', o.forro || '#6d1f2a'), rug: .42, trama: 0, pelo: .4, dentro: 1 }); // avesso

    const cima = A.fila(0), nc = cima.map((_, i) => esp(un(soma(A.n(i, 2), [0, .55, 0])), l));
    galao(vira(cima, l), nc, .050, .018);

    const bx = A.fila(NT - 1), nb = bx.map((_, i) => esp(A.n(i, NT - 3), l)), m = (NS - 1) / 2;
    galao(vira(bx.slice(0, m + 1), l), nb.slice(0, m + 1), .050, .018);
    galao(vira(bx.slice(m), l), nb.slice(m), .050, .018);
  });

  dois((l: any) => {
    const n = esp(un(soma(fora(41, 33), [-.1, .1, .35])), l);
    W.joia(soma(esp(canto, l), n, .004), n, .050, () => [1, 1], { pedra: o.pedra || '#8c1420', contas: 14 });
  });
  // colar e gota

  if (o.joia !== 0) {
    const yp = o.joiaY ?? -1.915;
    W.corrente(W.colar(yp, -1.47, (p: any) => naPele(p, .009)));
    const n = un(soma(fora(0, 45), [0, -.05, .3])), p = soma(W.sobre(0, yp - .128, .012, .030), n, .012);
    const em = W.joia(p, n, .078, (a: any) => [.80, 1 + .42 * Math.pow(Math.max(0, Math.cos(a)), 5)], { pedra: o.pedra || '#8c1420', contas: 22 });
    const g = new Malha();
    g.tubo(Array.from({ length: 24 }, (_, i) => {
      const a = i / 24 * Math.PI * 2;
      return soma(em(.078 * 1.06, 0, .012), [Math.sin(a) * .016, .016 + Math.cos(a) * .018, 0]);
    }), .0055, .0055, 8, [0, 1, 0, 1], [0, 0, 1], true);
    poe(g, { cor: W.ouro, rug: .35, metal: 1, solto: 1 });
  }

}
/** Casaca de gola alta: cálice que abre para os lados, vista bordada, colete com botões e medalhão. */

export function calice(q: any, o: any) {
  const W = oficina(q, o),
    { P, poe, linear, galao, dois, vira, acima, naPele, fora } = W,
    veludo: any = tinta('capa', o.capa || '#163d46'),
    ramos = ramo(),
    arte = volutas();

  let emenda = null; // colete

  {
    const F = new Folha(141, 44, (u: any, v: any) => {
      const az = mis(-98, 98, u),
        el = mis(W.elDe(az, mis(-1.715, -1.46, liso(4, 80, Math.abs(az)))), -14, Math.pow(v, 1.05));
      return naPele(P(az, el, .045 + .010 * ruido1(az / 11, 3) * liso(.1, .5, v) + .012 * liso(-1.6, -.4, az) * liso(6, .5, az)), .022 + .030 * liso(46, 24, Math.abs(az)) * liso(.16, .0, v));
    }).alisa(2);
    emenda = (az: any) => {
      const x = (az + 98) / 196 * 140, i = Math.floor(x);
      return misv(F.at(i, 43), F.at(i + 1, 43), x - i);
    };
    const M = new Malha();
    M.solda = true;
    if (!W.manto) new Folha(141, 10, (_u: any, v: any, i: any) => desce(F.at(i, 43), v, -.05)).malha(M, 1, () => [0, 1, 0, 0]);
    (F as any).malha(M, 1, (_u: any, _v: any, p: any) => [Math.abs(p[0]) / 1.5, 1, (o.colete0 ? 0 : 1) * liso(.03, .09, Math.abs(p[0])) * liso(-1.9, -2.02, p[1]), (p[1] + 3.15) / 1.5]);
    poe(M, { cor: tinta('camisa', o.camisa || '#33281d'), rug: .85, trama: 5, pelo: .45, bordado: 2, desenho: arte, canal: 1, cor2: W.ouroFio, cobre: 1, ...W.corta });

    {
      let b = F.fila(0).slice(59, 82);
      for (let k = 0; k < 10; k++) b = b.map((p, i) => i && i < b.length - 1 ? [0, 1, 2].map(j => (b[i - 1][j] + 2 * p[j] + b[i + 1][j]) / 4) : p);
      b = b.map(p => naPele(p, .050));
      const n = b.map(p => un([p[0], .10, p[2] + .78]));
      galao(b.map((p, i) => soma(p, n[i], .004)), n, .036, .014);
    }

    const Bt = new Malha();
    for (const el of [37, 27, 17, 7, -3]) {
      const n = fora(0, el), c = soma(naPele(P(0, el, .062), .034), n, .004), x = un(cz([0, 1, 0], n)), y = cz(n, x);
      Bt.grade(24, 8, (u: any, v: any) => {
        const k = [[0, .016], [.012, .0155], [.021, .012], [.024, .016], [.030, .017], [.034, .012], [.035, .004], [.033, -.006]][Math.round(v * 7)],
          a = u * Math.PI * 2;
        return soma(soma(soma(c, x, Math.cos(a) * k[0]), y, Math.sin(a) * k[0]), n, k[1]);
      }, { fecha: true });
    }
    poe(Bt, { cor: W.ouro, rug: .40, metal: .9, solto: 1 });
  }
  // gola de padre, aberta na frente

  {
    const ab = o.abre ?? 15,
      NU: any = 161,
      yb = (a: any) => mis(-1.52, -1.70, Math.pow(.5 + .5 * Math.cos(a * G), 1.3)),
      al = (a: any) => mis(.27, .31, .5 - .5 * Math.cos(a * G));
    const F = new Folha(NU, 16, (u: any, v: any) => {
      const a = mis(ab, 360 - ab, u),
        be = Math.min(u, 1 - u) * (360 - 2 * ab),
        canto = .060 * Math.pow(1 - prende(be / 9), 2) * v,
        y = yb(a) + al(a) * v - canto,
        r = W.pele(a, y) + mis(.055, .040, v) + .012 * Math.sin(v * Math.PI);
      return [Math.sin(a * G) * r, y, -.78 + Math.cos(a * G) * r];
    }).alisa(10, (i, _j) => i > 0 && i < NU - 1, (p: any) => naPele(p, .030)).alisa(3);

    const M = new Malha();
    let S: any = [0];
    const f0 = F.fila(8);
    for (let i = 1; i < NU; i++) S.push(S[i - 1] + tam(men(f0[i], f0[i - 1])));
    const tot: any = S[NU - 1];
    (F as any).malha(M, 1, (u: any, v: any) => {
      const s: any = S[Math.round(u * (NU - 1))];
      return [(s - tot / 2) / (PASSO * .80), 1, liso(.14, .20, v) * liso(.86, .80, v), mis(-.06, 1.06, v)];
    });
    poe(M, { cor: veludo, rug: .9, trama: 0, pelo: 1, veludo: 1, bordado: 2, desenho: ramos, cor2: W.ouroFio, cobre: 1 });

    const Fd = new Folha(NU, 5, (_u: any, v: any, i: any) => {
      const p = F.at(i, 15 - v * 8), r = Math.hypot(p[0], p[2] + .78), k = (r - .014 - .006 * v) / r;
      return [p[0] * k, p[1], -.78 + (p[2] + .78) * k];
    }),
      V = new Malha();
    Fd.malha(V, 1);
    poe(V, { cor: tinta('forro', o.forro || '#0d2c33'), rug: .5, trama: 0, pelo: .3, dentro: 1 });

    const no = (i: any, j: any) => {
      const p = F.at(i, j);
      return un([p[0], 0, p[2] + .78]);
    };
    const topo = F.fila(15);
    galao(topo, topo.map((_, i) => un(soma(no(i, 15), [0, .75, 0]))), .034, .012);
    for (const i of [0, NU - 1]) {
      const c = F.coluna(i);
      galao(c, c.map((_, j) => no(i, j)), .034, .012);
    }
  }
  // casaco aberto, com a borda da frente a prumo

  const B = plana([[0, 180, 60], [.18, 134, 59], [.34, 98, 57], [.46, 74, 52], [.56, 61, 43], [.70, 49, 27], [.85, 41.5, 7], [1, 39, -14]]),
    alvo = plana([[0, 180, -14], [.25, 146, -14], [.5, 112, -14], [.75, 84, -14], [1, 66, -14]]);

  const C = casaco(W, {
    B,
    alvo,
    coluna: 1,
    dobras: [[94, 30, 98, -16, 3.6, .080], [100, 28, 107, -16, 3.0, -.032], [85, 26, 78, -16, 3.4, .066], [90, 24, 88, -16, 2.6, -.030], [110, 26, 119, -16, 4.2, .074], [75, 20, 68, -14, 3.4, .040], [80, 20, 73, -14, 2.4, -.024], [124, 28, 138, -12, 5.5, .058], [144, 30, 152, -14, 5, .042], [162, 30, 168, -14, 5, .032]],
    cor: { cor: veludo, rug: .9, trama: 0, pelo: 1, veludo: 1 }
  });
  // vista bordada: faixa larga ao longo da borda, da gola até embaixo

  {
    const i0 = 62,
      n: any = 120 - i0,
      lg = .36,
      F = new Folha(n, 9, (u: any, v: any, i: any) => {
        const p = C.at(i + i0, 0),
          a = W.ang(p),
          el = a[1],
          r = a[2] * Math.cos(el * G),
          az = a[0] + lg * v / r / G * mis(.9, 1, liso(0, .3, u));
        return P(az, el + lg * v * 20 * (1 - u) * .6, .158 + .010 * Math.sin(v * Math.PI));
      }),
      S: any = [0],
      m = F.fila(4);
    for (let i = 1; i < n; i++) S.push(S[i - 1] + tam(men(m[i], m[i - 1])));
    dois((l: any) => {
      const M = new Malha();
      (F as any).malha(M, l, (u: any, v: any) => [S[Math.round(u * (n - 1))] / PASSO, 1, liso(.08, .12, v) * liso(.92, .88, v), mis(-.10, 1.10, v)]);
      poe(M, W.manto ? { cor: veludo, oculto: 1 } : { cor: veludo, rug: .9, trama: 0, pelo: 1, veludo: 1, bordado: 2, desenho: ramos, cor2: W.ouroFio, cobre: 1 });
      if (!W.manto) for (const [j, g] of [[0, .046], [8, .034]]) {
        const b = F.fila(j);
        galao(vira(b, l), b.map((_, i) => esp(F.n(i, j || 1), l)).map(v => pt(v, [0, 0, 1]) < 0 && v[2] < -.2 ? esc(v, -1) : v), g, .016);
      }
    });
  }

  if (W.manto) vesteCorpo(W, o, W.manto, {
    veludo,
    ramos,
    emenda,
    forro: tinta('forro', o.forro || '#1a505b'),
    tunica: tinta('camisa', o.camisa || '#33281d'),
    calca: linear(o.calca || '#34363f'),
    couro: linear(o.couro || '#3a2614'),
    sola: linear('#140e0a')
  });
  // gola em cálice

  const raiz = (s: any) => {
    const [a, e] = B(mis(0, .575, s));
    return P(a, e, .14);
  },
    T = linha([[-.28, -.60, -1.13, -1.50], [0, 0, -1.18, -1.74], [.28, .60, -1.13, -1.50], [.58, 1.00, -1.05, -1.02], [.80, 1.17, -1.04, -.62], [1, 1.16, -1.10, -.30]]),
    NS = 121,
    NT = 24;

  const face = (_d?: any) => new Folha(NS, NT, (s: any, t: any) => {
    const a = raiz(s),
      b = T(s),
      al = b[1] - a[1],
      k = soma(misv(a, b, .18), [0, al * .40, 0]),
      p = soma(soma(esc(a, (1 - t) * (1 - t)), k, 2 * t * (1 - t)), b, t * t);
    return p;
  }).alisa(2, (i, j) => j > 0 && j < NT - 1 && i < NS - 1, (p: any, i: any) => i === 0 ? [0, p[1], p[2]] : p);
  const F0 = face();
  const desl = (k: any) => new Folha(NS, NT, (_s: any, _t: any, i: any, j: any) => {
    const n = F0.n(i, j);
    return i === 0 ? [0, ...soma(F0.at(i, j), n, k).slice(1)] : soma(F0.at(i, j), n, k);
  }),
    Fo = desl(-.016),
    De = desl(.016);

  dois((l: any) => {
    const M = new Malha();
    Fo.malha(M, l);
    poe(M, { cor: veludo, rug: .9, trama: 0, pelo: 1, veludo: 1 });
    const V = new Malha();
    De.malha(V, l);
    poe(V, { cor: tinta('forro', o.forro || '#0f3a44'), rug: .40, trama: 0, pelo: .5, dentro: 1, veludo: o.forroVeludo ? 1 : 0 });
    const nn = (i: any, j: any) => {
      const v = F0.n(i, j);
      return v;
    };

    const topo = F0.fila(NT - 1);
    galao(vira(topo, l), topo.map((_, i) => esp(un(soma(nn(i, NT - 2), [0, .35, 0])), l)), .050, .022);
    const fr = F0.coluna(NS - 1);
    galao(vira(fr, l), fr.map((_, j) => esp(un(soma(nn(NS - 2, j), [-.2, .1, .5])), l)), .050, .022);
  });
  // corrente e medalhão

  if (o.joia !== 0) {
    const yp = o.joiaY ?? -1.99;
    W.corrente(W.colar(yp, -1.58, (p: any) => {
      for (let k = 0; k < 3; k++) p = acima(naPele(p, .050), .066);
      return p;
    }), .0068, .024);
    const n = un(soma(fora(0, 36), [0, .02, .2])), p = soma(W.sobre(0, yp - .150, .050, .066), n, .014);
    const em = W.joia(p, n, .112, (_a: any) => [.86, 1], { pedra: o.pedra || '#1f8f86', contas: 20, petalas: 0 });
    const g = new Malha();
    g.tubo(Array.from({ length: 24 }, (_, i) => {
      const a = i / 24 * Math.PI * 2;
      return soma(em(.112 * 1.04, 0, .016), [Math.sin(a) * .020, .018 + Math.cos(a) * .022, 0]);
    }), .0065, .0065, 8, [0, 1, 0, 1], [0, 0, 1], true);
    poe(g, { cor: W.ouro, rug: .35, metal: 1, solto: 1 });
  }

}
