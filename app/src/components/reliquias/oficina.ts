import {
  BackSide,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PMREMGenerator,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  CatmullRomCurve3,
  type Material,
  type Texture,
  type WebGLRenderer,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { AURA } from '@/lib/design/palette';
import type { ElementoDoDia } from '@/lib/momentos/elemento-do-dia';

/**
 * The workshop of the chest and the relics: metals, wood, glass, the light they reflect and the few ways of
 * shaping a piece. Everything is made in code (no model, no texture file). Pieces of one material are merged,
 * so a relic costs a handful of draw calls.
 */

/** Deterministic luck, so every device gets the same grain. */
export const sorte = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

function tela(lado: number, pintar: (c: CanvasRenderingContext2D, l: number) => void): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = lado;
  pintar(canvas.getContext('2d')!, lado);
  const t = new CanvasTexture(canvas);
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

/** Wood grain: long dark veins over a warm brown. */
const madeira = () => {
  const t = tela(256, (c, l) => {
    c.fillStyle = '#6b4226'; c.fillRect(0, 0, l, l);
    for (let i = 0; i < 150; i++) {
      const y = sorte(i) * l, claro = sorte(i + 400) > 0.62;
      c.strokeStyle = claro ? `rgba(168,112,66,${0.10 + sorte(i + 9) * 0.16})` : `rgba(28,13,6,${0.12 + sorte(i + 9) * 0.3})`;
      c.lineWidth = 0.6 + sorte(i + 77) * 2.2;
      c.beginPath(); c.moveTo(0, y);
      for (let x = 0; x <= l; x += 16) c.lineTo(x, y + Math.sin((x / l) * Math.PI * 2 + i) * (1 + sorte(i + 5) * 3));
      c.stroke();
    }
  });
  t.colorSpace = SRGBColorSpace;
  return t;
};

/** Hand-worked metal: small dents and scratches that break the reflection. */
const batido = () => tela(256, (c, l) => {
  c.fillStyle = '#8c8c8c'; c.fillRect(0, 0, l, l);
  for (let i = 0; i < 420; i++) {
    const x = sorte(i) * l, y = sorte(i + 1000) * l, r = 3 + sorte(i + 2000) * 13, v = sorte(i + 3000) > 0.5 ? 255 : 0;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${v},${v},${v},.16)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`);
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 60; i++) {
    c.strokeStyle = `rgba(230,230,230,${0.08 + sorte(i + 50) * 0.16})`; c.lineWidth = 0.6;
    const x = sorte(i + 60) * l, y = sorte(i + 70) * l, a = sorte(i + 80) * 6.28, d = 8 + sorte(i + 90) * 34;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); c.stroke();
  }
});

export type Metal = 'ouro' | 'latao' | 'ferro' | 'prata' | 'madeira' | 'couro' | 'pedra' | 'gema' | 'liquido' | 'areia' | 'vidro' | 'luz' | 'fundo' | 'marfim';
export interface Materiais extends Record<Metal, Material> { dispose(): void; readonly cor: Color }

/**
 * Light with a body: the middle and the rim have their own colours, so a flame, an orb or a liquid reads as
 * a volume instead of a flat cut-out. `sombra` darkens what faces away from the 135° light (0 for pure light).
 */
const volume = (miolo: Color, borda: Color, sombra: number, queda = 1.5) => new ShaderMaterial({
  uniforms: { uMiolo: { value: miolo }, uBorda: { value: borda }, uSombra: { value: sombra }, uQueda: { value: queda } },
  vertexShader: `varying vec3 vN; varying vec3 vV; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }`,
  fragmentShader: `uniform vec3 uMiolo; uniform vec3 uBorda; uniform float uSombra; uniform float uQueda; varying vec3 vN; varying vec3 vV;
void main() {
  vec3 n = normalize(vN); n *= sign(dot(n, vV) + 1e-4);
  float f = pow(1.0 - clamp(dot(n, vV), 0.0, 1.0), uQueda);
  float l = dot(n, normalize(vec3(-0.55, 0.7, 0.5))) * 0.5 + 0.5;
  vec3 h = normalize(normalize(vec3(-0.55, 0.7, 0.5)) + vV);
  vec3 c = mix(uMiolo, uBorda, f) * mix(1.0, 0.35 + 0.9 * l, uSombra) + pow(max(dot(n, h), 0.0), 90.0) * uSombra;
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,
  side: DoubleSide,
});

export function criarMateriais(elemento: ElementoDoDia): Materiais {
  const cor = new Color(AURA[elemento]);
  const grao = madeira(), marca = batido();
  const metal = (color: string, roughness: number, forca = 0.6) =>
    new MeshStandardMaterial({ color, metalness: 1, roughness, roughnessMap: marca, bumpMap: marca, bumpScale: forca });
  const m = {
    ouro: metal('#f0b95a', 0.46),
    latao: metal('#a9742c', 0.74, 1.1),
    ferro: metal('#4b5362', 0.9, 1.4),
    prata: metal('#d3dde8', 0.42),
    madeira: new MeshStandardMaterial({ color: '#ffffff', map: grao, bumpMap: grao, bumpScale: 1.6, roughness: 0.68, metalness: 0 }),
    couro: new MeshStandardMaterial({ color: '#4a2417', roughness: 0.7, metalness: 0, bumpMap: marca, bumpScale: 1.4 }),
    pedra: new MeshStandardMaterial({ color: '#3b4450', roughness: 0.92, metalness: 0.1, flatShading: true }),
    marfim: new MeshStandardMaterial({ color: '#b5aca0', roughness: 0.62, metalness: 0, side: DoubleSide, vertexColors: true }),
    gema: new MeshPhysicalMaterial({ color: cor, roughness: 0.14, metalness: 0.88, clearcoat: 0.6, clearcoatRoughness: 0.12, emissive: cor, emissiveIntensity: 0.07, flatShading: true }),
    liquido: volume(cor.clone().multiplyScalar(0.13), cor.clone().lerp(new Color('#ffffff'), 0.15), 1),
    areia: new MeshStandardMaterial({ color: new Color('#e6cf8e').lerp(cor, 0.28), roughness: 0.95, metalness: 0, emissive: cor, emissiveIntensity: 0.1, bumpMap: marca, bumpScale: 1.2 }),
    vidro: new MeshPhysicalMaterial({ color: '#dcecff', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.17, envMapIntensity: 3.2, clearcoat: 1, side: DoubleSide, depthWrite: false }),
    luz: elemento === 'fogo' ? volume(new Color('#ffe08a'), new Color('#ff4a08'), 0, 0.7) : volume(new Color('#fff6d6'), cor.clone(), 0, 0.85),
    fundo: new MeshStandardMaterial({ color: '#150d09', roughness: 1, metalness: 0, side: DoubleSide }),
  } satisfies Record<Metal, Material>;
  return { ...m, cor, dispose() { Object.values(m).forEach((x) => x.dispose()); grao.dispose(); marca.dispose(); } };
}

/**
 * What the metals reflect: a night room with one warm window up on the left (the 135° light of the app),
 * a cool strip on the right and the glow of the element from below. Baked once into a small cube.
 */
export function criarReflexo(renderer: WebGLRenderer, elemento: ElementoDoDia, /** A luz que vem de baixo, quando não é a do elemento. */ rebate: string = AURA[elemento]): { textura: Texture; dispose(): void } {
  const sala = new Scene();
  const usados: { dispose(): void }[] = [];
  const placa = (color: string, forca: number, w: number, h: number, de: [number, number, number]) => {
    const g = new BoxGeometry(w, h, 0.1), m = new MeshBasicMaterial({ color: new Color(color).multiplyScalar(forca) });
    const no = new Mesh(g, m);
    no.position.set(...de); no.lookAt(0, 0, 0); sala.add(no); usados.push(g, m);
  };
  const g = new SphereGeometry(20, 24, 16), m = new MeshBasicMaterial({ color: '#1d2c47', side: BackSide });
  sala.add(new Mesh(g, m)); usados.push(g, m);
  placa('#ffe2b0', 9, 7, 7, [-7, 9, 7]);
  placa('#fff3dc', 5, 2, 9, [-11, 1, 3]);
  placa('#7fa8e8', 3.2, 1.6, 11, [11, 3, 3]);
  placa('#c99a5e', 1.5, 13, 5, [1, -1.5, 13]);
  placa('#ffe9c4', 2.6, 5, 2.4, [4, 6, 11]);
  placa('#d8a668', 1.5, 13, 6, [-2, -8, 9]);
  placa(rebate, 1.3, 9, 3, [3, -8, -6]);
  placa('#24344f', 2.4, 16, 9, [0, 4, -13]);
  const gerador = new PMREMGenerator(renderer);
  const alvo = gerador.fromScene(sala, 0.035);
  gerador.dispose();
  usados.forEach((u) => u.dispose());
  return { textura: alvo.texture, dispose: () => alvo.dispose() };
}

/* ---------- shaping ---------- */

export type P2 = readonly [number, number];

/** A turned piece: the profile goes from the bottom up, as [radius, height]. */
export function torno(perfil: readonly P2[], lados = 48): BufferGeometry {
  const g = new LatheGeometry(perfil.map(([r, y]) => new Vector2(Math.max(0.0001, r), y)), lados);
  if (lados > 10) return g;
  // Few sides means a cut piece: every face is flat.
  const facetada = g.toNonIndexed();
  g.dispose();
  facetada.computeVertexNormals();
  return facetada;
}
/** The same, with a soft profile through the points. */
export function tornoMacio(perfil: readonly P2[], lados = 48, passos = 40) {
  const curva = new CatmullRomCurve3(perfil.map(([r, y]) => new Vector3(r, y, 0)), false, 'centripetal');
  return torno(curva.getPoints(passos).map((p) => [p.x, p.y] as const), lados);
}
export const fio = (pontos: readonly (readonly [number, number, number])[], raio: number, passos = 40, fechado = false, lados = 10) =>
  new TubeGeometry(new CatmullRomCurve3(pontos.map((p) => new Vector3(...p)), fechado), passos, raio, lados, fechado);
export const aro = (raio: number, grossura: number, lados = 64) => new TorusGeometry(raio, grossura, 12, lados);
export const bola = (raio: number) => new SphereGeometry(raio, 20, 14);
export const haste = (raio: number, altura: number, lados = 16, topo = raio) => new CylinderGeometry(topo, raio, altura, lados);

/** A cut plate with a bevelled edge, centred in its thickness. */
export function placaDe(forma: Shape, grossura: number, chanfro = grossura * 0.25, curvas = 10) {
  const g = new ExtrudeGeometry(forma, { depth: Math.max(0.001, grossura - chanfro * 2), bevelEnabled: chanfro > 0, bevelSize: chanfro, bevelThickness: chanfro, bevelSegments: 2, curveSegments: curvas });
  g.translate(0, 0, -(grossura - chanfro * 2) / 2);
  return g;
}
/** The flame of the app as an outline, `t` tall, centred near its belly. */
export const formaDeChama = (t: number) => { const s = new Shape(); s.moveTo(0, .5 * t); s.bezierCurveTo(.06 * t, .22 * t, .27 * t, .1 * t, .24 * t, -.16 * t); s.bezierCurveTo(.21 * t, -.36 * t, .1 * t, -.42 * t, 0, -.42 * t); s.bezierCurveTo(-.1 * t, -.42 * t, -.23 * t, -.34 * t, -.24 * t, -.14 * t); s.bezierCurveTo(-.25 * t, .06 * t, -.08 * t, .16 * t, 0, .5 * t); return s; };
/** A block with bevelled edges. */
export function bloco(w: number, h: number, d: number, chanfro = 0.02) {
  const s = new Shape(), x = w / 2 - chanfro, y = h / 2 - chanfro;
  s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath();
  return placaDe(s, d, chanfro, 1);
}
/** A cut stone: a low cone over a low cone, flat-faced. */
export function pedraLapidada(raio: number, altura: number, lados = 8) {
  return torno([[0, -altura * 0.6], [raio, 0], [raio * 0.8, altura * 0.3], [raio * 0.42, altura * 0.5], [0, altura * 0.58]], lados);
}

export interface Pose { em?: readonly [number, number, number]; giro?: readonly [number, number, number]; escala?: number | readonly [number, number, number] }
/** Puts a piece in its place (scale, then turn, then move) and returns it. */
export function por<T extends BufferGeometry>(g: T, { em = [0, 0, 0], giro = [0, 0, 0], escala = 1 }: Pose): T {
  const [sx, sy, sz] = typeof escala === 'number' ? [escala, escala, escala] : escala;
  g.scale(sx, sy, sz); g.rotateX(giro[0]); g.rotateY(giro[1]); g.rotateZ(giro[2]); g.translate(...em);
  return g;
}

/** Collects pieces by material and hands over one mesh for each. */
export class Bancada {
  private readonly pecas = new Map<Metal, BufferGeometry[]>();
  private readonly extras: Group[] = [];
  /** A part that keeps its own motion, so it cannot be merged with the rest. */
  anexar(grupo: Group): this { this.extras.push(grupo); return this; }
  por(material: Metal, g: BufferGeometry, pose?: Pose): this {
    if (pose) por(g, pose);
    const solta = g.index ? g.toNonIndexed() : g;
    if (solta !== g) g.dispose();
    for (const nome of Object.keys(solta.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(nome)) solta.deleteAttribute(nome);
    this.pecas.set(material, [...(this.pecas.get(material) ?? []), solta]);
    return this;
  }
  montar(materiais: Materiais): Group {
    const grupo = new Group();
    for (const [nome, lista] of this.pecas) {
      const g = lista.length > 1 ? mergeGeometries(lista) : lista[0];
      if (!g) throw new Error(`Peças de ${nome} não se juntam`);
      if (g !== lista[0]) lista.forEach((x) => x.dispose());
      const malha = new Mesh(g, materiais[nome]);
      if (nome === 'vidro') malha.renderOrder = 2;
      grupo.add(malha);
    }
    this.extras.forEach((x) => grupo.add(x));
    return grupo;
  }
}

/** Frees the geometries of a group (the materials belong to `Materiais`). */
export const soltar = (grupo: Group) => grupo.traverse((no) => { if (no instanceof Mesh) (no.geometry as BufferGeometry).dispose(); });
