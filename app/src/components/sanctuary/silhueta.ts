/**
 * The body's outline as a signed distance field, built from the avatar's own
 * image (its alpha), so the effects scene knows where the body is without
 * drawing it: orbs behind it are hidden there, the aura starts at its edge and
 * the orbs' light catches its rim.
 *
 * Exact Euclidean distance (Felzenszwalb & Huttenlocher), linear in the number
 * of pixels: a 216×288 field takes a few milliseconds. Pure: no DOM.
 */

const INF = 1e20;

/** 1D squared distance transform of `f` (length n) into `d`. `v` and `z` are scratch of length n and n + 1. */
function linha(f: Float64Array, n: number, d: Float64Array, v: Int32Array, z: Float64Array) {
  let k = 0;
  v[0] = 0;
  z[0] = -INF;
  z[1] = INF;
  for (let q = 1; q < n; q += 1) {
    let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) {
      k -= 1;
      s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    }
    k += 1;
    v[k] = q;
    z[k] = s;
    z[k + 1] = INF;
  }
  k = 0;
  for (let q = 0; q < n; q += 1) {
    while (z[k + 1] < q) k += 1;
    d[q] = (q - v[k]) * (q - v[k]) + f[v[k]];
  }
}

/** Squared distance from every cell to the nearest cell where `semente` is true. */
export function distanciaQuadrada(semente: (i: number) => boolean, w: number, h: number): Float64Array {
  const grade = new Float64Array(w * h);
  for (let i = 0; i < w * h; i += 1) grade[i] = semente(i) ? 0 : INF;
  const n = Math.max(w, h);
  const f = new Float64Array(n);
  const d = new Float64Array(n);
  const v = new Int32Array(n);
  const z = new Float64Array(n + 1);
  for (let x = 0; x < w; x += 1) {
    for (let y = 0; y < h; y += 1) f[y] = grade[y * w + x];
    linha(f, h, d, v, z);
    for (let y = 0; y < h; y += 1) grade[y * w + x] = d[y];
  }
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) f[x] = grade[y * w + x];
    linha(f, w, d, v, z);
    for (let x = 0; x < w; x += 1) grade[y * w + x] = d[x];
  }
  return grade;
}

/**
 * Signed distance to the outline, in cells: negative inside (alpha at or above
 * `limiar`), positive outside, about ±0.5 on either side of the edge.
 */
export function distanciaComSinal(alfa: ArrayLike<number>, w: number, h: number, limiar = 128): Float32Array {
  const dentro = (i: number) => alfa[i] >= limiar;
  const ateDentro = distanciaQuadrada(dentro, w, h);
  const ateFora = distanciaQuadrada((i) => !dentro(i), w, h);
  const saida = new Float32Array(w * h);
  for (let i = 0; i < w * h; i += 1) {
    saida[i] = dentro(i) ? 0.5 - Math.sqrt(ateFora[i]) : Math.sqrt(ateDentro[i]) - 0.5;
  }
  return saida;
}

/**
 * Packs the field into bytes for an R8 texture: `escala` turns cells into
 * image pixels, and the range [-dentro, +fora] (image px) maps to 0..255.
 */
export function codificarDistancia(distancia: Float32Array, escala: number, dentro: number, fora: number): Uint8Array {
  const bytes = new Uint8Array(distancia.length);
  const faixa = dentro + fora;
  for (let i = 0; i < distancia.length; i += 1) {
    const v = (distancia[i] * escala + dentro) / faixa;
    bytes[i] = Math.round(Math.min(1, Math.max(0, v)) * 255);
  }
  return bytes;
}

/** The inverse of `codificarDistancia` for one byte, as the shader reads it. */
export const decodificarDistancia = (byte: number, dentro: number, fora: number) => (byte / 255) * (dentro + fora) - dentro;
