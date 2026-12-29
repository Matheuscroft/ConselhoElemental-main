/* eslint-disable prefer-const */
/* Alisa as ondinhas da testa: na pele escura o brilho mostrava um afundado no meio dela.
   Roda depois que o cabelo e a sobrancelha nasceram; eles crescem na malha de origem e não saem do lugar. Serve em qualquer rosto. Medidas em distâncias entre as pupilas. */

const U = .62, li = (a: any, b: any, x: any) => {
  x = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

export const FAIXA = { x: [.40, .74], sobe: [.44, .56], some: [.86, 1.04], passos: 36, vai: .50, volta: -.47 };
/** conta pura: posições novas, lista dos pontos mexidos e a maior mudança */

export function lisa(p: any, ix: any, F: any = FAIXA) {
  const N = p.length / 3, w = new Map();
  for (let i = 0; i < N; i++) {
    const y = p[i * 3 + 1] / U;
    if (y < F.sobe[0] || y > F.some[1] || p[i * 3 + 2] / U < -.4) continue;
    const q = (1 - (li as any)(...F.x, Math.abs(p[i * 3] / U))) * (li as any)(...F.sobe, y) * (1 - (li as any)(...F.some, y));
    if (q > .002) w.set(i, q);
  }

  const viz = new Map();
  for (const i of w.keys()) viz.set(i, new Set());
  for (let t = 0; t < ix.length; t += 3) for (let j = 0; j < 3; j++) {
    const a = ix[t + j];
    if (viz.has(a)) {
      viz.get(a).add(ix[t + (j + 1) % 3]);
      viz.get(a).add(ix[t + (j + 2) % 3]);
    }
  }

  let o = Float64Array.from(p);
  const q = [...w.keys()], novo = new Float64Array(q.length * 3);
  for (let v = 0; v < F.passos; v++) for (const f of [F.vai, F.volta]) {
    q.forEach((i, k) => {
      const V = viz.get(i), g = f * w.get(i);
      for (let j = 0; j < 3; j++) {
        let s = 0;
        for (const e of V) s += o[e * 3 + j];
        novo[k * 3 + j] = o[i * 3 + j] + (s / V.size - o[i * 3 + j]) * g;
      }
    });
    q.forEach((i, k) => { for (let j = 0; j < 3; j++) o[i * 3 + j] = novo[k * 3 + j]; });
  }

  let maior = 0;
  for (const i of q) maior = Math.max(maior, Math.hypot(o[i * 3] - p[i * 3], o[i * 3 + 1] - p[i * 3 + 1], o[i * 3 + 2] - p[i * 3 + 2]) / U);
  return { pos: o, mexidos: q, maior };
}

export function alisaTesta(geo: any) {
  const P = geo.attributes.position, p = P.array, ix = geo.index.array, { pos, mexidos, maior } = lisa(p, ix);
  for (const i of mexidos) for (let j = 0; j < 3; j++) p[i * 3 + j] = pos[i * 3 + j];
  P.needsUpdate = true;
  /* normais só da faixa e do anel em volta */
  const S = new Set(mexidos), A = new Map();
  for (let t = 0; t < ix.length; t += 3) if (S.has(ix[t]) || S.has(ix[t + 1]) || S.has(ix[t + 2])) for (let j = 0; j < 3; j++) A.set(ix[t + j], [0, 0, 0]);

  for (let t = 0; t < ix.length; t += 3) {
    const T = [ix[t], ix[t + 1], ix[t + 2]];
    if (!T.some(i => A.has(i))) continue;
    const [a, b, c] = T.map(i => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]]),
      u = b.map((v, j) => v - a[j]),
      v = c.map((x, j) => x - a[j]),
      m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (const i of T) {
      const s = A.get(i);
      if (s) for (let j = 0; j < 3; j++) s[j] += m[j];
    }
  }

  const no = geo.attributes.normal, nf = geo.attributes.aNF;
  for (const [i, s] of A) {
    const t = Math.hypot(...s) || 1;
    for (let j = 0; j < 3; j++) {
      no.array[i * 3 + j] = s[j] / t;
      if (nf) nf.array[i * 4 + j] = Math.round(s[j] / t * 127);
    }
  }
  no.needsUpdate = true;
  if (nf) nf.needsUpdate = true;
  return { n: mexidos.length, maior };
}
