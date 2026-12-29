 

import * as T from 'three';
import { materia } from './materia';
import { mis, prende, un, soma, esc, men, tam, cz, ruido1 } from './base';
import { gala, calice } from './traje';
/* Roupa de busto sem molde pronto: um mapa do corpo visto de dentro do peito (direção → raio) e camadas de pano por cima dele. */

const G = Math.PI / 180;

const dir = (az: any, el: any) => [Math.sin(az * G) * Math.cos(el * G), Math.sin(el * G), Math.cos(az * G) * Math.cos(el * G)];

export function vestirRoupa(ctx: any, conta: any) {
  const { cab, u, gira, pecas, op, linear } = ctx,
    B = cab.B,
    R = cab.corpo,
    r0 = (az: any, el: any) => R(az, el),
    P = (az: any, el: any, h: any) => soma(B, dir(az, el), r0(az, el) + h);
  const o: any = op.roupa, pano = { p: [], i: [] };

  const poe = (M: any, mat: any) => {
    let g = M.geo();
    if (!mat.solto) { /* a face de fora olha para fora do corpo; a luz ambiente depende disso */
      const a = g.attributes.position.array, n = g.attributes.normal.array;
      let q = 0;
      for (let i = 0; i < a.length; i += 3) q += n[i] * (a[i] - B[0]) + n[i + 1] * (a[i + 1] - B[1]) + n[i + 2] * (a[i + 2] - B[2]);
      if (mat.dentro ? q > 0 : q < 0) {
        for (let i = 0; i < M.i.length; i += 3) {
          const t = M.i[i];
          M.i[i] = M.i[i + 1];
          M.i[i + 1] = t;
        }
        g = M.geo();
      }
    }
    if (mat.oculto) { /* só serve de apoio para o cabelo */
      const k: any = pano.p.length / 3;
      for (const x of (g.attributes.position.array as any)) (pano.p as any).push(x);
      for (const x of (g.index.array as any)) (pano.i as any).push(x + k);
      g.dispose();
      return null;
    }
    if (mat.corta) {
      const a = g.attributes.position.array, x = g.index.array, f = [];
      for (let i = 0; i < x.length; i += 3) if (!mat.corta(a[x[i] * 3], a[x[i] * 3 + 1], a[x[i] * 3 + 2])) f.push(x[i], x[i + 1], x[i + 2]);
      if (mat.cobre) {
        const k: any = pano.p.length / 3;
        for (const v of (a as any)) (pano.p as any).push(v);
        for (const v of (x as any)) (pano.i as any).push(v + k);
        mat = { ...mat, cobre: 0 };
      }
      g.setIndex(f);
    }
    const m = new T.Mesh(g, materia(u, mat));
    m.frustumCulled = false;
    m.userData.corpo = mat.corpo ? 1 : 0;
    gira.add(m);
    if (mat.cobre) {
      const k: any = pano.p.length / 3;
      for (const x of (g.attributes.position.array as any)) (pano.p as any).push(x);
      for (const x of (g.index.array as any)) (pano.i as any).push(x + k);
    }
    pecas.push({ m, p: g.attributes.position.array, n: g.attributes.normal.array, corpo: !!mat.corpo });
    conta.roupa = (conta.roupa || 0) + g.index.count / 3;
    return m;
  };

  const ang = (p: any) => {
    const d = men(p, B), r = tam(d);
    return [Math.atan2(d[0], d[2]) / G, Math.asin(d[1] / r) / G, r];
  };

  const empurra = (p: any, h: any) => {
    const [az, el, r] = ang(p), m = r0(az, el) + h;
    return r < m ? soma(B, esc(men(p, B), m / r)) : p;
  };
  // pescoço: raio do pescoço por azimute numa altura, medido no próprio corpo

  const pesc = (az: any, y: any) => {
    let a = .2, b = 1.6;
    const ex = [0, y, mis(-.8, -.72, prende((y + 1.6) / 1.2))], d = [Math.sin(az * G), 0, Math.cos(az * G)];
    for (let k = 0; k < 18; k++) {
      const m = (a + b) / 2;
      if (cab.distPele(soma(ex, d, m)) > 0) b = m; else a = m;
    }
    return [ex, d, (a + b) / 2];
  };

  const fora = (az: any, el: any) => {
    const e = 2, a = P(az - e, el, 0), b = P(az + e, el, 0), c = P(az, el - e, 0), d = P(az, el + e, 0);
    return un(cz(men(b, a), men(d, c)));
  };

  const ruga = (az: any, el: any, k: any) => ruido1(az / k + el * .03, 11) * .6 + ruido1(az / (k * .43) - el * .05, 23) * .4;

  const PECAS = { poe, P, ang, empurra, pesc, fora, ruga, cab, linear, conta, u };

  (({ gala, calice } as any)[o.modelo])(PECAS, o);
  if (pano.i.length) cab.cobre(pano.p, pano.i);
  cobrePele(cab, o.modelo === 'calice' ? -1.98 : -2.2);

}
/** Tira da malha a pele que a roupa cobre. Ninguém fica sem roupa por baixo do pano, em nenhuma câmera. */

export function cobrePele(cab: any, limite: any) {
  const I = cab.idx, P = cab.geo.attributes.position.array, f = [];
  for (let k = 0; k < I.length; k += 3) {
    let y = -9, x = 0;
    for (let j = 0; j < 3; j++) {
      const v = I[k + j] * 3;
      y = Math.max(y, P[v + 1]);
      x = Math.max(x, Math.abs(P[v]));
    }
    if (y < limite || (x > 1.15 && y < -1.2)) continue;
    f.push(I[k], I[k + 1], I[k + 2]);
  }
  cab.geo.setIndex(f);
}
