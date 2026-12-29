/**
 * As plantas da estufa, folha por folha. Cada uma é montada duas vezes com o mesmo sorteio, viçosa e com sede: a cena passa de uma pose
 * para a outra (`aMurcha`). A sede é um convite para olhar a terra, então nenhuma planta aparece morta.
 */
import { BufferAttribute, BufferGeometry, Color, Vector3 } from 'three';
import { sorte } from '@/components/reliquias/oficina';
import type { TipoDePlanta } from '@/lib/jardim/tipos';

/** A altura da terra no vaso, de onde tudo nasce. */
export const TERRA = .55;
type Tinta = (t: number, beira: number) => Color;
interface Fita { de: Vector3; rumo: Vector3; cima: Vector3; comprimento: number; largura: (t: number) => number; grossura: number | ((t: number) => number); cor: Tinta; /** Quanto se enrola para baixo da própria face; negativo, fecha para cima. */ curva?: number; /** O peso, que puxa a ponta para o chão. */ cai?: number; /** As beiras sobem, como uma calha. */ calha?: number; n?: number; k?: number }
interface Quadro { p: Vector3; d: Vector3; c: Vector3 }

const v = (x: number, y: number, z: number) => new Vector3(x, y, z), BAIXO = v(0, -1, 0), lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const rumoDe = (volta: number, sobe: number) => v(Math.sin(volta) * Math.cos(sobe), Math.sin(sobe), Math.cos(volta) * Math.cos(sobe));
/** A face de cima de quem aponta para `d`. */
const faceDe = (d: Vector3, volta: number) => { const c = v(-Math.sin(volta), 0, -Math.cos(volta)).addScaledVector(v(0, 1, 0), .35); return c.addScaledVector(d, -c.dot(d)).normalize(); };
const degrade = (baixo: string, ponta: string, nervura = 0): Tinta => { const a = new Color(baixo), b = new Color(ponta), c = new Color(); return (t, beira) => c.copy(a).lerp(b, t).multiplyScalar(1 + nervura * (1 - Math.min(1, beira * 5)) - beira * .06); };
const folhaOval = (largo: number) => (t: number) => Math.pow(Math.sin(Math.PI * Math.pow(Math.min(1, t), .72)), .85) * largo;

class Rascunho {
  readonly pos: number[] = []; readonly cor: number[] = []; readonly idx: number[] = []; readonly vento: number[] = [];
  private ponto(p: Vector3, c: Color, k = 1) { this.pos.push(p.x, p.y, p.z); this.cor.push(c.r * k, c.g * k, c.b * k); this.vento.push(Math.max(0, p.y - TERRA)); }
  fita({ de, rumo, cima, comprimento, largura, grossura, cor, curva = 0, cai = 0, calha = 0, n = 10, k = 6 }: Fita): Quadro[] {
    const inicio = this.pos.length / 3, p = de.clone(), d = rumo.clone().normalize(), c = cima.clone(), lado = v(0, 0, 0), q = v(0, 0, 0), quadros: Quadro[] = [], passo = 1 / n;
    for (let i = 0; i <= n; i++) {
      const t = i * passo, l = largura(t) / 2, g = (typeof grossura === 'number' ? grossura * Math.min(1, (1 - t) * 6 + .1) : grossura(t)) / 2; lado.crossVectors(d, c).normalize(); quadros.push({ p: p.clone(), d: d.clone(), c: c.clone() });
      for (let j = 0; j < k; j++) { const a = j / k * Math.PI * 2, x = Math.cos(a); q.copy(p).addScaledVector(lado, x * l).addScaledVector(c, Math.sin(a) * g + calha * l * Math.abs(x)); this.ponto(q, cor(t, Math.abs(x))); }
      if (i < n) { for (let j = 0; j < k; j++) { const a = inicio + i * k + j, b = inicio + i * k + (j + 1) % k; this.idx.push(a, b, a + k, b, b + k, a + k); } p.addScaledVector(d, comprimento * passo); d.addScaledVector(c, -curva * passo).addScaledVector(BAIXO, cai * passo * comprimento).normalize(); c.addScaledVector(d, -c.dot(d)).normalize(); }
    }
    return quadros;
  }
  bolinha(em: Vector3, raio: number, cor: string, achata = 1, n = 10) {
    const inicio = this.pos.length / 3, c = new Color(cor), m = Math.round(n * .7), q = v(0, 0, 0);
    for (let i = 0; i <= m; i++) for (let j = 0; j < n; j++) { const a = i / m * Math.PI, b = j / n * Math.PI * 2; q.set(Math.sin(a) * Math.cos(b) * raio, Math.cos(a) * raio * achata, Math.sin(a) * Math.sin(b) * raio).add(em); this.ponto(q, c, .82 + .24 * Math.cos(a)); }
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = inicio + i * n + j, b = inicio + i * n + (j + 1) % n; this.idx.push(a, b, a + n, b, b + n, a + n); }
  }
}

/** `m` é 0 na pose viçosa e 1 na pose com sede; `s` sorteia as formas. */
type Receita = (r: Rascunho, s: number, m: number) => void;
const caule = (cor = '#5c7a3a'): Pick<Fita, 'largura' | 'grossura' | 'cor'> => ({ largura: t => .026 - t * .01, grossura: t => .026 - t * .01, cor: degrade(cor, '#86a850') });
const FLORES = [['#7d4bc4', '#d9b8ff'], ['#d65a86', '#ffd3e0'], ['#f0dca8', '#fffaf0'], ['#4a6fd6', '#c3d6ff']] as const;

const RECEITAS: Record<TipoDePlanta, Receita> = {
  // Costela-de-adão: folhas largas e recortadas em hastes compridas.
  folhagem: (r, s, m) => { for (let i = 0; i < 10; i++) {
    const volta = i * 2.39996 + s, f = i / 9, d = rumoDe(volta, 1.46 - f * .62 - m * .12), tom = degrade('#1c5a36', i % 3 ? '#3f9a50' : '#69b85a', .4);
    r.fita({ de: v(Math.sin(volta) * .05, TERRA - .02, Math.cos(volta) * .05), rumo: d, cima: faceDe(d, volta), comprimento: 1.32 - f * .42 + sorte(s + i) * .14, cai: 1.25 + f * .45 + m * 1.5, calha: .16 - m * .1, grossura: t => t < .5 ? .024 : .012, cor: (t, b) => t < .5 ? tom(.3, 1) : tom((t - .5) * 2, b), n: 44, k: 8,
      largura: t => { if (t < .5) return .024; const x = (t - .5) * 2, corte = x > .3 && x < .92 ? Math.pow(Math.abs(Math.sin(x * Math.PI * 4.5)), .4) : 1; return folhaOval(.7 - f * .14)(x) * (.56 + .44 * corte) * (1 - m * .16) + .012; } });
  } },
  // Echeveria: uma roseta gorda, da beira para o miolo.
  suculenta: (r, s, m) => { for (let i = 0; i < 46; i++) {
    const f = i / 45, volta = i * 2.39996 + s, d = rumoDe(volta, lerp(.16, 1.42, f) - m * .22 * (1 - f)), l = lerp(.46, .13, Math.pow(f, .8));
    r.fita({ de: v(Math.sin(volta) * .05, TERRA + .05 + f * .13, Math.cos(volta) * .05), rumo: d, cima: faceDe(d, volta), comprimento: l * (1 - m * .1), curva: -.75 + m * .7, calha: .1, largura: t => Math.pow(Math.sin(Math.PI * Math.pow(t, 1.55) * .985 + .02), .62) * l * .52 * (1 - m * .16), grossura: t => .062 * (1 - t * .55) * (1 - m * .4), n: 12, k: 8,
      cor: (t, b) => new Color('#5fa08c').lerp(new Color('#a9d8bf'), f * .8).lerp(new Color('#e58fa4'), Math.pow(t, 5) * .85 + b * t * .12) });
  } },
  // Manjericão: hastes com pares de folhas cruzadas.
  erva: (r, s, m) => { for (let i = 0; i < 9; i++) {
    const volta = i * 2.39996 + s, f = i / 8, d = rumoDe(volta, 1.5 - f * .5), alto = .98 - f * .34 + sorte(s + i) * .12, haste = r.fita({ de: v(Math.sin(volta) * .09 * f, TERRA - .02, Math.cos(volta) * .09 * f), rumo: d, cima: faceDe(d, volta), comprimento: alto, cai: .25 + m * 1.5, ...caule(), n: 16, k: 5 });
    [4, 7, 10, 13, 16].forEach((onde, a) => { const { p, d: sobe, c } = haste[onde], lado = v(0, 0, 0).crossVectors(sobe, c).normalize(), eixo = a % 2 ? lado : c; for (const l of a === 4 ? [1, -1, .6, -.6] : [1, -1]) {
      const para = eixo.clone().multiplyScalar(Math.sign(l)).addScaledVector(sobe, a === 4 ? 1 : .45).normalize(), cima = sobe.clone().addScaledVector(para, -sobe.dot(para)).normalize(), tom = degrade('#2c7a35', a > 2 ? '#93d25e' : '#59ad48', .25);
      r.fita({ de: p, rumo: para, cima, comprimento: (.27 - a * .024) * Math.abs(l) * (1 - m * .1), curva: .7 + m * .5, cai: m * 7, calha: .22, largura: folhaOval(.17 - a * .014), grossura: .012, cor: tom, n: 8, k: 6 });
    } });
  } },
  // Anêmonas: folhas baixas e flores altas, que baixam a cabeça com sede.
  flor: (r, s, m) => {
    for (let i = 0; i < 16; i++) { const volta = i * 2.39996 + s, d = rumoDe(volta, .85 + sorte(s + i) * .45); r.fita({ de: v(0, TERRA - .02, 0), rumo: d, cima: faceDe(d, volta), comprimento: .5 + sorte(s + i + 3) * .2, cai: 1.9 + m * 1.8, calha: .25, largura: folhaOval(.13), grossura: .012, cor: degrade('#24643a', '#74b04f', .3), n: 12, k: 6 }); }
    for (let i = 0; i < 7; i++) {
      const volta = i * 2.39996 + s + 1, f = i / 6, d = rumoDe(volta, 1.46 - f * .42), haste = r.fita({ de: v(0, TERRA - .02, 0), rumo: d, cima: faceDe(d, volta), comprimento: 1.14 - f * .3, cai: .2 + m * (1.7 + f), ...caule(), n: 18, k: 5 }), { p, d: sobe, c } = haste[18], lado = v(0, 0, 0).crossVectors(sobe, c).normalize(), [fundo, clara] = FLORES[Math.floor(sorte(s + 77) * 4) % 4];
      // A flor olha um pouco para quem vê.
      const face = sobe.clone().addScaledVector(v(0, .1, 1), (1 - m) * .75).normalize(); c.addScaledVector(face, -c.dot(face)).normalize(); lado.crossVectors(face, c).normalize();
      for (let a = 0; a < 16; a++) { const g = a / 16 * Math.PI * 2 + (a % 2) * .1, fora = c.clone().multiplyScalar(Math.cos(g)).addScaledVector(lado, Math.sin(g)), para = fora.addScaledVector(face, (a % 2 ? .5 : .28) + m * .7).normalize(), cima = face.clone().addScaledVector(para, -face.dot(para)).normalize(); r.fita({ de: p, rumo: para, cima, comprimento: .2 - f * .03, curva: .35, calha: .2, largura: folhaOval(.1), grossura: .008, cor: degrade(fundo, clara), n: 7, k: 6 }); }
      r.bolinha(p.clone().addScaledVector(face, .02), .046, '#f0b63e', .8); for (let a = 0; a < 9; a++) { const g = a / 9 * Math.PI * 2; r.bolinha(p.clone().addScaledVector(c, Math.cos(g) * .055).addScaledVector(lado, Math.sin(g) * .055).addScaledVector(face, .038), .011, '#ffe08a', 1, 5); }
    }
  },
  // Tomateiro no tutor, com frutos em vários pontos.
  horta: (r, s, m) => {
    r.fita({ de: v(.06, TERRA - .05, -.05), rumo: v(-.02, 1, 0), cima: v(0, 0, -1), comprimento: 1.36, largura: () => .036, grossura: () => .036, cor: degrade('#7a5230', '#b98a55'), n: 4, k: 6 });
    const pe = r.fita({ de: v(0, TERRA - .02, .02), rumo: v(.03, 1, 0), cima: v(0, 0, -1), comprimento: 1.22, cai: m * .06, ...caule('#4d6e30'), n: 24, k: 6 });
    for (let i = 0; i < 13; i++) {
      const { p } = pe[3 + Math.floor(i * 1.65)], volta = i * 2.39996 + s, f = i / 12, d = rumoDe(volta, .55 + f * .4), ramo = r.fita({ de: p, rumo: d, cima: faceDe(d, volta), comprimento: .46 - f * .16, cai: 1.6 + m * 4, ...caule(), n: 10, k: 5 });
      [3, 5, 7, 10].forEach((onde, a) => { const { p: q, d: vai, c } = ramo[onde], lado = v(0, 0, 0).crossVectors(vai, c).normalize(); for (const l of a === 3 ? [0] : [1, -1]) { const para = vai.clone().addScaledVector(lado, l * 1.3).normalize(), cima = c.clone().addScaledVector(para, -c.dot(para)).normalize(); r.fita({ de: q, rumo: para, cima, comprimento: a === 3 ? .19 : .15, curva: .5, cai: m * 5, calha: .15, largura: t => folhaOval(.1)(t) * (.72 + .28 * Math.abs(Math.cos(t * Math.PI * 4))), grossura: .01, cor: degrade('#23662f', '#6db04a', .25), n: 10, k: 6 }); } });
    }
    for (let i = 0; i < 9; i++) { const volta = sorte(s + i * 3) * 1.9 - .95 + (i % 3 === 2 ? 3 : 0), y = TERRA + .3 + i * .085, raio = .062 + sorte(s + i) * .022; r.bolinha(v(Math.sin(volta) * .17, y, Math.cos(volta) * .17), raio, i < 5 ? '#d23a26' : i < 7 ? '#e8892f' : '#9ab84a', .92, 14); }
  },
  // Limoeiro pequeno, de tronco torto.
  arvore: (r, s, m) => {
    const tronco = r.fita({ de: v(0, TERRA - .04, 0), rumo: v(.32, 1, .05), cima: v(0, 0, -1), comprimento: .74, curva: 0, cai: -.6, largura: t => .1 - t * .045, grossura: t => .1 - t * .045, cor: degrade('#5a3d28', '#8c6a48'), n: 14, k: 8 });
    for (let i = 0; i < 9; i++) {
      const { p } = tronco[Math.min(14, 7 + i)], volta = i * 2.39996 + s, f = i / 8, d = rumoDe(volta, .35 + f * 1.0), galho = r.fita({ de: p, rumo: d, cima: faceDe(d, volta), comprimento: .46 - f * .1, cai: -.3 + m * 1.1, largura: t => .034 - t * .02, grossura: t => .034 - t * .02, cor: degrade('#6b4a30', '#7f7a45'), n: 8, k: 5 }), fim = galho[8].p;
      for (let a = 0; a < 34; a++) { const y = 1 - (a + .5) / 34 * 1.75, q = Math.sqrt(Math.max(0, 1 - y * y)), g = a * 2.39996, fora = v(Math.cos(g) * q, y * .8, Math.sin(g) * q), de = fim.clone().addScaledVector(fora, .15), para = fora.clone().addScaledVector(rumoDe(g + a, .2), .7).normalize(), cima = v(0, 1, 0).addScaledVector(fora, .4).addScaledVector(para, -para.y - .4 * fora.dot(para)).normalize(); r.fita({ de, rumo: para, cima, comprimento: .15 + sorte(a + i * 40) * .05, curva: .5, cai: m * 9, calha: .2, largura: folhaOval(.068), grossura: .008, cor: degrade('#1f5b30', y > .2 ? '#7dbb52' : '#3f8a42', .3), n: 5, k: 5 }); }
      if (i % 2 === 0 || i > 6) r.bolinha(fim.clone().add(v(.05, -.13, .12)), .058, '#f2c93a', 1.18, 12);
    }
  },
  // Espada-de-são-jorge: lâminas em pé, com a beira clara.
  outra: (r, s, m) => { const escura = new Color('#1d4a37'), clara = new Color('#7fae7a'), beirada = new Color('#e2cf74'); for (let i = 0; i < 13; i++) {
    const volta = i * 2.39996 + s, f = i / 12, d = rumoDe(volta, 1.54 - f * .2 - m * .16 * (.4 + f)), alto = 1.3 - f * .62 + sorte(s + i) * .1, gira = v(Math.cos(volta * 1.7), 0, Math.sin(volta * 1.7)); gira.z = Math.abs(gira.z) + .5; gira.addScaledVector(d, -gira.dot(d)).normalize();
    r.fita({ de: v(Math.sin(volta) * .17 * Math.sqrt(f), TERRA - .03, Math.cos(volta) * .17 * Math.sqrt(f)), rumo: d, cima: gira, comprimento: alto, cai: m * .28 * f, calha: .22 + m * .22, largura: t => (.1 + .055 * Math.sin(t * Math.PI * .8)) * Math.pow(Math.min(1, (1 - t) * 3.2), .7), grossura: .022, n: 34, k: 10,
      cor: (t, b) => new Color().copy(escura).lerp(clara, Math.pow(.5 + .5 * Math.sin(t * alto * 58 + i * 2 + Math.sin(t * 23) * 1.4), 2.4) * .75).lerp(beirada, b > .9 ? .9 : 0) });
  } },
};

/** A planta de um tipo, com as duas poses na mesma malha. `muda` encolhe tudo num broto. */
export function plantaDe(tipo: TipoDePlanta, semente: number): BufferGeometry {
  const pose = (m: number) => { const r = new Rascunho(); RECEITAS[tipo](r, semente, m); const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(r.pos), 3)); g.setIndex(r.idx); g.computeVertexNormals(); return { r, g }; };
  const { r, g } = pose(0), { g: seca } = pose(1);
  g.setAttribute('color', new BufferAttribute(new Float32Array(r.cor), 3)); g.setAttribute('aVento', new BufferAttribute(new Float32Array(r.vento), 1)); g.setAttribute('aMurcha', seca.getAttribute('position')); g.setAttribute('aNormalM', seca.getAttribute('normal')); return g;
}
/** Duas folhinhas que acabam de sair da terra: o jardim que ainda vai começar. */
export function brotoDe(): BufferGeometry {
  const pose = (m: number) => { const r = new Rascunho(), haste = r.fita({ de: v(0, TERRA - .02, 0), rumo: v(.12, 1, 0), cima: v(0, 0, -1), comprimento: .4, cai: m * 1.5, largura: () => .03, grossura: () => .03, cor: degrade('#a8c878', '#7fc05a'), n: 10, k: 6 }), p = haste[10].p; for (const l of [1, -1]) { const d = v(l, .75, .25).normalize(), c = v(-l * .6, 1, 0); c.addScaledVector(d, -c.dot(d)).normalize(); r.fita({ de: p, rumo: d, cima: c, comprimento: .38, curva: .8, cai: m * 4, calha: .25, largura: folhaOval(.24), grossura: .02, cor: degrade('#5aa845', '#b6e37a', .3), n: 12, k: 8 }); } const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(r.pos), 3)); g.setIndex(r.idx); g.computeVertexNormals(); return { r, g }; };
  const { r, g } = pose(0), { g: seca } = pose(1); g.setAttribute('color', new BufferAttribute(new Float32Array(r.cor), 3)); g.setAttribute('aVento', new BufferAttribute(new Float32Array(r.vento), 1)); g.setAttribute('aMurcha', seca.getAttribute('position')); g.setAttribute('aNormalM', seca.getAttribute('normal')); return g;
}
