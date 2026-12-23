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
  /** Quanto a gola desce na frente e se ela é em V. */ decote?: number; emV?: boolean; /** As rugas que saem da axila. */ axila?: number; /** Meia abertura na frente, em radianos, de cima (0) até embaixo (1). */ abre?: (v: number) => number; semente?: number; /** Mexe num ponto pronto. */ ajuste?: (p: Vector3, a: number, v: number) => void }

/** Dobras de pano pendurado: ondas largas com o vinco para dentro, mais uma ruga fina. De -1 a 1. */
const dobras = (a: number, y: number, ondas: number, s: number) => {
  const crista = (x: number) => 1 - 2 * Math.pow(Math.abs(Math.sin(x / 2)), 1.5);
  return -(crista(ondas * a + s + Math.sin(y * 1.6 + s) * .5) * .55 + crista((ondas * 2 + 1) * a + s * 2.3 + Math.sin(y * 2.4 + s * 3) * .7) * .3 + Math.sin((ondas * 4 + 1) * a + s * 5 + y) * .15);
};
/** O pano que passa por vários anéis, de cima para baixo. Devolve também como achar um ponto dele, para pregar botões e costuras. */
function molde(aneis: readonly Anel[], corte: Corte = {}) {
  const { lados = 84, passos = 52, quadra = 2.3, dobra = 0, ondas = 5, nasce = .5, decote = 0, emV = false, axila = 0, abre, semente = 1, ajuste } = corte;
  const curva = (k: 'y' | 'rx' | 'rz' | 'x' | 'z') => new CatmullRomCurve3(aneis.map((anel, i) => new Vector3(i, anel[k] ?? 0, 0)), false, 'centripetal'), curvas = { y: curva('y'), rx: curva('rx'), rz: curva('rz'), x: curva('x'), z: curva('z') };
  const topo = aneis[0].y, barra = aneis[aneis.length - 1].y, e = 2 / quadra, sinal = (n: number) => Math.sign(n) * Math.pow(Math.abs(n), e);
  const forca = (y: number) => dobra * macio(nasce, barra, y);
  const puxa = (a: number, y: number) => { const lado = Math.abs(Math.cos(a)); return axila * Math.sin(lado * 9 + (y - .5) * 15 + semente * Math.sign(Math.cos(a))) * Math.exp(-Math.pow((y - .36) / .26, 2)) * macio(.12, .6, lado); };
  const ponto = (a: number, v: number, folga = 0) => {
    const y = curvas.y.getPoint(v).y, rx = curvas.rx.getPoint(v).y, rz = curvas.rz.getPoint(v).y, c = sinal(Math.cos(a)), s = sinal(Math.sin(a)), d = forca(y) * dobras(a, y, ondas, semente) + (axila ? puxa(a, y) : 0) + folga;
    const frente = Math.max(0, Math.sin(a)), desce = decote * (emV ? Math.max(0, 1 - Math.abs(Math.cos(a)) / .78) : Math.pow(frente, 2.2)) * Math.pow(1 - v, 3);
    const p = new Vector3(curvas.x.getPoint(v).y + (rx + d * .55) * c, y - desce, curvas.z.getPoint(v).y + (rz + d) * s); ajuste?.(p, a, v); return p;
  };
  const colunas = lados + 1, pos = new Float32Array(colunas * (passos + 1) * 3), cor = new Float32Array(pos.length), uv = new Float32Array(colunas * (passos + 1) * 2), faces: number[] = [];
  for (let j = 0; j <= passos; j++) for (let i = 0; i <= lados; i++) {
    const v = j / passos, vao = abre?.(v) ?? 0, a = FRENTE + vao + i / lados * (VOLTA - vao * 2), n = j * colunas + i, p = ponto(a, v), y = mistura(topo, barra, v);
    p.toArray(pos, n * 3); const luz = 1 - .42 * Math.min(1, forca(y) * 11) * (1 - (dobras(a, y, ondas, semente) + 1) / 2); cor[n * 3] = cor[n * 3 + 1] = cor[n * 3 + 2] = luz * (axila ? 1 + puxa(a, y) * 7 : 1);
    uv[n * 2] = i / lados * 7; uv[n * 2 + 1] = p.y * 3; if (i < lados && j < passos) faces.push(n, n + 1, n + colunas, n + 1, n + colunas + 1, n + colunas);
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('color', new BufferAttribute(cor, 3)); g.setAttribute('uv', new BufferAttribute(uv, 2)); g.setIndex(faces); g.computeVertexNormals();
  // A costura fecha sem risco: a primeira e a última coluna dividem a normal.
  if (!abre) { const m = g.getAttribute('normal'), t = new Vector3(); for (let j = 0; j <= passos; j++) { const um = j * colunas, dois = um + lados; t.set(m.getX(um) + m.getX(dois), m.getY(um) + m.getY(dois), m.getZ(um) + m.getZ(dois)).normalize(); m.setXYZ(um, t.x, t.y, t.z); m.setXYZ(dois, t.x, t.y, t.z); } }
  /** Em que `v` o pano passa por esta altura. */
  const em = (y: number) => { let de = 0, ate = 1; for (let i = 0; i < 24; i++) { const v = (de + ate) / 2; if (curvas.y.getPoint(v).y > y) de = v; else ate = v; } return (de + ate) / 2; };
  return { g, ponto, em };
}
/** Uma manga, perna de calça ou alça: um tubo de pano achatado que segue uma linha, com rugas atravessadas. */
function tubo(linha: readonly V3[], raios: readonly number[], { achata = .7, ruga = .012, lados = 40, passos = 44, semente = 2, dobra = 0, canela = 0 }: { achata?: number; ruga?: number; lados?: number; passos?: number; semente?: number; dobra?: number; /** A canelura da ribana. */ canela?: number } = {}) {
  const curva = new CatmullRomCurve3(linha.map(p => new Vector3(...p)), false, 'centripetal'), largura = new CatmullRomCurve3(raios.map((r, i) => new Vector3(i, r, 0)), false, 'centripetal'), z = new Vector3(0, 0, 1);
  const colunas = lados + 1, pos = new Float32Array(colunas * (passos + 1) * 3), cor = new Float32Array(pos.length), uv = new Float32Array(colunas * (passos + 1) * 2), faces: number[] = [], t = new Vector3(), n = new Vector3(), b = new Vector3(), p = new Vector3(), comprido = curva.getLength();
  for (let j = 0; j <= passos; j++) {
    const v = j / passos, c = curva.getPointAt(v), r = largura.getPoint(v).y; curva.getTangentAt(v, t); n.crossVectors(z, t).normalize(); b.crossVectors(t, n).normalize();
    for (let i = 0; i <= lados; i++) {
      const a = i / lados * VOLTA, k = j * colunas + i, lugar = Math.exp(-Math.pow((v - .5) * 4.2, 2)) * .8 + Math.exp(-Math.pow((v - .93) * 9, 2)) * .55 + .22, onda = (Math.sin(v * comprido * 13 + Math.sin(a * 1 + semente) * 2.6 + semente) * .6 + Math.sin(v * comprido * 21 - Math.cos(a * 2 + semente) * 2.2 + semente * 3) * .4) * lugar * (.45 + .55 * Math.sin(a + semente * 1.7)), pende = dobra * v * Math.sin(a * 3 + semente + v * 2), d = ruga * onda * Math.sin(Math.min(1, v * 5) * FRENTE) * Math.min(1, (1 - v) * 9) + pende + canela * Math.sin(a * Math.round(lados / 5));
      p.copy(c).addScaledVector(n, Math.cos(a) * (r + d)).addScaledVector(b, Math.sin(a) * (r * achata + d)); p.toArray(pos, k * 3);
      cor[k * 3] = cor[k * 3 + 1] = cor[k * 3 + 2] = .9 + .28 * onda * Math.min(1, ruga * 50) + (canela ? .22 * Math.sin(a * Math.round(lados / 5)) : 0); uv[k * 2] = i / lados * 3; uv[k * 2 + 1] = v * comprido * 3; if (i < lados && j < passos) faces.push(k, k + 1, k + colunas, k + 1, k + colunas + 1, k + colunas);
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

/** Um retalho pregado sobre o pano: lapela, bolso, aba. Vai de `de(v)` a `ate(v)` em volta do corpo e desce de v0 a v1, com a beira virada para dentro. */
function remendo(ponto: Ponto, v0: number, v1: number, de: (v: number) => number, ate: (v: number) => number, folga = .014, { passos = 20, largos = 14 }: { passos?: number; largos?: number } = {}) {
  const colunas = largos + 1, pos: number[] = [], uv: number[] = [], faces: number[] = [];
  for (let j = 0; j <= passos; j++) for (let i = 0; i <= largos; i++) {
    const v = mistura(v0, v1, j / passos), x = Math.min(de(v), ate(v)), y = Math.max(de(v), ate(v)), beira = Math.min(1, Math.min(i, largos - i) / 1.2, Math.min(j, passos - j) / 1.2), p = ponto(mistura(x, y, i / largos), v, folga * (.12 + .88 * Math.sqrt(beira))), n = j * colunas + i;
    pos.push(p.x, p.y, p.z); uv.push(i / largos, (v - v0) * 4); if (i < largos && j < passos) faces.push(n, n + 1, n + colunas, n + 1, n + colunas + 1, n + colunas);
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setIndex(faces); g.computeVertexNormals(); return g;
}
/** Costura à mostra: pontinhos de linha, um depois do outro. */
function pesponto(ponto: Ponto, caminho: readonly P2[], fechada = false) {
  const curva = new CatmullRomCurve3(caminho.map(([a, v]) => ponto(a, v, .004)), fechada, 'centripetal'), n = Math.max(2, Math.round(curva.getLength() / .036)), partes: BufferGeometry[] = [];
  for (let i = 0; i < n; i++) { const a = curva.getPointAt((i + .2) / n), b = curva.getPointAt(Math.min(1, (i + .78) / n)); partes.push(fio([a.toArray() as unknown as V3, a.clone().lerp(b, .5).toArray() as unknown as V3, b.toArray() as unknown as V3], .0052, 1, false, 4)); }
  const g = mergeGeometries(partes); partes.forEach(parte => parte.dispose()); return g;
}
/** Bolso do peito, com a ponta embaixo; a aba, se tiver, fecha com um botão. */
function bolsoDe(c: Costura, ponto: Ponto, meio: number, v0: number, largura: number, v1: number, tom: number, aba: boolean) {
  const meia = largura * .95, bico = (v: number) => meia * (v > v1 - .018 ? Math.max(.04, (v1 - v) / .018) * .5 + .5 : 1); c.por('pano', remendo(ponto, v0, v1, v => meio - bico(v), v => meio + bico(v), .013), undefined, tom);
  if (!aba) { c.por('pano', linha(ponto, Array.from({ length: 8 }, (_, i): P2 => [meio + mistura(-meia, meia, i / 7), v0 + .028]), .0042, .015), undefined, .7); return; }
  const cai = (x: number) => .062 + .026 * (1 - Math.abs(x)); c.por('pano', remendo((a, v, folga) => ponto(a, v0 - .006 + (v - v0) * cai((a - meio) / meia) / .08, folga), v0, v0 + .08, () => meio - meia * 1.06, () => meio + meia * 1.06, .026), undefined, tom * 1.05);
  botao(c, ponto(meio, v0 + .062, .036), .024);
}
/** O colarinho: sobe do pescoço e dobra para fora, com as duas pontas na frente. */
const colarinho = (c: Costura, tom: number, escala = 1) => c.por('pano', molde([{ y: .9, rx: .2, rz: .14 }, { y: 1.0, rx: .195, rz: .135 }, { y: 1.02, rx: .215, rz: .155 }, { y: .9, rx: .275 * escala, rz: .22 * escala }], { passos: 18, lados: 60, quadra: 2, abre: v => .1 + v * .3, ajuste: (p, a, v) => { p.y -= Math.pow(Math.max(0, Math.sin(a)), 4) * .17 * v; p.y += .02 * (1 - Math.max(0, Math.sin(a))); } }).g, undefined, tom);
/** As mangas continuam a linha do ombro e caem junto do corpo. */
const curta = (c: Costura, l: number) => {
  c.por('pano', tubo([[l * .36, .705, 0], [l * .465, .575, .005], [l * .56, .35, .02], [l * .61, .12, .03]], [.125, .162, .172, .18], { achata: .7, ruga: .018, semente: l * 2 }));
  c.por('pano', fio(Array.from({ length: 30 }, (_, i): V3 => { const a = i / 30 * VOLTA; return [l * .607 + Math.cos(a) * .179, .165 + Math.cos(a) * l * .035, .028 + Math.sin(a) * .126]; }), .005, 60, true, 6), undefined, .66);
};
const longa = (c: Costura, l: number, { raios = [.115, .156, .142, .122, .104], ruga = .028, semente = 1, ate = -.78 }: { raios?: number[]; ruga?: number; semente?: number; ate?: number }) => c.por('pano', tubo([[l * .37, .705, 0], [l * .475, .56, .005], [l * .57, .16, .03], [l * .612, -.32, .055], [l * .605, ate, .06]], raios, { achata: .74, ruga, passos: 64, lados: 44, semente }));
const punho = (c: Costura, l: number, tom: number, largo: number) => { c.por('pano', tubo([[l * .606, -.73, .06], [l * .604, -.9, .06]], [.107 * largo, .102 * largo], { achata: .78, ruga: 0, passos: 8 }), undefined, tom).por('pano', fio(Array.from({ length: 24 }, (_, i): V3 => { const a = i / 24 * VOLTA; return [l * .606 + Math.cos(a) * .108 * largo, -.735, .06 + Math.sin(a) * .085 * largo]; }), .006, 48, true, 6), undefined, .7); };
/** O cós, com os passadores e o botão. */
function cos(c: Costura, topo: number, pe: number, rx: number, rz: number) {
  const { g, ponto } = molde([{ y: topo, rx: rx - .004, rz: rz - .004 }, { y: topo - .01, rx: rx + .008, rz: rz + .01 }, { y: pe + .02, rx: rx + .024, rz: rz + .022 }, { y: pe, rx: rx + .012, rz: rz + .01 }], { passos: 10 }); c.por('pano', g, undefined, 1.06); botao(c, ponto(FRENTE, .5, .014), .032);
  for (const x of [-1.25, -.5, .5, 1.25, 2.4, -2.4, Math.PI]) c.por('pano', remendo(ponto, 0, 1, () => FRENTE - x - .035, () => FRENTE - x + .035, .02, { passos: 8, largos: 5 }), undefined, 1.12);
  for (const v of [.2, .82]) c.por('pano', roda(ponto, v, .004, .003), undefined, .66);
}
/** Meia calça, do cós à barra: em cima é metade do quadril; abaixo do cavalo, vira uma perna inteira. As duas se encontram na costura do meio. */
function perna(l: number, bacia: readonly Anel[], pernas: readonly Anel[], cavalo: number, { semente = 1, ruga = .018, passos = 100 }: { semente?: number; ruga?: number; passos?: number }) {
  const achar = (lista: readonly Anel[], campo: 'rx' | 'rz' | 'x' | 'z') => { const pontos = new CatmullRomCurve3(lista.map(anel => new Vector3(anel.y, anel[campo] ?? 0, 0)), false, 'centripetal').getPoints(120); return (y: number) => { if (y >= pontos[0].x) return pontos[0].y; for (let i = 1; i < pontos.length; i++) if (y >= pontos[i].x) return mistura(pontos[i].y, pontos[i - 1].y, (y - pontos[i].x) / (pontos[i - 1].x - pontos[i].x || 1)); return pontos[pontos.length - 1].y; }; };
  const bx = achar(bacia, 'rx'), bz = achar(bacia, 'rz'), px = achar(pernas, 'rx'), pz = achar(pernas, 'rz'), cx = achar(pernas, 'x'), cz = achar(pernas, 'z'), FORA = .72, topo = bacia[0].y, barra = pernas[pernas.length - 1].y, lados = 72, colunas = lados + 1;
  const vinco = (q: number, y: number) => { const a = q * VOLTA; return (Math.sin(y * 23 + Math.sin(a + semente) * 2.6 + semente * 3) * .6 + Math.sin(y * 37 - Math.cos(a * 2 + semente) * 2 + semente) * .4) * (Math.exp(-Math.pow((y - (barra * .36)) / .2, 2)) * .8 + Math.exp(-Math.pow((y - barra - .1) / .13, 2)) * .9 + Math.exp(-Math.pow((y - cavalo + .06) / .13, 2)) * .75 + .16) * (.5 + .5 * Math.sin(a * 1 + semente * 2)); };
  const ponto = (q: number, y: number, folga = 0) => {
    const k = macio(cavalo + .1, cavalo - .16, y), s = Math.max(0, (q - FORA) / (1 - FORA)), f = Math.min(1, q / FORA), d = q <= FORA ? FRENTE - l * f * Math.PI : 0, e = 2 / 2.3, sinal = (n: number) => Math.sign(n) * Math.pow(Math.abs(n), e), rx = bx(y), rz = bz(y);
    const dx = q <= FORA ? sinal(Math.cos(d)) * rx : l * .002, dz = q <= FORA ? sinal(Math.sin(d)) * rz : mistura(-rz, rz, s), a = FRENTE - l * (q <= FORA ? -.5 + (Math.PI + 1) * f : Math.PI + .5 + (Math.PI - 1) * s), x = l * cx(y), z = cz(y);
    const p = new Vector3(mistura(dx, x + Math.cos(a) * px(y), k), y, mistura(dz, z + Math.sin(a) * pz(y), k)), fora = new Vector3(p.x - x, 0, p.z - z).normalize(); return p.addScaledVector(fora, folga + ruga * vinco(q, y) * Math.min(1, (topo - y) * 3) * (q <= FORA ? Math.min(1, f * 5, (1 - f) * 5) * (1 - k) + k : k));
  };
  const pos = new Float32Array(colunas * (passos + 1) * 3), cor = new Float32Array(pos.length), uv = new Float32Array(colunas * (passos + 1) * 2), faces: number[] = [];
  for (let j = 0; j <= passos; j++) for (let i = 0; i <= lados; i++) {
    const y = mistura(topo, barra, j / passos), q = i / lados, n = j * colunas + i; ponto(q, y).toArray(pos, n * 3); const entre = macio(.6, .8, q) * macio(1.06, .92, q); cor[n * 3] = cor[n * 3 + 1] = cor[n * 3 + 2] = .94 + .2 * Math.max(-.6, vinco(q, y)) * Math.min(1, ruga * 60) - .3 * entre * Math.exp(-Math.pow((y - cavalo + .2) / .3, 2));
    uv[n * 2] = q * 4; uv[n * 2 + 1] = y * 3; if (i < lados && j < passos) { if (l < 0) faces.push(n, n + 1, n + colunas, n + 1, n + colunas + 1, n + colunas); else faces.push(n, n + colunas, n + 1, n + 1, n + colunas, n + colunas + 1); }
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('color', new BufferAttribute(cor, 3)); g.setAttribute('uv', new BufferAttribute(uv, 2)); g.setIndex(faces); g.computeVertexNormals();
  // Na costura do meio, a normal olha para a frente (ou para trás), e as duas metades parecem uma peça só.
  const m = g.getAttribute('normal'); for (let j = 0; j <= passos; j++) { const y = mistura(topo, barra, j / passos), k = macio(cavalo + .1, cavalo - .16, y), n = j * colunas, u = n + lados; if (k < .5) { const f = new Vector3(0, m.getY(n), m.getZ(n)).normalize(); m.setXYZ(n, f.x, f.y, f.z); } else { const t = new Vector3(m.getX(n) + m.getX(u), m.getY(n) + m.getY(u), m.getZ(n) + m.getZ(u)).normalize(); m.setXYZ(n, t.x, t.y, t.z); m.setXYZ(u, t.x, t.y, t.z); } }
  return { g, ponto };
}
const linhaDaPerna = (ponto: (q: number, y: number, folga?: number) => Vector3, y: number) => fio(Array.from({ length: 40 }, (_, i): V3 => ponto(i / 40, y, .003).toArray() as unknown as V3), .0045, 90, true, 6);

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
const TRONCO: readonly Anel[] = [{ y: .93, rx: .2, rz: .13 }, { y: .87, rx: .34, rz: .155 }, { y: .77, rx: .49, rz: .17 }, { y: .6, rx: .52, rz: .19 }, { y: .3, rx: .485, rz: .2 }];
const gola = (ponto: Ponto, raio: number) => roda(ponto, .004, raio, .006);

const PECAS: Record<TipoDeRoupa, Peca> = {
  camiseta: { topo: .93, pe: -.9, costurar: c => {
    cabide(c); const { g, ponto } = molde([...TRONCO, { y: -.3, rx: .485, rz: .2 }, { y: -.9, rx: .51, rz: .22 }], { decote: .2, dobra: .085, ondas: 4, nasce: .62, axila: .017, semente: 1.3 });
    c.por('pano', g).por('pano', gola(ponto, .024), undefined, .9).por('pano', roda(ponto, .002, .008, .028), undefined, .72).por('pano', roda(ponto, .965, .005), undefined, .66).por('pano', roda(ponto, .974, .005), undefined, .66);
    for (const l of [1, -1]) curta(c, l);
  } },
  regata: { topo: .93, pe: -.9, costurar: c => {
    cabide(c); const { g, ponto } = molde([{ y: .92, rx: .33, rz: .09 }, { y: .8, rx: .35, rz: .14 }, { y: .62, rx: .37, rz: .17 }, { y: .42, rx: .47, rz: .19 }, { y: .1, rx: .455, rz: .195 }, { y: -.3, rx: .455, rz: .2 }, { y: -.9, rx: .49, rz: .22 }], { decote: .36, dobra: .08, ondas: 4, nasce: .4, semente: 2.6, quadra: 2.5 });
    c.por('pano', g).por('pano', gola(ponto, .02), undefined, .84).por('pano', roda(ponto, .966, .005), undefined, .66);
    for (const l of [1, -1]) c.por('pano', linha(ponto, Array.from({ length: 16 }, (_, i): P2 => [FRENTE - l * mistura(1.0, 1.5, i / 15), mistura(.01, .27, i / 15)]), .013, .004), undefined, .8);
  } },
  camisa: { topo: .93, pe: -1.0, costurar: c => {
    cabide(c); const { g, ponto, em } = molde([...TRONCO, { y: -.3, rx: .485, rz: .2 }, { y: -.96, rx: .52, rz: .22 }], { decote: .1, emV: true, dobra: .085, ondas: 4, nasce: .6, axila: .015, semente: 2.1, ajuste: (p, a, v) => { p.y += Math.pow(Math.abs(Math.cos(a)), 3) * .16 * macio(.75, 1, v); } });
    c.por('pano', g).por('pano', tira(ponto, .055, .03, .995, .022), undefined, 1.04); for (let i = 0; i < 6; i++) botao(c, ponto(FRENTE, em(.62 - i * .27), .03), .021);
    colarinho(c, 1.06); // A pala dos ombros e o bolso do peito, com a costura.
    for (const l of [1, -1]) c.por('pano', linha(ponto, Array.from({ length: 14 }, (_, i): P2 => [FRENTE - l * mistura(.2, 1.35, i / 13), .175 + i * .001]), .0045), undefined, .72);
    bolsoDe(c, ponto, FRENTE - .6, em(.46), .27, em(.14), 1.05, false);
    for (const l of [1, -1]) { longa(c, l, { semente: l * 3 }); punho(c, l, 1.05, 1.0); c.por('metal', bola(.018), { escala: [1, 1, .5], em: [l * .605 + .03, -.79, .143] }); }
  } },
  agasalho: { topo: .95, pe: -1.02, costurar: c => {
    // O blazer: aberto em V até o primeiro botão, com o forro à mostra.
    const fecha = .655, vao = (v: number) => .62 * Math.pow(Math.max(0, 1 - v / fecha), .8) + .01;
    cabide(c); const { g, ponto, em } = molde([{ y: .95, rx: .2, rz: .14 }, { y: .88, rx: .35, rz: .17 }, { y: .78, rx: .5, rz: .185 }, { y: .6, rx: .54, rz: .215 }, { y: .2, rx: .5, rz: .225 }, { y: -.1, rx: .485, rz: .22 }, { y: -.55, rx: .525, rz: .24 }, { y: -1.0, rx: .555, rz: .25 }], { abre: vao, dobra: .045, ondas: 4, nasce: .1, axila: .012, semente: .7, lados: 96, ajuste: (p, a, v) => { p.y += macio(.8, 1, v) * Math.pow(Math.max(0, Math.sin(a)), 14) * .09; } });
    c.por('pano', g).por('pano', roda(ponto, .985, .004), undefined, .7);
    const bico = em(.5), queixo = em(.43);
    for (const l of [1, -1]) {
      const beira = (v: number) => FRENTE - l * vao(v), largura = (v: number) => v < bico ? mistura(.1, .3, v / bico) : v < queixo ? mistura(.3, .6, (v - bico) / (queixo - bico)) : .6 * Math.pow(Math.max(0, 1 - (v - queixo) / (fecha - queixo)), .75) + .01;
      c.por('pano', remendo(ponto, .02, fecha, beira, v => beira(v) - l * largura(v), .034, { passos: 130, largos: 16 }), undefined, 1.2).por('pano', linha(ponto, Array.from({ length: 70 }, (_, i): P2 => { const v = mistura(.03, fecha - .01, i / 69); return [beira(v) - l * (largura(v) + .012), v]; }), .006, .003, 140), undefined, .5);
      c.por('pano', linha(ponto, Array.from({ length: 24 }, (_, i): P2 => [FRENTE - l * .9 - l * .08 * Math.sin(i / 23 * 3), em(mistura(.25, -.36, i / 23))]), .004), undefined, .74);
      const bolso = [em(-.36), em(-.47)] as const; c.por('pano', remendo(ponto, bolso[0], bolso[1], () => FRENTE - l * .42, () => FRENTE - l * 1.12, .02), undefined, 1.12).por('pano', linha(ponto, Array.from({ length: 12 }, (_, i): P2 => [FRENTE - l * mistura(.42, 1.12, i / 11), bolso[1]]), .005, .006), undefined, .55);
      longa(c, l, { raios: [.13, .165, .152, .134, .116], ruga: .02, semente: l * 4 }); for (const y of [-.6, -.66, -.72]) c.por('metal', bola(.016), { em: [l * .607 + .05, y, .14] });
    }
    // A gola passa por trás do pescoço e assenta sobre as lapelas.
    c.por('pano', molde([{ y: .9, rx: .2, rz: .14 }, { y: 1.0, rx: .2, rz: .135 }, { y: 1.015, rx: .22, rz: .155 }, { y: .9, rx: .285, rz: .2 }], { passos: 18, lados: 60, quadra: 2, abre: v => .55 + v * .1, ajuste: (p, a, v) => { p.y -= Math.pow(Math.max(0, Math.sin(a)), 2) * .15 * v; } }).g, undefined, 1.1);
    for (const y of [-.07, -.27]) botao(c, ponto(FRENTE - .06, em(y), .022), .032);
    const peito = em(.27); c.por('pano', remendo(ponto, peito, em(.21), () => FRENTE - .78, () => FRENTE - 1.12, .022), undefined, 1.14); c.por('proprio', remendo(ponto, em(.305), em(.262), () => FRENTE - .79, () => FRENTE - 1.11, .014, { passos: 8, largos: 10 }), undefined, '#f3ecdc');
  } },
  jaqueta: { topo: .95, pe: -.62, costurar: c => {
    cabide(c); const { g, ponto, em } = molde([{ y: .93, rx: .2, rz: .14 }, { y: .87, rx: .35, rz: .17 }, { y: .77, rx: .51, rz: .185 }, { y: .6, rx: .55, rz: .215 }, { y: .2, rx: .53, rz: .235 }, { y: -.2, rx: .515, rz: .24 }, { y: -.46, rx: .5, rz: .23 }], { decote: .1, emV: true, dobra: .05, ondas: 5, nasce: .45, axila: .018, semente: 1.9 });
    c.por('pano', g).por('pano', tira(ponto, .06, .03, 1, .024), undefined, 1.08); for (let i = 0; i < 4; i++) botao(c, ponto(FRENTE, em(.58 - i * .28), .034), .03);
    const barra = molde([{ y: -.44, rx: .5, rz: .23 }, { y: -.47, rx: .51, rz: .24 }, { y: -.58, rx: .505, rz: .238 }, { y: -.62, rx: .495, rz: .23 }], { passos: 10 }); c.por('pano', barra.g, undefined, 1.06); botao(c, barra.ponto(FRENTE, .5, .012), .03);
    for (const v of [.2, .8]) c.por('metal', pesponto(barra.ponto, Array.from({ length: 48 }, (_, i): P2 => [i / 48 * VOLTA, v]), true));
    for (const l of [1, -1]) {
      c.por('metal', pesponto(ponto, Array.from({ length: 24 }, (_, i): P2 => [FRENTE - l * mistura(.16, 1.4, i / 23), em(.5)]))).por('metal', pesponto(ponto, Array.from({ length: 24 }, (_, i): P2 => [FRENTE - l * mistura(.16, 1.4, i / 23), em(.475)])));
      bolsoDe(c, ponto, FRENTE - l * .64, em(.44), .27, em(.12), 1.05, true);
      for (const [x, y] of [[.26, .52], [.86, 1.06]]) c.por('metal', pesponto(ponto, Array.from({ length: 24 }, (_, i): P2 => [FRENTE - l * mistura(x, y - .28, i / 23), em(mistura(.1, -.43, i / 23))])));
      longa(c, l, { raios: [.125, .17, .158, .138, .112], ruga: .03, semente: l * 3.3 }); punho(c, l, 1.08, 1.08); c.por('metal', bola(.02), { escala: [1, 1, .5], em: [l * .605 + .03, -.79, .158] });
    }
    colarinho(c, 1.08, 1.12);
  } },
  moletom: { topo: .95, pe: -.86, costurar: c => {
    cabide(c); const { g, ponto, em } = molde([{ y: .92, rx: .21, rz: .15 }, { y: .86, rx: .36, rz: .19 }, { y: .76, rx: .52, rz: .21 }, { y: .58, rx: .565, rz: .24 }, { y: .2, rx: .54, rz: .26 }, { y: -.3, rx: .54, rz: .27 }, { y: -.62, rx: .55, rz: .275 }, { y: -.74, rx: .49, rz: .235 }], { decote: .17, dobra: .05, ondas: 4, nasce: .5, axila: .024, semente: 3.1 });
    c.por('pano', g).por('pano', tubo([[0, -.7, 0], [0, -.88, 0]], [.49, .475], { achata: .48, ruga: 0, passos: 8, lados: 260, canela: .009 }), undefined, .92);
    // O bolso canguru, com as bocas em curva.
    const alto = em(-.12), baixo = em(-.68), boca = (v: number) => mistura(.92, .52, Math.pow(macio(baixo - (baixo - alto) * .25, alto, v), .8)); c.por('pano', remendo(ponto, alto, baixo, v => FRENTE + boca(v), v => FRENTE - boca(v), .026, { passos: 40, largos: 40 }), undefined, 1.05);
    for (const l of [1, -1]) {
      c.por('pano', linha(ponto, Array.from({ length: 24 }, (_, i): P2 => { const v = mistura(alto + .005, baixo - .005, i / 23); return [FRENTE - l * (boca(v) - .05), v]; }), .0045, .028), undefined, .68);
      longa(c, l, { raios: [.13, .185, .178, .16, .142], ruga: .036, semente: l * 2.2, ate: -.7 }); c.por('pano', tubo([[l * .607, -.67, .057], [l * .604, -.86, .06]], [.122, .108], { achata: .74, ruga: 0, passos: 8, lados: 150, canela: .008 }), undefined, .92);
      // O cordão com a ponteira de ouro.
      const p = ponto(FRENTE - l * .3, .1, .05); c.por('proprio', fio([[p.x * .9, p.y + .03, p.z - .01], [p.x, p.y - .06, p.z + .035], [p.x * 1.08, p.y - .26, p.z + .035], [p.x * 1.02, p.y - (l > 0 ? .42 : .36), p.z + .03]], .012, 30, false, 8), undefined, '#f1e8d6').por('metal', haste(.017, .06, 10), { em: [p.x * 1.02, p.y - (l > 0 ? .45 : .39), p.z + .03] });
    }
    // O capuz, caído para trás: a beira grossa na frente e a sobra nas costas.
    c.por('pano', molde([{ y: .84, rx: .18, rz: .13 }, { y: .98, rx: .21, rz: .16 }, { y: 1.07, rx: .265, rz: .205 }, { y: 1.05, rx: .31, rz: .245 }, { y: .95, rx: .325, rz: .25 }, { y: .82, rx: .3, rz: .23 }], { passos: 34, lados: 90, quadra: 2, dobra: 0, ajuste: (p, a, v) => { const f = Math.max(0, Math.sin(a)), t = Math.max(0, -Math.sin(a)); p.y -= Math.pow(f, 1.6) * .24 * macio(1, .6, v) * macio(0, .3, v) - Math.pow(f, 1.6) * .1; p.z -= t * .1 * Math.sin(v * Math.PI); p.y += Math.sin(a * 5 + v * 4) * .008; } }).g, undefined, 1.03);
  } },
  calca: { topo: 1.02, pe: -1.28, costurar: c => {
    prendedores(c, .98, .4); const bacia: Anel[] = [{ y: 1.0, rx: .4, rz: .15 }, { y: .86, rx: .42, rz: .17 }, { y: .5, rx: .475, rz: .215 }, { y: .2, rx: .485, rz: .215 }, { y: -.1, rx: .48, rz: .21 }], pernas: Anel[] = [{ y: .3, x: .245, rx: .235, rz: .2 }, { y: 0, x: .262, rx: .222, rz: .195 }, { y: -.42, x: .268, rx: .186, rz: .162, z: .02 }, { y: -.9, x: .258, rx: .166, rz: .145, z: .005 }, { y: -1.27, x: .25, rx: .172, rz: .15, z: .02 }];
    cos(c, 1.01, .885, .405, .155);
    for (const l of [1, -1]) {
      const { g, ponto } = perna(l, bacia, pernas, .24, { semente: 1 + l * .7, ruga: .02 }); c.por('pano', g);
      for (const y of [-1.215, -1.225]) c.por('pano', linhaDaPerna(ponto, y), undefined, .66);
      c.por('pano', fio(Array.from({ length: 14 }, (_, i): V3 => ponto(mistura(.13, .3, i / 13), mistura(.87, .66, Math.pow(i / 13, .5)), .005).toArray() as unknown as V3), .0055, 30, false, 6), undefined, .62).por('metal', bola(.011), { em: ponto(.13, .855, .008).toArray() as unknown as [number, number, number] }).por('metal', bola(.011), { em: ponto(.3, .665, .008).toArray() as unknown as [number, number, number] });
      c.por('pano', fio(Array.from({ length: 40 }, (_, i): V3 => ponto(.36, mistura(.86, -1.26, i / 39), .003).toArray() as unknown as V3), .0045, 90, false, 6), undefined, .7);
      // Os bolsos de trás.
      const volta = [[.52, .74], [.645, .74], [.645, .5], [.583, .44], [.52, .5], [.52, .74]] as const; c.por('pano', fio(volta.map(([q, y]) => ponto(q, y, .006).toArray() as unknown as V3), .006, 60, false, 6), undefined, .62);
    }
    const { ponto } = perna(1, bacia, pernas, .24, { semente: 1.7, ruga: 0 }); c.por('pano', fio(Array.from({ length: 18 }, (_, i): V3 => { const p = ponto(.075 * Math.pow(Math.sin(Math.min(1, (1 - i / 17) * 2.2) * FRENTE), .8), mistura(.87, .42, i / 17), .006); return [p.x, p.y, p.z]; }), .0055, 40, false, 6), undefined, .6);
  } },
  short: { topo: .92, pe: -.5, costurar: c => {
    prendedores(c, .88, .44); const bacia: Anel[] = [{ y: .9, rx: .44, rz: .17 }, { y: .76, rx: .465, rz: .195 }, { y: .4, rx: .54, rz: .24 }, { y: .1, rx: .56, rz: .245 }, { y: -.1, rx: .56, rz: .245 }], pernas: Anel[] = [{ y: .3, x: .28, rx: .265, rz: .23 }, { y: 0, x: .305, rx: .268, rz: .23 }, { y: -.48, x: .325, rx: .275, rz: .24, z: .02 }];
    c.por('pano', tubo([[0, .92, 0], [0, .78, 0]], [.445, .462], { achata: .4, ruga: 0, passos: 8, lados: 220, canela: .009 }), undefined, .92);
    for (const l of [1, -1]) {
      const { g, ponto } = perna(l, bacia, pernas, .14, { semente: 2 + l, ruga: .02, passos: 60 }); c.por('pano', g).por('pano', linhaDaPerna(ponto, -.43), undefined, .66);
      c.por('pano', fio(Array.from({ length: 14 }, (_, i): V3 => ponto(mistura(.2, .33, i / 13), mistura(.76, .42, Math.pow(i / 13, .7)), .005).toArray() as unknown as V3), .006, 30, false, 6), undefined, .62);
      c.por('proprio', fio([[l * .04, .85, .2], [l * .07, .68, .255], [l * .06, l > 0 ? .5 : .46, .28]], .012, 20, false, 8), undefined, '#f1e8d6').por('metal', haste(.016, .055, 10), { em: [l * .06, (l > 0 ? .5 : .46) - .025, .281] });
    }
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
    const cabedal = molde(bota ? [anel(1.06, -.2, .13, .165), anel(.94, -.205, .13, .168), anel(.6, -.19, .1, .142), anel(.44, -.195, .115, .132), anel(.36, -.22, .21, .148), anel(.29, -.235, .4, .168), anel(.2, -.245, .505, .186), anel(.11, -.25, .525, .19), anel(.05, -.25, .52, .186)] : [anel(.33, -.27, -.03, .095), anel(.29, -.275, .0, .105), anel(.245, -.27, .13, .125), anel(.2, -.27, .29, .148), anel(.15, -.275, .44, .166), anel(.09, -.275, .505, .172), anel(.05, -.27, .5, .168)], { quadra: 2.1, dobra: bota ? .012 : .004, ondas: 3, nasce: 1, ajuste: bico, lados: 64 });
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
