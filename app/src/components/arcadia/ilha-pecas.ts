/** As peças da ilha da Arcádia, todas feitas por código: o terreno, as folhas, o mármore e o que há em cada canto. */
import { BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, IcosahedronGeometry, LatheGeometry, Matrix4, PlaneGeometry, SphereGeometry, Vector2, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fio, por, sorte, tornoMacio, type P2, type Pose } from '@/components/reliquias/oficina';

export const RAIO = 1.72, VOLTA = Math.PI * 2;
export const suaveEntre = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const h2 = (x: number, y: number) => sorte(x * 13.7 + y * 71.3);
export function ruido(x: number, y: number): number { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; }
const fractal = (x: number, y: number) => ruido(x, y) * .6 + ruido(x * 2.3 + 9, y * 2.3) * .28 + ruido(x * 5.1, y * 5.1 + 4) * .12;

/** Os cantos ficam a esta distância do meio. */
export const LONGE = 1.08;
export const AGUA = Math.PI / 3, /** A direção da cachoeira. */ DA = { x: Math.sin(AGUA), z: Math.cos(AGUA) };
/** Na direção da água: quanto anda para fora e quanto sai para o lado. */
export const naAgua = (x: number, z: number) => ({ fora: x * DA.x + z * DA.z, lado: x * DA.z - z * DA.x });
export const beiraEm = (a: number) => RAIO * (1 + (ruido(Math.cos(a) * 1.7 + 5, Math.sin(a) * 1.7 + 5) - .5) * .13);
const leito = (fora: number) => .1 + .2 * suaveEntre(.78, .98, fora) * (1 - suaveEntre(1.2, 1.42, fora));
export function chao(x: number, z: number): number {
  const r = Math.hypot(x, z), { fora, lado } = naAgua(x, z);
  let y = (fractal(x * 1.4 + 3, z * 1.4 + 3) - .5) * .13 * suaveEntre(.45, .9, r) - .1 * suaveEntre(1.3, 1.75, r);
  // O penhasco de onde a água cai, a lagoa embaixo e o córrego até a beira.
  y += .5 * suaveEntre(.42, .62, fora) * (1 - suaveEntre(.74, .83, fora)) * (1 - suaveEntre(.2, .42, Math.abs(lado) + (ruido(fora * 6, lado * 6) - .5) * .14));
  const dentro = 1 - suaveEntre(.6, 1.15, Math.abs(lado) / leito(fora)); if (fora > .76) y -= .11 * dentro;
  return y;
}
/** Pinta a geometria inteira; `variar` sorteia o tom de cada vértice, `baixo` escurece o pé. */
export function pintada(g: BufferGeometry, cor: string, variar = .08, baixo = 0): BufferGeometry {
  const p = g.getAttribute('position'), c = new Color(cor), t = new Float32Array(p.count * 3); g.computeBoundingBox(); const { min, max } = g.boundingBox!;
  for (let i = 0; i < p.count; i++) { const k = 1 + (ruido(p.getX(i) * 14 + 40, p.getY(i) * 14 + p.getZ(i) * 9 + 40) - .5) * 2 * variar - baixo * (1 - (p.getY(i) - min.y) / Math.max(.001, max.y - min.y)); t[i * 3] = c.r * k; t[i * 3 + 1] = c.g * k; t[i * 3 + 2] = c.b * k; }
  g.setAttribute('color', new BufferAttribute(t, 3)); return g;
}
/** Junta peças pintadas de vários donos numa malha só. */
export class Monte {
  private readonly lista: BufferGeometry[] = [];
  private readonly base?: Matrix4;
  constructor(base?: Matrix4) { this.base = base; }
  por(g: BufferGeometry, pose?: Pose): this { if (pose) por(g, pose); if (this.base) g.applyMatrix4(this.base); const solta = g.index ? g.toNonIndexed() : g; if (solta !== g) g.dispose(); for (const nome of Object.keys(solta.attributes)) if (!['position', 'normal', 'color'].includes(nome)) solta.deleteAttribute(nome); this.lista.push(solta); return this; }
  levar(outro: Monte): this { this.lista.push(...outro.lista.splice(0)); return this; }
  fechar(): BufferGeometry { const g = mergeGeometries(this.lista.splice(0)); if (!g) throw new Error('A ilha não se juntou'); return g; }
}

/** O tampo da ilha: grama, trilha e areia, em anéis que afinam na beira. */
export function terreno(): BufferGeometry {
  const aneis = 60, lados = 150, pos: number[] = [], cor: number[] = [], indice: number[] = [], c = new Color(), outra = new Color();
  for (let i = 0; i <= aneis + 2; i++) for (let k = 0; k < lados; k++) {
    // Os dois últimos anéis dobram a beira para dentro do rochedo.
    const a = k / lados * VOLTA, dobra = Math.max(0, i - aneis), t = Math.min(1, i / aneis), r = t * beiraEm(a) * [1, 1.012, .95][dobra], x = Math.sin(a) * r, z = Math.cos(a) * r, y = chao(x, z) - [0, .035, .13][dobra] - (dobra ? ruido(a * 9, 3) * .05 : 0), { fora, lado } = naAgua(x, z), n = fractal(x * 3 + 7, z * 3 + 2);
    pos.push(x, y, z); c.set('#3f7d4c').lerp(outra.set('#86ad4e'), suaveEntre(.35, .75, n)).lerp(outra.set('#24564a'), suaveEntre(.55, .25, n) * .7);
    // A trilha dá a volta no templo e sai para cada canto.
    const raioDaTrilha = Math.abs(r - .56 - Math.sin(a * 6) * .02), canto = Math.abs(((a / (VOLTA / 6)) % 1 + 1.5) % 1 - .5) * r * (VOLTA / 6), trilha = Math.max(1 - suaveEntre(.05, .1, raioDaTrilha), (r > .56 && r < .95 ? 1 : 0) * (1 - suaveEntre(.045, .09, canto))) * (Math.abs(lado) < .4 && fora > .35 ? 0 : 1);
    c.lerp(outra.set('#cdb07c'), trilha * (.7 + n * .3));
    const penhasco = suaveEntre(.12, .3, y) , margem = fora > .76 ? 1 - suaveEntre(.75, 1.5, Math.abs(lado) / leito(fora)) : 0; c.lerp(outra.set('#7f7a80'), penhasco * .55).lerp(outra.set('#bfa77c'), margem * .8).lerp(outra.set('#5f5a52'), dobra * .28);
    c.multiplyScalar(.86 + n * .3); cor.push(c.r, c.g, c.b);
  }
  for (let i = 0; i < aneis + 2; i++) for (let k = 0; k < lados; k++) { const a = i * lados + k, b = i * lados + (k + 1) % lados; indice.push(a, a + lados, b, b, a + lados, b + lados); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(cor), 3)); g.setIndex(indice); g.computeVertexNormals(); return g;
}
/** O rochedo de baixo, em lascas, com veios mais claros. */
export function rochedo(): BufferGeometry {
  const lados = 44, andares = 13, pos: number[] = [], cor: number[] = [], c = new Color(), outra = new Color(), ponto = (i: number, k: number): [number, number, number] => {
    const a = (k % lados) / lados * VOLTA, t = i / andares, x = Math.sin(a), z = Math.cos(a), n = ruido(x * 2.4 + t * 3 + 20, z * 2.4 + t * 5 + 20), fino = ruido(x * 7 + 3, z * 7 + t * 9);
    const r = beiraEm(a) * (1 - Math.pow(t, 1.25) * .97) * (1 + (n - .5) * .55 * Math.min(1, t * 5) + (fino - .5) * .2 * Math.min(1, t * 5)), y = i ? -.1 - Math.pow(t, .82) * 1.42 - (fino - .5) * .14 : chao(x * r, z * r) - .06; return [x * r, y, z * r];
  };
  for (let i = 0; i < andares; i++) for (let k = 0; k < lados; k++) for (const [p, q, s] of [[[i, k], [i + 1, k], [i, k + 1]], [[i, k + 1], [i + 1, k], [i + 1, k + 1]]]) {
    const v = [ponto(p[0], p[1]), ponto(q[0], q[1]), ponto(s[0], s[1])], n = sorte(i * 91 + k * 7 + pos.length * .13); c.set('#5d5560').lerp(outra.set('#8a7a6d'), n * .7).lerp(outra.set('#4a7a4e'), i === 0 ? .55 : i === 1 ? .2 * n : 0).multiplyScalar(1.05 - i / andares * .5 + n * .12);
    v.forEach(q => { pos.push(...q); cor.push(c.r, c.g, c.b); });
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(cor), 3)); g.computeVertexNormals(); return g;
}

export interface Tufo { em: readonly [number, number, number]; raio: readonly [number, number, number]; folhas: number; cor: string; ponta: string; tamanho: number }
/** Folhas de verdade: muitas lâminas pequenas em volta de cada tufo, com a luz de uma esfera, para a copa ficar macia. */
export function folhagem(tufos: readonly Tufo[]): BufferGeometry {
  const pos: number[] = [], nor: number[] = [], cor: number[] = [], vento: number[] = [], c = new Color(), clara = new Color(), eixo = new Vector3(), a = new Vector3(), b = new Vector3(), p = new Vector3(); let s = 1;
  for (const tufo of tufos) for (let i = 0; i < tufo.folhas; i++) {
    s++; const y = 1 - (i + .5) / tufo.folhas * 2, r = Math.sqrt(1 - y * y), v = i * 2.39996 + sorte(s) * .6, dentro = .72 + sorte(s + 9) * .34; eixo.set(Math.cos(v) * r, y, Math.sin(v) * r);
    p.set(tufo.em[0] + eixo.x * tufo.raio[0] * dentro, tufo.em[1] + eixo.y * tufo.raio[1] * dentro, tufo.em[2] + eixo.z * tufo.raio[2] * dentro);
    a.set(sorte(s + 1) - .5, sorte(s + 2) - .2, sorte(s + 3) - .5).normalize(); b.crossVectors(eixo, a).normalize(); a.crossVectors(b, eixo).normalize().addScaledVector(eixo, .35); const l = tufo.tamanho * (.7 + sorte(s + 4) * .7);
    c.set(tufo.cor).lerp(clara.set(tufo.ponta), Math.min(1, Math.max(0, y * .55 + .4 + (sorte(s + 5) - .5) * .5))).multiplyScalar(.55 + dentro * .5);
    for (const [u, w] of [[-1, 0], [0, -.42], [1, 0], [-1, 0], [1, 0], [0, .42]]) { pos.push(p.x + a.x * l * u + b.x * l * w, p.y + a.y * l * u + b.y * l * w, p.z + a.z * l * u + b.z * l * w); nor.push(eixo.x, eixo.y * .8 + .25, eixo.z); cor.push(c.r, c.g, c.b); vento.push(Math.max(0, p.y)); }
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(cor), 3)); g.setAttribute('aVento', new BufferAttribute(new Float32Array(vento), 1)); return g;
}
/** Capim e flores: três pontas por tufo, longe da trilha e da água. */
export function capim(quantos: number, livre: (x: number, z: number) => boolean): BufferGeometry {
  const pos: number[] = [], nor: number[] = [], cor: number[] = [], vento: number[] = [], c = new Color(), flores = ['#f6d36b', '#f3f0ff', '#e88aa6', '#9fc4ff'];
  for (let i = 0; i < quantos; i++) {
    const a = sorte(i + 5) * VOLTA, r = Math.sqrt(sorte(i + 500)) * (RAIO - .12), x = Math.sin(a) * r, z = Math.cos(a) * r; if (!livre(x, z)) continue; const y = chao(x, z), flor = sorte(i + 900) > .86;
    for (let k = 0; k < 3; k++) { const v = sorte(i * 3 + k) * VOLTA, alto = (.028 + sorte(i + k * 77) * .042) * (flor ? 1.25 : 1), dx = Math.cos(v) * .007, dz = Math.sin(v) * .007, tx = (sorte(i + k * 31) - .5) * .03, tz = (sorte(i + k * 37) - .5) * .03; c.set('#5c9a4c').lerp(new Color('#a9c95e'), sorte(i + k)); [[x - dx, y, z - dz, .55], [x + dx, y, z + dz, .55], [x + tx, y + alto, z + tz, 1.15]].forEach(([px, py, pz, q]) => { pos.push(px, py, pz); nor.push(0, 1, 0); cor.push(c.r * q, c.g * q, c.b * q); vento.push(q > 1 ? .5 : 0); }); }
    if (flor) { c.set(flores[i % 4]); const o = .015, alto = y + .07; for (const [px, pz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { [[x, alto, z], [x + px * o + pz * o * .6, alto + .006, z + pz * o - px * o * .6], [x + px * o - pz * o * .6, alto + .006, z + pz * o + px * o * .6]].forEach(q => { pos.push(...q); nor.push(0, 1, 0); cor.push(c.r, c.g, c.b); vento.push(.5); }); } }
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(cor), 3)); g.setAttribute('aVento', new BufferAttribute(new Float32Array(vento), 1)); return g;
}

/** Uma pedra lascada. */
export const pedra = (raio: number, semente: number, cor = '#8b8580') => { const g = new IcosahedronGeometry(raio, 1), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const k = .78 + ruido(p.getX(i) / raio * 1.6 + semente, p.getY(i) / raio * 1.6 + p.getZ(i) / raio + semente) * .5; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .8, p.getZ(i) * k); } g.computeVertexNormals(); return pintada(g, cor, .16, .25); };
/** Uma coluna de mármore com caneluras. */
export function coluna(raio: number, alto: number): BufferGeometry[] {
  const lados = 48, g = new CylinderGeometry(raio * .86, raio, alto, lados, 3, true), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 - .1 * Math.abs(Math.sin(a * 8)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals();
  const roda = (perfil: readonly P2[]) => new LatheGeometry(perfil.map(([r, y]) => new Vector2(r, y)), 28);
  return [pintada(por(g, { em: [0, alto / 2, 0] }), '#e9e2d3', .05, .1), pintada(roda([[raio * 1.35, 0], [raio * 1.35, raio * .3], [raio * 1.05, raio * .5], [raio, raio * .6]]), '#d8cfbd', .05), pintada(por(roda([[raio * .86, 0], [raio * 1.2, raio * .4], [raio * 1.35, raio * .5], [raio * 1.35, raio * .8], [0, raio * .8]]), { em: [0, alto - raio * .5, 0] }), '#f1ead9', .04)];
}
export const tronco = (pontos: readonly (readonly [number, number, number])[], raio: number) => { const g = fio(pontos, raio, 22, false, 9), p = g.getAttribute('position'), y0 = pontos[0][1], y1 = pontos[pontos.length - 1][1], v = new Vector3(), centro = new Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const t = Math.min(1, Math.max(0, (v.y - y0) / (y1 - y0))), j = Math.min(pontos.length - 2, Math.floor(t * (pontos.length - 1))), f = t * (pontos.length - 1) - j; centro.set(pontos[j][0] + (pontos[j + 1][0] - pontos[j][0]) * f, v.y, pontos[j][2] + (pontos[j + 1][2] - pontos[j][2]) * f); const k = 1.35 - t * .75 + (ruido(v.x * 40, v.y * 22) - .5) * .3; v.sub(centro).multiplyScalar(k).add(centro); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return pintada(g, '#7a5a41', .2, .2); };

/** A rede: um pano listrado que cede no meio e se franze nas pontas. */
export function rede(vao: number, largo: number, cede: number): BufferGeometry {
  const g = new PlaneGeometry(1, 1, 40, 16), p = g.getAttribute('position'), cor = new Float32Array(p.count * 3), azul = new Color('#2d5fb8'), creme = new Color('#f4e8cf'), ouro = new Color('#e4ad4a');
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) + .5, v = p.getY(i) * 2, aberto = Math.pow(Math.sin(u * Math.PI), .55), z = v * largo * (.12 + .88 * aberto) / 2; p.setXYZ(i, (u - .5) * vao, -cede * (1 - Math.pow(Math.abs(u - .5) * 2, 2)) + v * v * .085 * aberto, z); const faixa = Math.floor((v + 1) * 4.5) % 3, c = faixa === 0 ? azul : faixa === 1 ? creme : ouro; c.toArray(cor, i * 3); }
  g.setAttribute('color', new BufferAttribute(cor, 3)); g.computeVertexNormals(); return g;
}
/** O balão: gomos azuis e creme, com a boca franzida. */
export function balao(raio: number): BufferGeometry {
  const lados = 72, g = tornoMacio([[.05, -1.18], [.2, -1.04], [.52, -.66], [.86, -.16], [1, .28], [.9, .72], [.55, 1], [.02, 1.08]].map(([r, y]) => [r * raio, y * raio] as const), lados, 34), p = g.getAttribute('position'), azul = new Color('#24509f'), creme = new Color('#f5ead2'), ouro = new Color('#e6b04c');
  for (let i = 0; i < p.count; i++) { const a = (Math.atan2(p.getZ(i), p.getX(i)) / VOLTA + 1) * 12, k = 1 - .05 * Math.pow(Math.abs(a % 1 * 2 - 1), 3); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  g.computeVertexNormals(); const solta = g.toNonIndexed(), q = solta.getAttribute('position'), tinta = new Float32Array(q.count * 3); g.dispose();
  // A cor é de cada triângulo inteiro, para a costura entre os gomos sair reta.
  for (let i = 0; i < q.count; i += 3) { const x = q.getX(i) + q.getX(i + 1) + q.getX(i + 2), z = q.getZ(i) + q.getZ(i + 1) + q.getZ(i + 2), alturas = [q.getY(i), q.getY(i + 1), q.getY(i + 2)], y = (Math.min(...alturas) + Math.max(...alturas)) / 2 / raio, c = y > .02 && y < .3 ? ouro : Math.floor((Math.atan2(z, x) / VOLTA + 1) * 12) % 2 ? azul : creme; for (let k = 0; k < 3; k++) c.toArray(tinta, (i + k) * 3); }
  solta.setAttribute('color', new BufferAttribute(tinta, 3)); return solta;
}
export const cesto = (l: number) => { const g = new BoxGeometry(l, l * .8, l, 6, 5, 6), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const k = 1 + p.getY(i) / l * .22 + (Math.round(p.getY(i) / l * 8) % 2 ? .03 : 0); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); return pintada(g, '#a9763f', .2, .2); };
/** Um dado de marfim, com os pontos em relevo escuro. */
export function dado(l: number): BufferGeometry {
  const caixa = new BoxGeometry(l, l, l, 6, 6, 6), p = caixa.getAttribute('position'), v = new Vector3(), m = l / 2, dentro = m * .72; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const c = new Vector3(Math.max(-dentro, Math.min(dentro, v.x)), Math.max(-dentro, Math.min(dentro, v.y)), Math.max(-dentro, Math.min(dentro, v.z))); v.sub(c); if (v.lengthSq() > 0) v.normalize().multiplyScalar(m - dentro); v.add(c); p.setXYZ(i, v.x, v.y, v.z); } caixa.computeVertexNormals();
  const monte = new Monte().por(pintada(caixa, '#f3e9d6', .03)), q = l * .24, faces: readonly (readonly [readonly [number, number][], (a: number, b: number) => [number, number, number]])[] = [[[[0, 0]], (a, b) => [a, m, b]], [[[-q, -q], [q, q]], (a, b) => [m, a, b]], [[[-q, -q], [0, 0], [q, q]], (a, b) => [a, b, m]], [[[-q, -q], [q, q], [-q, q], [q, -q]], (a, b) => [a, b, -m]], [[[-q, -q], [q, q], [-q, q], [q, -q], [0, 0]], (a, b) => [-m, a, b]], [[[-q, -q], [q, q], [-q, q], [q, -q], [-q, 0], [q, 0]], (a, b) => [a, -m, b]]];
  for (const [pontos, onde] of faces) for (const [a, b] of pontos) monte.por(pintada(new SphereGeometry(l * .085, 8, 6), '#1b3f8f', 0), { em: onde(a, b) });
  return monte.fechar();
}
/** Um gato enrolado, dormindo: `corpo` respira e `rabo` mexe a ponta. */
export function gato(): { corpo: BufferGeometry; rabo: BufferGeometry } {
  const pelo = '#e39a4c', claro = '#f7ead2', corpo = new Monte()
    .por(pintada(new SphereGeometry(.062, 24, 18), pelo, .14, .15), { escala: [1.3, .78, 1.02], em: [0, .044, 0] }).por(pintada(new SphereGeometry(.036, 18, 14), claro, .05), { escala: [1, .8, .8], em: [.012, .036, .038] })
    .por(pintada(new SphereGeometry(.036, 20, 16), pelo, .1), { escala: [1.06, .92, 1], em: [.058, .05, .036] }).por(pintada(new SphereGeometry(.016, 12, 10), claro, .03), { escala: [1.1, .7, .9], em: [.07, .04, .064] }).por(pintada(new SphereGeometry(.005, 8, 6), '#7a3a34', 0), { em: [.072, .046, .078] });
  for (const l of [-1, 1]) corpo.por(pintada(new ConeGeometry(.015, .03, 4), pelo, .05), { giro: [-.15, 0, l * -.28], em: [.058 + l * .02, .087, .03] }).por(pintada(fio([[.058 + l * .02 - .008, .056, .069], [.058 + l * .02, .053, .071], [.058 + l * .02 + .008, .056, .068]], .0018, 8, false, 5), '#5a2c1c', 0));
  const rabo = new Monte().por(pintada(fio([[-.07, .03, -.01], [-.09, .024, .03], [-.05, .02, .074], [0, .02, .084]], .014, 24, false, 9), pelo, .1)).por(pintada(new SphereGeometry(.0155, 12, 10), claro, .03), { em: [.004, .02, .084], escala: [1.4, 1, 1] });
  return { corpo: corpo.fechar(), rabo: rabo.fechar() };
}
/** Um barquinho dobrado em papel. */
export function barquinho(): BufferGeometry {
  const A = [-.075, .034, 0], B = [.075, .034, 0], C = [-.036, 0, 0], D = [.036, 0, 0], E = [0, .026, .03], F = [0, .026, -.03], V = [0, .085, 0], G = [-.036, .024, 0], H = [.036, .024, 0], faces = [[A, C, E], [C, D, E], [D, B, E], [A, F, C], [C, F, D], [D, F, B], [G, E, V], [E, H, V], [G, V, F], [F, V, H]], g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(faces.flat(2)), 3)); g.computeVertexNormals(); return pintada(g, '#f6f1e4', .03);
}
