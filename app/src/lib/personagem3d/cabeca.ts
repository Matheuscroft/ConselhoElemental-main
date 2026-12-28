/* eslint-disable prefer-const, @typescript-eslint/no-unused-vars */

import * as T from 'three';
import { men, soma, esc, cz, un, tam, mis, prende, liso, rampa } from './base';

import { esculpeOlhos } from './palpebra';
import { banco } from './dados';

const GR = Math.PI / 180, B = [0, -2.55, -.78], BA = 72, BO = 144;

function mapaDoCorpo(P: any, I: any, teto = -1.36) {
  const m = new Float32Array(BA * BO),
    poe = (x: any, y: any, z: any) => {
      const d = [x - B[0], y - B[1], z - B[2]],
        r = tam(d),
        a = Math.floor((1 - Math.asin(prende(d[1] / r, -1, 1)) / GR / 90) * .5 * BA * 1),
        b = Math.floor(((Math.atan2(d[0], d[2]) / Math.PI / 2 + 1) % 1) * BO) % BO;
      const i = prende(a, 0, BA - 1) * BO + b;
      if (r > m[i]) m[i] = r;
    };

  for (let k = 0; k < I.length; k += 3) {
    const [a, b, c] = [I[k] * 3, I[k + 1] * 3, I[k + 2] * 3];
    if (Math.max(P[a + 1], P[b + 1], P[c + 1]) > teto) continue;
    for (let u = 0; u <= 3; u++) for (let v = 0; v <= 3 - u; v++) {
      const w = 3 - u - v;
      poe((P[a] * u + P[b] * v + P[c] * w) / 3, (P[a + 1] * u + P[b + 1] * v + P[c + 1] * w) / 3, (P[a + 2] * u + P[b + 2] * v + P[c + 2] * w) / 3);
    }
  }

  for (let q = 0; q < 30; q++) {
    const c = m.slice();
    for (let a = 0; a < BA; a++) for (let b = 0; b < BO; b++) if (!c[a * BO + b]) {
      let s = 0, n = 0;
      for (const [x, y] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const A = a + x;
        if (A < 0 || A >= BA) continue;
        const w = c[A * BO + (b + y + BO) % BO];
        if (w) {
          s += w;
          n++;
        }
      }
      if (n) m[a * BO + b] = s / n;
    }
  }

  let f = m;
  for (let q = 0; q < 3; q++) {
    const c = f.slice();
    for (let a = 1; a < BA - 1; a++) for (let b = 0; b < BO; b++) {
      let s = 0;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) s += c[(a + i) * BO + (b + j + BO) % BO];
      f[a * BO + b] = Math.max(c[a * BO + b] * .0 + s / 9, 0);
    }
  }

  return (az: any, el: any) => {
    let a = prende((1 - el / 90) * .5 * BA - .5, 0, BA - 1.001), b = ((az / 360 + 1) % 1) * BO - .5;
    if (b < 0) b += BO;
    const a0 = Math.floor(a), b0 = Math.floor(b) % BO, fa = a - a0, fb = b - Math.floor(b), b1 = (b0 + 1) % BO;
    return mis(mis(f[a0 * BO + b0], f[a0 * BO + b1], fb), mis(f[(a0 + 1) * BO + b0], f[(a0 + 1) * BO + b1], fb), fa);
  };
}

/** Malha do rosto escolhido, com normais sem costura e o que o resto precisa saber dela. */

export function cabeca(nome: any, testa = 0, palp = {}) {

  const R = banco().rostos[nome];
  let I = R.info,
    pos = R.pos.slice(),
    pisca = R.pisca.slice(),
    idx = Uint32Array.from(banco().indice),
    mas = banco().mascara.slice(),
    uv = banco().uv.slice(),
    olho = null,
    desvio: any = null;
  if (palp) {
    const e = esculpeOlhos({ pos, pisca, uv, mas, idx }, I, palp);
    ({ pos, pisca, uv, mas, idx, olho } = e);
    desvio = [e.DE, e.n0];
    I = { ...I, cilios: e.cilios, ciliosFechados: e.ciliosFechados, bordas: e.bordas };
  }
  const n = pos.length / 3;
  olho ??= Float32Array.from({ length: n * 4 }, (_, i) => i % 4 ? 0 : 10);
  /* a linha da testa desce (em dm) sem mexer na têmpora nem na nuca */

  if (testa) for (let i = 0; i < n; i++) {
    const w = liso(.34, .58, pos[i * 3 + 1]) * liso(-.62, -.24, pos[i * 3 + 2]);
    if (w > 0) mas[i * 4] = prende(mas[i * 4] + 306 * testa * w, 0, 255);
  }

  const geo = new T.BufferGeometry();
  geo.setIndex(new T.BufferAttribute(idx, 1));
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
  geo.setAttribute('aMas', new T.BufferAttribute(mas, 4, true));
  geo.setAttribute('aPisca', new T.BufferAttribute(pisca, 3));
  geo.setAttribute('aOlho', new T.BufferAttribute(olho, 4));
  geo.computeVertexNormals();

  const no = geo.attributes.normal.array, mapa = new Map();
  for (let i = 0; i < n; i++) {
    const k = Math.round(pos[i * 3] * 5e3) + ',' + Math.round(pos[i * 3 + 1] * 5e3) + ',' + Math.round(pos[i * 3 + 2] * 5e3);
    const l = mapa.get(k);
    if (l) l.push(i); else mapa.set(k, [i]);
  }

  for (const l of mapa.values()) if (l.length > 1) {
    let a = 0, b = 0, c = 0;
    for (const i of l) {
      a += no[i * 3];
      b += no[i * 3 + 1];
      c += no[i * 3 + 2];
    }
    const t = Math.hypot(a, b, c) || 1;
    for (const i of l) {
      no[i * 3] = a / t;
      no[i * 3 + 1] = b / t;
      no[i * 3 + 2] = c / t;
    }
  }

  { /* normal da pele com o olho fechado: a dobra aberta e a pálpebra esticada têm a luz certa na piscada */
    const pf = pos.map((x, i) => x + pisca[i]), g = new T.BufferGeometry();
    g.setIndex(geo.index);
    g.setAttribute('position', new T.BufferAttribute(pf, 3));
    g.computeVertexNormals();
    const a = g.attributes.normal.array, f = new Int8Array(n * 4);
    for (let i = 0; i < n; i++) {
      const m = pisca[i * 3] || pisca[i * 3 + 1] || pisca[i * 3 + 2];
      for (let j = 0; j < 3; j++) f[i * 4 + j] = Math.round((m ? a[i * 3 + j] : no[i * 3 + j]) * 127);
    }
    if (desvio) for (let i: any = desvio[1]; i < n; i++) f[i * 4 + 3] = desvio[0][i - desvio[1]];
    geo.setAttribute('aNF', new T.BufferAttribute(f, 4, true));
    g.dispose();
  }

  const v = (i: any) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], vn = (i: any) => [no[i * 3], no[i * 3 + 1], no[i * 3 + 2]];
  // --- distância até o corpo: esfera por direção na cabeça, cilindro por altura no pescoço e nos ombros
  /* quando o rosto afina o pescoço (queixo18), o cabelo continua caindo sobre o volume de antes: o corte aprovado não muda */

  const Q = I.pescoco, cheio = Q ? Float32Array.from(pos) : pos;
  if (Q) for (let i = 0; i < n; i++) {
    const u = .62, x = pos[i * 3] / u, y = pos[i * 3 + 1] / u, z = pos[i * 3 + 2] / u, w = liso(Q.y0, Q.y1, y) * liso(Q.y3, Q.y2, y);
    if (w <= 0) continue;
    cheio[i * 3] = x / (1 - Q.fino * w * liso(Q.zf, Q.zf - .25, z)) * u;
    if (z < Q.eixo) cheio[i * 3 + 2] = (Q.eixo + (z - Q.eixo) / (1 - Q.finoZ * w)) * u;
  }
  const vc = (i: any) => [cheio[i * 3], cheio[i * 3 + 1], cheio[i * 3 + 2]];

  const C = [0, .1, -.72], LA = 64, LO = 128, Y0 = -3.2, Y1 = .2, HY = 56, eixo = (y: any) => mis(-.8, -.72, prende((y + 1.6) / 1.2));

  const tapa = (m: any, H: any) => {
    for (let k = 0; k < 24; k++) {
      let falta = 0;
      const c = m.slice();
      for (let a = 0; a < H; a++) for (let b = 0; b < LO; b++) if (!c[a * LO + b]) {
        let s = 0, q = 0;
        for (const [x, y] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
          const A = a + x;
          if (A < 0 || A >= H) continue;
          const w = c[A * LO + (b + y + LO) % LO];
          if (w) {
            s += w;
            q++;
          }
        }
        if (q) m[a * LO + b] = s / q; else falta++;
      }
      if (!falta) break;
    }
  };

  const volume = (P: any, q: any) => {
    const esfera = new Float32Array(LA * LO),
      cil = new Float32Array(HY * LO),
      marca = (p: any) => {
        if (p[1] > -1.3) {
          const d = men(p, C),
            r = tam(d),
            a = Math.min(LA - 1, Math.floor(Math.acos(d[1] / r) / Math.PI * LA)),
            b = Math.floor(((Math.atan2(d[0], d[2]) / Math.PI / 2 + 1) % 1) * LO) % LO;
          if (r > esfera[a * LO + b]) esfera[a * LO + b] = r;
        }
        if (p[1] < Y1 && p[1] > Y0) {
          const dz = p[2] - eixo(p[1]),
            r = Math.hypot(p[0], dz),
            h = Math.floor((p[1] - Y0) / (Y1 - Y0) * HY),
            b = Math.floor(((Math.atan2(p[0], dz) / Math.PI / 2 + 1) % 1) * LO) % LO;
          if (r > cil[h * LO + b]) cil[h * LO + b] = r;
        }
      };

    for (let k = 0; k < idx.length; k += 3) {
      const a = q(idx[k]), b = q(idx[k + 1]), c = q(idx[k + 2]);
      marca(a);
      marca(esc(soma(soma(a, b), c), 1 / 3));
      marca(esc(soma(a, b), .5));
      marca(esc(soma(b, c), .5));
    }
    tapa(esfera, LA);
    tapa(cil, HY);
    return { esfera, cil, corpo: mapaDoCorpo(P, idx) };
  };

  let zOrelha = -9;
  for (let i = 0; i < n; i++) if (mas[i * 4 + 2] > 20 && pos[i * 3 + 1] > -.42 && pos[i * 3 + 1] < .10 && pos[i * 3] > .4) zOrelha = Math.max(zOrelha, pos[i * 3 + 2]);

  const VF = volume(cheio, vc), VP = Q ? volume(pos, v) : VF;

  const cranio = new Float32Array(LA * LO);
  for (let k = 0; k < idx.length; k += 3) {
    const [i, j, l] = [idx[k], idx[k + 1], idx[k + 2]];
    if (Math.max(mas[i * 4 + 2], mas[j * 4 + 2], mas[l * 4 + 2]) > 40) continue;
    const a = vc(i), b = vc(j), c = vc(l);
    if (a[1] < -1.2) continue;
    for (const p of [a, b, c, esc(soma(soma(a, b), c), 1 / 3)]) {
      const d = men(p, C),
        r = tam(d),
        y = Math.min(LA - 1, Math.floor(Math.acos(d[1] / r) / Math.PI * LA)),
        x = Math.floor(((Math.atan2(d[0], d[2]) / Math.PI / 2 + 1) % 1) * LO) % LO;
      if (r > cranio[y * LO + x]) cranio[y * LO + x] = r;
    }
  }
  tapa(cranio, LA);

  for (let q = 0; q < 3; q++) {
    const c = cranio.slice();
    for (let a = 0; a < LA; a++) for (let b = 0; b < LO; b++) {
      let s = 0;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) s += c[prende(a + i, 0, LA - 1) * LO + (b + j + LO) % LO];
      cranio[a * LO + b] = s / 9;
    }
  }

  const amostra = (m: any, H: any, a: any, b: any) => {
    a = prende(a - .5, 0, H - 1.001);
    b = (b - .5 + LO) % LO;
    const a0 = Math.floor(a), b0 = Math.floor(b), fa = a - a0, fb = b - b0, b1 = (b0 + 1) % LO;
    return mis(mis(m[a0 * LO + b0], m[a0 * LO + b1], fb), mis(m[(a0 + 1) * LO + b0], m[(a0 + 1) * LO + b1], fb), fa);
  };

  const corpo = VF.corpo;
  let pano = 0;
  let capa: any = null;
  const espPano = (el: any) => pano ? mis(.17, .36, liso(38, 60, el)) : 0;

  const distCorpo = (p: any) => {
    const d = men(p, B), r = tam(d) || 1e-6, el = Math.asin(d[1] / r) / GR, az = Math.atan2(d[0], d[2]) / GR;
    const R = corpo(az, el) + espPano(el);
    return r - (capa ? Math.max(R, mis(capa(az, el) + .02, R, liso(58, 72, el))) : R);
  };

  const cabecaDe = ({ esfera, cil }: any) => (p: any) => {
    const d = men(p, C),
      r = tam(d) || 1e-6,
      e = r - amostra(esfera, LA, Math.acos(prende(d[1] / r, -1, 1)) / Math.PI * LA, ((Math.atan2(d[0], d[2]) / Math.PI / 2 + 1) % 1) * LO);
    const w = liso(-.75, -1.15, p[1]);
    if (w <= 0) return e;
    const dz = p[2] - eixo(p[1]),
      q = Math.hypot(p[0], dz),
      c = q - amostra(cil, HY, (prende(p[1], Y0 + .01, Y1 - .01) - Y0) / (Y1 - Y0) * HY, ((Math.atan2(p[0], dz) / Math.PI / 2 + 1) % 1) * LO);
    return mis(e, c * .8, w);
  },
    distCabeca = cabecaDe(VF);

  const dist = (p: any) => {
    if (p[1] > -1.05) return distCabeca(p);
    const b = distCorpo(p);
    return p[1] < -1.5 ? b : Math.min(b, distCabeca(p));
  };

  const fora = (p: any) => {
    const e = .05,
      g = [
        dist([p[0] + e, p[1], p[2]]) - dist([p[0] - e, p[1], p[2]]),
        dist([p[0], p[1] + e, p[2]]) - dist([p[0], p[1] - e, p[2]]),
        dist([p[0], p[1], p[2] + e]) - dist([p[0], p[1], p[2] - e])
      ];
    return un(g);
  };
  /** Sorteia pontos na pele: `peso(p,n,mascara)` 0..1 diz quanto cada lugar recebe. Espalha com distância mínima quando pedida. */

  const semear = (r: any, quantos: any, peso: any, junto = 0) => {
    const tr = [], ac = [];
    let at = 0;
    for (let k = 0; k < idx.length; k += 3) {
      const [a, b, c] = [idx[k], idx[k + 1], idx[k + 2]],
        A = v(a),
        B = v(b),
        D = v(c),
        m = [0, 1, 2, 3].map(j => (mas[a * 4 + j] + mas[b * 4 + j] + mas[c * 4 + j]) / 765),
        meio = esc(soma(soma(A, B), D), 1 / 3),
        w = peso(meio, vn(a), m);
      if (w <= 0) continue;
      at += w * tam(cz(men(B, A), men(D, A))) / 2;
      tr.push(k);
      ac.push(at);
    }

    if (!tr.length) return [];
    const out = [], cel = new Map(), ch = (x: any, y: any, z: any) => x + ',' + y + ',' + z;
    let tent = 0;
    while (out.length < quantos && tent < quantos * (junto ? 14 : 3)) {
      tent++;
      const x = r() * at;
      let l = 0, h = ac.length - 1;
      while (l < h) {
        const q = l + h >> 1;
        if (ac[q] < x) l = q + 1; else h = q;
      }
      const k = tr[l], a = idx[k], b = idx[k + 1], c = idx[k + 2];
      let u = r(), w = r();
      if (u + w > 1) {
        u = 1 - u;
        w = 1 - w;
      }
      const t = 1 - u - w,
        mi = (f: any, _q?: any) => {
          const A = f(a), B = f(b), D = f(c);
          return A.map((e: any, j: any) => e * t + B[j] * u + D[j] * w);
        },
        p = mi(v);
      if (junto) {
        const X = Math.floor(p[0] / junto), Y = Math.floor(p[1] / junto), Z = Math.floor(p[2] / junto);
        let ruim = false;
        for (let i = -1; i <= 1 && !ruim; i++) for (let j = -1; j <= 1 && !ruim; j++) for (let m = -1; m <= 1 && !ruim; m++) {
          const q = cel.get(ch(X + i, Y + j, Z + m));
          if (q) for (const o of q) if (tam(men(o, p)) < junto) {
            ruim = true;
            break;
          }
        }
        if (ruim) continue;
        const q = ch(X, Y, Z);
        if (cel.has(q)) cel.get(q).push(p); else cel.set(q, [p]);
      }

      const m = [0, 1, 2, 3].map(j => (mas[a * 4 + j] * t + mas[b * 4 + j] * u + mas[c * 4 + j] * w) / 255);
      out.push({ p, n: un(mi(vn)), m });
    }
    return out;
  };
  // altura da pele vista de frente (para óculos, sobrancelha e barba)

  const GX = 200, GY = 260, gx = -1, gy = -1.6, gw = 2, gh = 2.6, frente = new Float32Array(GX * GY).fill(-9);
  for (let k = 0; k < idx.length; k += 3) {
    const A = v(idx[k]), B = v(idx[k + 1]), D = v(idx[k + 2]);
    if (A[2] < -1 && B[2] < -1) continue;
    const s = (q: any) => [(q[0] - gx) / gw * GX, (q[1] - gy) / gh * GY],
      a = s(A),
      b = s(B),
      c = s(D),
      ar = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (Math.abs(ar) < 1e-9) continue;
    const x0 = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]))),
      x1 = Math.min(GX - 1, Math.floor(Math.max(a[0], b[0], c[0]))),
      y0 = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]))),
      y1 = Math.min(GY - 1, Math.floor(Math.max(a[1], b[1], c[1])));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const u = ((b[0] - x) * (c[1] - y) - (b[1] - y) * (c[0] - x)) / ar, w = ((c[0] - x) * (a[1] - y) - (c[1] - y) * (a[0] - x)) / ar, q = 1 - u - w;
      if (u < 0 || w < 0 || q < 0) continue;
      const z = u * A[2] + w * B[2] + q * D[2];
      if (z > frente[y * GX + x]) frente[y * GX + x] = z;
    }
  }

  const zPele = (x: any, y: any) => {
    const X = prende((x - gx) / gw * GX, 0, GX - 1.001),
      Y = prende((y - gy) / gh * GY, 0, GY - 1.001),
      a = Math.floor(X),
      b = Math.floor(Y),
      fx = X - a,
      fy = Y - b,
      q = (i: any, j: any) => {
        const z = frente[j * GX + i];
        return z < -8 ? -.9 : z;
      };
    return mis(mis(q(a, b), q(a + 1, b), fx), mis(q(a, b + 1), q(a + 1, b + 1), fx), fy);
  };
  // coordenadas da cabeça: azimute (0 = frente, 90 = lado +x), elevação e altura sobre a pele. Um corte escrito assim serve em qualquer rosto.

  const G = Math.PI / 180,
    dir = (az: any, el: any) => [Math.sin(az * G) * Math.cos(el * G), Math.sin(el * G), Math.cos(az * G) * Math.cos(el * G)];

  let LC = 0;
  for (let i = 0; i < n; i++) {
    const x = Math.abs(pos[i * 3]), y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    if (y > .25 && z < -.3 && z > -1.2 && x > LC) LC = x;
  }
  LC += .045;

  const raio = (az: any, el: any) => {
    const d = dir(az, el),
      elip = amostra(cranio, LA, Math.acos(prende(d[1], -1, 1)) / Math.PI * LA, ((Math.atan2(d[0], d[2]) / Math.PI / 2 + 1) % 1) * LO),
      w = liso(-14, -34, el);
    if (w <= 0) return elip;
    let a = .3, b = 2.2;
    for (let k = 0; k < 22; k++) {
      const m = (a + b) / 2;
      if (dist(soma(C, d, m)) > 0) b = m; else a = m;
    }
    return mis(elip, (a + b) / 2, w);
  };

  const ponto = (az: any, el: any, h = 0) => soma(C, dir(az, el), raio(az, el) + h);
  /** altura no rosto de referência: barba e bigode são desenhados nele e acompanham boca, queixo e nariz de cada um */

  const mk = I.marcos,
    tabY = [[mk.mento, -1.126], [mk.vinco, -.892], [mk.labioBaixo, -.830], [mk.estomio, -.672], [mk.cupido, -.634], [mk.columela, -.488], [0, 0]],
    noMolde = (p: any) => [p[0], p[1] < mk.mento ? p[1] - mk.mento - 1.126 : p[1] > 0 ? p[1] : rampa(p[1], tabY), p[2]];
  /* onde o nariz termina em cada coluna: o ponto mais baixo que ainda olha para baixo. O bigode nasce dali para baixo, seja qual for o nariz. */

  const PN = .02, fimN = new Float32Array(12).fill(9);
  for (let i = 0; i < n; i++) {
    const x = Math.abs(pos[i * 3]), y = pos[i * 3 + 1];
    if (x > .235 || y > -.34 || y < -.50 || pos[i * 3 + 2] < .22 || no[i * 3 + 1] > -.42) continue;
    for (let k = 0; k < 12; k++) if (Math.abs(x - k * PN) < .014) fimN[k] = Math.min(fimN[k], y);
  }

  const noNariz = (p: any) => {
    const x = Math.abs(p[0]) / PN;
    if (x >= 11 || p[1] < -.56) return false;
    const k = Math.floor(x), a = fimN[k], b = fimN[k + 1];
    if (a > 8 && b > 8) return false;
    return p[1] > (a > 8 ? b : b > 8 ? a : mis(a, b, x - k)) - .004;
  };

  return {
    zOrelha,
    noNariz,
    largo: LC,
    noMolde,
    nome,
    geo,
    info: I,
    C,
    B,
    corpo: VP.corpo,
    distPele: cabecaDe(VP),
    vestida: (v: any) => { pano = v ? 1 : 0; },
    cobre: (P: any, I: any) => { capa = mapaDoCorpo(P, I, -.6); },
    dist,
    distCabeca,
    fora,
    semear,
    zPele,
    v,
    vn,
    idx,
    n,
    ponto,
    raio
  };

}
