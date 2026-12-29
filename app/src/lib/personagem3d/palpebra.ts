 

import { banco } from './dados';
import { mis, prende, liso } from './base';
/* Pálpebra esculpida na hora, em qualquer rosto. A malha livre traz anéis em volta do olho (r: 0 = beira de dentro, 1 = raiz dos cílios, 5 = dobra, 8 = quase a sobrancelha)
   e 56 colunas. Aqui esse pedaço ganha linhas e colunas novas e a dobra vira pele de verdade: a de cima desce da sobrancelha numa curva só, vira na beira e volta por trás.
   Medidas em distâncias entre as pupilas (IPD). Trocar estes números é trocar o formato do olho. */

export const PALPEBRA = { /* olho mais aberto (abre) e dobra mais alta (sobe): medidas no alto do arco */
  abre: 0,
  sobe: 0,
  sobeX: [[.20, 0], [.46, .50], [.74, 1], [.96, 0]],
  /* dobra: força, quanto a placa recua, fundura, quanto a beira avança, volume da pele que cai, quanto ela cobre a placa (capuz) */
  dobra: 1,
  recua: .013,
  fundo: .018,
  avanca: .005,
  cheia: .026,
  capuz: 0,
  capuzX: [.40, .85],
  entra: [.10, .52],
  fim: .10,
  passa: 1.3,
  convexa: .004,
  /* pálpebra de baixo: altura da margem, quanto o relevo é alisado, rolinho sob os cílios, sulco */
  margem: .66,
  baixo: .72,
  rolo: .0026,
  sulco: .0012
};

const I = .62,
  NC = 112,
  GOTA = (x: any, s: any) => Math.exp(-x * x / (s * s));
/** linhas novas, em r: até 4,4 a placa que se vê; de 4,4 a 5,2 o fundo da dobra; em 5,5 a beira; daí até 8 a pele que cai da sobrancelha */

const LIN = [0, .2, .4, .6, .8, 1, 1.12, 1.3, 1.6, 2, 2.5, 3, 3.5, 3.9, 4.2, 4.4, 4.6, 4.8, 5, 5.2, 5.28, 5.36, 5.43, 5.5, 5.56, 5.63, 5.71, 5.8, 5.91, 6.05, 6.22, 6.43, 6.68, 6.97, 7.3, 7.65, 8],
  BEIRA = 5.5;

const KM = 4, KX = 24; /* anéis −1 … 9, de meio em meio */

export function esculpeOlhos(d: any, info: any, ped: any) {
  const Q = { ...PALPEBRA, ...ped },
    { pos, pisca, uv, mas, idx } = d,
    n0 = pos.length / 3,
    t = banco().olho,
    G: any = { '1': [], '-1': [] },
    lin = new Int8Array(n0).fill(-1),
    la = new Int8Array(n0);

  for (let i = 0; i < t.length; i += 3) {
    const v = t[i], k = t[i + 1], c = t[i + 2] & 63, s = t[i + 2] & 64 ? -1 : 1, L: any = (G[s][k] ??= []);
    if (L[c] === undefined) L[c] = v;
    lin[v] = k;
    la[v] = s;
  }

  const NL = LIN.length,
    novos = NL * NC * 2,
    n = n0 + novos,
    P = new Float32Array(n * 3),
    K = new Float32Array(n * 3),
    U = new Float32Array(n * 2),
    M = new Uint8Array(n * 4),
    O = new Float32Array(n * 4);
  P.set(pos);
  K.set(pisca);
  U.set(uv);
  M.set(mas);
  for (let i = 0; i < n; i++) O[i * 4] = 10;
  for (let i = 0; i < t.length; i += 3) O[t[i] * 4] = t[i + 1] / 2 - 3;

  const tri = [];
  for (let k = 0; k < idx.length; k += 3) {
    const a = idx[k], b = idx[k + 1], c = idx[k + 2];
    if ([a, b, c].every(v => lin[v] >= 5 && lin[v] <= 23) && la[a] === la[b] && la[b] === la[c]) continue;
    tri.push(a, b, c);
  }

  const bordas: any = {}, DE = new Int8Array(novos); /* quantas linhas acima está a pele que, com o olho aberto, recebe luz */
  let q = n0;
  const coluna = (j: any) => {
    const cima = j >= 22 || j <= 7, ju = j <= 7 ? j + 28 : j;
    return { cima, ju, tt: cima ? (ju - 22) / 13 : (22 - j) / 15, lado: cima ? Math.min(1, Math.min(ju - 22, 35 - ju)) : -Math.min(1, Math.min(j - 7, 22 - j)) };
  };

  for (const s of [1, -1]) {
    const g = G[s], ini = q;
    // curva suave em volta (56 → 112 colunas) e ao longo da pele (anéis)

    const col = [];
    for (let C = 0; C < NC; C++) {
      const u = C / 2, c0 = Math.floor(u), f = u - c0, L: any = [];
      for (let k = KM; k <= KX; k++) {
        const v = [-1, 0, 1, 2].map(e => g[k][(c0 + e + 56) % 56]),
          cr = (a: any, m: any, j: any) => {
            const [p0, p1, p2, p3] = v.map(i => a[i * m + j]);
            return f ? p1 + .5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0))) : p1;
          },
          o = [0, 1, 2].map(j => cr(P, 3, j) / I);
        L.push([...o, ...[0, 1, 2].map(j => o[j] + cr(K, 3, j) / I), cr(U, 2, 0), cr(U, 2, 1), ...[0, 1, 2, 3].map(j => mis(M[v[1] * 4 + j], M[v[2] * 4 + j], f))]);
      }

      const m: any = L.map((_: any, i: any) => L[0].map((_: any, j: any) => {
        if (!i || i === L.length - 1) return i ? L[i][j] - L[i - 1][j] : L[1][j] - L[0][j];
        const a: any = L[i][j] - L[i - 1][j], b: any = L[i + 1][j] - L[i][j];
        return a * b <= 0 ? 0 : 2 * a * b / (a + b);
      }));

      col.push((r: any) => {
        const x = prende((r + 3) * 2 - KM, 0, L.length - 1.0001), i = Math.floor(x), t = x - i, t2 = t * t, t3 = t2 * t;
        return L[i].map((a: any, j: any) => j > 7 ? mis(a, L[i + 1][j], t) : (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * m[i][j] + (3 * t2 - 2 * t3) * L[i + 1][j] + (t3 - t2) * m[i + 1][j]);
      });
    }

    const go = info.olhos[s > 0 ? 0 : 1].c.map((x: any) => x / I);
    for (let C = 0; C < NC; C++) {
      const f = col[C],
        j = C / 4,
        { cima, tt, lado } = coluna(j),
        cur: any = [],
        ab = cima ? Q.abre * Math.sin(Math.PI * prende(tt, 0, 1)) ** 1.4 : 0,
        gira = (b: any) => {
          const y = b[1] - go[1], z = b[2] - go[2], a = ab / (Math.hypot(y, z) || 1), c = Math.cos(a), n = Math.sin(a);
          return [0, y * c + z * n - y, z * c - y * n - z];
        },
        vai = ab ? gira(f(1)) : [0, 0, 0],
        e = ab ? (r: any) => {
          const b = f(r);
          if (r < 5) {
            const g = r <= 1 ? gira(b) : vai, k = r <= 1 ? 1 : 1 - (r - 1) / 4;
            b[1] += g[1] * k;
            b[2] += g[2] * k;
          }
          return b;
        } : f; // cur: posição aberta e escuro da dobra em cada linha

      const w = Q.dobra * (cima ? liso(Q.entra[0], Q.entra[1], tt) * mis(1, Q.fim, liso(.74, .96, tt)) : Q.fim * liso(Q.passa, 0, j - 7) * (j < 14 ? 1 : 0));
      let naBeira = null;

      if (w > 0) { // ---- a pele de cima, num corte de cada coluna: a = altura a partir da dobra, z = para a frente

        const o = e(5),
          a4 = e(4),
          a6 = e(6),
          dl = Math.hypot(a6[0] - a4[0], a6[1] - a4[1]) || 1,
          dir = [(a6[0] - a4[0]) / dl, (a6[1] - a4[1]) / dl],
          pr = (b: any) => [(b[0] - o[0]) * dir[0] + (b[1] - o[1]) * dir[1], (b[1] - o[1]) * dir[0] - (b[0] - o[0]) * dir[1]],
          xy = (a: any, l = 0) => [o[0] + dir[0] * a - dir[1] * l, o[1] + dir[1] * a + dir[0] * l],
          fr: any = [];
        for (let r = 5; r <= 8.51; r += .1) {
          const b = e(r), [a, l] = pr(b);
          fr.push([a, b[2], l]);
        }

        const base = (a: any) => {
          let i = 1;
          while (i < fr.length - 1 && fr[i][0] < a) i++;
          const p: any = fr[i - 1], k: any = prende((a - p[0]) / ((fr[i][0] - p[0]) || 1), 0, 1);
          return p.map((x: any, y: any) => mis(x, fr[i][y], k));
        };

        const [a8] = pr(e(8)),
          z8 = e(8)[2],
          m0 = e(7.6),
          m1 = e(8.4),
          da = pr(m1)[0] - pr(m0)[0],
          dz = m1[2] - m0[2],
          dm = Math.hypot(da, dz) || 1,
          de = cima ? Q.sobe * rampa(tt, Q.sobeX) : 0,
          cz = Q.capuz * (cima ? liso(Q.capuzX[0], Q.capuzX[1], tt) : 1) - de,
          h = Q.fundo + de,
          zP = o[2] - Q.recua - .25 * de,
          zE = (cz < 0 ? base(-cz)[1] : o[2]) + Q.avanca,
          zD = zP - .4 * Q.fundo + .003,
          D = Math.hypot(a8 + cz, z8 - zE),
          ch = Q.cheia * mis(.40, 1, liso(-.03, .06, z8 - zE)),
          p1 = zE + ch,
          a2 = a8 - .40 * D * da / dm,
          z2 = z8 - .40 * D * dz / dm;

        naBeira = (r: any) => {
          if (r <= 1) return [...e(r).slice(0, 3), 0];
          if (r <= 4.4) {
            const k = 1 + (r - 1) * 4 / 3.4, b = e(k), su = de * liso(1.6, 5, k), l = Math.max(0, -cz - pr(b)[0] - su);
            return [b[0] + dir[0] * su, b[1] + dir[1] * su, b[2] - Q.recua * liso(2, 5, k) - .25 * su + Q.convexa * Math.sin(Math.PI * prende((k - 1) / 4, 0, 1)), .36 * Math.exp(-l / .0125)];
          }

          if (r <= 5) {
            const x = (r - 4.4) / .6;
            return [...xy(de + Q.fundo * x), zP - .4 * Q.fundo * x, mis(.75, 1, x)];
          }
          if (r <= 5.2) return [...xy(h), mis(zP - .4 * Q.fundo, zD, (r - 5) / .2), 1];

          if (r <= BEIRA) {
            const f = (r - 5.2) / (BEIRA - 5.2) * Math.PI / 2;
            return [...xy(h - (h + cz) * Math.sin(f)), zD + (zE - zD) * (1 - Math.cos(f)), mis(1, .36, liso(.35, 1, f / 1.5708))];
          }

          const x = (r - BEIRA) / (8 - BEIRA),
            f = Math.pow(x, .88),
            g = 1 - f,
            a = -cz * (g * g * g + 3 * g * g * f) + 3 * g * f * f * a2 + f * f * f * a8,
            z = g * g * g * zE + 3 * g * g * f * p1 + 3 * g * f * f * z2 + f * f * f * z8;
          return [...xy(a, base((a + cz) * a8 / (a8 + cz))[2]), z, .36 * Math.pow(1 - liso(0, .30, x), 1.4)];
        };
      }
      // ---- pálpebra de baixo: margem fina, rolinho sob os cílios e uma descida só até a bochecha

      const kL = cima ? 0 : Q.baixo * liso(-.02, .14, tt) * liso(.99, .82, tt), so = [0];
      let zt: any = null;
      if (!cima) {
        const R = (r: any) => 1 + r * 7.5;
        let ant = e(1);
        for (let i = 1; i <= 30; i++) {
          const b = e(R(i / 30));
          so.push(so[i - 1] + Math.hypot(b[0] - ant[0], b[1] - ant[1]));
          ant = b;
        }
        const S = so[30],
          z1 = e(1)[2],
          z9 = e(8.5)[2],
          m9 = prende((e(8.9)[2] - e(8.1)[2]) / (Math.hypot(e(8.9)[0] - e(8.1)[0], e(8.9)[1] - e(8.1)[1]) || 1), -.6, .6),
          dist = (r: any) => {
            const x = prende((r - 1) / 7.5, 0, 1) * 30, i = Math.min(29, Math.floor(x));
            return mis(so[i], so[i + 1], x - i);
          };
        zt = (r: any, z: any) => {
          const l = dist(r),
            x = l / S,
            x2 = x * x,
            x3 = x2 * x,
            alvo = (2 * x3 - 3 * x2 + 1) * z1 + (x3 - 2 * x2 + x) * S * -.22 + (3 * x2 - 2 * x3) * z9 + (x3 - x2) * S * m9;
          return mis(z, alvo, kL * liso(1, 1.7, r) * liso(8.5, 7.2, r)) + kL * (Q.rolo * GOTA(l - .021, .012) - Q.sulco * GOTA(l - .060, .014));
        };
      }

      const mg = mis(1, Q.margem, liso(0, .16, tt) * liso(1, .88, tt)),
        e0 = e(0),
        e1 = e(1),
        sobe = cima ? [0, 0] : [(e0[0] - e1[0]) * (1 - mg), (e0[1] - e1[1]) * (1 - mg)];

      for (const r of LIN) {
        const b = e(r);
        let p = [b[0], b[1], b[2], 0];
        if (naBeira) {
          const o = naBeira(r);
          p = p.map((x, i) => mis(x, o[i], w));
          p[3] = o[3] * w * (cima ? liso(.0, .26, tt) * (1 - .45 * liso(.52, .80, tt)) * (1 - .85 * liso(.80, 1, tt)) : .12);
        }
        if (!cima) {
          const k = r <= 1 ? r : 1 - liso(1, 4, r);
          p[0] += sobe[0] * k;
          p[1] += sobe[1] * k;
          if (r > 1) p[2] = zt(r, p[2]);
        }
        cur.push(p);
      }
      // ---- fechado: a pele que estava na dobra se reparte por cima do globo, sem esticar um pedaço só

      const i1 = LIN.indexOf(1), i2 = LIN.indexOf(BEIRA), ac = [0];
      let cf: any = null;
      if (cima) {
        for (let i = 1; i < NL; i++) ac.push(ac[i - 1] + Math.hypot(...[0, 1, 2].map(j => cur[i][j] - cur[i - 1][j])));
        const L: any = [], l: any = [0];
        for (let i = 0; i <= 60; i++) {
          L.push(e(mis(1, 5.2, i / 60)).slice(3, 6));
          if (i) l.push(l[i - 1] + Math.hypot(...[0, 1, 2].map(j => L[i][j] - L[i - 1][j])));
        }
        cf = (f: any) => {
          const x = f * l.at(-1);
          let i = 1;
          while (i < 60 && l[i] < x) i++;
          const k = prende((x - l[i - 1]) / ((l[i] - l[i - 1]) || 1), 0, 1);
          return [0, 1, 2].map(j => mis(L[i - 1][j], L[i][j], k));
        };
        cf.l = l.at(-1);
      }

      LIN.forEach((r, i) => {
        const b = e(r), v = q++, A: any = cur[i];
        let F;
        if (cima) F = r <= 1 ? b.slice(3, 6) : r <= BEIRA ? cf(((s, S) => {
          const u = s / S, q = Math.max(1, cf.l / S);
          return u * (1 + (q - 1) * Math.pow(u, 1.4)) / q;
        })(ac[i] - ac[i1], (ac[i2] - ac[i1]) || 1)) : e(mis(5.2, 8, (r - BEIRA) / (8 - BEIRA))).slice(3, 6); else F = [A[0] + b[3] - b[0], A[1] + b[4] - b[1], A[2] + b[5] - b[2]];

        for (let j = 0; j < 3; j++) {
          P[v * 3 + j] = A[j] * I;
          K[v * 3 + j] = (F[j] - A[j]) * I;
        }
        U[v * 2] = b[6];
        U[v * 2 + 1] = b[7];
        for (let j = 0; j < 4; j++) M[v * 4 + j] = Math.round(prende(b[8 + j], 0, 255));
        O[v * 4] = r;
        O[v * 4 + 1] = tt;
        O[v * 4 + 2] = lado;
        O[v * 4 + 3] = A[3];
      });
    }
    // coluna dos vértices antigos, para a pintura seguir sem emenda

    for (let k = 0; k <= 24; k++) g[k]?.forEach((v: any, c: any) => {
      const { tt, lado } = coluna(c / 2);
      O[v * 4 + 1] = tt;
      O[v * 4 + 2] = lado;
    });
    // ---- faces, com emenda de 56 para 112 colunas nas duas beiras

    const V = (l: any, C: any) => ini + ((C + NC) % NC) * NL + l, face = (a: any, b: any, c: any) => s > 0 ? tri.push(a, b, c) : tri.push(a, c, b);
    for (let C = 0; C < NC; C++) for (let l = 0; l < NL - 1; l++) {
      const a = V(l, C), b = V(l, C + 1), c = V(l + 1, C + 1), d = V(l + 1, C);
      face(a, b, c);
      face(a, c, d);
    }

    for (let c = 0; c < 56; c++) {
      const a = g[5][c], b = g[5][(c + 1) % 56], x = V(0, c * 2), y = V(0, c * 2 + 1), z = V(0, c * 2 + 2);
      face(a, y, x);
      face(a, b, y);
      face(b, z, y);
      const A = g[23][c], B = g[23][(c + 1) % 56], X = V(NL - 1, c * 2), Y = V(NL - 1, c * 2 + 1), Z = V(NL - 1, c * 2 + 2);
      face(A, X, Y);
      face(A, Y, B);
      face(B, Y, Z);
    }
    // ---- beiras para os cílios, a sombra no globo e o canto de dentro

    const claro = LIN.indexOf(6.05);
    for (let C = 0; C < NC; C++) for (let l = 0; l < NL; l++) DE[ini - n0 + C * NL + l] = LIN[l] > 4.4 && l < claro ? claro - l : 0;

    const i1 = LIN.indexOf(1),
      fila = (cs: any, l: any) => [0, 1].map(f => cs.map((C: any) => {
        const v = V(l, C);
        return [0, 1, 2].map(j => P[v * 3 + j] + (f ? K[v * 3 + j] : 0));
      })),
      cs = [],
      bs = [];
    for (let C = 88; C <= 140; C++) cs.push(C % NC);
    for (let C = 88; C >= 28; C--) bs.push(C);
    bordas[s > 0 ? 'E' : 'D'] = { cima: fila(cs, i1), cimaI: fila(cs, 0), baixo: fila(bs, i1), baixoI: fila(bs, 0) };
  }

  const raiz = (f: any) => {
    const o: any = {};
    for (const l of ['E', 'D']) for (const n of ['cima', 'baixo']) o[n + l] = [Array.from({ length: 24 }, (_, k) => em(bordas[l][n][f], .02 + .97 * k / 23))];
    return o;
  };

  return { pos: P, pisca: K, uv: U, mas: M, idx: Uint32Array.from(tri), olho: O, cilios: raiz(0), ciliosFechados: raiz(1), bordas, n0, DE };
}
/** ponto a uma fração do comprimento da linha */

function em(L: any, t: any) {
  const ac = L.ac ??= L.reduce((a: any, p: any, i: any) => {
    a.push(i ? a[i - 1] + Math.hypot(...[0, 1, 2].map(j => p[j] - L[i - 1][j])) : 0);
    return a;
  }, []),
    x = prende(t, 0, 1) * ac.at(-1);
  let i = 1;
  while (i < L.length - 1 && ac[i] < x) i++;
  const k = prende((x - ac[i - 1]) / ((ac[i] - ac[i - 1]) || 1), 0, 1);
  return [0, 1, 2].map(j => mis(L[i - 1][j], L[i][j], k));
}

const rampa = (x: any, p: any) => {
  if (x <= p[0][0]) return p[0][1];
  for (let i = 1; i < p.length; i++) if (x <= p[i][0]) return mis(p[i - 1][1], p[i][1], liso(0, 1, (x - p[i - 1][0]) / (p[i][0] - p[i - 1][0])));
  return p.at(-1)[1];
};
/** Cílios presos às beiras: saem para a frente e só depois sobem; as pontas se juntam em feixes desiguais. Raiz, meio e ponta com o olho aberto e, em `f`, com o olho fechado. */

export function ciliosDaBeira(bo: any, r: any, { n = 1, l = 1, g = 1, b = 1, gb = 1, tufo = 1, sobe = 1, leque = 0 } = {}) {
  const out: any = []; /* leque: 0 = comprimento quase igual; 1 = curtos perto do nariz e longos só no terço de fora */

  const dir: any = {
    cima: {
      x: [[.06, -.42], [.25, -.18], [.48, .05], [.75, .42], [.97, .86]],
      y: [[.06, .46], [.30, .66], [.55, .66], [.80, .52], [.97, .24]],
      z: [[.06, .42], [.45, .74], [.75, .68], [.97, .44]],
      c: [[.03, mis(.030, .026, leque)], [.12, mis(.056, .038, leque)], [.32, mis(.088, .062, leque)], [.58, mis(.106, .090, leque)], [.82, .122], [.97, mis(.098, .106, leque)]]
    }, baixo: {
      x: [[.10, -.22], [.45, .10], [.75, .46], [.97, .86]],
      y: [[.10, -.66], [.60, -.70], [.97, -.44]],
      z: [[.10, .40], [.60, .52], [.97, .36]],
      c: [[.10, .020], [.35, .034], [.68, .050], [.90, .046], [.98, .034]]
    }
  };

  for (const lado of ['E', 'D']) {
    const s = lado === 'E' ? 1 : -1;
    for (const onde of ['cima', 'baixo']) {
      const c = onde === 'cima',
        D = dir[onde],
        ab = bo[lado][onde][0],
        fe = bo[lado][onde][1],
        dn = bo[lado][onde + 'I'],
        N = Math.round((c ? mis(30, 19, tufo) : 33) * (c ? n : mis(1, n, .5))),
        passo = 1 / N;
      let falha = 0;

      const fio = (t: any, tp: any, comp: any, gr: any, curva: any) => {
        t = prende(t, .015, .985);
        const k = (c ? .14 : .10) * r(),
          ponto = (L: any, Li: any) => {
            const a = em(L, t), i = em(Li, t);
            return a.map((x, j) => mis(x, i[j], k));
          },
          faz = (f: any) => {
            const raiz = (ponto as any)(f ? fe : ab, dn[f], f),
              x = rampa(tp, D.x),
              y = rampa(tp, D.y) * (c ? sobe : 1),
              z = c && sobe !== 1 ? Math.sqrt(Math.max(.05, 1 - x * x - y * y)) : rampa(tp, D.z),
              L = comp * I,
              v = (a: any, q: any, o: any) => [raiz[0] + s * L * a, raiz[1] + L * q, raiz[2] + L * o];
            if (!c) return { raiz, meio: v(x * .42, y * .30, z * .85), ponta: v(x, y, z * (1 - curva * .2)) };
            return f ? { raiz, meio: v(x * .40, -.36, .46), ponta: v(x * .90, -.44 + curva * .10, .90) } : { raiz, meio: v(x * .34, -.02, z * .80), ponta: v(x * (1 + curva * .15), y * (1 + curva * .12), z) };
          };
        out.push({ ...faz(0), f: faz(1), grosso: gr, cima: c });
      };

      for (let q = 0; q < N; q++) {
        const t0 = (q + .5 + (r() - .5) * .7) * passo, sorte = r();
        if (c ? t0 < .035 : t0 < .10) continue;
        if (!c) {
          if (falha < 1 && r() < .10) {
            falha++;
            continue;
          }
          falha = 0;
        }
        const base = rampa(t0, D.c) * (c ? l : b * mis(1, l, .4)),
          longo = c ? mis(mis(.74, .62, leque), 1.14, Math.pow(sorte, .8)) : mis(.62, 1.30, sorte),
          k = c ? Math.round(mis(3.2, 6, tufo) + (r() - .5) * 2.4) : 1 + Math.floor(r() * 2.7),
          pende = (r() - .5) * (c ? mis(.085, .050, tufo) : .12),
          junta = c ? mis(mis(.10, .55, r()), mis(-.10, .16, r()), tufo) : mis(.10, .55, r());

        for (let i = 0; i < k; i++) {
          const u = k > 1 ? i / (k - 1) * 2 - 1 : 0, t = t0 + (u * .62 + (r() - .5) * .4) * passo;
          fio(t, t0 + pende + u * passo * junta * 1.2, base * longo * (1 - (c ? mis(.24, .34, tufo) : .24) * Math.pow(Math.abs(u), 1.5)) * mis(.86, 1.04, r()), (c ? mis(.00088, .00140, tufo) * g : .00082 * gb) * mis(.80, 1.15, r()), r() - .5);
        }

        if (c) for (let i = 0; i < 5; i++) {
          const t = t0 + ((i + .5) / 5 - .5 + (r() - .5) * .2) * passo;
          fio(t, t + (r() - .5) * .05, base * mis(.20, .52, r()), .00095 * g, r() - .5);
        }
      }
    }
  }

  return out;
}
