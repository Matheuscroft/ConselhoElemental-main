/**
 * A pose dos braços. O traje chega caído, com os braços soltos ao lado do corpo; aqui o antebraço dobra no cotovelo, a palma
 * vira e a manga larga volta a cair pelo peso. Tudo acontece uma vez, antes de o traje ganhar galão, bordado e luz:
 * na tela a pose não custa nada, e o sombreado de contato já nasce certo.
 */
import type { Manto } from './manto';
import { cz, gira, liso, men, prende, pt, soma, tam, un } from './base';

export type Pose = 'solta' | 'acolhe' | 'atenta';
type V = [number, number, number];

interface Jeito {
  /** Para onde o antebraço aponta, em graus: abrir para fora (0 é reto para a frente) e subir. */
  abre: number; sobe: number;
  /** Quanto a palma vira para cima e quanto o punho dobra para trás, em graus. */
  palma: number; punho: number;
  /** Quanto a manga pende abaixo do braço, em decímetros. */
  pende: number;
  /** Braço de cima: para trás e para junto do corpo, em graus. */
  recua: number; junta: number;
}
export const JEITOS: Record<Exclude<Pose, 'solta'>, Jeito> = {
  acolhe: { abre: 13, sobe: 7, palma: 100, punho: 4, pende: 0.9, recua: 8, junta: 6 },
  atenta: { abre: 14, sobe: -52, palma: 6, punho: 4, pende: 0.35, recua: 5, junta: 5 },
};

const G = Math.PI / 180;
/** Gira `p` em volta do eixo `k`, que passa por `c`. */
const roda = (p: V, c: V, k: V, a: number) => soma(c, gira(men(p, c), k, a)) as V;

/** O braço esquerdo da pessoa (x positivo); o direito é o espelho. */
function braco(manto: Manto, j: Jeito) {
  const [S, E] = manto.juntas.lbraco as [V, V], W = manto.juntas.lante[1] as V;
  const dU = un(men(E, S)) as V, dF = un(men(W, E)) as V, LF = tam(men(W, E)) as number, n = un(soma(dU, dF)) as V;
  const dG: V = [Math.sin(j.abre * G) * Math.cos(j.sobe * G), Math.sin(j.sobe * G), Math.cos(j.abre * G) * Math.cos(j.sobe * G)];
  const eixo = un(cz(dF, dG)) as V, ang = Math.acos(prende(pt(dF, dG), -1, 1));
  // no punho, o eixo de dobrar é o lado do antebraço
  const lado = un(cz([0, 1, 0], dG)) as V, alto = un(cz(dG, lado)) as V;
  const Wd = soma(E, dG, LF) as V;
  const doOmbro = (p: V): V => {
    const w = liso(0.2, 1.9, pt(men(p, S) as V, dU));
    return roda(roda(p, S, [1, 0, 0], j.recua * G * w), S, [0, 0, 1], -j.junta * G * w);
  };
  /** Mão, punho e manga de baixo: acompanham o osso. `gira` é quanto da virada da palma a peça leva. */
  const osso = (p: V, mao: boolean): V => {
    if (!mao) {
      // debaixo da manga a peça encolhe: no ombro ela não fura a casaca, e no punho o couro não fura a barra
      const u = pt(men(p, S), dU), noBraco = pt(men(p, E), n) < 0, c = noBraco ? soma(S, dU, u) : soma(E, dF, pt(men(p, E), dF));
      const k = noBraco ? 0.55 + 0.35 * liso(1, 2.2, u) : 0.9;
      p = soma(c, men(p, c), k) as V;
    }
    const t = pt(men(p, E) as V, dF), w = liso(-0.75, 0.75, pt(men(p, E) as V, n));
    let q = roda(p, E, eixo, ang * w);
    q = roda(q, E, dG, -j.palma * G * (mao ? 1 : liso(LF * 0.35, LF, t)));
    if (mao) q = roda(q, Wd, lado, -j.punho * G * liso(-0.1, 0.5, t - LF));
    return doOmbro(q);
  };
  /** A manga de fora: escorrega para trás até o punho, apoia em cima do braço e pende embaixo. */
  const manga = (x: Float32Array, s: number) => {
    let fim = 0;
    for (let i = 0; i < x.length; i += 3) fim = Math.max(fim, pt(men([x[i] * s, x[i + 1], x[i + 2]], E) as V, dF));
    const ate = LF - 0.12;
    return (p: V): V => {
      const v = men(p, E) as V, t = pt(v, dF), w = liso(-0.75, 0.75, pt(v, n));
      if (t <= 0) return doOmbro(roda(p, E, eixo, ang * w));
      const f = t / fim, t2 = ate * (1 - (1 - f) ** 1.35), solto = j.sobe < -30 ? 0.35 : 1;
      // o que sobra do ponto sem o comprimento: o raio, já virado com o braço
      const r = men(roda(soma(p, dF, t2 - t) as V, E, eixo, ang * w), soma(E, dG, t2)) as V;
      const ru = pt(r, alto), rs = pt(r, lado), rf = pt(r, dG), k = liso(0, 0.45, f) * solto;
      const teto = 0.47, sobra = Math.max(0, ru - teto), desce = prende((teto - ru) / 1.6, 0, 1);
      const nu = ru - sobra * 0.85 * k - j.pende * desce * f ** 1.5, ns = rs * (1 - 0.3 * k);
      // a barra de baixo fica para trás da de cima, como pano que pende
      let q = soma(E, dG, t2 + rf - 0.55 * desce * f * f * solto) as V;
      q = soma(soma(q, lado, ns), [0, 1, 0], nu * alto[1]) as V;
      q = soma(q, [alto[0], 0, alto[2]], nu) as V;
      return doOmbro(q);
    };
  };
  return { osso, manga };
}

/** A casaca saiu larga demais para a cabeça: do peito para baixo ela fica um pouco mais justa. As vestes não precisam. */
const JUSTO: Record<string, number> = { calice: 0.9 };

const feitas = new WeakMap<object, Map<Pose, Manto>>();
/** O mesmo traje com os braços em outra pose. O original não muda. */
export function posa(manto: Manto, pose: Pose = 'solta'): Manto {
  if (pose === 'solta') return manto;
  const guardadas = feitas.get(manto) ?? new Map<Pose, Manto>(), ja = guardadas.get(pose);
  if (ja) return ja;
  const { osso, manga } = braco(manto, JEITOS[pose]), pecas = { ...manto.pecas };
  const muda = (x: Float32Array, f: (p: V) => V, lado?: number) => {
    const y = new Float32Array(x.length);
    for (let i = 0; i < x.length; i += 3) {
      const s = lado ?? (x[i] < 0 ? -1 : 1), q = f([x[i] * s, x[i + 1], x[i + 2]]);
      y[i] = q[0] * s; y[i + 1] = q[1]; y[i + 2] = q[2];
    }
    return y;
  };
  for (const nome of ['mangaBaixo', 'bracelete', 'mao']) if (pecas[nome]) pecas[nome] = { ...pecas[nome], x: muda(pecas[nome].x, (p) => osso(p, nome === 'mao')) };
  for (const nome of ['manga0', 'manga1']) {
    const { x } = pecas[nome], s = x.reduce((a: number, v: number, i: number) => (i % 3 ? a : a + v), 0) > 0 ? 1 : -1;
    // a forma caída fica junto: é por ela que se sabe qual face do pano olha para fora
    pecas[nome] = { ...pecas[nome], posta: muda(x, manga(x, s), s) };
  }
  const justo = JUSTO[manto.modelo] ?? 1;
  if (justo !== 1) {
    const aperta = (x: Float32Array) => x.map((v, i) => (i % 3 ? v : v * (1 + (justo - 1) * liso(-1.75, -2.7, x[i + 1]))));
    for (const nome in pecas) {
      const p = pecas[nome];
      pecas[nome] = p.posta ? { ...p, posta: aperta(p.posta) } : { ...p, x: aperta(p.x) };
    }
  }
  const novo = { ...manto, pecas };
  guardadas.set(pose, novo);
  feitas.set(manto, guardadas);
  return novo;
}
