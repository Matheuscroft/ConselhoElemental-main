 
// Contas de vetor e sorteio com semente. Unidade da cena: decímetro; origem entre os olhos.

export const dado = (s: any) => () => {
  s = s + 0x6D2B79F5 | 0;
  let t = Math.imul(s ^ s >>> 15, 1 | s);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};

export const prende = (x: any, a = 0, b = 1) => x < a ? a : x > b ? b : x,
  mis = (a: any, b: any, t: any) => a + (b - a) * t,
  liso = (a: any, b: any, x: any) => {
    x = prende((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  };

export const soma = (a: any, b: any, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  men = (a: any, b: any) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  esc = (a: any, k: any) => [a[0] * k, a[1] * k, a[2] * k];

export const pt = (a: any, b: any) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cz = (a: any, b: any) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  tam = (a: any) => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]),
  un = (a: any) => {
    const t = tam(a) || 1;
    return [a[0] / t, a[1] / t, a[2] / t];
  };

export const misv = (a: any, b: any, t: any) => [mis(a[0], b[0], t), mis(a[1], b[1], t), mis(a[2], b[2], t)];
/** Tira de `a` a parte que anda na direção `n` (n unitário). */

export const raso = (a: any, n: any) => soma(a, n, -pt(a, n));
/** Gira `a` em volta do eixo unitário `e`. */

export const gira = (a: any, e: any, ang: any) => {
  const c = Math.cos(ang), s = Math.sin(ang), k = pt(a, e) * (1 - c), x = cz(e, a);
  return [a[0] * c + x[0] * s + e[0] * k, a[1] * c + x[1] * s + e[1] * k, a[2] * c + x[2] * s + e[2] * k];
};

export const rampa = (x: any, p: any) => {
  if (x <= p[0][0]) return p[0][1];
  for (let i = 1; i < p.length; i++) if (x <= p[i][0]) {
    const a = p[i - 1], b = p[i];
    return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
  }
  return p[p.length - 1][1];
};
/** Ruído de valor 1D contínuo, para variar ao longo do fio. */

export const ruido1 = (x: any, s: any) => {
  const i = Math.floor(x),
    f = x - i,
    h = (n: any) => {
      const y = Math.sin((n + s * 57.31) * 127.1) * 43758.5453;
      return y - Math.floor(y);
    },
    u = f * f * (3 - 2 * f);
  return (h(i) * (1 - u) + h(i + 1) * u) * 2 - 1;
};

/** Pontos que bastam para a mesma curva: pula os que ficam a menos de `eps` da reta entre os vizinhos guardados, no máximo `salto` por vez.
    `desvio(j,s,e,t)` devolve o erro do ponto j se só s e e ficarem (já em unidades de eps). */

export function essenciais(m: any, salto: any, desvio: any) {
  const fica = [0];
  let s = 0;
  while (s < m - 1) {
    let e = s + 1;
    for (let k = s + 2; k <= Math.min(m - 1, s + salto); k++) {
      let ok = true;
      for (let j = s + 1; j < k && ok; j++) if (desvio(j, s, k, (j - s) / (k - s)) > 1) ok = false;
      if (!ok) break;
      e = k;
    }
    fica.push(e);
    s = e;
  }
  return fica;
}
