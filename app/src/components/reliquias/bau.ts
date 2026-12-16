import { CircleGeometry, ExtrudeGeometry, Group, Mesh, Shape, type Material } from 'three';
import { aro, Bancada, bloco, bola, fio, haste, pedraLapidada, placaDe, por, type Materiais } from './oficina';

/**
 * The chest: oak planks, hammered brass straps with rivets, a hexagonal lock with the flame of the ofensiva
 * and a lid of real staves that opens on its back edge. Two units wide, its feet on y = 0.
 */
export interface BauPronto {
  readonly grupo: Group;
  /** Turns on x: 0 closed, negative opens. */
  readonly tampa: Group;
  /** The hasp, on the lid: turns on x, positive lifts it. */
  readonly trinco: Group;
  /** Where the relic rests and the light comes from, in the chest's own space. */
  readonly boca: { readonly y: number };
}

const L = 2, P = 1.3, A = 0.86, PE = 0.1;
const RAIO_Z = P / 2, ALTO = 0.56;

const arcoDe = (a0: number, a1: number, dentro: number, fora: number) => {
  const s = new Shape(), n = 8, em = (a: number, k: number) => [Math.cos(a) * (RAIO_Z + k), Math.sin(a) * (ALTO + k)] as const;
  for (let i = 0; i <= n; i++) { const [x, y] = em(a0 + ((a1 - a0) * i) / n, fora); if (i) s.lineTo(x, y); else s.moveTo(x, y); }
  for (let i = n; i >= 0; i--) { const [x, y] = em(a0 + ((a1 - a0) * i) / n, dentro); s.lineTo(x, y); }
  s.closePath();
  return s;
};
/** A strip of the lid's arch, `w` wide along the chest. */
function arco(a0: number, a1: number, dentro: number, fora: number, w: number, chanfro = 0.008) {
  const g = new ExtrudeGeometry(arcoDe(a0, a1, dentro, fora), { depth: w - chanfro * 2, bevelEnabled: true, bevelSize: chanfro, bevelThickness: chanfro, bevelSegments: 1, curveSegments: 1 });
  g.translate(0, 0, -(w - chanfro * 2) / 2);
  // The arch is drawn in x-y; on the chest it lives in z-y and runs along x. Its front is +z.
  g.rotateY(-Math.PI / 2);
  return g;
}
/** The grain of a plank runs along it: the map is laid by size, not by face. */
function veio<T extends ReturnType<typeof bloco>>(g: T, semente: number): T {
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.34 + semente * 0.37, (p.getY(i) + p.getZ(i) * 0.7) * 0.8 + semente * 0.23);
  return g;
}

export function criarBau(m: Materiais): BauPronto {
  const caixa = new Bancada(), tampaB = new Bancada(), trincoB = new Bancada();

  // ----- the box: three planks a side, inside a brass frame -----
  const tabua = A / 3;
  for (let i = 0; i < 3; i++) {
    const y = PE + tabua * (i + 0.5);
    for (const s of [1, -1]) {
      caixa.por('madeira', veio(bloco(L - 0.06, tabua - 0.014, 0.1, 0.014), i + s * 3), { em: [0, y, s * (P / 2 - 0.05)] });
      caixa.por('madeira', veio(bloco(P - 0.1, tabua - 0.014, 0.1, 0.014), i + s * 5 + 1), { giro: [0, Math.PI / 2, 0], em: [s * (L / 2 - 0.05), y, 0] });
    }
  }
  caixa.por('fundo', bloco(L - 0.14, 0.06, P - 0.14, 0.01), { em: [0, PE + 0.04, 0] });
  for (const s of [1, -1]) {
    // Frame: top and bottom rails, corner posts.
    for (const [y, h] of [[PE + 0.05, 0.12], [PE + A - 0.04, 0.1]] as const) {
      caixa.por('latao', bloco(L + 0.05, h, 0.05, 0.014), { em: [0, y, s * (P / 2 + 0.01)] });
      caixa.por('latao', bloco(P + 0.05, h, 0.05, 0.014), { giro: [0, Math.PI / 2, 0], em: [s * (L / 2 + 0.01), y, 0] });
    }
    for (const t of [1, -1]) {
      caixa.por('latao', bloco(0.15, A, 0.05, 0.014), { em: [s * (L / 2 - 0.05), PE + A / 2, t * (P / 2 + 0.014)] });
      caixa.por('latao', bloco(0.15, A, 0.05, 0.014), { giro: [0, Math.PI / 2, 0], em: [s * (L / 2 + 0.014), PE + A / 2, t * (P / 2 - 0.05)] });
      caixa.por('ouro', bola(0.085), { em: [s * (L / 2 - 0.06), 0.06, t * (P / 2 - 0.06)], escala: [1, 0.8, 1] });
    }
  }
  // Two straps on the front and the back, with rivets.
  for (const x of [-0.56, 0.56]) for (const s of [1, -1]) {
    caixa.por('latao', bloco(0.15, A, 0.04, 0.012), { em: [x, PE + A / 2, s * (P / 2 + 0.014)] });
    for (const y of [0.24, 0.44, 0.64, 0.84]) caixa.por('ouro', bola(0.026), { em: [x, PE + y - 0.06, s * (P / 2 + 0.04)], escala: [1, 1, 0.6] });
  }
  for (const s of [1, -1]) for (const t of [1, -1]) for (const y of [0.3, 0.52, 0.74]) caixa.por('ouro', bola(0.024), { em: [s * (L / 2 - 0.05), PE + y - 0.06, t * (P / 2 + 0.042)], escala: [1, 1, 0.6] });
  // Rings on the sides.
  for (const s of [1, -1]) {
    caixa.por('ouro', haste(0.09, 0.06, 20), { giro: [0, 0, Math.PI / 2], em: [s * (L / 2 + 0.03), 0.66, 0] });
    caixa.por('ouro', aro(0.15, 0.026, 36), { giro: [0.1, Math.PI / 2, 0], em: [s * (L / 2 + 0.075), 0.53, 0] });
  }
  // The lock: a hexagon like the week's medallions, the keyhole and the flame over it.
  const hex = (r: number) => { const s = new Shape(); for (let i = 0; i < 6; i++) { const a = Math.PI / 2 + (i / 6) * Math.PI * 2; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r * 1.1); else s.moveTo(0, r * 1.1); } s.closePath(); return s; };
  const z = P / 2 + 0.05;
  caixa.por('latao', placaDe(hex(0.27), 0.07, 0.02), { em: [0, 0.66, z] });
  caixa.por('ouro', placaDe(hex(0.215), 0.07, 0.014), { em: [0, 0.66, z + 0.022] });
  caixa.por('fundo', haste(0.045, 0.02, 20), { giro: [Math.PI / 2, 0, 0], em: [0, 0.64, z + 0.06] });
  const fenda = new Shape(); fenda.moveTo(-0.018, 0); fenda.lineTo(0.018, 0); fenda.lineTo(0.032, -0.12); fenda.lineTo(-0.032, -0.12); fenda.closePath();
  caixa.por('fundo', placaDe(fenda, 0.02, 0), { em: [0, 0.64, z + 0.06] });

  // ----- the lid, around its hinge: y = 0 is the rim, z = 0 the middle -----
  const passos = 7, abertura = Math.PI / passos;
  for (let i = 0; i < passos; i++) {
    const g = arco(i * abertura + 0.012, (i + 1) * abertura - 0.012, -0.07, 0, L - 0.04);
    tampaB.por('madeira', veio(g, i * 2 + 11));
  }
  for (const s of [1, -1]) {
    const meia = new Shape(); meia.moveTo(-RAIO_Z + 0.012, 0); for (let i = 0; i <= 20; i++) { const a = Math.PI - (i / 20) * Math.PI; meia.lineTo(Math.cos(a) * (RAIO_Z - 0.012), Math.sin(a) * (ALTO - 0.012)); } meia.closePath();
    tampaB.por('madeira', veio(placaDe(meia, 0.06, 0.008), s * 7), { giro: [0, Math.PI / 2, 0], em: [s * (L / 2 - 0.03), 0, 0] });
    tampaB.por('latao', arco(0, Math.PI, -0.075, 0.026, 0.14), { em: [s * (L / 2 - 0.05), 0, 0] });
    tampaB.por('latao', bloco(L + 0.05, 0.09, 0.05, 0.014), { em: [0, 0.045, s * (RAIO_Z + 0.01)] });
    tampaB.por('latao', bloco(P + 0.05, 0.09, 0.05, 0.014), { giro: [0, Math.PI / 2, 0], em: [s * (L / 2 + 0.01), 0.045, 0] });
  }
  for (const x of [-0.56, 0.56]) {
    tampaB.por('latao', arco(0, Math.PI, 0, 0.026, 0.15), { em: [x, 0, 0] });
    for (let i = 1; i < 8; i++) { const a = (i / 8) * Math.PI; tampaB.por('ouro', bola(0.026), { em: [x, Math.sin(a) * (ALTO + 0.03), Math.cos(a) * (RAIO_Z + 0.03)] }); }
  }
  for (const s of [1, -1]) for (let i = 1; i < 8; i++) { const a = (i / 8) * Math.PI; tampaB.por('ouro', bola(0.022), { em: [s * (L / 2 - 0.05), Math.sin(a) * (ALTO + 0.03), Math.cos(a) * (RAIO_Z + 0.03)] }); }
  // A raised line of gold between the straps, and a stone on the crown.
  for (const a of [Math.PI * 0.3, Math.PI * 0.7]) tampaB.por('ouro', fio([[-0.46, Math.sin(a) * (ALTO + 0.008), Math.cos(a) * (RAIO_Z + 0.008)], [0, Math.sin(a) * (ALTO + 0.008), Math.cos(a) * (RAIO_Z + 0.008)], [0.46, Math.sin(a) * (ALTO + 0.008), Math.cos(a) * (RAIO_Z + 0.008)]], 0.013, 12, false, 6));
  tampaB.por('ouro', placaDe(hex(0.15), 0.05, 0.012), { giro: [-Math.PI / 2 + 0.62, 0, 0], em: [0, Math.sin(Math.PI * 0.32) * (ALTO + 0.01), Math.cos(Math.PI * 0.32) * (RAIO_Z + 0.01)] });
  tampaB.por('gema', pedraLapidada(0.095, 0.15), { giro: [0.95, 0, 0], em: [0, Math.sin(Math.PI * 0.32) * (ALTO + 0.035), Math.cos(Math.PI * 0.32) * (RAIO_Z + 0.035)] });

  // The hasp, hung from the lid over the lock.
  trincoB.por('ouro', bloco(0.17, 0.3, 0.045, 0.014), { em: [0, -0.12, 0] });
  trincoB.por('latao', haste(0.04, 0.24, 14), { giro: [0, 0, Math.PI / 2] });
  trincoB.por('ouro', aro(0.055, 0.02, 24), { em: [0, -0.28, 0.012] });

  const grupo = new Group(), tampa = new Group(), trinco = trincoB.montar(m), miolo = tampaB.montar(m);
  grupo.add(caixa.montar(m));
  tampa.position.set(0, PE + A + 0.01, -RAIO_Z);
  miolo.position.z = RAIO_Z;
  trinco.position.set(0, 0.05, RAIO_Z * 2 + 0.075);
  tampa.add(miolo, trinco);
  grupo.add(tampa);

  // What is inside: not empty, a floor of light.
  const chao = new Mesh(por(new CircleGeometry(0.52, 40), { giro: [-Math.PI / 2, 0, 0], escala: 1 }), m.luz as Material);
  chao.scale.set(1.6, 1, 1); chao.position.y = PE + 0.1;
  grupo.add(chao);
  return { grupo, tampa, trinco, boca: { y: PE + A } };
}
