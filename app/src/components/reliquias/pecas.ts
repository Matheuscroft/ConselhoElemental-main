import { BufferAttribute, BufferGeometry, Group, IcosahedronGeometry, Shape, Vector3 } from 'three';
import type { ReliquiaId } from '@/lib/ofensiva/reliquias';
import { aro, Bancada, bola, fio, haste, pedraLapidada, placaDe, por, sorte, torno, tornoMacio, type Materiais, type P2 } from './oficina';

/**
 * The twelve relics. Each one is about two units tall around the origin, made of turned, cut and wired pieces
 * in the shared materials. `gira` names what keeps turning by itself inside the piece.
 */
export interface PecaPronta { readonly grupo: Group; readonly gira: readonly { readonly no: Group; readonly eixo: 'x' | 'y' | 'z'; readonly passo: number }[] }

const TAU = Math.PI * 2;
const emVolta = (n: number, fn: (ang: number, i: number) => void) => { for (let i = 0; i < n; i++) fn((i / n) * TAU, i); };
/** A leaf or flame blade: two curves meeting at a point on top. */
function lamina(largura: number, altura: number, torce = 0): Shape {
  const s = new Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(largura * 0.9, altura * 0.12, largura * 0.62 + torce, altura * 0.55, torce, altura);
  s.bezierCurveTo(-largura * 0.35 + torce * 0.4, altura * 0.62, -largura * 0.95, altura * 0.16, 0, 0);
  return s;
}
const losango = (w: number, h: number) => { const s = new Shape(); s.moveTo(0, -h); s.lineTo(w, 0); s.lineTo(0, h); s.lineTo(-w, 0); s.closePath(); return s; };
/** A round of small balls: the beaded edge of old metalwork. */
const contas = (b: Bancada, metal: 'ouro' | 'latao' | 'prata', raio: number, y: number, n: number, r: number) =>
  emVolta(n, (a) => b.por(metal, bola(r), { em: [Math.cos(a) * raio, y, Math.sin(a) * raio] }));

function lanterna(b: Bancada) {
  b.por('latao', tornoMacio([[0, -1], [0.52, -1], [0.56, -0.95], [0.5, -0.88], [0.42, -0.84], [0.44, -0.78], [0.4, -0.72], [0, -0.72]], 6));
  b.por('ouro', aro(0.43, 0.028), { giro: [Math.PI / 2, 0, 0], em: [0, -0.74, 0] });
  b.por('latao', torno([[0, 0.44], [0.46, 0.44], [0.5, 0.48], [0.44, 0.54], [0.2, 0.78], [0.16, 0.84], [0.1, 0.86], [0, 0.88]], 6));
  b.por('ouro', aro(0.45, 0.026), { giro: [Math.PI / 2, 0, 0], em: [0, 0.46, 0] });
  emVolta(6, (a) => {
    b.por('latao', haste(0.03, 1.18, 10), { em: [Math.cos(a) * 0.42, -0.14, Math.sin(a) * 0.42] });
    b.por('ouro', bola(0.05), { em: [Math.cos(a) * 0.42, 0.5, Math.sin(a) * 0.42] });
    const c = a + TAU / 12;
    b.por('ouro', placaDe(lamina(0.1, 0.24), 0.03), { giro: [0, Math.PI / 2 - c, 0], em: [Math.cos(c) * 0.38, -0.72, Math.sin(c) * 0.38] });
  });
  b.por('vidro', torno([[0.34, -0.7], [0.36, -0.14], [0.34, 0.44]], 6));
  b.por('latao', torno([[0, -0.72], [0.17, -0.72], [0.2, -0.62], [0.12, -0.56], [0, -0.56]]));
  // The living ember: a drop of fire over its bed.
  b.por('luz', tornoMacio([[0, -0.56], [0.14, -0.48], [0.19, -0.34], [0.13, -0.12], [0.05, 0.08], [0, 0.22]], 24));
  b.por('ouro', aro(0.13, 0.026), { em: [0, 1, 0] });
}

function adaga(b: Bancada) {
  b.por('prata', torno([[0, -1.16], [0.09, -0.9], [0.145, -0.5], [0.15, 0.12], [0.11, 0.2]], 4), { escala: [1, 1, 0.3] });
  for (let i = 0; i < 5; i++) b.por('luz', placaDe(losango(0.026, 0.07 - i * 0.006), 0.1 - i * 0.012, 0.004), { em: [0, 0.04 - i * 0.2, 0] });
  b.por('ouro', fio([[-0.5, 0.36, 0], [-0.36, 0.22, 0], [0, 0.24, 0], [0.36, 0.22, 0], [0.5, 0.36, 0]], 0.052, 40));
  b.por('ouro', bola(0.078), { em: [-0.5, 0.37, 0] }).por('ouro', bola(0.078), { em: [0.5, 0.37, 0] });
  b.por('ouro', placaDe(losango(0.17, 0.15), 0.2, 0.04), { em: [0, 0.24, 0] });
  b.por('gema', pedraLapidada(0.085, 0.16), { giro: [Math.PI / 2, 0, 0], em: [0, 0.24, 0.1] });
  b.por('gema', pedraLapidada(0.085, 0.16), { giro: [-Math.PI / 2, 0, 0], em: [0, 0.24, -0.1] });
  b.por('couro', tornoMacio([[0.075, 0.32], [0.1, 0.5], [0.085, 0.66], [0.07, 0.82]], 20));
  const volta: [number, number, number][] = [];
  for (let i = 0; i <= 60; i++) { const t = i / 60, a = t * TAU * 5; volta.push([Math.cos(a) * (0.098 - t * 0.018), 0.34 + t * 0.46, Math.sin(a) * (0.098 - t * 0.018)]); }
  b.por('ouro', fio(volta, 0.013, 160, false, 6));
  b.por('ouro', aro(0.085, 0.026, 28), { giro: [Math.PI / 2, 0, 0], em: [0, 0.83, 0] });
  b.por('ouro', tornoMacio([[0, 0.84], [0.1, 0.87], [0.14, 0.96], [0.1, 1.05], [0, 1.08]], 24));
  b.por('gema', pedraLapidada(0.06, 0.14), { em: [0, 1.08, 0] });
}

function coroa(b: Bancada) {
  const faixa: P2[] = [[0.72, -0.5], [0.79, -0.5], [0.81, -0.46], [0.79, -0.42], [0.79, -0.18], [0.81, -0.14], [0.79, -0.1], [0.72, -0.1], [0.72, -0.5]];
  b.por('ouro', torno(faixa, 72));
  contas(b, 'ouro', 0.8, -0.46, 44, 0.026);
  contas(b, 'ouro', 0.8, -0.14, 44, 0.026);
  emVolta(8, (a, i) => {
    const alto = i % 2 === 0, x = Math.cos(a) * 0.76, z = Math.sin(a) * 0.76;
    // Flame points that lean out a little, tall and short in turn.
    const g = placaDe(lamina(alto ? 0.27 : 0.19, alto ? 0.98 : 0.6, alto ? 0.07 : -0.05), 0.06, 0.018);
    g.rotateX(0.16);
    b.por('ouro', g, { giro: [0, Math.PI / 2 - a, 0], em: [x, -0.12, z] });
    if (alto) {
      const miolo = placaDe(lamina(0.12, 0.5, 0.04), 0.09, 0.012); miolo.translate(0, 0.1, 0); miolo.rotateX(0.16);
      b.por('gema', miolo, { giro: [0, Math.PI / 2 - a, 0], em: [x, -0.12, z] });
      b.por('gema', pedraLapidada(0.085, 0.14), { giro: [Math.PI / 2, Math.PI / 2 - a, 0], em: [Math.cos(a) * 0.79, -0.3, Math.sin(a) * 0.79] });
    } else b.por('latao', placaDe(losango(0.07, 0.1), 0.05, 0.012), { giro: [0, Math.PI / 2 - a, 0], em: [Math.cos(a) * 0.79, -0.3, Math.sin(a) * 0.79] });
  });
  b.por('couro', torno([[0.7, -0.46], [0.69, -0.14]], 60));
}

function calice(b: Bancada) {
  b.por('prata', tornoMacio([[0, -1], [0.46, -1], [0.48, -0.95], [0.3, -0.86], [0.12, -0.74], [0.075, -0.6], [0.075, -0.5]], 56));
  b.por('ouro', tornoMacio([[0.07, -0.52], [0.16, -0.46], [0.19, -0.39], [0.16, -0.32], [0.07, -0.26]], 10));
  b.por('prata', tornoMacio([[0.07, -0.28], [0.09, -0.2], [0.3, -0.1], [0.5, 0.14], [0.55, 0.46], [0.52, 0.74], [0.58, 0.9], [0.55, 0.91], [0.49, 0.74], [0.51, 0.46], [0.46, 0.18], [0.28, -0.02], [0, -0.06]], 64, 70));
  b.por('ouro', aro(0.567, 0.022, 72), { giro: [Math.PI / 2, 0, 0], em: [0, 0.9, 0] });
  b.por('ouro', aro(0.47, 0.02, 64), { giro: [Math.PI / 2, 0, 0], em: [0, -0.96, 0] });
  // Two waves that cross around the bowl.
  for (const [y, fase] of [[0.42, 0], [0.42, Math.PI]] as const) {
    const onda: [number, number, number][] = [];
    for (let i = 0; i < 72; i++) { const a = (i / 72) * TAU; onda.push([Math.cos(a) * 0.553, y + Math.sin(a * 6 + fase) * 0.085, Math.sin(a) * 0.553]); }
    b.por('ouro', fio(onda, 0.018, 220, true, 6));
  }
  emVolta(6, (a) => b.por('gema', pedraLapidada(0.06, 0.1), { giro: [Math.PI / 2, Math.PI / 2 - a, 0], em: [Math.cos(a) * 0.555, 0.42, Math.sin(a) * 0.555] }));
  b.por('liquido', torno([[0, 0.7], [0.3, 0.705], [0.5, 0.7]], 48));
}

/** A nautilus: a tube that grows as it winds, ribbed and striped. */
function concha(b: Bancada) {
  const voltas = 2.6, passos = 240, lados = 30, cresce = 0.172;
  const pos: number[] = [], cor: number[] = [], uv: number[] = [];
  const fim = voltas * TAU, aFim = Math.exp(cresce * fim);
  const anel = (i: number) => {
    const th = (i / passos) * fim, e = Math.exp(cresce * th) / aFim, r = e * 0.62, tubo = e * 0.44 * (1 + 0.035 * Math.sin(th * 13));
    const c = new Vector3(Math.cos(th) * r, Math.sin(th) * r, 0), fora = new Vector3(Math.cos(th), Math.sin(th), 0);
    return Array.from({ length: lados + 1 }, (_, j) => {
      const f = (j / lados) * TAU;
      return { p: c.clone().addScaledVector(fora, Math.cos(f) * tubo).add(new Vector3(0, 0, Math.sin(f) * tubo * 0.86)), f, th };
    });
  };
  const tom = (th: number, f: number) => {
    const listra = Math.max(0, Math.sin(th * 5.2 + Math.cos(f) * 1.6)) ** 0.8 * Math.min(1, 0.86 + 0.3 * Math.cos(f));
    const k = Math.max(0, listra);
    const t = th / fim;
    // Linear colours: ivory, striped with a deep teal that warms towards the mouth.
    return [0.95 + (0.07 + t * 0.16 - 0.95) * k, 0.86 + (0.24 - 0.86) * k, 0.74 + (0.36 - 0.74) * k];
  };
  for (let i = 0; i < passos; i++) {
    const a = anel(i), c = anel(i + 1);
    for (let j = 0; j < lados; j++) {
      for (const v of [a[j], c[j], c[j + 1], a[j], c[j + 1], a[j + 1]]) { pos.push(v.p.x, v.p.y, v.p.z); cor.push(...tom(v.th, v.f)); uv.push(v.th, v.f); }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(cor), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  // Smooth normals from the rings themselves: the surface is unindexed.
  const normal = new Float32Array(pos.length);
  for (let k = 0; k < pos.length / 3; k++) {
    const th = uv[k * 2], f = uv[k * 2 + 1];
    const n = new Vector3(Math.cos(th) * Math.cos(f), Math.sin(th) * Math.cos(f), Math.sin(f) * 1.1).normalize();
    normal.set([n.x, n.y, n.z], k * 3);
  }
  g.setAttribute('normal', new BufferAttribute(normal, 3));
  const gira = -0.6 * TAU + 0.22;
  por(g, { giro: [0, 0, gira], em: [-0.2, 0.16, 0], escala: 0.92 });
  b.por('marfim', g);
  // The mouth: a gold lip and the light of the deep inside.
  const th = fim, r = 0.62 * 0.92, boca = [Math.cos(th + gira) * r - 0.2, Math.sin(th + gira) * r + 0.16] as const, rumo = th + gira;
  const labio = aro(0.405, 0.032, 56); labio.scale(1, 0.86, 1); labio.rotateX(Math.PI / 2); labio.rotateZ(rumo); labio.translate(boca[0], boca[1], 0);
  b.por('ouro', labio);
  const luz = torno([[0, 0.02], [0.2, 0.01], [0.38, -0.02]], 40); luz.scale(1, 1, 0.86); luz.rotateZ(rumo); luz.translate(boca[0], boca[1], 0);
  b.por('luz', luz);
  // Its stand: three claws on a turned foot.
  b.por('ouro', tornoMacio([[0, -1], [0.42, -1], [0.44, -0.95], [0.26, -0.88], [0.1, -0.78], [0.08, -0.68], [0.12, -0.62], [0, -0.6]], 48));
  for (const a of [-1.1, 0.35, 1.35, Math.PI]) b.por('ouro', fio([[0, -0.66, 0], [Math.sin(a) * 0.26, -0.6, Math.cos(a) * 0.2], [Math.sin(a) * 0.44, -0.42, Math.cos(a) * 0.36], [Math.sin(a) * 0.5 - 0.06, -0.14, Math.cos(a) * 0.36]], 0.03, 24));
}

function ampola(b: Bancada) {
  b.por('vidro', tornoMacio([[0, -0.82], [0.3, -0.8], [0.56, -0.6], [0.66, -0.28], [0.56, 0.06], [0.3, 0.26], [0.17, 0.36], [0.15, 0.52], [0.2, 0.58]], 56, 60));
  // Moonlight kept as a liquid, with a lit surface.
  b.por('liquido', tornoMacio([[0, -0.77], [0.28, -0.75], [0.52, -0.57], [0.61, -0.3], [0.6, -0.2]], 40, 40));
  b.por('luz', torno([[0, -0.2], [0.35, -0.195], [0.6, -0.2]], 48));
  const lua = new Shape(); lua.absarc(0, 0, 0.21, 0.75, TAU - 0.75, false); lua.absarc(0.13, 0, 0.165, TAU - 1.08, 1.08, true);
  b.por('ouro', placaDe(lua, 0.06, 0.016, 24), { giro: [0, 0, 0.5], em: [-0.02, 0.03, 0] });
  b.por('ouro', tornoMacio([[0.17, 0.34], [0.22, 0.37], [0.22, 0.43], [0.17, 0.46]], 40));
  b.por('ouro', tornoMacio([[0.2, 0.54], [0.24, 0.57], [0.24, 0.63], [0.17, 0.68], [0.1, 0.72], [0.12, 0.8], [0.09, 0.9], [0, 0.94]], 40));
  b.por('gema', pedraLapidada(0.08, 0.2), { em: [0, 0.98, 0] });
  // A silver cage holding the belly, and three feet.
  emVolta(4, (a) => {
    const c = Math.cos(a + TAU / 8), s = Math.sin(a + TAU / 8), p = (r: number, y: number): [number, number, number] => [c * r, y, s * r];
    b.por('prata', fio([p(0.2, 0.42), p(0.42, 0.24), p(0.64, -0.02), p(0.69, -0.3), p(0.58, -0.62), p(0.38, -0.84), p(0.46, -1)], 0.024, 50, false, 8));
    b.por('prata', bola(0.055), { em: p(0.46, -0.98) });
  });
  b.por('prata', aro(0.695, 0.022, 72), { giro: [Math.PI / 2, 0, 0], em: [0, -0.28, 0] });
}

function pena(b: Bancada) {
  const eixo = (t: number) => new Vector3(Math.sin(t * 1.5) * 0.34 - 0.2, -0.62 + t * 1.72, Math.sin(t * 2.6) * 0.08);
  const pos: number[] = [], cor: number[] = [], uv: number[] = [];
  const barbas = 118;
  for (const lado of [-1, 1]) for (let i = 0; i < barbas; i++) {
    const t = 0.1 + (i / barbas) * 0.9, base = eixo(t), seguinte = eixo(Math.min(1, t + 0.01)), dir = seguinte.clone().sub(base).normalize();
    const perfil = Math.sin(Math.min(1, t * 1.12) * Math.PI) ** 0.62 * (lado < 0 ? 0.34 : 0.25) * (1 - 0.35 * t) + 0.02;
    // A few barbs part, as they do in a feather that was used.
    const solta = sorte(i * 3 + (lado > 0 ? 500 : 0)), falha = solta > 0.93 ? 0.72 : 1, comp = perfil * falha * (0.96 + solta * 0.07);
    const fora = new Vector3(dir.y * lado, -dir.x * lado, 0);
    const largura = 0.0125;
    const ponto = (u: number, w: number) => base.clone().addScaledVector(fora, comp * u).addScaledVector(dir, comp * (u * 0.55 + u * u * 0.55) + w).add(new Vector3(0, 0, -0.16 * u * u * perfil * 2 + sorte(i + u) * 0.006));
    const tom = (u: number) => { const m = Math.min(1, t * 0.75 + u * 0.35), risco = 0.94 + 0.06 * Math.sin(i * 1.7); return [(0.98 - m * 0.36) * risco, (0.95 - m * 0.5) * risco, (0.96 - m * 0.06) * risco]; };
    for (let k = 0; k < 4; k++) {
      const u0 = k / 4, u1 = (k + 1) / 4, l0 = largura * (1 - u0 * 0.5), l1 = largura * (1 - u1 * 0.5) * (k === 3 ? 0.15 : 1);
      const q = [[u0, -l0], [u1, -l1], [u1, l1], [u0, -l0], [u1, l1], [u0, l0]] as const;
      for (const [u, w] of q) { const p = ponto(u, w); pos.push(p.x, p.y, p.z); cor.push(...tom(u)); uv.push(u, t); }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(cor), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  g.computeVertexNormals();
  b.por('marfim', g);
  const linha = Array.from({ length: 14 }, (_, i) => { const p = eixo(i / 13); return [p.x, p.y, p.z + 0.008] as [number, number, number]; });
  b.por('ouro', fio(linha, 0.016, 60, false, 8));
  // The nib: a gold sleeve with a stone, and the split point.
  const pe = eixo(0), ang = 0.2;
  b.por('ouro', tornoMacio([[0.02, 0.2], [0.05, 0.12], [0.06, -0.02], [0.045, -0.08]], 24), { giro: [0, 0, -ang], em: [pe.x, pe.y, pe.z] });
  b.por('ouro', aro(0.058, 0.014, 28), { giro: [Math.PI / 2, 0, -ang], em: [pe.x, pe.y, pe.z] });
  b.por('ouro', torno([[0, -0.46], [0.018, -0.36], [0.05, -0.2], [0.046, -0.06]], 20), { escala: [1, 1, 0.55], giro: [0, 0, -ang], em: [pe.x, pe.y, pe.z] });
  b.por('gema', pedraLapidada(0.04, 0.07), { giro: [Math.PI / 2, 0, 0], em: [pe.x, pe.y + 0.04, pe.z + 0.055] });
}

function sino(b: Bancada) {
  b.por('ouro', tornoMacio([[0.12, 0.5], [0.3, 0.46], [0.4, 0.3], [0.43, 0.02], [0.5, -0.36], [0.66, -0.62], [0.76, -0.7], [0.74, -0.76], [0.66, -0.74], [0.58, -0.64], [0.44, -0.38], [0.37, 0.02], [0.34, 0.26], [0.24, 0.4], [0, 0.42]], 72, 80));
  b.por('prata', aro(0.432, 0.02, 72), { giro: [Math.PI / 2, 0, 0], em: [0, 0.08, 0] });
  b.por('prata', aro(0.515, 0.02, 72), { giro: [Math.PI / 2, 0, 0], em: [0, -0.36, 0] });
  contas(b, 'ouro', 0.755, -0.71, 48, 0.026);
  // Wind curls between the two bands.
  emVolta(6, (a) => {
    const em = (da: number, y: number): [number, number, number] => { const r = 0.456 + (0.1 - y) * 0.135; return [Math.cos(a + da) * r, y, Math.sin(a + da) * r]; };
    b.por('prata', fio([em(-0.36, -0.2), em(-0.12, -0.26), em(0.14, -0.2), em(0.26, -0.08), em(0.14, 0), em(0.02, -0.06), em(0.08, -0.13)], 0.015, 40, false, 6));
    b.por('gema', pedraLapidada(0.04, 0.07), { giro: [Math.PI / 2, Math.PI / 2 - a - 0.52, 0], em: em(0.52, -0.14) });
  });
  b.por('latao', haste(0.025, 0.9, 10), { em: [0, -0.1, 0] }).por('latao', tornoMacio([[0, -0.98], [0.11, -0.94], [0.15, -0.82], [0.1, -0.68], [0.03, -0.58]], 28));
  b.por('ouro', tornoMacio([[0.13, 0.48], [0.16, 0.54], [0.1, 0.6], [0.08, 0.64], [0, 0.66]], 32));
  b.por('ouro', aro(0.16, 0.036, 40), { em: [0, 0.8, 0] });
  b.por('gema', pedraLapidada(0.06, 0.16), { em: [0, 0.99, 0] });
}

function esfera(b: Bancada, materiais: Materiais): PecaPronta['gira'] {
  b.por('latao', tornoMacio([[0, -1.04], [0.44, -1.04], [0.46, -0.98], [0.26, -0.9], [0.09, -0.8], [0.06, -0.68], [0.1, -0.62], [0.05, -0.56]], 48));
  b.por('ouro', aro(0.44, 0.02, 60), { giro: [Math.PI / 2, 0, 0], em: [0, -1, 0] });
  const meia: [number, number, number][] = Array.from({ length: 21 }, (_, i) => { const a = Math.PI + (i / 20) * Math.PI; return [Math.cos(a) * 0.78, Math.sin(a) * 0.78 + 0.16, 0]; });
  b.por('latao', fio(meia, 0.036, 60));
  b.por('ouro', bola(0.07), { em: [-0.78, 0.18, 0] }).por('ouro', bola(0.07), { em: [0.78, 0.18, 0] });
  const anel = (r: number, w: number) => torno([[r - 0.02, -w], [r + 0.02, -w], [r + 0.02, w], [r - 0.02, w], [r - 0.02, -w]], 80);
  const girar: { no: Group; eixo: 'x' | 'y' | 'z'; passo: number }[] = [];
  const roda = (r: number, w: number, metal: 'ouro' | 'prata', giro: [number, number, number], passo: number, contasN: number) => {
    const p = new Bancada();
    p.por(metal, anel(r, w));
    emVolta(contasN, (a) => p.por(metal === 'ouro' ? 'prata' : 'ouro', bola(0.028), { em: [Math.cos(a) * (r + 0.02), 0, Math.sin(a) * (r + 0.02)] }));
    const no = p.montar(materiais), fora = new Group();
    fora.rotation.set(...giro); fora.position.y = 0.16; fora.add(no);
    girar.push({ no, eixo: 'y', passo });
    return fora;
  };
  const rodas = [roda(0.7, 0.045, 'ouro', [0.35, 0, 0.4], 0.35, 12), roda(0.58, 0.036, 'prata', [1.25, 0.2, -0.3], -0.5, 8), roda(0.46, 0.03, 'ouro', [0.2, 0, -1.05], 0.7, 8)];
  rodas.forEach((x) => b.anexar(x));
  b.por('luz', bola(0.15), { em: [0, 0.16, 0] });
  b.por('ouro', aro(0.2, 0.014, 48), { giro: [1.2, 0.3, 0], em: [0, 0.16, 0] });
  b.por('prata', haste(0.014, 1.5, 8), { giro: [0, 0, 0.42], em: [0, 0.16, 0] });
  b.por('ouro', haste(0.05, 0.16, 4, 0.001), { giro: [0, 0, 0.42], em: [-0.335, 0.91, 0] });
  return girar;
}

function chave(b: Bancada) {
  b.por('ouro', tornoMacio([[0.055, -0.92], [0.06, -0.4], [0.055, 0.1], [0.07, 0.22]], 24));
  for (const [y, r] of [[0.2, 0.12], [0.1, 0.09], [-0.94, 0.085], [-0.38, 0.085]] as const) b.por('ouro', aro(r, 0.032, 32), { giro: [Math.PI / 2, 0, 0], em: [0, y, 0] });
  b.por('ouro', bola(0.075), { em: [0, -1.01, 0] });
  // The bow: three rings like a clover, and a stone held where they meet.
  for (const a of [Math.PI / 2, Math.PI / 2 + TAU / 3, Math.PI / 2 - TAU / 3]) {
    const x = Math.cos(a) * 0.25, y = 0.62 + Math.sin(a) * 0.25;
    b.por('ouro', aro(0.2, 0.046, 48), { em: [x, y, 0] });
    b.por('latao', aro(0.13, 0.016, 40), { em: [x, y, 0] });
    b.por('ouro', bola(0.05), { em: [Math.cos(a) * 0.5, 0.62 + Math.sin(a) * 0.5, 0] });
  }
  b.por('gema', pedraLapidada(0.125, 0.18), { giro: [Math.PI / 2, 0, 0], em: [0, 0.62, 0.03] });
  b.por('gema', pedraLapidada(0.125, 0.18), { giro: [-Math.PI / 2, 0, 0], em: [0, 0.62, -0.03] });
  b.por('ouro', aro(0.13, 0.026, 40), { em: [0, 0.62, 0] });
  // The bit: a tree cut in the plate.
  const dente = new Shape();
  dente.moveTo(0, 0); dente.lineTo(0.36, 0); dente.lineTo(0.36, 0.11); dente.lineTo(0.25, 0.11); dente.lineTo(0.25, 0.17); dente.lineTo(0.4, 0.17);
  dente.lineTo(0.4, 0.29); dente.lineTo(0.25, 0.29); dente.lineTo(0.25, 0.35); dente.lineTo(0.34, 0.35); dente.lineTo(0.34, 0.44); dente.lineTo(0, 0.44); dente.closePath();
  b.por('ouro', placaDe(dente, 0.075, 0.014), { em: [0.03, -0.88, 0] });
  // Roots climbing the stem.
  for (const f of [0, Math.PI]) {
    const raiz: [number, number, number][] = Array.from({ length: 26 }, (_, i) => { const t = i / 25, a = f + t * TAU * 1.7, r = 0.085 + 0.02 * Math.sin(t * 9); return [Math.cos(a) * r, -0.3 + t * 0.62, Math.sin(a) * r]; });
    b.por('couro', fio(raiz, 0.026, 80, false, 7));
    b.por('gema', placaDe(lamina(0.07, 0.16, 0.02), 0.03, 0.008), { giro: [0, 0, f ? 0.9 : -0.9], em: [f ? -0.1 : 0.1, 0.02 + (f ? 0.12 : 0), 0.05] });
  }
}

function cristal(b: Bancada) {
  const ponta = (r: number, h: number) => torno([[r * 0.82, 0], [r, h * 0.12], [r * 0.94, h * 0.74], [0, h]], 6);
  const brotos: readonly [number, number, number, number, number, number][] = [
    [0, -0.5, 0, 0.27, 1.62, 0], [0.26, -0.52, 0.06, 0.17, 1.06, -0.36], [-0.27, -0.52, 0.04, 0.18, 1.16, 0.34], [0.1, -0.54, 0.28, 0.14, 0.78, -0.1],
    [-0.14, -0.54, 0.27, 0.11, 0.6, 0.3], [0.42, -0.56, 0.16, 0.1, 0.56, -0.66], [-0.44, -0.56, 0.12, 0.1, 0.52, 0.7], [0.06, -0.52, -0.28, 0.15, 0.94, -0.12],
  ];
  brotos.forEach(([x, y, z, r, h, g], i) => b.por('gema', ponta(r, h), { giro: [z * 0.9, i * 0.7, g], em: [x, y, z] }));
  // The rock it grew from.
  const rocha = new IcosahedronGeometry(0.62, 2), p = rocha.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = new Vector3().fromBufferAttribute(p, i), k = Math.round(v.x * 40) * 7 + Math.round(v.y * 40) * 13 + Math.round(v.z * 40) * 29;
    v.multiplyScalar(0.86 + sorte(k) * 0.26); p.setXYZ(i, v.x, v.y * 0.46, v.z * 0.86);
  }
  rocha.computeVertexNormals();
  b.por('pedra', rocha, { em: [0, -0.62, 0] });
  b.por('ouro', tornoMacio([[0.4, -1.02], [0.6, -1.02], [0.64, -0.96], [0.56, -0.88], [0.6, -0.82], [0.57, -0.78], [0.5, -0.8]], 8));
  emVolta(8, (a) => b.por('ouro', fio([[Math.cos(a) * 0.57, -0.84, Math.sin(a) * 0.57], [Math.cos(a) * 0.64, -0.68, Math.sin(a) * 0.6], [Math.cos(a) * 0.55, -0.52, Math.sin(a) * 0.5]], 0.028, 16, false, 8)));
}

function ampulheta(b: Bancada) {
  for (const s of [-1, 1]) {
    const prato: P2[] = [[0, 0.8], [0.54, 0.8], [0.54, 0.86], [0.6, 0.9], [0.62, 0.96], [0.58, 1], [0, 1]];
    b.por('latao', torno(s > 0 ? prato : prato.map(([r, y]) => [r, -y] as const).reverse(), 8));
    b.por('ouro', aro(0.56, 0.024, 8), { giro: [Math.PI / 2, 0, 0], em: [0, 0.83 * s, 0] });
    b.por('ouro', aro(0.35, 0.026, 48), { giro: [Math.PI / 2, 0, 0], em: [0, 0.78 * s, 0] });
  }
  emVolta(4, (a0) => {
    const a = a0 + TAU / 8, x = Math.cos(a) * 0.49, z = Math.sin(a) * 0.49;
    for (const f of [0, Math.PI]) b.por('ouro', fio(Array.from({ length: 30 }, (_, i) => { const t = i / 29, g = f + t * TAU * 3; return [x + Math.cos(g) * 0.024, -0.8 + t * 1.6, z + Math.sin(g) * 0.024] as [number, number, number]; }), 0.026, 90, false, 7));
    b.por('ouro', bola(0.062), { em: [x, 0, z] });
  });
  const vidro: P2[] = [[0.33, -0.78], [0.38, -0.6], [0.34, -0.32], [0.12, -0.08], [0.05, 0], [0.12, 0.08], [0.34, 0.32], [0.38, 0.6], [0.33, 0.78]];
  b.por('vidro', tornoMacio(vidro, 48, 60));
  b.por('ouro', aro(0.075, 0.022, 32), { giro: [Math.PI / 2, 0, 0] });
  b.por('areia', tornoMacio([[0, -0.77], [0.32, -0.77], [0.35, -0.62], [0.3, -0.54], [0.12, -0.42], [0, -0.34]], 36));
  b.por('areia', tornoMacio([[0, 0.03], [0.1, 0.1], [0.28, 0.28], [0.32, 0.4], [0.16, 0.36], [0, 0.32]], 36));
  b.por('luz', haste(0.012, 0.42, 8), { em: [0, -0.16, 0] });
}

const FEITAS: Record<ReliquiaId, (b: Bancada, m: Materiais) => PecaPronta['gira'] | void> = { lanterna, adaga, coroa, calice, concha, ampola, pena, sino, esfera, chave, cristal, ampulheta };
/** How each one stands when it is shown still: a lean and a size, so all twelve weigh the same on the shelf. */
const POSTURA: Partial<Record<ReliquiaId, { inclina?: number; tomba?: number; escala?: number }>> = {
  adaga: { inclina: -0.62, escala: 1.02 }, chave: { inclina: 0.5 }, pena: { inclina: -0.34, escala: 1.12 }, coroa: { tomba: 0.2, escala: 1.12 }, concha: { escala: 1.04 },
};

export function criarReliquia(id: ReliquiaId, materiais: Materiais): PecaPronta {
  const b = new Bancada();
  const gira = FEITAS[id](b, materiais) ?? [];
  const peca = b.montar(materiais), grupo = new Group(), { inclina = 0, tomba = 0, escala = 1 } = POSTURA[id] ?? {};
  peca.rotation.set(tomba, 0, inclina); peca.scale.setScalar(escala);
  if (id === 'coroa') peca.position.y = -0.1;
  grupo.add(peca);
  return { grupo, gira };
}
