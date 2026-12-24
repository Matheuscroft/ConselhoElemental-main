/** As peças da ilha das Estações, todas feitas por código: o chão com o lago e o peixe, o rochedo, o capim, as pedras, o balanço e a surpresa de cada estação. A árvore mora em `estacoes-arvore`. */
import { BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, SphereGeometry } from 'three';
import { Monte, VOLTA, pedra, pintada, ruido, suaveEntre } from '@/components/arcadia/ilha-pecas';
import { aro, bola, fio, por, sorte, torno, tornoMacio } from '@/components/reliquias/oficina';

type P3 = readonly [number, number, number];
export const RAIO = 1.14, LAGO = { x: .5, z: .45, raio: .27, nivel: .012 }, ARVORE = { x: -.1, z: -.12 }, /** Onde aparece a surpresa da estação. */ CANTO = { x: -.56, z: .55 };
const fractal = (x: number, y: number) => ruido(x, y) * .6 + ruido(x * 2.3 + 9, y * 2.3) * .28 + ruido(x * 5.1, y * 5.1 + 4) * .12;
const beira = (a: number) => RAIO * (1 + (ruido(Math.cos(a) * 1.9 + 31, Math.sin(a) * 1.9 + 31) - .5) * .17);
/** Distância até o meio do lago, em raios dele: 1 é a margem. */
const noLago = (x: number, z: number) => Math.hypot(x - LAGO.x, (z - LAGO.z) * 1.3) / (LAGO.raio * (1 + (ruido(x * 5 + 2, z * 5 + 8) - .5) * .4));
export function relevo(x: number, z: number): number {
  const r = Math.hypot(x, z), d = Math.hypot(x - ARVORE.x, z - ARVORE.z), lago = noLago(x, z), longe = suaveEntre(1.15, 1.9, lago), margem = (lago - 1.3) / .26;
  return ((fractal(x * 1.7 + 11, z * 1.7 + 4) - .5) * .15 * suaveEntre(.25, .8, r) + .13 * Math.exp(-d * d * 7)) * longe + .03 - .1 * suaveEntre(.88, 1.16, r) * suaveEntre(1.3, 1.75, lago) + .012 * Math.exp(-margem * margem) - .085 * (1 - suaveEntre(.55, 1.12, lago));
}

/** O tampo da ilha. `aT` leva o tom da grama, quanto é terra e quanto é pedra: a cor de verdade vem da estação, no material. */
export function chaoDaIlha(): BufferGeometry {
  const aneis = 58, lados = 132, pos: number[] = [], tom: number[] = [], indice: number[] = [];
  for (let i = 0; i <= aneis + 2; i++) for (let k = 0; k < lados; k++) {
    const a = k / lados * VOLTA, dobra = Math.max(0, i - aneis), r = Math.min(1, i / aneis) * beira(a) * [1, 1.012, .95][dobra], x = Math.sin(a) * r, z = Math.cos(a) * r, y = relevo(x, z) - [0, .03, .12][dobra] - (dobra ? ruido(a * 9, 3) * .05 : 0);
    const raiz = Math.hypot(x - ARVORE.x, z - ARVORE.z), lago = noLago(x, z), n = fractal(x * 3.4 + 7, z * 3.4 + 2);
    pos.push(x, y, z); tom.push(n, Math.max((1 - suaveEntre(.09, .2, raiz + (n - .5) * .1)) * .8, (1 - suaveEntre(1.02, 1.32, lago + (n - .5) * .25)) * .85), dobra ? 1 - dobra * .25 : 0);
  }
  for (let i = 0; i < aneis + 2; i++) for (let k = 0; k < lados; k++) { const a = i * lados + k, b = i * lados + (k + 1) % lados; indice.push(a, a + lados, b, b, a + lados, b + lados); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('aT', new BufferAttribute(new Float32Array(tom), 3)); g.setIndex(indice); g.computeVertexNormals(); return g;
}
/** A água, um pouco maior que o lago: a margem do chão a recorta. */
export function espelhoDagua(): BufferGeometry { const g = new CylinderGeometry(LAGO.raio * 1.16, LAGO.raio * 1.16, .001, 56, 1).toNonIndexed(); return por(g, { em: [LAGO.x, LAGO.nivel, LAGO.z], escala: [1, 1, .8] }); }

/** O rochedo que segura a ilha, em lascas. */
export function rocha(): BufferGeometry {
  const lados = 40, andares = 12, pos: number[] = [], cor: number[] = [], c = new Color(), outra = new Color(), ponto = (i: number, k: number): P3 => {
    const a = (k % lados) / lados * VOLTA, t = i / andares, x = Math.sin(a), z = Math.cos(a), n = ruido(x * 2.2 + t * 3 + 50, z * 2.2 + t * 4 + 50), fino = ruido(x * 7 + 3, z * 7 + t * 9), r = beira(a) * (1 - Math.pow(t, 1.15)) * (1 + (n - .5) * .55 * Math.min(1, t * 5) + (fino - .5) * .24 * Math.min(1, t * 5));
    return i === andares ? [.05, -1.62, .02] : [x * r + t * t * .05, i ? -.09 - Math.pow(t, .95) * 1.42 - (fino - .5) * .16 : relevo(x * r, z * r) - .06, z * r];
  };
  for (let i = 0; i < andares; i++) for (let k = 0; k < lados; k++) for (const [p, q, s] of [[[i, k], [i + 1, k], [i, k + 1]], [[i, k + 1], [i + 1, k], [i + 1, k + 1]]]) {
    const n = sorte(i * 91 + k * 7 + pos.length * .13); c.set('#4d4a5c').lerp(outra.set('#857a78'), n * .7).multiplyScalar(1.05 - i / andares * .5 + n * .12);
    for (const v of [ponto(p[0], p[1]), ponto(q[0], q[1]), ponto(s[0], s[1])]) { pos.push(...v); cor.push(c.r, c.g, c.b); }
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(cor), 3)); g.computeVertexNormals(); return g;
}

/** O que é raso no chão recebe a luz como o chão: todas as normais para cima. */
export function paraCima(g: BufferGeometry): BufferGeometry { const n = new Float32Array(g.getAttribute('position').count * 3); for (let i = 1; i < n.length; i += 3) n[i] = 1; g.setAttribute('normal', new BufferAttribute(n, 3)); return g; }
/** Capim e flores do campo: `aS.x` diz se é flor (1) ou capim (0), `aS.y` o tom e `aS.z` o quanto se mexe. */
export function prado(quantos: number): BufferGeometry {
  const pos: number[] = [], canto: number[] = [], dado: number[] = [];
  for (let i = 0; i < quantos; i++) {
    const a = sorte(i + 5) * VOLTA, r = Math.sqrt(sorte(i + 500)) * (RAIO - .06), x = Math.sin(a) * r, z = Math.cos(a) * r; if (noLago(x, z) < 1.12 || Math.hypot(x - ARVORE.x, z - ARVORE.z) < .15 || r > beira(a) - .03) continue;
    const y = relevo(x, z) - .004, flor = sorte(i + 900) > .8, tom = sorte(i + 1300), v = (p: P3, mexe: number) => { pos.push(x, y, z); canto.push(...p); dado.push(flor ? 1 : 0, tom, mexe); };
    if (!flor) { for (let k = 0; k < 4; k++) { const g = sorte(i * 4 + k) * VOLTA, alto = .035 + sorte(i + k * 77) * .05, dx = Math.cos(g) * .0085, dz = Math.sin(g) * .0085; v([-dx, 0, -dz], 0); v([dx, 0, dz], 0); v([(sorte(i + k * 31) - .5) * .06, alto, (sorte(i + k * 37) - .5) * .06], 1); } continue; }
    const alto = .06 + sorte(i + 60) * .05; v([-.004, 0, 0], .2); v([.004, 0, 0], .2); v([0, alto, 0], 1);
    for (let k = 0; k < 5; k++) { const g = k / 5 * VOLTA + tom * 6, o = .021; v([0, alto, 0], 1.01); v([Math.cos(g - .55) * o, alto + .008, Math.sin(g - .55) * o], 1.02); v([Math.cos(g + .55) * o, alto + .008, Math.sin(g + .55) * o], 1.02); }
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('aQ', new BufferAttribute(new Float32Array(canto), 3)); g.setAttribute('aS', new BufferAttribute(new Float32Array(dado), 3)); return paraCima(g);
}

/** O peixe do lago, de lado na origem: laranja, com manchas claras e a cauda aberta. */
export function peixe(): BufferGeometry {
  const m = new Monte(), laranja = '#f07a2e', claro = '#fff1de'; m.por(pintada(new SphereGeometry(.036, 18, 12), laranja, .08, .12), { escala: [1.75, .92, .7] }).por(pintada(new SphereGeometry(.02, 12, 10), claro, .03), { escala: [1.4, .8, .95], em: [.012, .012, 0] }).por(pintada(new SphereGeometry(.017, 12, 10), claro, .03), { escala: [1, .9, 1], em: [-.034, .004, 0] });
  for (const l of [-1, 1]) m.por(pintada(por(new ConeGeometry(.019, .046, 5), { escala: [1, 1, .22], giro: [0, 0, -Math.PI / 2 + l * .55] }), '#ffa25c', .06), { em: [-.078, l * .014, 0] }).por(pintada(bola(.0045), '#17131a', 0), { em: [.043, .008, l * .017] });
  m.por(pintada(por(new ConeGeometry(.014, .034, 4), { escala: [1, 1, .2] }), '#ffa25c', .06), { em: [-.006, .038, 0], giro: [0, 0, .5] }); return m.fechar();
}
/** Pedras em volta do lago e na beira. */
export function pedras(): BufferGeometry {
  const m = new Monte(); for (let i = 0; i < 9; i++) { const a = i / 9 * VOLTA + sorte(i) * .5, r = LAGO.raio * (1.12 + sorte(i + 4) * .16), x = LAGO.x + Math.sin(a) * r, z = LAGO.z + Math.cos(a) * r * .78; if (Math.hypot(x, z) < RAIO - .05) m.por(pedra(.028 + sorte(i + 7) * .034, i), { em: [x, relevo(x, z) + .006, z] }); }
  for (const [x, z, r] of [[-.86, .1, .085], [-.78, .2, .05], [.72, -.42, .09], [.62, -.55, .055], [.1, .86, .05]]) m.por(pedra(r, r * 90), { em: [x, relevo(x, z) + r * .25, z] });
  return m.fechar();
}
/** O balanço, pendurado na origem. */
export function balanco(corda: number): BufferGeometry {
  const m = new Monte(); for (const x of [-.06, .06]) m.por(pintada(por(new CylinderGeometry(.0045, .0045, corda, 6), { em: [x, -corda / 2, 0] }), '#c9ab78', .1)); m.por(pintada(por(new CylinderGeometry(.5, .5, 1, 4), { giro: [0, Math.PI / 4, 0] }), '#a8743f', .15).scale(.235, .018, .1), { em: [0, -corda, 0] }); return m.fechar();
}

/* A surpresa de cada estação, em pé na origem: tulipas, guarda-sol, cesto da colheita e boneco de neve. */
const tulipas = () => { const m = new Monte(), cores = ['#e8557a', '#f4b03e', '#f2ecff', '#b86ad8', '#ef7f56']; for (let i = 0; i < 13; i++) { const a = i * 2.4, r = .035 * Math.sqrt(i) + .01, x = Math.cos(a) * r * 1.35, z = Math.sin(a) * r, alto = .12 + sorte(i) * .07, l = (sorte(i + 9) - .5) * .05; m.por(pintada(fio([[x, 0, z], [x + l * .4, alto * .5, z], [x + l, alto, z]], .005, 6, false, 5), '#4c8f3f', .1)); for (const s of [-1, 1]) m.por(pintada(por(new SphereGeometry(.03, 6, 5), { escala: [.24, 1.35, .5], giro: [0, 0, s * .4], em: [x + s * .016, .036, z] }), '#5aa24a', .12)); m.por(pintada(tornoMacio([[.004, 0], [.02, .008], [.026, .026], [.02, .046], [.013, .054]], 7, 7), cores[i % 5], .12, .3), { em: [x + l, alto - .004, z] }); } return m.fechar(); };
const guardaSol = () => { const m = new Monte(), n = 8, r = .27; m.por(pintada(new CylinderGeometry(.007, .008, .44, 8), '#e9dcc0', .04), { em: [0, .22, 0] });
  for (let i = 0; i < n; i++) { const g = new BufferGeometry(), a0 = i / n * VOLTA, a1 = (i + 1) / n * VOLTA, am = (a0 + a1) / 2, p = (a: number, q: number, y: number) => [Math.cos(a) * q, y, Math.sin(a) * q], v = [p(a0, r * .55, -.045), p(a1, r * .55, -.045), p(a0, r, -.115), p(a1, r, -.115), p(am, r * .985, -.128)]; g.setAttribute('position', new BufferAttribute(new Float32Array([[0, 0, 0], v[1], v[0], v[0], v[1], v[2], v[1], v[3], v[2], v[2], v[3], v[4]].flat()), 3)); g.computeVertexNormals(); m.por(pintada(g, i % 2 ? '#f6ecd4' : '#2f66c4', .04), { em: [0, .47, 0] }); }
  m.por(pintada(bola(.014), '#e9c069', .02), { em: [0, .474, 0] }); const pano = pintada(new CylinderGeometry(.5, .5, 1, 4).rotateY(Math.PI / 4), '#e0604c', .04).scale(.21, .01, .4), c = pano.getAttribute('color'), q = pano.getAttribute('position'), creme = new Color('#f6ecd4'); for (let i = 0; i < q.count; i++) if (q.getZ(i) > .1) creme.toArray(c.array as Float32Array, i * 3); m.por(pano, { em: [.21, .012, .05], giro: [0, .35, 0] }); m.por(pintada(bola(.042), '#f2c14b', .1), { em: [.16, .045, .22] }); const o = new Monte(); o.por(m.fechar()); return o.fechar(); };
const colheita = () => { const m = new Monte(); m.por(pintada(torno([[.001, 0], [.085, 0], [.115, .085], [.12, .09], [.108, .092], [.1, .06], [.001, .05]], 18), '#a87440', .22)); for (const [r, y] of [[.094, .025], [.104, .055], [.117, .09]]) m.por(pintada(aro(r, .0065, 24), '#c39257', .2), { giro: [Math.PI / 2, 0, 0], em: [0, y, 0] }); m.por(pintada(fio([[-.112, .09, 0], [-.09, .2, 0], [0, .235, 0], [.09, .2, 0], [.112, .09, 0]], .007, 18, false, 6), '#8f6236', .15));
  const macas = ['#c8322b', '#d9802c', '#b72a34', '#dba23a', '#c4452c', '#cf3a30']; macas.forEach((cor, i) => { const a = i / 6 * VOLTA; m.por(pintada(bola(.036), cor, .12, .2), { em: [Math.cos(a) * .054, .095, Math.sin(a) * .054] }); }); m.por(pintada(bola(.038), '#d1382e', .12, .2), { em: [0, .128, 0] });
  // Uma abóbora de gomos, ao lado do cesto.
  const g = new SphereGeometry(.085, 40, 16), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const k = 1 - .13 * Math.pow(Math.abs(Math.cos(Math.atan2(p.getZ(i), p.getX(i)) * 4.5)), 6); p.setXYZ(i, p.getX(i) * k, p.getY(i) * .74, p.getZ(i) * k); } g.computeVertexNormals(); m.por(pintada(g, '#dd7422', .12, .25), { em: [.19, .055, .07] }); m.por(pintada(new CylinderGeometry(.007, .012, .04, 6), '#6d7a3a', .1), { em: [.19, .13, .07], giro: [0, 0, .3] }); return m.fechar(); };
const boneco = () => { const m = new Monte(), neve = '#eef4ff'; for (const [r, y] of [[.115, .095], [.083, .245], [.06, .358]]) m.por(pintada(new SphereGeometry(r, 20, 14), neve, .04, .1), { em: [0, y, 0] });
  m.por(pintada(new ConeGeometry(.011, .06, 7), '#e8772c', .06), { giro: [Math.PI / 2, 0, 0], em: [0, .357, .085] }); for (const [x, y, z] of [[-.021, .374, .054], [.021, .374, .054], [0, .275, .08], [0, .238, .082], [0, .2, .08]]) m.por(pintada(bola(.0075), '#1b1f2c', 0), { em: [x, y, z] });
  for (const s of [-1, 1]) m.por(pintada(fio([[s * .07, .26, 0], [s * .13, .29, .01], [s * .19, .345, .015]], .006, 6, false, 5), '#5a4231', .1)); m.por(pintada(aro(.058, .016, 24), '#c23a3f', .1), { giro: [Math.PI / 2, 0, 0], em: [0, .312, 0] }); m.por(pintada(por(new CylinderGeometry(.5, .5, 1, 4).rotateY(Math.PI / 4), { escala: [.032, .1, .012] }), '#c23a3f', .1), { em: [.034, .262, .078], giro: [-.12, 0, .12] });
  m.por(pintada(new CylinderGeometry(.072, .072, .009, 22), '#1d2b55', .05), { em: [0, .404, 0] }); m.por(pintada(new CylinderGeometry(.044, .047, .075, 22), '#1d2b55', .05), { em: [0, .44, 0] }); m.por(pintada(new CylinderGeometry(.0475, .0475, .016, 22), '#d9b066', .04), { em: [0, .417, 0] }); return m.fechar(); };
/** Na ordem do ano: primavera, verão, outono e inverno. */
export const surpresas = (): readonly BufferGeometry[] => [tulipas(), guardaSol(), colheita(), boneco()];
