/* eslint-disable @typescript-eslint/no-unused-vars */

import { Malha } from './materia';
import { mis, liso, prende, un, soma, men, tam, misv } from './base';
import { ramo, PASSO } from './bordado';
/* O traje de corpo inteiro: panos cortados e simulados fora daqui (caimento de verdade), gravados em 16 bits. Aqui eles ganham tecido, galão, bordado, cinto e couro. */

const MIN = -18, GRAO = 24 / 65535;

export type Manto = any;

export function leManto(b: any) {
  const n = new DataView(b).getUint32(4, true),
    M = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))),
    z = 8 + n;
  for (const k in M.pecas) {
    const p = M.pecas[k], q = new Uint16Array(b, z + p.p, p.n * 3), x = new Float32Array(p.n * 3);
    for (let i = 0; i < x.length; i++) x[i] = q[i] * GRAO + MIN;
    p.x = x;
    if (p.t) p.idx = new Uint16Array(b, z + p.i, p.t);
  }
  return M;
}
/** Pano em grade, com furo ou fechado em volta. Guarda pontos, normais e o índice de cada casa. */

class Pano {
  [chave: string]: any;
  constructor(p: any, { fecha = false, furo = null }: any = {}) {
    const { nu, nv, x } = p;
    this.nu = nu;
    this.nv = nv;
    this.x = x;
    this.fecha = fecha;
    this.id = new Int32Array(nu * nv);
    let k = 0;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) this.id[j * nu + i] = furo && furo(i, j) ? -1 : k++;
    const I = [], mu = fecha ? nu : nu - 1;
    for (let j = 0; j < nv - 1; j++) for (let i = 0; i < mu; i++) {
      const a = this.k(i, j), b = this.k(i + 1, j), c = this.k(i, j + 1), d = this.k(i + 1, j + 1);
      if (a < 0 || b < 0 || c < 0 || d < 0) continue;
      I.push(a, c, b, b, c, d);
    }
    this.idx = I;
    this.normais();
  }

  k(i: any, j: any) {
    const { nu } = this;
    if (j < 0 || j >= this.nv) return -1;
    if (this.fecha) i = (i + nu) % nu; else if (i < 0 || i >= nu) return -1;
    return this.id[j * nu + i];
  }

  normais() {
    const n = this.nor = new Float32Array(this.x.length), x = this.x, I = this.idx;
    for (let k = 0; k < I.length; k += 3) {
      const a = I[k] * 3,
        b = I[k + 1] * 3,
        c = I[k + 2] * 3,
        ux = x[b] - x[a],
        uy = x[b + 1] - x[a + 1],
        uz = x[b + 2] - x[a + 2],
        vx = x[c] - x[a],
        vy = x[c + 1] - x[a + 1],
        vz = x[c + 2] - x[a + 2],
        nx = uy * vz - uz * vy,
        ny = uz * vx - ux * vz,
        nz = ux * vy - uy * vx;
      for (const q of [a, b, c]) {
        n[q] += nx;
        n[q + 1] += ny;
        n[q + 2] += nz;
      }
    }
    for (let i = 0; i < n.length; i += 3) {
      const t = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
      n[i] /= t;
      n[i + 1] /= t;
      n[i + 2] /= t;
    }
    return this;
  }
  /** a face de fora olha para longe do eixo dado */

  paraFora(eixo: any) {
    let s = 0;
    const { x, nor } = this;
    for (let i = 0; i < x.length; i += 3) {
      const c = eixo(x[i + 1], x[i]);
      s += nor[i] * (x[i] - c[0]) + nor[i + 2] * (x[i + 2] - c[1]);
    }
    if (s < 0) {
      const I = this.idx;
      for (let k = 0; k < I.length; k += 3) {
        const t = I[k];
        I[k] = I[k + 1];
        I[k + 1] = t;
      }
      this.normais();
    }
    return this;
  }

  p(i: any, j: any) {
    const k = this.k(i, j) * 3;
    return [this.x[k], this.x[k + 1], this.x[k + 2]];
  }
  n(i: any, j: any) {
    const k = this.k(i, j) * 3;
    return [this.nor[k], this.nor[k + 1], this.nor[k + 2]];
  }
  /** comprimento do pano em dm: a trama acompanha o caimento */

  uv(linhaU: any) {
    const { nu, nv } = this, o = new Float32Array(this.x.length / 3 * 2), U = [0];
    for (let i = 1; i < nu; i++) {
      const a = this.k(i - 1, linhaU), b = this.k(i, linhaU);
      U.push(U[i - 1] + (a < 0 || b < 0 ? .05 : tam(men(this.p(i, linhaU), this.p(i - 1, linhaU)))));
    }
    for (let i = 0; i < nu; i++) {
      let l = 0;
      for (let j = 0; j < nv; j++) {
        const k = this.k(i, j);
        if (k < 0) {
          l += .06;
          continue;
        }
        if (j && this.k(i, j - 1) >= 0) l += tam(men(this.p(i, j), this.p(i, j - 1)));
        o[k * 2] = U[i];
        o[k * 2 + 1] = l;
      }
    }
    return o;
  }
}
/** da borda para dentro: o ponto e a normal do pano a uma distância `d` andada sobre ele */

const andar = (L: any, d: any) => {
  for (let k = 1; k < L.length; k++) {
    const t = tam(men(L[k][0], L[k - 1][0]));
    if (d <= t || k === L.length - 1) {
      const f = prende(d / (t || 1), 0, 1.6);
      return [misv(L[k - 1][0], L[k][0], f), un(misv(L[k - 1][1], L[k][1], prende(f)))];
    }
    d -= t;
  }
  return L[0];
};

const dobra = (L: any, vezes = 1) => { /* mais pontos ao longo da faixa, por curva lisa */
  for (let q = 0; q < vezes; q++) {
    const o = [];
    for (let i = 0; i < L.length - 1; i++) {
      const a = L[Math.max(0, i - 1)], b = L[i], c = L[i + 1], d = L[Math.min(L.length - 1, i + 2)];
      o.push(b, [0, 1, 2].map(k => (-a[k] + 9 * b[k] + 9 * c[k] - d[k]) / 16));
    }
    o.push(L.at(-1));
    L = o;
  }
  return L;
};

export function vesteCorpo(W: any, o: any, manto: any, cor: any) {
  const { poe, galao, u, ouroFio } = W,
    { pecas: Q, JC, J0, J1, JP, iA, iB, NC } = manto,
    dele = manto.modelo === 'calice',
    corpo = 1,
    ramos = cor.ramos || ramo();

  const lado = (i: any) => i < NC ? i : 2 * NC - 2 - i,
    eixoZ = (_y: any) => [0, -.95],
    C = new Pano(Q.casaco, {
furo: (i: any, j: any) => {
        const a = lado(i);
        return a > iA && a < iB && j > J0 && j < J1;
      }
}).paraFora(eixoZ),
    B = new Pano(Q.baixo, { fecha: true }).paraFora(eixoZ),
    Ci = new Pano(Q.cinto, { fecha: true }).paraFora(eixoZ);

  const braco = (s: any) => {
    const a = manto.juntas.lbraco[0], e = manto.juntas.lante[0], m = manto.juntas.lante[1];
    return (y: any) => {
      const p = y > e[1] ? misv(e, a, (y - e[1]) / (a[1] - e[1])) : misv(m, e, (y - m[1]) / (e[1] - m[1]));
      return [p[0] * s, p[2]];
    };
  };

  const malha = (P: any, mat: any, { uv, cores }: any = {}) => {
    const M = new Malha(), n = P.x.length / 3;
    M.p = P.x;
    M.u = uv || P.uv?.(0);
    M.c = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const c = cores ? cores(P.x[i * 3], P.x[i * 3 + 1], P.x[i * 3 + 2], i) : null;
      M.c[i * 4] = c ? c[0] : 0;
      M.c[i * 4 + 1] = c ? c[1] : 1;
      M.c[i * 4 + 2] = c ? c[2] : 0;
      M.c[i * 4 + 3] = c ? c[3] : 1;
    }
    M.i = Array.from(P.idx);
    M.nor = P.nor;
    return poe(M, { solto: 1, corpo, ...mat });
  };

  const vel = { cor: cor.veludo, rug: .9, trama: 0, pelo: 1, veludo: 1, forro: cor.forro };
  // casaco e mangas

  const NU = C.nu, NV = C.nv, dist = (i: any, _j: any) => Math.min(i, NU - 1 - i);
  {
    const m = new Float32Array(C.x.length / 3);
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
      const k = C.k(i, j);
      if (k >= 0) m[k] = Math.min(dist(i, j), j < 3 ? j : 9);
    }
    malha(C, { ...vel, ...(cor.peito ? { bordado: 2, desenho: cor.peito, canal: 1, cor2: ouroFio } : {}) }, { uv: C.uv(JP), cores: cor.peito ? (x: any, y: any, z: any, i: any) => [Math.abs(x) / 1.5, 1, z > -.6 ? liso(.6, 1.8, m[i]) * liso(-1.75, -2.0, y) : 0, (y + 3.15) / 1.5] : null });
  }

  const Mg = [0, 1].map(k => {
    const p = Q['manga' + k], s = p.x[1] && p.x.reduce((a: any, v: any, i: any) => i % 3 ? a : a + v, 0) > 0 ? 1 : -1;
    const m = new Pano(p, { fecha: true }).paraFora(braco(s));
    // em outra pose (`pose.ts`), a face de fora continua a que se achou com o braço caído
    if (p.posta) {
      m.x = p.posta;
      m.normais();
    }
    return m;
  });
  for (const m of Mg) malha(m, vel, { uv: m.uv(20) });
  // borda, faixa bordada e galões; `L` é a lista de fios de pano que saem da borda para dentro

  const faixa = (L: any, larg: any, { alto = .012, de = 0, passo = PASSO } = {}) => {
    const n = L.length,
      NVF = 9,
      pts = L.map((l: any) => Array.from({ length: NVF }, (_, j) => {
        const v = j / (NVF - 1), [p, nn] = andar(l, de + larg * v);
        return soma(p, nn, alto + .010 * Math.sin(v * Math.PI));
      })),
      S = [0];
    for (let i = 1; i < n; i++) S.push(S[i - 1] + tam(men(pts[i][4], pts[i - 1][4])));
    const M = new Malha();
    M.grade(n, NVF, (a: any, v: any) => pts[Math.round(a * (n - 1))][Math.round(v * (NVF - 1))], { uv: (a, v) => [S[Math.round(a * (n - 1))], v * larg], cor: (a: any, v: any) => [S[Math.round(a * (n - 1))] / passo, 1, liso(.08, .12, v) * liso(.92, .88, v), mis(-.10, 1.10, v)] });
    const c = L[n >> 1][2][1]; /* orienta pela normal do pano */
    {
      const g = M.geo().attributes.normal.array, k = ((n >> 1) + 4 * n) * 3;
      if (g[k] * c[0] + g[k + 1] * c[1] + g[k + 2] * c[2] < 0) for (let i = 0; i < M.i.length; i += 3) {
        const t = M.i[i];
        M.i[i] = M.i[i + 1];
        M.i[i + 1] = t;
      }
    }
    poe(M, { ...vel, forro: null, bordado: 2, desenho: ramos, cor2: ouroFio, solto: 1, corpo });
  };

  const fio = (L: any, d: any, larg: any, alt: any, alto = .006) => {
    const q = L.map((l: any) => andar(l, d));
    galao(dobra(q.map(([p, n]: any) => soma(p, n, alto))), dobra(q.map((x: any) => x[1])).map(un), larg, alt, { corpo });
  };

  const debrum = (L: any, larg: any, g1 = .050, g2 = .036) => {
    if (larg) faixa(L, larg);
    fio(L, .012, g1, .018);
    if (larg) fio(L, larg, g2, .016, .016);
  };

  const daBorda = (P: any, i: any, j: any, di: any, dj: any, n = 16) => {
    const L = [];
    for (let k = 0; k < n; k++) {
      const a = i + di * k, b = j + dj * k;
      if (P.k(a, b) < 0) break;
      L.push([P.p(a, b), P.n(a, b)]);
    }
    return L;
  },
    serie = (de: any, ate: any, f: any) => Array.from({ length: ate - de + 1 }, (_, k) => f(de + k));

  const larg = dele ? .36 : .30, jf = dele ? 0 : JC;

  for (const [i, d] of [[0, 1], [NU - 1, -1]]) { debrum(serie(jf, NV - 1, (j: any) => daBorda(C, i, j, d, 0)), larg); }

  {
    const n = dele ? 6 : 5;
    debrum(serie(n, NU - 1 - n, (i: any) => daBorda(C, i, NV - 1, 0, -1)), larg);
    for (const m of Mg) {
      const L = serie(0, m.nu, (i: any) => daBorda(m, i, m.nv - 1, 0, -1));
      debrum(L, dele ? .36 : .30);
    }
  }

  if (!dele) { // decote, meio da frente e costuras que afinam a cintura

    for (const [i, d] of [[0, 1], [NU - 1, -1]]) fio(serie(0, JC, (j: any) => daBorda(C, i, j, d, 0)), .010, .046, .016, .010);
    const col = (i: any, a: any, b: any, l: any, h: any) => {
      const L = serie(a, b, (j: any) => [C.p(i, j), C.n(i, j)]);
      galao(dobra(L.map(([p, n]) => soma(p, n, .006))), dobra(L.map(x => x[1])).map(un), l, h, { corpo });
    };
    for (const i of [17, NU - 18]) {
      col(i, 3, JC, .030, .012);
      col(i, JC, NV - 4, .022, .010);
    }
    for (const i of [58, NU - 59]) col(i, 5, JC, .026, .011);
  }
  // camada de baixo: a túnica continua o colete; a saia nasce no cinto

  if (cor.emenda) {
    const E = cor.emenda, m = B.x;
    for (let i = 0; i <= 70; i++) {
      const e = E(-98 + 196 * i / 70),
        k0 = B.k(i, 0) * 3,
        a = Math.abs(-98 + 196 * i / 70),
        w = liso(62, 50, a),
        d = [e[0] - m[k0], e[1] - m[k0 + 1], e[2] - m[k0 + 2]];
      for (let j = 0; j < 12; j++) {
        const k = B.k(i, j) * 3, f = w * (1 - liso(0, 11, j));
        for (let t = 0; t < 3; t++) m[k + t] += d[t] * f;
      }
    }
    B.normais();
  }

  malha(B, dele ? { cor: cor.tunica, rug: .85, trama: 5, pelo: .45, forro: cor.tunica.clone().multiplyScalar(.6) } : { cor: cor.saia, rug: .62, trama: 5, pelo: .6, forro: cor.saia.clone().multiplyScalar(.6) }, { uv: B.uv(B.nv - 1) });
  {
    const L = serie(0, B.nu, (i: any) => daBorda(B, i, B.nv - 1, 0, -1));
    fio(L, .012, .040, .014);
    if (dele) fio(L, .16, .020, .010);
  }
  // cinto

  {
    const n = Ci.nu, o1 = new Float32Array(Ci.x.length / 3 * 2), S = [0];
    for (let i = 1; i <= n; i++) S.push(S[i - 1] + tam(men(Ci.p(i, 2), Ci.p(i - 1, 2))));
    for (let j = 0; j < Ci.nv; j++) for (let i = 0; i < n; i++) {
      const k = Ci.k(i, j);
      o1[k * 2] = dele ? S[i] : j / (Ci.nv - 1);
      o1[k * 2 + 1] = dele ? j * .1 : S[i];
    }
    malha(Ci, dele ? { cor: cor.couro, rug: .52, trama: 3 } : { cor: W.ouro, rug: .50, metal: .70, galao: 1 }, { uv: o1 });
    const L = (j: any, dj: any) => serie(0, n, (i: any) => daBorda(Ci, i, j, 0, dj, 4));
    for (const [j, d] of [[0, 1], [Ci.nv - 1, -1]]) fio(L(j, d), .012, dele ? .040 : .055, .020, .004);

    const nf = un([0, .04, 1]), c = soma(Ci.p(0, 2), nf, .035);
    if (dele) { // fivela: aro retangular lavrado e a língua

      const M = new Malha(),
        aro = (rx: any, ry: any, e: any) => Array.from({ length: 64 }, (_, i) => {
          const a = i / 64 * Math.PI * 2,
            k = Math.pow(Math.pow(Math.abs(Math.cos(a)), 5) + Math.pow(Math.abs(Math.sin(a)), 5), -.2);
          return soma(c, [Math.cos(a) * k * rx, Math.sin(a) * k * ry, e]);
        });
      M.tubo(aro(.24, .30, .012), .036, .026, 8, [0, 1, 0, 1], [0, 0, 1], true);
      M.tubo([soma(c, [-.24, 0, .02]), soma(c, [0, 0, .035]), soma(c, [.27, 0, .028])], .022, .020, 8, [0, 1, 0, 1], [0, 0, 1]);
      poe(M, { cor: W.ouro, rug: .34, metal: 1, solto: 1, corpo });
    }
    else W.joia(soma(c, nf, -.01), nf, .17, (_a: any) => [1.25, 1], { pedra: o.pedra || '#8c1420', contas: 26, corpo });
  }
  // peças coladas no corpo: vêm como malha solta

  const solta = (nome: any, mat: any, cx?: any) => {
    const q = Q[nome];
    if (!q) return;
    const x = q.x, n = q.n, P: any = { x, idx: q.idx, nor: null };
    {
      const nor = new Float32Array(n * 3), I = q.idx;
      for (let k = 0; k < I.length; k += 3) {
        const a = I[k] * 3,
          b = I[k + 1] * 3,
          c = I[k + 2] * 3,
          ux = x[b] - x[a],
          uy = x[b + 1] - x[a + 1],
          uz = x[b + 2] - x[a + 2],
          vx = x[c] - x[a],
          vy = x[c + 1] - x[a + 1],
          vz = x[c + 2] - x[a + 2],
          nx = uy * vz - uz * vy,
          ny = uz * vx - ux * vz,
          nz = ux * vy - uy * vx;
        for (const t of [a, b, c]) {
          nor[t] += nx;
          nor[t + 1] += ny;
          nor[t + 2] += nz;
        }
      }
      for (let i = 0; i < nor.length; i += 3) {
        const t = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1;
        nor[i] /= t;
        nor[i + 1] /= t;
        nor[i + 2] /= t;
      }
      P.nor = nor;
    }
    const uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      uv[i * 2] = x[i * 3] + x[i * 3 + 2];
      uv[i * 2 + 1] = x[i * 3 + 1];
    }
    return malha(P, mat, { uv, cores: cx });
  };

  const chao = manto.chao;
  solta('mangaBaixo', { cor: cor.tunica, rug: .85, trama: 5, pelo: .45 });
  solta('bracelete', { cor: cor.couro, rug: .50, trama: 3 });
  solta('mao', { cor: u.uPele.value, rug: .48, trama: 6 });
  solta('calca', { cor: cor.calca, rug: .85, trama: 5, pelo: .4 });
  solta('botas', { cor: cor.couro, rug: .46, trama: 3 }, (_x: any, y: any) => [0, mis(.62, 1, liso(chao + .1, chao + .9, y)), 0, 1]);
  solta('solas', { cor: cor.sola, rug: .7, trama: 3 });
  solta('aros', { cor: cor.couro.clone().multiplyScalar(1.35), rug: .42, trama: 3 });

}
