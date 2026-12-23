/**
 * As roupas do guarda-roupa vivo, costuradas por código: um molde para cada tipo, com dobras, avesso e caimento. A cor é a que a pessoa
 * escreveu. O tecido pende do cabide como um pêndulo (`balancar`). Cabem entre y = -1.3 e o gancho, em y = 1.42.
 */
import { BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, DoubleSide, Group, Mesh, MeshStandardMaterial, RepeatWrapping, Shape, Vector3, type IUniform, type Material } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { aro, bloco, bola, fio, haste, pedraLapidada, placaDe, por, sorte, type P2, type Pose } from '@/components/reliquias/oficina';
import type { TipoDeRoupa } from '@/lib/espelho/roupas';

export interface RoupaViva {
  grupo: Group; tipo: TipoDeRoupa; /** Gira sozinho, para abraçar o varão enquanto a peça se vira. */ gancho?: Mesh; /** A altura de onde ela pende e a da barra. */ topo: number; pe: number;
  pintar(cor: string): void; /** A inclinação do pêndulo, para os lados e para a frente, e o tempo. */ balancar(x: number, z: number, t: number): void; /** De 0 (em uso) a 1 (esquecida no armário): a cor adormece. */ adormecer(quanto: number): void; soltar(): void;
}

type V3 = readonly [number, number, number];
const VOLTA = Math.PI * 2, DEITA = [Math.PI / 2, 0, 0] as const, FRENTE = Math.PI / 2;
const mistura = (a: number, b: number, k: number) => a + (b - a) * k, macio = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/* ---------- O molde ---------- */
/** Um anel do molde: altura, meia largura, meia espessura e, se preciso, o centro. */
interface Anel { y: number; rx: number; rz: number; x?: number; z?: number }
interface Corte { lados?: number; passos?: number; /** 2 é um oval; mais que isso, mais chapado. */ quadra?: number; /** O fundo das dobras, na barra. */ dobra?: number; /** Quantas ondas grandes dá a barra. */ ondas?: number; /** De que altura as dobras nascem. */ nasce?: number;
  /** Quanto a gola desce na frente e se ela é em V. */ decote?: number; emV?: boolean; /** Meia abertura na frente, em radianos, de cima (0) até embaixo (1). */ abre?: (v: number) => number; semente?: number; /** Mexe num ponto pronto. */ ajuste?: (p: Vector3, a: number, v: number) => void }

/** Dobras de pano pendurado: ondas largas com o vinco para dentro, mais uma ruga fina. De -1 a 1. */
const dobras = (a: number, y: number, ondas: number, s: number) => {
  const crista = (x: number) => 1 - 2 * Math.pow(Math.abs(Math.sin(x / 2)), 1.5);
  return -(crista(ondas * a + s + Math.sin(y * 1.6 + s) * .5) * .55 + crista((ondas * 2 + 1) * a + s * 2.3 + Math.sin(y * 2.4 + s * 3) * .7) * .3 + Math.sin((ondas * 4 + 1) * a + s * 5 + y) * .15);
};
/** O pano que passa por vários anéis, de cima para baixo. Devolve também como achar um ponto dele, para pregar botões e costuras. */
function molde(aneis: readonly Anel[], corte: Corte = {}) {
  const { lados = 84, passos = 52, quadra = 2.3, dobra = 0, ondas = 5, nasce = .5, decote = 0, emV = false, abre, semente = 1, ajuste } = corte;
  const curva = (k: 'y' | 'rx' | 'rz' | 'x' | 'z') => new CatmullRomCurve3(aneis.map((anel, i) => new Vector3(i, anel[k] ?? 0, 0)), false, 'centripetal'), curvas = { y: curva('y'), rx: curva('rx'), rz: curva('rz'), x: curva('x'), z: curva('z') };
  const topo = aneis[0].y, barra = aneis[aneis.length - 1].y, e = 2 / quadra, sinal = (n: number) => Math.sign(n) * Math.pow(Math.abs(n), e);
  const forca = (y: number) => dobra * macio(nasce, barra, y);
  const ponto = (a: number, v: number, folga = 0) => {
    const y = curvas.y.getPoint(v).y, rx = curvas.rx.getPoint(v).y, rz = curvas.rz.getPoint(v).y, c = sinal(Math.cos(a)), s = sinal(Math.sin(a)), d = forca(y) * dobras(a, y, ondas, semente) + folga;
    const frente = Math.max(0, Math.sin(a)), desce = decote * (emV ? Math.max(0, 1 - Math.abs(Math.cos(a)) / .78) : Math.pow(frente, 2.2)) * Math.pow(1 - v, 3);
    const p = new Vector3(curvas.x.getPoint(v).y + (rx + d * .55) * c, y - desce, curvas.z.getPoint(v).y + (rz + d) * s); ajuste?.(p, a, v); return p;
  };
  const colunas = lados + 1, pos = new Float32Array(colunas * (passos + 1) * 3), cor = new Float32Array(pos.length), uv = new Float32Array(colunas * (passos + 1) * 2), faces: number[] = [];
  for (let j = 0; j <= passos; j++) for (let i = 0; i <= lados; i++) {
    const v = j / passos, vao = abre?.(v) ?? 0, a = FRENTE + vao + i / lados * (VOLTA - vao * 2), n = j * colunas + i, p = ponto(a, v), y = mistura(topo, barra, v);
    p.toArray(pos, n * 3); const luz = 1 - .42 * Math.min(1, forca(y) * 11) * (1 - (dobras(a, y, ondas, semente) + 1) / 2); cor[n * 3] = cor[n * 3 + 1] = cor[n * 3 + 2] = luz;
    uv[n * 2] = i / lados * 7; uv[n * 2 + 1] = p.y * 3; if (i < lados && j < passos) faces.push(n, n + 1, n + colunas, n + 1, n + colunas + 1, n + colunas);
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('color', new BufferAttribute(cor, 3)); g.setAttribute('uv', new BufferAttribute(uv, 2)); g.setIndex(faces); g.computeVertexNormals();
  // A costura fecha sem risco: a primeira e a última coluna dividem a normal.
  if (!abre) { const m = g.getAttribute('normal'), t = new Vector3(); for (let j = 0; j <= passos; j++) { const um = j * colunas, dois = um + lados; t.set(m.getX(um) + m.getX(dois), m.getY(um) + m.getY(dois), m.getZ(um) + m.getZ(dois)).normalize(); m.setXYZ(um, t.x, t.y, t.z); m.setXYZ(dois, t.x, t.y, t.z); } }
  return { g, ponto };
}
/** Uma manga, perna de calça ou alça: um tubo de pano achatado que segue uma linha, com rugas atravessadas. */
function tubo(linha: readonly V3[], raios: readonly number[], { achata = .7, ruga = .012, lados = 40, passos = 44, semente = 2, dobra = 0 }: { achata?: number; ruga?: number; lados?: number; passos?: number; semente?: number; dobra?: number } = {}) {
  const curva = new CatmullRomCurve3(linha.map(p => new Vector3(...p)), false, 'centripetal'), largura = new CatmullRomCurve3(raios.map((r, i) => new Vector3(i, r, 0)), false, 'centripetal'), z = new Vector3(0, 0, 1);
  const colunas = lados + 1, pos = new Float32Array(colunas * (passos + 1) * 3), cor = new Float32Array(pos.length), uv = new Float32Array(colunas * (passos + 1) * 2), faces: number[] = [], t = new Vector3(), n = new Vector3(), b = new Vector3(), p = new Vector3(), comprido = curva.getLength();
  for (let j = 0; j <= passos; j++) {
    const v = j / passos, c = curva.getPointAt(v), r = largura.getPoint(v).y; curva.getTangentAt(v, t); n.crossVectors(z, t).normalize(); b.crossVectors(t, n).normalize();
    for (let i = 0; i <= lados; i++) {
      const a = i / lados * VOLTA, k = j * colunas + i, lugar = Math.exp(-Math.pow((v - .5) * 4.2, 2)) * .8 + Math.exp(-Math.pow((v - .93) * 9, 2)) * .55 + .22, onda = (Math.sin(v * comprido * 13 + Math.sin(a * 1 + semente) * 2.6 + semente) * .6 + Math.sin(v * comprido * 21 - Math.cos(a * 2 + semente) * 2.2 + semente * 3) * .4) * lugar * (.45 + .55 * Math.sin(a + semente * 1.7)), pende = dobra * v * Math.sin(a * 3 + semente + v * 2), d = ruga * onda * Math.sin(Math.min(1, v * 5) * FRENTE) * Math.min(1, (1 - v) * 9) + pende;
      p.copy(c).addScaledVector(n, Math.cos(a) * (r + d)).addScaledVector(b, Math.sin(a) * (r * achata + d)); p.toArray(pos, k * 3);
      cor[k * 3] = cor[k * 3 + 1] = cor[k * 3 + 2] = .9 + .28 * onda * Math.min(1, ruga * 50); uv[k * 2] = i / lados * 3; uv[k * 2 + 1] = v * comprido * 3; if (i < lados && j < passos) faces.push(k, k + 1, k + colunas, k + 1, k + colunas + 1, k + colunas);
    }
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('color', new BufferAttribute(cor, 3)); g.setAttribute('uv', new BufferAttribute(uv, 2)); g.setIndex(faces); g.computeVertexNormals();
  const m = g.getAttribute('normal'); for (let j = 0; j <= passos; j++) { const um = j * colunas, dois = um + lados; t.set(m.getX(um) + m.getX(dois), m.getY(um) + m.getY(dois), m.getZ(um) + m.getZ(dois)).normalize(); m.setXYZ(um, t.x, t.y, t.z); m.setXYZ(dois, t.x, t.y, t.z); }
  return g;
}

/* ---------- A costura ---------- */
type Camada = 'pano' | 'metal' | 'proprio' | 'madeira' | 'suporte' | 'gancho';
const DO_CABIDE: readonly Camada[] = ['madeira', 'suporte', 'gancho'];
/** Junta as peças de cada camada: `pano` recebe a cor, `proprio` traz a sua, `metal` é ouro; `madeira`, `suporte` (o ouro do cabide) e `gancho` são do cabide. */
class Costura {
  private readonly partes = new Map<Camada, BufferGeometry[]>();
  por(camada: Camada, g: BufferGeometry, pose?: Pose, tom: number | string = 1): this {
    if (pose) por(g, pose);
    const solta = g.index ? g.toNonIndexed() : g; if (solta !== g) g.dispose();
    const n = solta.getAttribute('position').count, tinta = new Color(tom as string); if (typeof tom === 'number') tinta.setRGB(tom, tom, tom);
    if (!solta.getAttribute('color')) { const trama = solta.getAttribute('uv'); if (trama && camada === 'pano') for (let i = 0; i < n; i++) trama.setXY(i, trama.getX(i) * 3, trama.getY(i) * 3); const cor = new Float32Array(n * 3); for (let i = 0; i < n; i++) tinta.toArray(cor, i * 3); solta.setAttribute('color', new BufferAttribute(cor, 3)); }
    else if (tom !== 1) { const c = solta.getAttribute('color'); for (let i = 0; i < n; i++) c.setXYZ(i, c.getX(i) * tinta.r, c.getY(i) * tinta.g, c.getZ(i) * tinta.b); }
    if (!solta.getAttribute('uv')) solta.setAttribute('uv', new BufferAttribute(new Float32Array(n * 2), 2));
    for (const nome of Object.keys(solta.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(nome)) solta.deleteAttribute(nome);
    this.partes.set(camada, [...(this.partes.get(camada) ?? []), solta]); return this;
  }
  fechar(): Map<Camada, BufferGeometry> { return new Map([...this.partes].map(([camada, lista]) => { const g = lista.length > 1 ? mergeGeometries(lista) : lista[0]; if (g !== lista[0]) lista.forEach(item => item.dispose()); return [camada, g]; })); }
}
type Ponto = (a: number, v: number, folga?: number) => Vector3;
/** Uma linha que acompanha o pano, por fora. */
const linha = (ponto: Ponto, caminho: readonly P2[], raio: number, folga = .004, passos = 60, fechada = false) => fio(caminho.map(([a, v]) => ponto(a, v, folga).toArray() as unknown as V3), raio, passos, fechada, 7);
const roda = (ponto: Ponto, v: number, raio: number, folga = .004) => linha(ponto, Array.from({ length: 48 }, (_, i): P2 => [i / 48 * VOLTA, v]), raio, folga, 120, true);
/** Uma tira de pano que acompanha a frente, de cima a baixo: a carcela da camisa. */
function tira(ponto: Ponto, meia: number, de: number, ate: number, folga: number) {
  const n = 44, pos: number[] = [], faces: number[] = [], uv: number[] = [];
  for (let i = 0; i <= n; i++) { const v = mistura(de, ate, i / n); for (const [k, x] of [-1, -.86, .86, 1].entries()) { const p = ponto(FRENTE, v, folga * (k === 0 || k === 3 ? .1 : 1)), q = ponto(FRENTE - x * .12, v, 0); pos.push(p.x + x * meia, p.y, mistura(p.z, Math.max(p.z - .01, q.z + folga), .5)); uv.push(x, v * 5); if (i < n && k < 3) { const a = i * 4 + k; faces.push(a, a + 4, a + 1, a + 1, a + 4, a + 5); } } }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setIndex(faces); g.computeVertexNormals(); return g;
}
const forma = (pontos: readonly P2[]) => { const s = new Shape(); pontos.forEach(([x, y], i) => { if (i) s.lineTo(x, y); else s.moveTo(x, y); }); s.closePath(); return s; };
const botao = (c: Costura, p: Vector3, r = .026) => c.por('metal', bola(r), { escala: [1, 1, .45], em: [p.x, p.y, p.z] });

/** O gancho de ouro; quem pende direto dele usa só isto. */
const gancho = (c: Costura, ate: number) => c.por('gancho', fio([[-.1, 1.3, 0], [-.13, 1.4, 0], [-.07, 1.49, 0], [.03, 1.5, 0], [.1, 1.43, 0], [.08, 1.33, 0], [.01, 1.25, 0], [0, 1.16, 0], [0, 1.1, 0]], .019, 50, false, 9)).por('suporte', haste(.019, 1.12 - ate, 9), { em: [0, (1.12 + ate) / 2, 0] });
const cabide = (c: Costura) => {
  gancho(c, .98).por('madeira', fio([[-.45, .74, 0], [-.36, .8, 0], [-.18, .9, 0], [0, .955, 0], [.18, .9, 0], [.36, .8, 0], [.45, .74, 0]], .042, 60, false, 12)).por('suporte', pedraLapidada(.05, .06), { em: [0, 1.0, 0] });
  for (const lado of [1, -1]) c.por('suporte', bola(.046), { em: [lado * .455, .738, 0] });
};
/** O cabide de calça: a barra e dois prendedores. */
const prendedores = (c: Costura, y: number, meia: number) => {
  gancho(c, y + .26).por('madeira', haste(.032, meia * 2 + .16, 14), { giro: [0, 0, FRENTE], em: [0, y + .2, 0] }).por('suporte', fio([[0, y + .3, 0], [0, y + .2, 0]], .024, 6)).por('suporte', pedraLapidada(.05, .06), { em: [0, y + .26, 0] });
  for (const lado of [1, -1]) c.por('suporte', bola(.04), { em: [lado * (meia + .09), y + .2, 0] }).por('suporte', bloco(.07, .2, .15, .012), { em: [lado * meia * .72, y + .05, 0] }).por('suporte', aro(.036, .01, 20), { em: [lado * meia * .72, y + .17, 0] });
};
/** A bandeja que pende do varão por duas correntes, para o que não vai no cabide. */
const bandeja = (c: Costura, y: number, meia = .62) => {
  gancho(c, 1.08).por('suporte', bola(.045), { em: [0, 1.06, 0] }).por('madeira', bloco(meia * 2, .07, .66, .014), { em: [0, y - .035, 0] });
  for (const lado of [1, -1]) c.por('suporte', fio([[0, 1.06, 0], [lado * meia * .5, .72, 0], [lado * meia * .97, .1, 0], [lado * (meia + .02), y, 0]], .014, 40, false, 7)).por('suporte', haste(.03, .7, 12), { giro: DEITA, em: [lado * (meia + .01), y - .035, 0] });
  c.por('suporte', haste(.016, meia * 2, 10), { giro: [0, 0, FRENTE], em: [0, y - .035, .34] });
};

/* ---------- As peças ---------- */
interface Peca { topo: number; pe: number; costurar(c: Costura): void; /** Couro ou tecido? */ couro?: boolean }
const TRONCO: readonly Anel[] = [{ y: .93, rx: .2, rz: .13 }, { y: .865, rx: .34, rz: .155 }, { y: .76, rx: .53, rz: .17 }, { y: .6, rx: .555, rz: .19 }, { y: .3, rx: .5, rz: .2 }];
const gola = (ponto: Ponto, raio: number) => roda(ponto, .004, raio, .006);

const PECAS: Record<TipoDeRoupa, Peca> = {
  camiseta: { topo: .93, pe: -.86, costurar: c => {
    cabide(c); const { g, ponto } = molde([...TRONCO, { y: -.3, rx: .5, rz: .2 }, { y: -.86, rx: .53, rz: .22 }], { decote: .2, dobra: .085, ondas: 4, nasce: .62, semente: 1.3 });
    c.por('pano', g).por('pano', gola(ponto, .024), undefined, .9).por('pano', roda(ponto, .965, .006), undefined, .7);
    for (const l of [1, -1]) c.por('pano', tubo([[l * .36, .62, 0], [l * .53, .535, .01], [l * .68, .36, .03], [l * .76, .12, .04]], [.13, .19, .19, .2], { achata: .66, ruga: .02, semente: l * 2 }));
  } },
  camisa: { topo: .93, pe: -1.02, costurar: c => {
    cabide(c); const { g, ponto } = molde([...TRONCO, { y: -.3, rx: .5, rz: .2 }, { y: -1.0, rx: .54, rz: .22 }], { decote: .1, emV: true, dobra: .085, ondas: 4, nasce: .6, semente: 2.1, ajuste: (p, a, v) => { p.y += Math.pow(Math.abs(Math.cos(a)), 3) * .16 * macio(.75, 1, v); } });
    c.por('pano', g).por('pano', tira(ponto, .055, .03, .995, .022), undefined, 1.04); for (const v of [.1, .23, .36, .49, .62, .75, .88]) botao(c, ponto(FRENTE, v, .03), .022);
    // O colarinho: sobe do pescoço e dobra para fora, com as duas pontas na frente.
    const colarinho = molde([{ y: .9, rx: .2, rz: .14 }, { y: 1.0, rx: .195, rz: .135 }, { y: 1.02, rx: .215, rz: .155 }, { y: .9, rx: .275, rz: .225 }], { passos: 18, lados: 60, quadra: 2, abre: v => .1 + v * .34, ajuste: (p, a, v) => { p.y -= Math.pow(Math.max(0, Math.sin(a)), 4) * .17 * v; p.y += .02 * (1 - Math.max(0, Math.sin(a))); } });
    c.por('pano', colarinho.g, undefined, 1.06).por('pano', linha(ponto, Array.from({ length: 12 }, (_, i): P2 => [FRENTE - .62, .24 + i * .001]), .001));
    const bolso = ponto(FRENTE - .7, .53, .016); c.por('pano', placaDe(forma([[-.1, .1], [.1, .1], [.1, -.08], [0, -.13], [-.1, -.08]]), .012, .004, 2), { giro: [-.03, .3, 0], em: [bolso.x, bolso.y, bolso.z] }, 1.05);
    for (const l of [1, -1]) c.por('pano', tubo([[l * .36, .62, 0], [l * .53, .5, .01], [l * .66, .08, .04], [l * .71, -.4, .06], [l * .7, -.74, .06]], [.12, .18, .155, .128, .115], { achata: .7, ruga: .034, passos: 60, semente: l * 3 })).por('pano', tubo([[l * .701, -.7, .06], [l * .7, -.88, .06]], [.112, .112], { achata: .7, ruga: 0, passos: 6 }), undefined, 1.06).por('metal', bola(.02), { em: [l * .7 + .03, -.8, .145] });
  } },
  agasalho: { topo: .95, pe: -1.2, costurar: c => {
    cabide(c); const { g, ponto } = molde([{ y: .95, rx: .22, rz: .15 }, { y: .88, rx: .38, rz: .18 }, { y: .77, rx: .59, rz: .2 }, { y: .58, rx: .62, rz: .23 }, { y: .2, rx: .55, rz: .24 }, { y: -.1, rx: .53, rz: .235 }, { y: -.6, rx: .6, rz: .26 }, { y: -1.2, rx: .67, rz: .29 }], { decote: .62, emV: true, dobra: .1, ondas: 4, nasce: .3, semente: .7 });
    c.por('pano', g).por('pano', linha(ponto, Array.from({ length: 30 }, (_, i): P2 => [FRENTE + .16, .3 + i / 29 * .695]), .011, .008), undefined, .62).por('pano', roda(ponto, .975, .007), undefined, .7);
    for (const l of [1, -1]) {
      // A lapela, larga em cima e em ponta no primeiro botão.
      const lapela = placaDe(forma([[l * .2, .97], [l * .33, .84], [l * .42, .66], [l * .31, .63], [l * .36, .55], [l * .02, .2], [l * .1, .52]]), .026, .009, 4), p = lapela.getAttribute('position');
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, p.getZ(i) + .245 - Math.pow(Math.abs(x), 2.2) * .9 + macio(.2, .5, y) * .012 - macio(.7, 1, y) * .1); } lapela.computeVertexNormals(); c.por('pano', lapela, undefined, 1.12);
      c.por('pano', tubo([[l * .4, .62, 0], [l * .6, .5, .01], [l * .75, .06, .04], [l * .81, -.42, .07], [l * .79, -.86, .08]], [.14, .205, .19, .168, .16], { achata: .76, ruga: .036, passos: 60, semente: l * 4 })).por('metal', bola(.022), { em: [l * .79 + .05, -.76, .19] }).por('metal', bola(.022), { em: [l * .795 + .05, -.68, .19] });
      const bolso = ponto(FRENTE - l * .66, .72, .012); c.por('pano', bloco(.25, .085, .03, .01), { giro: [0, l * .34, l * -.06], em: [bolso.x, bolso.y, bolso.z] }, 1.1);
      for (const v of [.46, .57]) { const b = ponto(FRENTE - l * .22, v, .02); botao(c, b, .034); }
    }
  } },
  calca: { topo: 1.02, pe: -1.28, costurar: c => {
    prendedores(c, .98, .4); const { g, ponto } = molde([{ y: 1.0, rx: .41, rz: .15 }, { y: .88, rx: .425, rz: .17 }, { y: .55, rx: .49, rz: .22 }, { y: .3, rx: .485, rz: .19 }, { y: .12, rx: .4, rz: .09 }], { passos: 30, dobra: .012, ondas: 3, nasce: .8, semente: 1 });
    c.por('pano', g).por('pano', roda(ponto, .13, .006), undefined, .66).por('pano', linha(ponto, Array.from({ length: 16 }, (_, i): P2 => [FRENTE - .1 * Math.sin(i / 15 * FRENTE + FRENTE), .14 + i / 15 * .62]), .006), undefined, .66); botao(c, ponto(FRENTE, .06, .018), .03);
    for (const x of [-1.1, -.42, .42, 1.1]) { const p = ponto(FRENTE - x, .065, .012); c.por('pano', bloco(.035, .13, .022, .005), { giro: [0, x * .55, 0], em: [p.x, p.y, p.z] }, 1.1); }
    for (const l of [1, -1]) {
      c.por('pano', linha(ponto, Array.from({ length: 12 }, (_, i): P2 => [FRENTE - l * mistura(.75, 1.25, i / 11), mistura(.14, .42, Math.pow(i / 11, .6))]), .006), undefined, .62);
      c.por('pano', tubo([[l * .22, .56, 0], [l * .255, .22, .005], [l * .262, -.4, .02], [l * .255, -.9, .01], [l * .25, -1.28, .02]], [.18, .246, .205, .182, .185], { achata: .82, ruga: .024, passos: 70, semente: l * 2.4 })).por('pano', fio(Array.from({ length: 30 }, (_, i): V3 => { const a = i / 30 * VOLTA; return [l * .25 + Math.cos(a) * .188, -1.235, .02 + Math.sin(a) * .152]; }), .006, 60, true, 6), undefined, .62);
    }
  } },
  short: { topo: .92, pe: -.5, costurar: c => {
    prendedores(c, .88, .44); const { g, ponto } = molde([{ y: .9, rx: .45, rz: .17 }, { y: .74, rx: .47, rz: .19 }, { y: .4, rx: .55, rz: .24 }, { y: .12, rx: .54, rz: .2 }, { y: -.04, rx: .42, rz: .1 }], { passos: 30, dobra: .016, ondas: 4, nasce: .8, semente: 3 });
    c.por('pano', g).por('pano', roda(ponto, .16, .006), undefined, .66).por('metal', fio([[-.05, .8, .185], [-.09, .62, .24], [-.07, .44, .27]], .012, 20, false, 7)).por('metal', fio([[.05, .8, .185], [.08, .64, .24], [.1, .5, .265]], .012, 20, false, 7)).por('metal', bola(.02), { em: [-.07, .43, .27] }).por('metal', bola(.02), { em: [.1, .49, .265] });
    for (const l of [1, -1]) c.por('pano', linha(ponto, Array.from({ length: 12 }, (_, i): P2 => [FRENTE - l * mistura(.75, 1.25, i / 11), mistura(.18, .5, Math.pow(i / 11, .6))]), .006), undefined, .62).por('pano', tubo([[l * .22, .42, 0], [l * .285, .06, .01], [l * .32, -.28, .02], [l * .33, -.5, .03]], [.2, .29, .29, .3], { achata: .78, ruga: .016, semente: l * 2, dobra: .014 }));
  } },
  vestido: { topo: .93, pe: -1.26, costurar: c => {
    cabide(c); const { g, ponto } = molde([{ y: .66, rx: .4, rz: .2 }, { y: .46, rx: .4, rz: .225 }, { y: .16, rx: .315, rz: .175 }, { y: .04, rx: .305, rz: .17 }, { y: -.16, rx: .4, rz: .23 }, { y: -.7, rx: .6, rz: .36 }, { y: -1.26, rx: .76, rz: .46 }], { decote: .12, emV: true, dobra: .1, ondas: 7, nasce: .06, semente: 1.1, passos: 64, lados: 120, quadra: 2.05 });
    c.por('pano', g).por('pano', gola(ponto, .016), undefined, 1.08).por('metal', roda(ponto, .455, .018, .012)).por('metal', roda(ponto, .485, .018, .012)).por('metal', pedraLapidada(.055, .05), { giro: DEITA, em: [0, .1, .2] });
    for (const l of [1, -1]) c.por('pano', fio([[l * .24, .58, .19], [l * .26, .76, .12], [l * .27, .9, .01], [l * .26, .78, -.11], [l * .24, .6, -.18]], .024, 40, false, 9), undefined, 1.05);
  } },
  saia: { topo: .84, pe: -.72, costurar: c => {
    prendedores(c, .8, .36); const { g, ponto } = molde([{ y: .82, rx: .37, rz: .17 }, { y: .7, rx: .38, rz: .18 }, { y: .4, rx: .5, rz: .28 }, { y: -.1, rx: .66, rz: .38 }, { y: -.72, rx: .84, rz: .48 }], { dobra: .1, ondas: 9, nasce: .72, semente: 2, lados: 140, quadra: 2.05 });
    c.por('pano', g).por('metal', roda(ponto, .16, .012, .008)).por('pano', roda(ponto, .955, .007), undefined, .7);
  } },
  tenis: { topo: .1, pe: -1, couro: true, costurar: c => { bandeja(c, -.72); par(c, -.72, false); } },
  bota: { topo: .5, pe: -1, couro: true, costurar: c => { bandeja(c, -.86); par(c, -.86, true); } },
  chapeu: { topo: .1, pe: -.9, costurar: c => {
    bandeja(c, -.62); const { g } = molde([{ y: -.06, rx: .02, rz: .02 }, { y: -.02, rx: .2, rz: .17 }, { y: -.08, rx: .29, rz: .25 }, { y: -.4, rx: .33, rz: .29 }, { y: -.49, rx: .36, rz: .32 }, { y: -.5, rx: .52, rz: .46 }, { y: -.455, rx: .66, rz: .56 }, { y: -.5, rx: .665, rz: .565 }], { quadra: 2, passos: 60, ajuste: (p, a, v) => { p.y += v < .32 ? -Math.exp(-p.x * p.x * 60) * .1 * macio(.36, 0, v) : 0; if (v > .66) p.y += Math.pow(Math.abs(Math.cos(a)), 2.4) * .11 * macio(.66, .95, v) - Math.pow(Math.max(0, Math.sin(a)), 3) * .05 * macio(.66, .95, v); } });
    c.por('pano', g, { giro: [0, .34, 0], em: [0, -.09, 0], escala: .88 }).por('proprio', aro(.338, .045, 72), { giro: [FRENTE, 0, 0], escala: [.9, .8, 1], em: [0, -.455, 0] }, '#14224e');
  } },
  cinto: { topo: 1.1, pe: -1.2, couro: true, costurar: c => {
    gancho(c, 1.05); const faixa = (l: number, ate: number): V3[] => [[l * .03, .86, .02], [l * .13, .5, .06], [l * .17, 0, .02], [l * .13, -.5, .05], [l * .09, ate, 0]];
    for (const [l, ate] of [[-1, -1.16], [1, -.92]] as const) c.por('pano', fita(faixa(l, ate), .105, .03));
    c.por('metal', placaComFuro(.17, .15, .12, .1, .035), { em: [0, .94, .04] }).por('metal', haste(.016, .22, 10), { em: [0, .95, .07] }).por('metal', aro(.05, .014, 24), { em: [0, 1.1, .02] });
    for (let i = 0; i < 5; i++) c.por('proprio', bola(.02), { escala: [1, 1, .3], em: [-.085 - i * .008, -1.02 + i * .13, .032 + i * .006] }, '#120c08');
  } },
  bolsa: { topo: .95, pe: -.95, couro: true, costurar: c => {
    gancho(c, 1.02).por('pano', fio([[-.36, -.1, .02], [-.33, .42, .02], [-.16, .86, .01], [0, .99, 0], [.16, .86, .01], [.33, .42, .02], [.36, -.1, .02]], .034, 80, false, 10), undefined, .92);
    const { g, ponto } = molde([{ y: .02, rx: .42, rz: .1 }, { y: -.04, rx: .5, rz: .17 }, { y: -.4, rx: .58, rz: .24 }, { y: -.78, rx: .6, rz: .25 }, { y: -.9, rx: .5, rz: .2 }, { y: -.92, rx: .02, rz: .02 }], { quadra: 3, dobra: .014, ondas: 3, nasce: -.05, semente: 2 });
    const aba = placaDe((() => { const s = new Shape(); s.moveTo(-.5, .03); s.lineTo(.5, .03); s.bezierCurveTo(.56, -.3, .34, -.52, 0, -.54); s.bezierCurveTo(-.34, -.52, -.56, -.3, -.5, .03); return s; })(), .04, .014, 20), p = aba.getAttribute('position'); for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + .13 + macio(.03, -.4, p.getY(i)) * .14 - Math.pow(Math.abs(p.getX(i)), 3) * .5); aba.computeVertexNormals();
    c.por('pano', g).por('pano', aba, undefined, 1.12).por('pano', roda(ponto, .7, .007), undefined, .7).por('metal', pedraLapidada(.07, .06), { giro: DEITA, em: [0, -.44, .29] }).por('metal', aro(.085, .02, 32), { em: [0, -.44, .28] });
    for (const l of [1, -1]) c.por('metal', aro(.055, .016, 28), { em: [l * .36, -.08, .09] });
  } },
  cachecol: { topo: .95, pe: -1.15, costurar: c => {
    cabide(c); const pontas: [number, V3[], number][] = [[-1, [[.3, .84, -.12], [.06, .97, .02], [-.16, .84, .14], [-.2, .3, .15], [-.2, -.4, .13], [-.19, -1.02, .14]], -1.02], [1, [[-.3, .84, -.1], [-.04, .985, .03], [.18, .84, .15], [.22, .3, .17], [.21, -.2, .15], [.2, -.72, .16]], -.72]];
    for (const [l, caminho, barra] of pontas) { c.por('pano', fita(caminho, .19, .06, .02), undefined, l > 0 ? 1.04 : .94); for (let i = 0; i < 9; i++) { const x = l * .2 + (i - 4) * .042; c.por('pano', fio([[x, barra + .02, .14], [x + (sorte(i + l) - .5) * .02, barra - .08, .15], [x + (sorte(i + 9) - .5) * .04, barra - .16, .14]], .013, 8, false, 6), undefined, .9); } for (const k of [.1, .16, .28]) c.por('proprio', bloco(.375, .024, .078, .006), { em: [l * .2, barra + k, .145] }, '#e6bd6a'); }
  } },
  gravata: { topo: .95, pe: -1.1, costurar: c => {
    cabide(c); const corta = (pontos: readonly P2[], z: number, tom: number) => { const g = placaDe(forma(pontos), .04, .016, 2), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + z + Math.sin(p.getY(i) * 2.4) * .02 - Math.abs(p.getX(i)) * .12); g.computeVertexNormals(); c.por('pano', g, undefined, tom); };
    corta([[-.06, .72], [.06, .72], [.09, .1], [.1, -.62], [0, -.76], [-.1, -.62], [-.09, .1]], .05, .78); corta([[-.055, .74], [.055, .74], [.13, 0], [.19, -.88], [0, -1.08], [-.19, -.88], [-.13, 0]], .11, 1);
    c.por('pano', placaDe(forma([[-.12, .9], [.12, .9], [.065, .7], [-.065, .7]]), .09, .03, 2), { em: [0, 0, .11] }, 1.1).por('pano', fio([[-.08, .86, .08], [-.17, .92, 0], [0, 1.0, -.07], [.17, .92, 0], [.08, .86, .08]], .035, 40, false, 9), undefined, .85);
    for (let i = 0; i < 6; i++) c.por('proprio', bloco(.4, .02, .012, .003), { giro: [0, 0, .5], escala: [.32 + i * .1, 1, 1], em: [0, .5 - i * .25, .137 + Math.sin((.5 - i * .25) * 2.4) * .02] }, '#e6bd6a');
  } },
  caixinha: { topo: .1, pe: -.9, costurar: c => {
    bandeja(c, -.62); c.por('pano', bloco(.76, .34, .54, .04), { em: [0, -.43, 0] }).por('pano', bloco(.78, .09, .56, .035), { giro: [-1.05, 0, 0], em: [0, -.02, -.42] }, 1.08).por('metal', bloco(.79, .035, .57, .01), { em: [0, -.265, 0] }).por('proprio', bloco(.68, .05, .46, .02), { em: [0, -.235, 0] }, '#142250').por('metal', pedraLapidada(.055, .05), { giro: DEITA, em: [0, -.42, .29] }).por('metal', aro(.07, .014, 28), { em: [0, -.42, .275] });
    c.por('metal', aro(.12, .024, 40), { giro: [.5, .3, 0], em: [-.17, -.1, .02] }).por('metal', pedraLapidada(.07, .09), { giro: [.5, .3, 0], em: [-.17, .03, .05] }); for (let i = 0; i < 13; i++) { const a = i / 12 * Math.PI; c.por('proprio', bola(.032), { em: [.17 + Math.cos(a) * .15, -.18 + Math.sin(a) * .03, .02 + Math.sin(a) * .17 - .08] }, '#f4ead6'); }
  } },
  dobrada: { topo: .1, pe: -.9, costurar: c => {
    bandeja(c, -.62); for (const [i, tom] of [.82, .92, 1.02].entries()) { const y = -.52 + i * .185, meia = .43 - i * .015; c.por('pano', tubo([[-meia, y, .02], [-meia * .3, y + .008, .02], [meia * .3, y - .004, .02], [meia, y, .02]], [.09, .096, .094, .09], { achata: 2.9, ruga: .006, semente: i, lados: 48 }), undefined, tom); }
    c.por('metal', fio([[0, -.62, .3], [.004, -.35, .315], [0, -.06, .26], [0, -.045, 0], [0, -.06, -.24]], .018, 50, false, 8)); for (const l of [1, -1]) c.por('metal', fio([[0, -.045, .04], [l * .13, .05, .08], [l * .17, -.01, .1], [0, -.045, .05]], .016, 30, false, 8));
  } },
};

/** Uma fita chata que segue uma linha: cinto e cachecol. */
function fita(caminho: readonly V3[], meia: number, grossura: number, ruga = 0) {
  const g = tubo(caminho, [meia, meia], { achata: grossura / meia, ruga: 0, lados: 28, passos: 70 }), p = g.getAttribute('position'), cor = g.getAttribute('color');
  if (ruga) { for (let i = 0; i < p.count; i++) { const onda = Math.sin(p.getX(i) * 34 + Math.sin(p.getY(i) * 3) * 1.2); p.setZ(i, p.getZ(i) + onda * ruga); cor.setXYZ(i, .86 + onda * .13, .86 + onda * .13, .86 + onda * .13); } g.computeVertexNormals(); }
  return g;
}
function placaComFuro(x: number, y: number, fx: number, fy: number, grossura: number) { const s = forma([[-x, -y], [x, -y], [x, y], [-x, y]]), dentro = forma([[-fx, -fy], [-fx, fy], [fx, fy], [fx, -fy]]); s.holes.push(dentro); return placaDe(s, grossura, .012, 2); }

/** O par de calçados: anéis que sobem do pé ao tornozelo, com a ponta que recua. */
const GIRO = 1.02;
function par(c: Costura, chao: number, bota: boolean) {
  const pe = (lado: 1 | -1) => {
    const pose: Pose = { giro: [0, GIRO, 0], escala: bota ? .92 : 1.14, em: [lado * (bota ? .27 : .24) - .1, chao, lado * (bota ? -.1 : -.14) + .04] }, anel = (y: number, atras: number, frente: number, rx: number): Anel => ({ y, rx, rz: (frente - atras) / 2, z: (frente + atras) / 2 });
    const bico = (p: Vector3, _a: number, v: number) => { const k = Math.max(0, p.z / .5); p.x *= 1 - k * k * .22 * (1 - v * .4); };
    const cabedal = molde(bota ? [anel(1.02, -.2, .13, .16), anel(.9, -.2, .14, .165), anel(.56, -.2, .1, .145), anel(.42, -.22, .14, .15), anel(.33, -.23, .28, .165), anel(.24, -.24, .42, .18), anel(.14, -.24, .5, .185), anel(.07, -.24, .5, .18)] : [anel(.33, -.27, -.03, .095), anel(.29, -.275, .0, .105), anel(.245, -.27, .13, .125), anel(.2, -.27, .29, .148), anel(.15, -.275, .44, .166), anel(.09, -.275, .505, .172), anel(.05, -.27, .5, .168)], { quadra: 2.1, dobra: bota ? .012 : .004, ondas: 3, nasce: 1, ajuste: bico, lados: 64 });
    c.por('pano', cabedal.g, pose).por('pano', roda(cabedal.ponto, .01, .02, .004), pose, .86);
    const sola = molde([anel(.07, bota ? -.28 : -.29, bota ? .5 : .535, bota ? .197 : .188), anel(.055, bota ? -.285 : -.297, bota ? .515 : .55, bota ? .205 : .196), anel(.0, bota ? -.28 : -.29, bota ? .505 : .53, bota ? .2 : .186), anel(-.0, -.02, .02, .01)], { quadra: 2.1, passos: 14, ajuste: bico }); c.por('proprio', sola.g, pose, bota ? '#2a1a10' : '#e9e2d2');
    if (bota) c.por('metal', roda(cabedal.ponto, .1, .012, .01), pose).por('metal', roda(cabedal.ponto, .46, .012, .012), pose).por('metal', aro(.04, .012, 20), { ...por0(pose, [.17, .5, -.02]), giro: [0, GIRO + FRENTE, 0] });
    else {
      c.por('pano', por(placaDe(forma([[-.06, 0], [.06, 0], [.075, .17], [.04, .22], [-.04, .22], [-.075, .17]]), .026, .01, 3), { giro: [-.5, 0, 0], em: [0, .235, .02] }), pose, .92); c.por('pano', linha(cabedal.ponto, Array.from({ length: 22 }, (_, i): P2 => [FRENTE - 1.05 + i / 21 * 2.1, .66 - Math.pow(Math.abs(i / 21 - .5) * 2, 2) * -.24]), .008, .003), pose, .6);
      for (const l of [1, -1]) c.por('proprio', linha(cabedal.ponto, Array.from({ length: 14 }, (_, i): P2 => [FRENTE - l * mistura(1.0, 2.3, i / 13), mistura(.72, .34, i / 13)]), .013, .004), pose, '#e6bd6a');
      for (let i = 0; i < 4; i++) { const v = .3 + i * .085, a = cabedal.ponto(FRENTE - .7, v, .012), b = cabedal.ponto(FRENTE + .7, v, .012), m = cabedal.ponto(FRENTE, v, .03); c.por('proprio', fio([a.toArray() as unknown as V3, m.toArray() as unknown as V3, b.toArray() as unknown as V3], .013, 12, false, 7), pose, '#f3ecdc').por('metal', bola(.013), por0(pose, a.toArray() as unknown as V3)).por('metal', bola(.013), por0(pose, b.toArray() as unknown as V3)); }
    }
  };
  pe(-1); pe(1);
}
/** Leva um ponto do pé para o lugar dele na cena. */
const por0 = (pose: Pose, [x, y, z]: V3): Pose => { const p = new Vector3(x, y, z).multiplyScalar(pose.escala as number).applyAxisAngle(new Vector3(0, 1, 0), pose.giro![1]); return { em: [p.x + pose.em![0], p.y + pose.em![1], p.z + pose.em![2]] }; };

/* ---------- O tecido ---------- */
/** A trama, em relevo. */
function trama(): CanvasTexture {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128; const c = canvas.getContext('2d')!; c.fillStyle = '#808080'; c.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const alto = (x + y) % 4 < 2, v = 92 + (alto ? 58 : 0) + sorte(x * 7 + y * 131) * 40; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(x * 4, y * 4, alto ? 4 : 3, 3); }
  const t = new CanvasTexture(canvas); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(3, 3); return t;
}
/** A luz do armário é quente e forte: o pano compensa, para a cor escrita ser a cor vista. */
const REVELA = new Color().setRGB(.54, .7, .92);
/** O pêndulo mora no vértice: quanto mais longe do cabide, mais o pano fica para trás. */
const PENDE = `float h=max(0.,uTopo-position.y); float solto=h*h*.34+h*.1; transformed.x+=uPende.x*solto+sin(h*3.4-uT*5.)*uPende.z*h*.05; transformed.z+=uPende.y*solto+cos(h*2.8-uT*4.3)*uPende.z*h*.045; transformed.y+=dot(uPende.xy,uPende.xy)*h*.22;`;
type Uniformes = { uPende: { value: Vector3 }; uTopo: { value: number }; uT: { value: number }; uSono: { value: number } };
function costurado(m: MeshStandardMaterial, u: Uniformes, pano: boolean) {
  m.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, u as Record<string, IUniform>);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uPende; uniform float uTopo,uT;').replace('#include <begin_vertex>', `#include <begin_vertex>\n${PENDE}`);
    if (!pano) return;
    // O avesso é mais escuro, a beira tem a penugem do tecido e a peça esquecida perde a cor.
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSono;').replace('#include <color_fragment>', `#include <color_fragment>\nif(!gl_FrontFacing) diffuseColor.rgb*=.34; float cinza=dot(diffuseColor.rgb,vec3(.3,.59,.11)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(cinza)*vec3(.8,.86,1.)*.62+.015,uSono*.72);`)
      .replace('#include <opaque_fragment>', `float penugem=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),3.); outgoingLight+=(diffuseColor.rgb*.8+vec3(.16,.19,.27)*(1.-uSono*.6))*penugem*.42*(gl_FrontFacing?1.:.2);\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => pano ? 'roupa-pano' : 'roupa-detalhe'; return m;
}

/** Guarda os moldes já cortados: duas camisetas usam a mesma geometria, cada uma com a sua cor. */
export function criarAtelie(ouro: Material, madeira: Material, revela: Color = REVELA) {
  const moldes = new Map<TipoDeRoupa, Map<Camada, BufferGeometry>>(), relevo = trama();
  const cortar = (tipo: TipoDeRoupa) => { let feito = moldes.get(tipo); if (!feito) { const c = new Costura(); PECAS[tipo].costurar(c); feito = c.fechar(); moldes.set(tipo, feito); } return feito; };
  return {
    /** Corta o molde antes da hora, para o arraste não esperar. */ aquecer: (tipo: TipoDeRoupa) => { const novo = !moldes.has(tipo); if (novo) cortar(tipo); return novo; },
    criar(tipo: TipoDeRoupa, cor: string, /** Vestida no mancebo, ela vem sem o cabide. */ semCabide = false): RoupaViva {
      const { topo, pe, couro } = PECAS[tipo], u: Uniformes = { uPende: { value: new Vector3() }, uTopo: { value: topo }, uT: { value: 0 }, uSono: { value: 0 } }, grupo = new Group();
      const pano = costurado(new MeshStandardMaterial({ color: new Color(cor).multiply(revela), roughness: couro ? .46 : .86, metalness: couro ? .08 : 0, vertexColors: true, side: DoubleSide, bumpMap: relevo, bumpScale: couro ? .5 : 1.1, envMapIntensity: couro ? 1 : .75 }), u, true);
      const proprio = costurado(new MeshStandardMaterial({ roughness: .6, metalness: 0, vertexColors: true, side: DoubleSide }), u, false), metal = costurado((ouro as MeshStandardMaterial).clone(), u, false);
      const pele: Record<Camada, Material> = { pano, proprio, metal, madeira, suporte: ouro, gancho: ouro }; let gancho: Mesh | undefined;
      for (const [camada, g] of cortar(tipo)) { if (semCabide && DO_CABIDE.includes(camada)) continue; const malha = new Mesh(g, pele[camada]); malha.name = camada; malha.frustumCulled = false; if (camada === 'gancho') gancho = malha; grupo.add(malha); }
      return {
        grupo, tipo, gancho, topo, pe, pintar: nova => { pano.color.set(nova).multiply(revela); }, adormecer: quanto => { u.uSono.value = quanto; },
        balancar: (x, z, t) => { u.uPende.value.set(x, z, Math.min(1, Math.hypot(x, z) * 3)); u.uT.value = t; }, soltar: () => { pano.dispose(); proprio.dispose(); metal.dispose(); },
      };
    },
    dispose() { for (const partes of moldes.values()) for (const g of partes.values()) g.dispose(); moldes.clear(); relevo.dispose(); },
  };
}
export type AtelieDeRoupas = ReturnType<typeof criarAtelie>;
