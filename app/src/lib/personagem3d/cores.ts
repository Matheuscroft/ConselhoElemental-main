 

import * as T from 'three';
/* A cor que a pessoa escolhe é a cor que aparece na tela; aqui ela vira quanto de luz o material devolve.
   As duas pessoas da prova ficam na faixa do meio, onde nada muda. */

const lum = (c: any) => .3 * c.r + .55 * c.g + .15 * c.b,
  li = (a: any, b: any, x: any) => {
    x = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  },
  vezes = (c: any, a: any, b = a, d = a) => new T.Color(c.r * a, c.g * b, c.b * d),
  mistura = (a: any, b: any, t: any) => new T.Color(a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t);
/** 0 = pele clara ou média, 1 = pele bem escura */

export const escuro = (c: any) => li(.20, .03, lum(c));
/** pele: a muito clara não estoura e a muito escura não some na sombra, como quando o fotógrafo mede a luz no rosto */

export function pele(c: any) {
  const L = lum(c), k = (1 + .34 * escuro(c)) * (1 - .17 * li(.31, .52, L));
  return vezes(c, k, k * (1 - .02 * li(.31, .52, L)), k * (1 + .02 * li(.31, .52, L)));
}
/** 0 = íris escura, 1 = íris clara */

export const irisClara = (c: any) => li(.055, .17, lum(c));

export function iris(c: any) { return vezes(c, 1 - .38 * irisClara(c)); }
/** a sobrancelha é um ou dois tons mais escura e menos viva que o cabelo; quanto mais claro o cabelo, maior a diferença. Em pele escura ela nunca fica mais clara que a pele, a não ser em cabelo grisalho */

export function sobra(c: any, p: any) {
  const L = lum(c),
    k = li(.008, .16, L),
    b = vezes(mistura(c, new T.Color(1.36 * L, .92 * L, .64 * L), .34 * k), 1 - .46 * k),
    M = Math.max(c.r, c.g, c.b),
    sat = M ? (M - Math.min(c.r, c.g, c.b)) / M : 0,
    e = p ? escuro(p) * (1 - li(.18, .40, L) * (1 - li(.15, .40, sat))) : 0,
    teto = p ? Math.min(1, .42 * lum(pele(p)) / Math.max(lum(b), 1e-5)) : 1;
  return vezes(b, 1 - e + e * teto);
}
