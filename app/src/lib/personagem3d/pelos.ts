/* eslint-disable @typescript-eslint/no-unused-vars */

import { mis, liso, prende, un, soma, raso, rampa, cz, misv, ruido1 } from './base';
import { Fios } from './fios';
/* Sobrancelha e barba: uma função diz a densidade em cada ponto da pele; ela pinta a base macia e também sorteia os fios. */

export const SOBRANCELHAS = {
  /* fina na ponta, macia no começo, arco baixo: a da maga aprovada */

  natural: {
    p: [[.110, .118], [.175, .135], [.25, .153], [.33, .167], [.40, .166], [.465, .147], [.525, .113]],
    w: [.023, .031, .033, .031, .026, .018, .009],
    n: 3400,
    l: .046,
    fio: .00066,
    base: .90,
    cob: .84,
    claro: [.42, 1.05],
    borda: [1.24, .24],
    suave: 1,
    ponta: .60
  },
  /* medida na maga aprovada: começa baixa e larga, corre quase reta e cai no fim, cheia e escura */

  maga: {
    p: [[0.1042, 0.1173], [0.1348, 0.1173], [0.1838, 0.1357], [0.2451, 0.1522], [0.3063, 0.1639], [0.3676, 0.1712], [0.4166, 0.1682], [0.4595, 0.1584], [0.4901, 0.1431], [0.5208, 0.1185], [0.5422, 0.0947]],
    w: [0.0214, 0.0245, 0.0306, 0.0343, 0.0343, 0.03, 0.0233, 0.0159, 0.0123, 0.0086, 0.0049],
    n: 4600,
    l: .043,
    fio: .00066,
    base: .90,
    cob: .78,
    claro: [.95, 2.05],
    borda: [1.22, .22],
    tinta: [1.16, .48],
    leque: .10,
    par: .62,
    suave: 1,
    ponta: .70
  },
  /* medida no mago aprovado: grossa, reta e perto do olho */

  mago: {
    p: [[0.1011, 0.0976], [0.1287, 0.1098], [0.1593, 0.1227], [0.1899, 0.1313], [0.2512, 0.1319], [0.3125, 0.1331], [0.3737, 0.1374], [0.4227, 0.1411], [0.4656, 0.1301], [0.4962, 0.1147], [0.5269, 0.0921], [0.5514, 0.07]],
    w: [0.0214, 0.0276, 0.0294, 0.0331, 0.0349, 0.0337, 0.0294, 0.0306, 0.0276, 0.0227, 0.0165, 0.0092],
    n: 4700,
    l: .046,
    fio: .00070,
    base: .96,
    cob: .95,
    claro: [.40, 1.35],
    borda: [1.24, .20],
    tinta: [1.18, .50],
    forte: [.46, .66, .55],
    leque: -.30,
    par: .60,
    suave: 1,
    ponta: .80
  },

  cheia: {
    p: [[.098, .142], [.185, .168], [.31, .190], [.425, .180], [.512, .128]],
    w: [.034, .041, .038, .029, .013],
    n: 1700,
    l: .055,
    base: .60,
    cob: .60,
    claro: [.95, 2.0]
  },
  /* cheia, baixa e quase reta: a do mago aprovado */

  reta: {
    p: [[.120, .137], [.186, .153], [.28, .171], [.37, .175], [.465, .154], [.548, .108]],
    w: [.030, .039, .042, .038, .027, .011],
    n: 4200,
    l: .050,
    fio: .00076,
    base: .96,
    cob: .92,
    claro: [.32, .88],
    borda: [1.26, .24],
    suave: 1,
    ponta: .66
  },

  arcoAlto: {
    p: [[.108, .156], [.17, .172], [.25, .194], [.335, .214], [.41, .205], [.475, .172], [.535, .122]],
    w: [.026, .034, .036, .033, .026, .017, .006],
    n: 2300,
    l: .052,
    fio: .00085,
    base: .86,
    cob: .80,
    claro: [.50, 1.15],
    borda: [1.18, .38],
    suave: 1
  },

  arco: {
    p: [[.108, .127], [.17, .147], [.25, .166], [.335, .179], [.41, .175], [.475, .152], [.533, .118]],
    w: [.027, .035, .037, .035, .030, .022, .013],
    n: 2700,
    l: .052,
    fio: .00092,
    base: .86,
    cob: .90,
    claro: [.42, 1.02],
    borda: [1.24, .22],
    suave: 1,
    ponta: .62
  },

};

function naLinha(S: any, x: any, y: any) {
  let m = null, ac = 0, L = 0;
  const q = S.p;
  for (let i = 1; i < q.length; i++) L += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]);
  for (let i = 1; i < q.length; i++) {
    const a = q[i - 1],
      b = q[i],
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      l = Math.hypot(dx, dy),
      k = ((x - a[0]) * dx + (y - a[1]) * dy) / (l * l),
      kk = prende(k),
      d = Math.hypot(x - a[0] - dx * kk, y - a[1] - dy * kk);
    if (!m || d < m.d) m = {
      d,
      s: Math.sign((y - a[1]) * dx - (x - a[0]) * dy) || 1,
      u: (ac + l * kk) / L,
      w: mis(S.w[i - 1], S.w[i], kk),
      t: [dx / l, dy / l],
      fora: i === 1 && k < 0 ? -k * l : i === q.length - 1 && k > 1 ? (k - 1) * l : 0
    };
    ac += l;
  }
  return m;
}

export function densidadeSobrancelha(S: any, p: any, aj: any) {
  if (p[2] < -.5 || p[1] < 0 || p[1] > .42) return 0;
  const x = Math.abs(p[0]), q: any = naLinha(S, x, p[1] - (aj?.dy || 0) * (p[0] < 0 ? 1 : .8) - (p[0] < 0 ? .004 : 0));
  return (liso as any)(...(aj?.pinta && S.tinta || S.borda || [1.40, .10]), q.d / (q.w * (aj?.esp || 1))) * (S.leque !== undefined ? liso(-.05, aj?.pinta ? .24 : .12, q.u) : liso(-.03, S.ponta ? .26 : S.borda ? .17 : .24, q.u)) * (S.forte && aj?.pinta ? mis(1, S.forte[2], liso(S.forte[0], S.forte[1], q.u)) : 1) * (S.ponta ? Math.pow(liso(1.05, S.ponta, q.u), 1.15) : liso(1.03, S.borda ? .80 : .74, q.u));
}

export function sobrancelhas(cab: any, S: any, aj: any, r: any) {
  if (S.leque !== undefined) return sobrancelhaSolta(cab, S, aj, r);
  const f = new Fios(), pts = cab.semear(r, S.n * 2 * (aj?.n || 1), (p: any) => densidadeSobrancelha(S, p, aj), .0055);
  for (const o of pts) {
    const x = Math.abs(o.p[0]),
      lado = Math.sign(o.p[0]) || 1,
      q: any = naLinha(S, x, o.p[1] - (aj?.dy || 0)),
      v = prende(q.s * q.d / q.w, -1, 1),
      T = [q.t[0], q.t[1]],
      N = [-q.t[1], q.t[0]];
    const ka = (S.ponta ? .58 + .42 * liso(0, .32, q.u) : .42 + .58 * liso(0, .32, q.u)),
      kn = mis(1.05, .06, liso(0, .42, q.u)) - (v > 0 ? .98 : .62) * (S.par || 1) * v * liso(.02, .34, q.u) + (r() - .5) * (.22 + (S.suave ? .55 * (1 - liso(0, .26, q.u)) : 0));
    const ini: any = S.suave ? liso(-.02, .30, q.u) : 1;
    let d = [(T[0] * ka + N[0] * kn) * lado, T[1] * ka + N[1] * kn, 0];
    d = un(raso(d, o.n));
    const L = S.l * (aj?.l || 1) * (.55 + .6 * r()) * mis(.85, .72, q.u) * mis(.62, 1, liso(0, .25, q.u)),
      vira = un(raso([T[0] * lado, T[1] - .25 * v, 0], o.n)),
      vq = .55 * liso(.02, .35, q.u);
    const c = [0, .33, .66, 1].map(t => {
      const g = misv(d, vira, t * vq);
      return soma(soma(o.p, un(g), L * t), o.n, .002 + .030 * Math.sin(t * 2.2) * L / .08 * .45);
    });
    const cb: any = S.cob * (.55 + .45 * r()) * (S.ponta ? mis(1, .62, liso(.62, 1, q.u)) : 1);
    (f as any).por(c, (t: any) => (S.fio || .00105) * mis(.86, 1, ini) * (1 - .75 * t * t), o.n, r(), (t: any) => cb * mis(.70, 1, ini) * liso(S.par ? -.06 : -.15, S.par ? .26 : .12, t) * (S.par ? mis(1, .45, liso(.45, 1, t)) : 1), (mis as any)(...(S.claro || [.75, 1.25]), r()) * mis(1.12, 1, ini), 1, .12);
  }
  return f;
}
/** Sobrancelha solta: os fios nascem em pé (ou em leque) junto do nariz, deitam para fora e se juntam em mechinhas desiguais. */

function sobrancelhaSolta(cab: any, S: any, aj: any, r: any) {
  const f = new Fios(),
    mancha = (u: any, v: any, k: any) => ruido1(u * 31 + v * 2.1 + k, k) * .6 + ruido1(u * 67 - v * 3.3 + k * 3, k + 2) * .4,
    pts = cab.semear(r, S.n * 2 * (aj?.n || 1), (p: any) => {
      const d = densidadeSobrancelha(S, p, aj);
      if (!d) return 0;
      const q: any = naLinha(S, Math.abs(p[0]), p[1] - (aj?.dy || 0));
      return d * mis(1, S.forte ? .72 : 1, S.forte ? liso(S.forte[0], S.forte[1], q.u) : 0) * prende(.86 + .60 * mancha(q.u, q.s * q.d / q.w, p[0] < 0 ? 5 : 9), .25, 1.15);
    }, .0050);

  for (const o of pts) {
    const lado = Math.sign(o.p[0]) || 1,
      x = Math.abs(o.p[0]),
      q: any = naLinha(S, x, o.p[1] - (aj?.dy || 0)),
      v = prende(q.s * q.d / q.w, -1.1, 1.1),
      u = q.u,
      T = [q.t[0], q.t[1]],
      N = [-q.t[1], q.t[0]],
      deita = liso(0, .30, u),
      m = mancha(u, v, lado < 0 ? 5 : 9) * mis(.45, 1, deita);

    const ang = mis(1.40 - S.leque * (1 - liso(0, .10, u)) * 1.6, .10, Math.pow(deita, .8)) - (v > 0 ? .62 : .34) * v * S.par * 1.25 * liso(.05, .34, u) + m * mis(.42, .30, deita) + (r() - .5) * mis(.30, .18, deita),
      ca = Math.cos(ang),
      sa = Math.sin(ang),
      d = un(raso([(T[0] * ca + N[0] * sa) * lado, T[1] * ca + N[1] * sa, 0], o.n)),
      fim = un(raso([T[0] * lado, T[1] - .20 * v, 0], o.n)),
      vq = mis(.30, .62, deita) * (.7 + .6 * r());

    const L = S.l * (aj?.l || 1) * (.50 + .75 * Math.pow(r(), 1.3)) * mis(1.05, .80, liso(.1, .9, u)) * mis(.80, 1, liso(0, .16, u)),
      c = [0, .2, .4, .6, .8, 1].map(t => {
        const g = misv(d, fim, t * vq);
        return soma(soma(o.p, un(g), L * t), o.n, .002 + .026 * Math.sin(t * 2.3) * L / .08 * .45);
      }),
      forte = mis(1, .78, S.forte ? liso(S.forte[0], S.forte[1], u) : 0),
      bd = Math.max(liso(.42, 1, Math.abs(v)), .85 * liso(.24, .02, u), .55 * liso(.72, 1, u)),
      cb: any = S.cob * (.45 + .55 * r()) * mis(1, .50, bd);

    (f as any).por(c, (t: any) => S.fio * (aj?.g || 1) * mis(.92, 1, deita) * (1 - .72 * t * t), o.n, r(), (t: any) => cb * liso(-.06, .24, t) * mis(1, .40, liso(.40, 1, t)), mis(S.claro[0], S.claro[1], prende(r() * .75 + .25 * (.5 + m))) / forte * mis(1, 1.75, bd), 1, .12);
  }
  return f;
}
/* ---- barba curta: suíça, linha do rosto, queixo, bigode e pescoço alto ---- */

export const BARBAS = {
  curta: {
    n: 25000,
    l: .052,
    queixo: 1.30,
    bigode: .86,
    base: .80,
    macia: 1, /* linha do rosto em volta da cabeça: [graus a partir do nariz, altura] */
    face: [[0, -.95], [11, -.84], [17, -.70], [23, -.635], [31, -.600], [42, -.535], [53, -.44], [61, -.32], [65.5, -.18], [67, -.02], [67.5, .22]],
    pesc: [[-.9, -.72], [-.62, -.98], [-.3, -1.17], [.2, -1.24]]
  }
};
/** Distância com sinal até a linha do rosto: positiva para dentro da barba. Anda em dm sobre a pele. */

const PASSO = .0128;
function dentro(B: any, p: any) {
  const u = Math.atan2(Math.abs(p[0]), p[2] + .72) * 57.2958 * PASSO, y = p[1], q = B.face;
  let d = 9, s = 1;
  for (let i = 1; i < q.length; i++) {
    const ax = q[i - 1][0] * PASSO,
      ay = q[i - 1][1],
      dx = q[i][0] * PASSO - ax,
      dy = q[i][1] - ay,
      k = prende(((u - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)),
      e = Math.hypot(u - ax - dx * k, y - ay - dy * k);
    if (e < d) {
      d = e;
      s = (y - ay) * dx - (u - ax) * dy < 0 ? 1 : -1;
    }
  }
  return d * s;
}

export function densidadeBarba(B: any, p: any, m: any) {
  const x = Math.abs(p[0]), y = p[1], z = p[2];
  if (z < -.80 || y > .17 || y < -1.4 || m[2] > .08) return 0;
  const labio = liso(.35, .06, m[1]), on = ruido1(p[0] * 9 + y * 4, 3) * .022 + ruido1(p[0] * 23 - y * 17, 5) * .012;

  const sui = liso(-.45, -.15, y),
    falha = .86 + .14 * liso(-.5, .35, ruido1(p[0] * 5 + y * 3.1 + z * 4.3, 8) + .6 * ruido1(y * 11 - z * 7, 14)),
    a = Math.pow(liso(-.045, mis(.165, .090, sui), dentro(B, p) - on * 1.5), B.macia ? 1.25 : 1) * mis(1, .80, sui) * falha * liso(-.06, .09, y - rampa(z, B.pesc) + on) * liso(-.80, -.66, z) * (y > -.25 ? liso(-.655, -.59, z) : 1);
  // debaixo da boca: mosca no meio, falha macia dos lados e queixo cheio

  const mosca = liso(.105, .02, x + on) * liso(-.815, -.85, y) * .85,
    qx = liso(-.845, -.985, y + .35 * x * x),
    lado = liso(.17, .345, x + on * 1.5); /* ponte do canto da boca: o bigode desce e encontra a barba */
  const ponte = B.macia ? Math.exp(-Math.pow((x - .322 + .10 * (y + .74) + on) / .058, 2)) * liso(-.615, -.69, y) * liso(-1.0, -.86, y) * .80 : 0;
  const queixo = Math.max(a * Math.max(lado, qx, mosca), ponte);

  const cimaL = -.602 - .35 * x * x - .10 * liso(.13, .27, x), topoB = -.498 - .42 * x * x - .05 * liso(.2, .32, x);
  const bi = x < .39 && y > -.80 ? liso(B.macia ? .046 : .026, B.macia ? -.066 : -.040, y - topoB + on * 1.4) * liso(-.018, .010, y - cimaL + (x > .24 ? .10 * liso(.24, .33, x) : 0)) * mis(.80, 1, liso(.0, .045, x)) * liso(B.macia ? .385 : .345, B.macia ? .285 : .27, x) : 0;
  return Math.max(queixo, bi * .95) * labio;
}

export function barba(cab: any, B: any, aj: any, r: any, densa0 = densidadeBarba) {
  const densa = (B: any, p: any, m: any) => densa0(B, cab.noMolde(p), m);
  const f = new Fios(),
    pts = cab.semear(r, B.n * (aj?.n || 1), (p: any, _n: any, m: any) => Math.pow(densa(B, p, m), .8), B.macia ? .0033 : .0042);
  for (const o of pts) {
    const x = o.p[0],
      ax = Math.abs(x),
      s = Math.sign(x) || 1,
      mo = cab.noMolde(o.p),
      y = mo[1],
      den: any = densa(B, o.p, o.m),
      bigode = y > -.70 && ax < .32 && !B.so ? 1 : 0,
      q = liso(.42, .1, ax) * liso(-.84, -.98, y);

    if (B.macia) { /* cresce para baixo e para trás; no queixo junta para o meio; o fio encurva para um lado e deita na pele */

      let d = bigode ? [s * (.06 + .95 * liso(.0, .19, ax)), -.86, 0] : [s * mis(.10, -.26, q), -1, -.42 * (1 - q)];
      const solto = mis(.62, .40, liso(.2, .8, den));
      d = soma(d, [(r() - .5) * solto * 1.5, (r() - .5) * solto * .7, (r() - .5) * solto]);
      d = un(raso(d, o.n));
      const lado = un(cz(o.n, d)), dobra = (r() - .5) * .85;
      const cheio = liso(.10, .85, den);
      let L = B.l * (aj?.l || 1) * (.40 + .80 * r()) * mis(.26, 1, cheio) * mis(1, B.queixo, q) * (bigode ? B.bigode : 1);
      if (bigode) {
        const labio = -.634 - .62 * ax * ax;
        L = Math.min(L, Math.max(.012, (y - labio) * 1.05 + .006));
      }
      const sobe = (.16 + .34 * r()) * mis(.55, 1, cheio);
      const c = [0, .35, .70, 1].map(t => soma(soma(soma(o.p, d, L * t), lado, L * dobra * t * t), o.n, .0008 + L * sobe * (t - .58 * t * t)));
      const cb: any = (.50 + .42 * r()) * mis(.50, 1, cheio),
        claro = mis(.55, 2.7, Math.pow(r(), 2.2)),
        bri = mis(.35, 1.4, r() * r()),
        fase = r();
      if (!cab.noNariz(o.p)) (f as any).por(c, (t: any) => .00108 * mis(.68, 1, cheio) * (1 - .80 * t), o.n, fase, (t: any) => cb * mis(.70, 1, liso(0, .25, t)), claro, (t: any) => mis(.45, 1, liso(0, .7, t)), bri);
      continue;
    }

    let d = B.dir ? [s * B.dir[0], B.dir[1], B.dir[2]] : bigode ? [s * (.45 + .5 * liso(.02, .2, ax)), -.8, 0] : [s * mis(.05, -.12, q), -1, -.28 * (1 - q)];
    d = soma(d, [(r() - .5) * .55, (r() - .5) * .3, (r() - .5) * .3]);
    d = un(raso(d, o.n));
    const L = B.l * (aj?.l || 1) * (.45 + .75 * r()) * mis(.30, 1, liso(0, .8, den)) * mis(1, B.queixo, q) * (bigode ? B.bigode : 1),
      sobe = .30 + .35 * r(),
      c = [0, .5, 1].map(t => soma(soma(o.p, d, L * t), o.n, .001 + L * sobe * (t - .62 * t * t)));
    const cb: any = .58 + .40 * r(), claro = mis(.62, 3.0, Math.pow(r(), 1.9)), bri = mis(.40, 1.6, r() * r()), fase = r();
    if (!cab.noNariz(o.p)) (f as any).por(c, (t: any) => .00125 * (1 - .75 * t), o.n, fase, (_t: any) => cb * mis(.55, 1, liso(0, .6, den)), claro, (t: any) => mis(.40, 1, liso(0, .7, t)), bri);
  }
  return f;
}

/** Costeleta curta de quem não usa barba: liga o cabelo à pele na frente da orelha. */

export const COSTELETA = { n: 3000, l: .062, queixo: 1, bigode: 1, base: .62, so: true, macia: 1, zo: -.74 };
/** Costeleta de cabelo curto: uma faixa na frente da orelha, da têmpora até o meio dela. `zo` = onde a orelha começa neste rosto (cabeca.js). */

export function densidadeCosteleta(B: any, p: any, m: any) {
  const y = p[1], z = p[2] - B.zo;
  if (m[2] > .08 || z < 0 || z > .52 || y > .40 || y < -.42) return 0;
  const on = ruido1(z * 23 + y * 9, 4) * .030 + ruido1(y * 31 - z * 13, 7) * .020,
    fr = rampa(y, [[-.34, .235], [-.10, .275], [.08, .320], [.26, .405]]),
    tr = rampa(y, [[-.34, .075], [-.10, .055], [.08, .035], [.26, -.02]]);
  return liso(fr + .045, fr - .060, z + on) * liso(tr - .035, tr + .035, z + on * .6) * liso(.38, .24, y + on) * liso(-.335, -.165, y + on * 1.5);
}

/** A mesma passagem em cabelo comprido: poucos fios finos, penteados para trás da orelha, sem borda. */

export const COSTELETA_SUAVE = { n: 0, l: .115, queixo: 1, bigode: 1, base: .0, so: true, dir: [.03, -.30, -1] };

export function densidadeCosteletaSuave(_B: any, p: any, m: any) {
  const y = p[1], z = p[2];
  if (m[2] > .08 || z < -.60 || z > -.20) return 0;
  const on = ruido1(z * 23 + y * 9, 4) * .05 + ruido1(y * 31 - z * 13, 7) * .03;
  return liso(.485, .56, m[0] + on) * liso(.95, .70, m[0]) * liso(.50, .36, y) * liso(-.17, .05, y + on * 1.6) * .9;
}
