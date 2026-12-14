import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  ClampToEdgeWrapping,
  Color,
  Data3DTexture,
  DataTexture,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  Mesh,
  NormalBlending,
  type Object3D,
  OrthographicCamera,
  PlaneGeometry,
  Points,
  RedFormat,
  RepeatWrapping,
  ShaderMaterial,
  type Texture,
  TextureLoader,
  UnsignedByteType,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { ACENTO, type ElementoId } from '@/lib/design/palette';
import { balanco, subidaDoPeito } from '@/lib/personagem/pulso';
import type { AuraDosEfeitos, CenaEfeitos, CriarCenaEfeitos, OrbeEstado, PalcoDosEfeitos, QuadroDosEfeitos } from './orbes-tipos';
import { QUALIDADES, criarGovernador, limitar, pixelRatioDasOrbes, sementeDeterministica, type Nivel } from './orbes-medidor';
import { comElemento, ESFERA_FRAGMENT, HALO_FRAGMENT, ORBE_VERTEX, PARTICULA_FRAGMENT, PARTICULA_VERTEX, RAIO_DA_ESFERA } from './orbes-shaders';
import {
  AURA_VIVA_FRAGMENT, BORDA_FRAGMENT, BORRAR_FRAGMENT, BRILHO_FRAGMENT, CHAO_FRAGMENT, COMPOR_FUNDO_FRAGMENT, QUAD_VERTEX, RUNA_FRAGMENT,
  SILHUETA_DENTRO, SILHUETA_FORA, TELA_VERTEX, TRILHA_FRAGMENT,
} from './efeitos-shaders';
import {
  FAGULHAS_FRAGMENT, FAGULHAS_VERTEX, FOGO_VOLUME_FRAGMENT, FOGO_VOLUME_VERTEX, LADO_DO_RUIDO, RASTRO_FRAGMENT, RASTRO_VERTEX,
} from './fogo-shaders';
import { MOTION } from './aura-shader';
import { codificarDistancia, distanciaComSinal } from './silhueta';

/**
 * The Sanctuary's effects, all in ONE transparent WebGL context laid over the
 * avatar (which keeps its own): the orbs, the person's aura, the light on the
 * floor and on the body's rim. The avatar is never drawn here; its outline,
 * read from its own image as a distance field, is what hides the orbs that
 * pass behind it and what their light catches.
 *
 * Per frame, back to front:
 *   floor light  →  back layer (aura, back half of the track, orbs behind the
 *   body), at half resolution, a little out of focus and bent by the fire's
 *   heat  →  rim light on the body  →  front half of the track and the orbs in
 *   front  →  bloom of the fire, at a quarter of the resolution.
 *
 * It owns no loop: the page calls `atualizar`. Loaded with `import()`, so
 * three never reaches the entry bundle.
 */
export const AJUSTES = {
  /** Fixed clock for the still frame drawn under reduced motion. */
  tempoEstatico: 7.3,
  particulasPorOrbe: 24,
  /** The silhouette is measured at this fraction of the image's size. */
  resolucaoDaSilhueta: 0.25,
  /** Seconds of the fire's trail. */
  duracaoDoRastro: 0.26,
} as const;

/** Per element: shader code of the artwork orbs, a hotter colour for halo, particles and the light it casts, its pull on the floor. */
const ELEMENTO: Record<ElementoId, { codigo: number; brilho: readonly [number, number, number]; luz: number; tremor: number }> = {
  fogo: { codigo: 1, brilho: [1.0, 0.45, 0.12], luz: 0.75, tremor: 0.7 },
  agua: { codigo: 2, brilho: [0.25, 0.75, 1.0], luz: 0.55, tremor: 0.2 },
  ar: { codigo: 3, brilho: [0.8, 0.92, 1.0], luz: 0.4, tremor: 0.15 },
  terra: { codigo: 4, brilho: [0.95, 0.78, 0.35], luz: 0.45, tremor: 0.05 },
};

const OURO = new Vector3(0.835, 0.714, 0.435);
const MAX_ORBES = 4;
const AMOSTRAS_DO_RASTRO = 20;

function rgb(hex: string): Vector3 {
  const n = Number.parseInt(hex.replace('#', ''), 16) || 0xffffff;
  return new Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

/** A tiling cube of smooth value noise: the fire's volume reads it with one fetch per lookup. */
function ruidoEmCubo(): Data3DTexture {
  const n = LADO_DO_RUIDO;
  const aleatorio = sementeDeterministica(0x51f15e);
  let a = new Float32Array(n * n * n);
  for (let i = 0; i < a.length; i += 1) a[i] = aleatorio();
  const idx = (x: number, y: number, z: number) => ((z + n) % n) * n * n + ((y + n) % n) * n + ((x + n) % n);
  // Two passes of a [1 2 1] blur on each axis, wrapping: the lattice turns into soft blobs.
  for (let passe = 0; passe < 2; passe += 1) {
    for (let eixo = 0; eixo < 3; eixo += 1) {
      const b = new Float32Array(a.length);
      for (let z = 0; z < n; z += 1) for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) {
        const [dx, dy, dz] = eixo === 0 ? [1, 0, 0] : eixo === 1 ? [0, 1, 0] : [0, 0, 1];
        b[idx(x, y, z)] = (a[idx(x - dx, y - dy, z - dz)] + 2 * a[idx(x, y, z)] + a[idx(x + dx, y + dy, z + dz)]) / 4;
      }
      a = b;
    }
  }
  let min = Infinity;
  let max = -Infinity;
  for (const v of a) { min = Math.min(min, v); max = Math.max(max, v); }
  const bytes = new Uint8Array(a.length);
  for (let i = 0; i < a.length; i += 1) bytes[i] = Math.round(((a[i] - min) / (max - min || 1)) * 255);
  const t = new Data3DTexture(bytes, n, n, n);
  t.format = RedFormat;
  t.type = UnsignedByteType;
  t.minFilter = LinearFilter;
  t.magFilter = LinearFilter;
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.wrapR = RepeatWrapping;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}

const carregarImagem = (url: string) => new Promise<HTMLImageElement>((ok, falha) => {
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => ok(img);
  img.onerror = falha;
  img.src = url;
});

/** The avatar's layers, composed small, turned into the R8 distance field the shaders read. */
async function silhuetaDe(camadas: readonly string[], w: number, h: number) {
  const imagens = await Promise.all(camadas.map(carregarImagem));
  const sw = Math.max(8, Math.round(w * AJUSTES.resolucaoDaSilhueta));
  const sh = Math.max(8, Math.round(h * AJUSTES.resolucaoDaSilhueta));
  const tela = document.createElement('canvas');
  tela.width = sw;
  tela.height = sh;
  const g = tela.getContext('2d', { willReadFrequently: true });
  if (!g) throw new Error('sem 2d');
  for (const img of imagens) g.drawImage(img, 0, 0, sw, sh);
  const pixels = g.getImageData(0, 0, sw, sh).data;
  const alfa = new Uint8Array(sw * sh);
  for (let i = 0; i < alfa.length; i += 1) alfa[i] = pixels[i * 4 + 3];
  const bytes = codificarDistancia(distanciaComSinal(alfa, sw, sh), w / sw, SILHUETA_DENTRO, SILHUETA_FORA);
  const t = new DataTexture(bytes, sw, sh, RedFormat, UnsignedByteType);
  t.minFilter = LinearFilter;
  t.magFilter = LinearFilter;
  t.wrapS = ClampToEdgeWrapping;
  t.wrapT = ClampToEdgeWrapping;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}

/** The aura of the standalone component, placed in canvas pixels and hidden where the body is. */
const AURA_VERTEX = /* glsl */ `
uniform vec2 uTela;
uniform vec2 uCentro;
uniform vec2 uMeio;
uniform vec2 uAvParalaxe;
varying vec2 vUv;
varying vec2 vPx;
void main() {
  vUv = uv;
  vec2 px = uCentro + uAvParalaxe + vec2(position.x, -position.y) * 2.0 * uMeio;
  vPx = px;
  gl_Position = vec4(px.x / uTela.x * 2.0 - 1.0, 1.0 - px.y / uTela.y * 2.0, 0.0, 1.0);
}
`;
interface Dinamica {
  /** Spring that wakes the orb: follows the focus with a dip before and a small overshoot after. */
  acorda: number;
  velocidade: number;
  focoAnterior: number;
  toque: number;
  /** Smoothed horizontal speed (px/s), and the last position, for the lean of the flames and the trail. */
  vx: number;
  rapidez: number;
  x: number;
  y: number;
  iniciado: boolean;
}

interface Orbe {
  readonly elemento: ElementoId;
  readonly indice: number;
  readonly centro: { value: Vector2 };
  readonly prof: { value: number };
  readonly foco: { value: number };
  readonly carga: { value: number };
  readonly peso: { value: number };
  readonly chao: Mesh;
  readonly chaoU: { uForca: { value: number }; uProf: { value: number }; uCentro: { value: Vector2 }; uMeio: { value: Vector2 } };
  readonly brilho: Vector3;
  readonly dinamica: Dinamica;
  /** Places and sizes the orb for this frame. */
  colocar(e: OrbeEstado, raio: number): void;
  /** Draws it into the current target. */
  desenhar(pintar: (o: Object3D) => void, alvo: 'tela' | 'brilho'): void;
  dispose(): void;
}

export const criarCenaEfeitos: CriarCenaEfeitos = (canvas, opcoes) => {
  if (typeof document === 'undefined') return null;
  const elementos = opcoes.elementos.slice(0, MAX_ORBES);
  if (elementos.length === 0) return null;

  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;

  const reduzido = opcoes.reduzido;
  let vivo = true;
  let degradado = false;
  const degradar = (motivo: 'lento' | 'falha') => {
    if (degradado) return;
    degradado = true;
    opcoes.aoDegradar?.(motivo);
  };
  const aoPerder = (evento: Event) => {
    evento.preventDefault();
    degradar('falha');
  };
  canvas.addEventListener('webglcontextlost', aoPerder);

  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const pintar = (o: Object3D) => renderer.render(o, camera);

  const governador = criarGovernador(3);
  let nivel: Nivel = 3;
  let q = QUALIDADES[nivel];

  // ——— Shared uniforms ———
  const tela = { value: new Vector2(390, 390) };
  const tempo = { value: AJUSTES.tempoEstatico as number };
  const esc = { value: 1 };
  const nevoa = { value: new Vector3(0.42, 0.5, 0.62) };
  const textura0 = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  textura0.needsUpdate = true;
  const silhueta = {
    uSilhueta: { value: textura0 as Texture },
    uAvOrigem: { value: new Vector2() },
    uAvEscala: { value: 1 },
    uAvImagem: { value: new Vector2(864, 1152) },
    uAvJanela: { value: new Vector4() },
    uAvFade: { value: new Vector2(0, 1) },
    uAvVida: { value: new Vector3() },
    uAvParalaxe: { value: new Vector2() },
    uAvAtivo: { value: 0 },
  };
  const ruido3 = { value: ruidoEmCubo() };

  const geoQuad = new PlaneGeometry(1, 1);
  const geometrias: BufferGeometry[] = [geoQuad];
  const materiais: ShaderMaterial[] = [];
  const texturas: Texture[] = [textura0, ruido3.value];
  const normal = { transparent: true, depthTest: false, depthWrite: false, premultipliedAlpha: true, blending: NormalBlending } as const;
  const aditivo = { ...normal, blending: AdditiveBlending } as const;
  const material = (m: ConstructorParameters<typeof ShaderMaterial>[0]) => {
    const feito = new ShaderMaterial(m);
    materiais.push(feito);
    return feito;
  };
  const malha = (g: BufferGeometry, m: ShaderMaterial) => {
    const feita = new Mesh(g, m);
    feita.frustumCulled = false;
    return feita;
  };
  const instancias = (n: number, semente: number) => {
    const g = new InstancedBufferGeometry();
    g.index = geoQuad.index;
    g.setAttribute('position', geoQuad.getAttribute('position'));
    g.setAttribute('uv', geoQuad.getAttribute('uv'));
    const aleatorio = sementeDeterministica(semente);
    const s = new Float32Array(n * 4);
    for (let i = 0; i < s.length; i += 1) s[i] = aleatorio();
    g.setAttribute('aSemente', new InstancedBufferAttribute(s, 4));
    g.instanceCount = n;
    geometrias.push(g);
    return g;
  };

  // ——— The floor: a pool of each orb's light, under it on the ring ———
  const anel = { value: new Vector4(0, 0, 1, 1) };
  const chaoParalaxe = { value: new Vector2() };
  const novoChao = (elemento: ElementoId) => {
    const u = {
      uForca: { value: 0 },
      uProf: { value: 0 },
      uCentro: { value: new Vector2() },
      uMeio: { value: new Vector2(1, 1) },
    };
    const m = material({
      ...normal,
      vertexShader: QUAD_VERTEX,
      fragmentShader: CHAO_FRAGMENT,
      uniforms: { ...silhueta, ...u, uTela: tela, uT: tempo, uCor: { value: new Vector3(...ELEMENTO[elemento].brilho) }, uTremor: { value: ELEMENTO[elemento].tremor }, uAnel: anel, uChaoParalaxe: chaoParalaxe },
    });
    return { mesh: malha(geoQuad, m), u };
  };

  // ——— The artwork orbs (Water, Earth, Air for now): today's look, now hidden by the body ———
  const novaArte = (elemento: ElementoId, indice: number): Orbe => {
    const { codigo, brilho } = ELEMENTO[elemento];
    const centro = { value: new Vector2() };
    const arte = { value: 100 };
    const prof = { value: 0 };
    const foco = { value: 0 };
    const carga = { value: 0 };
    const peso = { value: 1 };
    const temTex = { value: 0 };
    const uTex = { value: textura0 as Texture };
    const brilhoV = new Vector3(...brilho);
    const comuns = { ...silhueta, uT: tempo, uTela: tela, uCentro: centro, uArt: arte, uProf: prof, uFoco: foco, uBrilho: { value: brilhoV }, uPeso: peso };
    const cor = { value: rgb(ACENTO[elemento]) };
    const halo = malha(geoQuad, material({ ...aditivo, vertexShader: ORBE_VERTEX, fragmentShader: comElemento(HALO_FRAGMENT, codigo), uniforms: { ...comuns, uCor: cor, uCarga: carga } }));
    const esfera = malha(geoQuad, material({ ...normal, vertexShader: ORBE_VERTEX, fragmentShader: comElemento(ESFERA_FRAGMENT, codigo), uniforms: { ...comuns, uCor: cor, uNevoa: nevoa, uTex, uTemTex: temTex } }));
    const n = AJUSTES.particulasPorOrbe;
    const geoPontos = new BufferGeometry();
    geoPontos.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3));
    const sementes = new Float32Array(n * 4);
    const aleatorio = sementeDeterministica(0x9e3779b1 + indice * 7919);
    for (let i = 0; i < sementes.length; i += 1) sementes[i] = aleatorio();
    geoPontos.setAttribute('aSeed', new BufferAttribute(sementes, 4));
    geometrias.push(geoPontos);
    const pontos = new Points(geoPontos, material({ ...aditivo, vertexShader: comElemento(PARTICULA_VERTEX, codigo), fragmentShader: comElemento(PARTICULA_FRAGMENT, codigo), uniforms: { ...comuns, uEsc: esc } }));
    pontos.frustumCulled = false;
    new TextureLoader().load(`/sanctuary/elements/${elemento}-v1.webp`, (t) => {
      if (!vivo) { t.dispose(); return; }
      t.premultiplyAlpha = true;
      t.needsUpdate = true;
      texturas.push(t);
      uTex.value = t;
      temTex.value = 1;
      redesenhar();
    }, undefined, () => { temTex.value = 0; });
    const chao = novoChao(elemento);
    return {
      elemento, indice, centro, prof, foco, carga, peso, brilho: brilhoV,
      chao: chao.mesh, chaoU: chao.u,
      dinamica: { acorda: 0, velocidade: 0, focoAnterior: 0, toque: 0, vx: 0, rapidez: 0, x: 0, y: 0, iniciado: false },
      colocar(e, raio) {
        centro.value.set(e.x, e.y);
        arte.value = (raio * 2) / (2 * RAIO_DA_ESFERA);
      },
      desenhar(p, alvo) {
        if (alvo === 'brilho') return;
        p(halo);
        p(esfera);
        p(pontos);
      },
      dispose() {},
    };
  };

  // ——— Fire: the artwork set flowing, flames off the rim, sparks, a trail of embers ———
  const rostoProtegido = { value: new Vector4(0, 0, 1, 1) };
  const pingenteProtegido = { value: new Vector3(0, 0, 0) };
  const novoFogo = (indice: number): Orbe => {
    const centro = { value: new Vector2() };
    const r = { value: 30 };
    const prof = { value: 0 };
    const foco = { value: 0 };
    const carga = { value: 0 };
    const peso = { value: 1 };
    const acorda = { value: 0 };
    const flash = { value: 0 };
    const toque = { value: 0 };
    const passos = { value: q.passos };
    const inclina = { value: new Vector2() };
    const forcaFagulhas = { value: 1 };
    const forcaRastro = { value: 0 };
    const arteFogo = { value: textura0 as Texture };
    const temArteFogo = { value: 0 };
    const base = { ...silhueta, uT: tempo, uTela: tela, uCentro: centro, uR: r, uProf: prof, uPeso: peso, uAcorda: acorda, uToque: toque, uInclina: inclina, uRostoP: rostoProtegido, uPingente: pingenteProtegido };
    const volume = malha(geoQuad, material({
      ...normal,
      vertexShader: FOGO_VOLUME_VERTEX,
      fragmentShader: FOGO_VOLUME_FRAGMENT,
      uniforms: { ...base, uFoco: foco, uFlash: flash, uCarga: carga, uPassos: passos, uRuido3: ruido3, uArte: arteFogo, uTemArte: temArteFogo },
    }));
    // The ball is the artwork itself; until it loads (or if it never does), a procedural ball stands in.
    new TextureLoader().load('/sanctuary/elements/fogo-v1.webp', (t) => {
      if (!vivo) { t.dispose(); return; }
      t.premultiplyAlpha = true;
      t.needsUpdate = true;
      texturas.push(t);
      arteFogo.value = t;
      temArteFogo.value = 1;
      redesenhar();
    }, undefined, () => { temArteFogo.value = 0; });
    const geoFagulhas = instancias(16, 0xfa6 + indice);
    const fagulhas = malha(geoFagulhas, material({ ...aditivo, vertexShader: FAGULHAS_VERTEX, fragmentShader: FAGULHAS_FRAGMENT, uniforms: { ...base, uForca: forcaFagulhas } }));

    // The trail: a strip along the last positions, rebuilt each frame with no allocation.
    const n = AMOSTRAS_DO_RASTRO;
    const historia = new Float64Array(n * 3);
    let cabeca = 0;
    let amostras = 0;
    const geoRastro = new BufferGeometry();
    const posicoes = new Float32Array(n * 2 * 3);
    const lados = new Float32Array(n * 2);
    const idades = new Float32Array(n * 2);
    for (let i = 0; i < n; i += 1) { lados[i * 2] = -1; lados[i * 2 + 1] = 1; }
    const indices: number[] = [];
    for (let i = 0; i < n - 1; i += 1) { const a = i * 2; indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    geoRastro.setIndex(indices);
    const atribPos = new BufferAttribute(posicoes, 3);
    atribPos.setUsage(DynamicDrawUsage);
    const atribIdade = new BufferAttribute(idades, 1);
    atribIdade.setUsage(DynamicDrawUsage);
    geoRastro.setAttribute('position', atribPos);
    geoRastro.setAttribute('aLado', new BufferAttribute(lados, 1));
    geoRastro.setAttribute('aIdade', atribIdade);
    geometrias.push(geoRastro);
    const rastro = malha(geoRastro, material({ ...normal, vertexShader: RASTRO_VERTEX, fragmentShader: RASTRO_FRAGMENT, uniforms: { ...base, uForca: forcaRastro } }));

    const montarRastro = (agora: number, largura: number) => {
      let usados = 0;
      for (let k = 0; k < amostras; k += 1) {
        const j = ((cabeca - 1 - k) % n + n) % n;
        const idade = (agora - historia[j * 3 + 2]) / AJUSTES.duracaoDoRastro;
        if (idade > 1 || idade < 0) break;
        const x = historia[j * 3];
        const y = historia[j * 3 + 1];
        const jn = ((j - 1) % n + n) % n;
        const jp = ((j + 1) % n + n) % n;
        const ax = k + 1 < amostras ? historia[jn * 3] : x;
        const ay = k + 1 < amostras ? historia[jn * 3 + 1] : y;
        const bx = k > 0 ? historia[jp * 3] : x;
        const by = k > 0 ? historia[jp * 3 + 1] : y;
        let tx = bx - ax;
        let ty = by - ay;
        const l = Math.hypot(tx, ty) || 1;
        tx /= l; ty /= l;
        const w = largura * Math.pow(1 - idade, 0.7);
        posicoes[usados * 6] = x - ty * w;
        posicoes[usados * 6 + 1] = y + tx * w;
        posicoes[usados * 6 + 3] = x + ty * w;
        posicoes[usados * 6 + 4] = y - tx * w;
        idades[usados * 2] = idade;
        idades[usados * 2 + 1] = idade;
        usados += 1;
      }
      atribPos.needsUpdate = true;
      atribIdade.needsUpdate = true;
      geoRastro.setDrawRange(0, Math.max(0, usados - 1) * 6);
      return usados;
    };

    const chao = novoChao('fogo');
    const brilhoV = new Vector3(...ELEMENTO.fogo.brilho);
    let ultimoRegistro = -1;
    const orbe: Orbe = {
      elemento: 'fogo', indice, centro, prof, foco, carga, peso, brilho: brilhoV,
      chao: chao.mesh, chaoU: chao.u,
      dinamica: { acorda: 0, velocidade: 0, focoAnterior: 0, toque: 0, vx: 0, rapidez: 0, x: 0, y: 0, iniciado: false },
      colocar(e, raio) {
        const d = orbe.dinamica;
        centro.value.set(e.x, e.y);
        r.value = raio;
        acorda.value = limitar(d.acorda, -0.2, 1.3);
        flash.value = limitar(d.velocidade * 0.12, 0, 1);
        toque.value = d.toque;
        inclina.value.set(limitar(-d.vx / (raio * 9), -0.6, 0.6), 0);
        passos.value = q.passos;
        geoFagulhas.instanceCount = q.fagulhas;
        forcaFagulhas.value = 0.45 + 0.3 * Math.max(d.acorda, 0) + 0.25 * d.toque;
        const agora = tempo.value;
        if (agora - ultimoRegistro > 1 / 70 || agora < ultimoRegistro) {
          historia[cabeca * 3] = e.x;
          historia[cabeca * 3 + 1] = e.y;
          historia[cabeca * 3 + 2] = agora;
          cabeca = (cabeca + 1) % n;
          amostras = Math.min(n, amostras + 1);
          ultimoRegistro = agora;
        }
        const intensidade = reduzido ? 0 : limitar((d.rapidez - 40) / 300, 0, 1);
        forcaRastro.value = 0.55 + 0.6 * intensidade;
        if (intensidade > 0.01) montarRastro(agora, raio * 0.6);
      },
      desenhar(p, alvo) {
        if (alvo === 'brilho') {
          passos.value = 7;
          p(volume);
          passos.value = q.passos;
          p(fagulhas);
          return;
        }
        if (forcaRastro.value > 0.56) p(rastro);
        p(volume);
        p(fagulhas);
      },
      dispose() {},
    };
    return orbe;
  };

  const orbes: Orbe[] = elementos.map((elemento, i) => (elemento === 'fogo' ? novoFogo(i) : novaArte(elemento, i)));

  // ——— The aura (born on the outline, filaments that climb), the Seal on the floor, the track, the rim light, the passes ———
  const auraU = {
    uTime: tempo,
    uColour: { value: new Color('#d6b66f') },
    uScale: { value: 1 },
    uRise: { value: MOTION.fixo.rise },
    uTurbulence: { value: MOTION.fixo.turbulence },
    uPulse: { value: MOTION.fixo.pulse },
    uAuraForca: { value: 1 },
    uCentro: { value: new Vector2() },
    uMeio: { value: new Vector2(1, 1) },
    uFocoCor: { value: new Vector3(1, 1, 1) },
    uFocoPeso: { value: 0 },
    uFino: { value: 1 },
    uRosto: rostoProtegido,
  };
  const aura = malha(geoQuad, material({ ...aditivo, vertexShader: AURA_VERTEX, fragmentShader: AURA_VIVA_FRAGMENT, uniforms: { ...silhueta, ...auraU, uTela: tela } }));

  const runaU = {
    uCentro: { value: new Vector2() },
    uMeio: { value: new Vector2(1, 1) },
    uAngulos: { value: new Vector4() },
    uCores: { value: [0, 1, 2, 3].map(() => new Vector3(1, 1, 1)) },
    uFocos: { value: new Vector4() },
    uForca: { value: 1 },
  };
  const runa = malha(geoQuad, material({
    ...aditivo,
    vertexShader: QUAD_VERTEX,
    fragmentShader: RUNA_FRAGMENT,
    uniforms: { ...silhueta, ...runaU, uTela: tela, uT: tempo, uCor: auraU.uColour, uAnel: anel, uChaoParalaxe: chaoParalaxe },
  }));
  let focoAtual: ElementoId | null = null;
  let trocaDoFoco = -10;

  const elipse = { value: new Vector4(0, 0, 1, 1) };
  const inclinacao = { value: 0 };
  const trilhaCentro = { value: new Vector2() };
  const trilhaMeio = { value: new Vector2(1, 1) };
  const novaTrilha = (metade: number, forca: number) => malha(geoQuad, material({
    ...normal,
    vertexShader: QUAD_VERTEX,
    fragmentShader: TRILHA_FRAGMENT,
    uniforms: { ...silhueta, uTela: tela, uCentro: trilhaCentro, uMeio: trilhaMeio, uElipse: elipse, uInclinacao: inclinacao, uMetade: { value: metade }, uForca: { value: forca }, uCor: { value: OURO }, uTras: { value: metade < 0 ? 1 : 0 } },
  }));
  const trilhaTras = novaTrilha(-1, 0.3);
  const trilhaFrente = novaTrilha(1, 0.2);

  const luzPos = [0, 1, 2, 3].map(() => new Vector4());
  const luzCor = [0, 1, 2, 3].map(() => new Vector3());
  const luzForca = [0, 0, 0, 0];
  const rosto = { value: new Vector4(0, 0, 1, 1) };
  const bordaCentro = { value: new Vector2() };
  const bordaMeio = { value: new Vector2(1, 1) };
  const borda = malha(geoQuad, material({
    ...normal,
    vertexShader: QUAD_VERTEX,
    fragmentShader: BORDA_FRAGMENT,
    uniforms: { ...silhueta, uTela: tela, uCentro: bordaCentro, uMeio: bordaMeio, uLuzPos: { value: luzPos }, uLuzCor: { value: luzCor }, uLuzForca: { value: luzForca }, uRosto: rosto },
  }));

  const opcoesRT = { depthBuffer: false, stencilBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false } as const;
  const rtFundo = new WebGLRenderTarget(2, 2, opcoesRT);
  const rtBrilhoA = new WebGLRenderTarget(2, 2, opcoesRT);
  const rtBrilhoB = new WebGLRenderTarget(2, 2, opcoesRT);
  const calor = { value: new Vector4() };
  const desfoque = { value: 1 };
  const compor = malha(geoQuad, material({
    ...normal,
    vertexShader: TELA_VERTEX,
    fragmentShader: COMPOR_FUNDO_FRAGMENT,
    uniforms: { uFundo: { value: rtFundo.texture }, uTexel: { value: new Vector2() }, uTela: tela, uCalor: calor, uT: tempo, uDesfoque: desfoque },
  }));
  const borrarFonte = { value: rtBrilhoA.texture as Texture };
  const borrarPasso = { value: new Vector2() };
  const borrar = malha(geoQuad, material({ depthTest: false, depthWrite: false, transparent: false, vertexShader: TELA_VERTEX, fragmentShader: BORRAR_FRAGMENT, uniforms: { uFonte: borrarFonte, uPasso: borrarPasso } }));
  const brilhoForca = { value: 0.8 };
  const brilho = malha(geoQuad, material({ ...normal, vertexShader: TELA_VERTEX, fragmentShader: BRILHO_FRAGMENT, uniforms: { uFonte: { value: rtBrilhoA.texture }, uForca: brilhoForca } }));

  // ——— Size ———
  let largura = 0;
  let dprAtual = 1;
  const redimensionar = () => {
    if (!vivo) return;
    const l = canvas.clientWidth;
    const a = canvas.clientHeight;
    if (l <= 0 || a <= 0) return;
    dprAtual = Math.min(pixelRatioDasOrbes(l, typeof window === 'undefined' ? 1 : window.devicePixelRatio), q.pixelRatio);
    renderer.setPixelRatio(dprAtual);
    renderer.setSize(l, a, false);
    largura = l;
    tela.value.set(l, a);
    const bw = Math.round(l * dprAtual);
    const bh = Math.round(a * dprAtual);
    rtFundo.setSize(Math.max(2, Math.ceil(bw / 2)), Math.max(2, Math.ceil(bh / 2)));
    rtBrilhoA.setSize(Math.max(2, Math.ceil(bw / 4)), Math.max(2, Math.ceil(bh / 4)));
    rtBrilhoB.setSize(Math.max(2, Math.ceil(bw / 4)), Math.max(2, Math.ceil(bh / 4)));
    (compor.material as ShaderMaterial).uniforms.uTexel.value.set(1 / rtFundo.width, 1 / rtFundo.height);
    redesenhar();
  };

  // ——— The stage: where the body is ———
  let orbita = { cx: 0, cy: 0, rx: 1, ry: 1, inclinacao: 0 };
  let anelAtual = { x: 0, y: 0, rx: 1, ry: 1 };
  let chaveDaSilhueta = '';
  let pedido = 0;
  const definirPalco = (palco: PalcoDosEfeitos) => {
    if (!vivo) return;
    silhueta.uAvOrigem.value.set(palco.origem.x, palco.origem.y);
    silhueta.uAvEscala.value = palco.escala;
    silhueta.uAvImagem.value.set(palco.imagem.w, palco.imagem.h);
    const j = palco.janela;
    silhueta.uAvJanela.value.set(j.x, j.y, j.x + j.w, j.y + j.h);
    silhueta.uAvFade.value.set(palco.fade[0], Math.max(palco.fade[1], palco.fade[0] + 1));
    rosto.value.set(palco.rosto.x, palco.rosto.y, palco.rosto.rx, palco.rosto.ry);
    rostoProtegido.value.copy(rosto.value);
    pingenteProtegido.value.set(palco.pingente.x, palco.pingente.y, palco.pingente.r);
    bordaCentro.value.set(j.x + j.w / 2, j.y + j.h / 2);
    bordaMeio.value.set(j.w / 2 + 18, j.h / 2 + 12);
    const p = palco.palco;
    auraU.uCentro.value.set(p.x + p.w / 2, p.y + p.h / 2);
    auraU.uMeio.value.set(p.w, p.h);
    anel.value.set(palco.anel.x, palco.anel.y, palco.anel.rx, palco.anel.ry);
    const o = palco.orbita;
    elipse.value.set(o.cx, o.cy, o.rx, o.ry);
    inclinacao.value = o.inclinacao;
    trilhaCentro.value.set(o.cx, o.cy);
    trilhaMeio.value.set(o.rx + 8, o.ry + Math.abs(Math.sin(o.inclinacao)) * o.rx + 8);
    orbita = o;
    anelAtual = palco.anel;
    const chave = `${palco.camadas.join('|')}@${palco.imagem.w}x${palco.imagem.h}`;
    if (chave !== chaveDaSilhueta) {
      chaveDaSilhueta = chave;
      silhueta.uAvAtivo.value = 0;
      const este = ++pedido;
      silhuetaDe(palco.camadas, palco.imagem.w, palco.imagem.h).then((t) => {
        if (!vivo || este !== pedido) { t.dispose(); return; }
        const antiga = silhueta.uSilhueta.value;
        if (antiga !== textura0) antiga.dispose();
        silhueta.uSilhueta.value = t;
        silhueta.uAvAtivo.value = 1;
        redesenhar();
      }).catch(() => {
        // Without the outline nothing can pass behind the body honestly: back orbs are simply not drawn.
      });
    }
    redesenhar();
  };

  const definirAura = (a: AuraDosEfeitos) => {
    auraU.uColour.value.set(a.cor);
    auraU.uScale.value = a.escala;
    const m = MOTION[a.modalidade] ?? MOTION.fixo;
    auraU.uRise.value = m.rise;
    auraU.uTurbulence.value = m.turbulence;
    auraU.uPulse.value = m.pulse;
    redesenhar();
  };

  const aplicarNivel = (novo: Nivel) => {
    nivel = novo;
    q = QUALIDADES[nivel];
    redimensionar();
  };

  // ——— One frame ———
  let ultimoQuadro: QuadroDosEfeitos | null = null;
  let ultimoSegundos = -1;
  const ordem: Orbe[] = [];
  const estadoDe = new Map<ElementoId, OrbeEstado>();

  /** Springs and smoothing: the focus wakes an orb with a dip, a rise and a short settle. */
  const avancar = (orbe: Orbe, e: OrbeEstado, dt: number) => {
    const d = orbe.dinamica;
    if (!d.iniciado || reduzido || dt <= 0) {
      if (!d.iniciado || reduzido) {
        d.acorda = e.foco;
        d.velocidade = 0;
        d.toque = e.toque;
        d.x = e.x;
        d.y = e.y;
        d.iniciado = true;
      }
      d.focoAnterior = e.foco;
      return;
    }
    // Anticipation: the moment an orb starts to take the focus it gathers itself a little.
    if (e.foco > 0.04 && d.focoAnterior <= 0.04) d.velocidade -= 1.1;
    const k = 95;
    const c = 2 * Math.sqrt(k) * 0.42;
    let resto = dt;
    while (resto > 0) {
      const h = Math.min(resto, 1 / 120);
      d.velocidade += (k * (e.foco - d.acorda) - c * d.velocidade) * h;
      d.acorda += d.velocidade * h;
      resto -= h;
    }
    d.focoAnterior = e.foco;
    d.toque += (e.toque - d.toque) * Math.min(1, dt * 10);
    const vx = (e.x - d.x) / dt;
    const vy = (e.y - d.y) / dt;
    d.vx += (vx - d.vx) * Math.min(1, dt * 8);
    d.rapidez += (Math.hypot(vx, vy) - d.rapidez) * Math.min(1, dt * 10);
    d.x = e.x;
    d.y = e.y;
  };

  /** Weight of an orb in the back (soft) layer: it crosses over at the sides of the orbit, never popping. */
  const pesoAtras = (prof: number) => {
    if (!q.fundoEmTextura) return prof < 0 ? 1 : 0;
    const t = limitar((-prof - 0.04) / 0.26, 0, 1);
    return t * t * (3 - 2 * t);
  };

  function desenhar() {
    if (!vivo || degradado || largura <= 0 || !ultimoQuadro) return;
    const quadro = ultimoQuadro;
    const silhuetaPronta = silhueta.uAvAtivo.value > 0;
    silhueta.uAvParalaxe.value.set(quadro.paralaxeAvatar.x, quadro.paralaxeAvatar.y);
    chaoParalaxe.value.set(quadro.paralaxeChao.x, quadro.paralaxeChao.y);
    if (quadro.vida) silhueta.uAvVida.value.set(balanco(quadro.vida.t), subidaDoPeito(quadro.vida.t), quadro.vida.giroY);
    else silhueta.uAvVida.value.set(0, 0, 0);

    // Orbs, back to front, and the light each one casts.
    ordem.length = 0;
    for (const orbe of orbes) {
      const e = estadoDe.get(orbe.elemento);
      if (!e) continue;
      ordem.push(orbe);
    }
    ordem.sort((a, b) => a.prof.value - b.prof.value);
    for (let i = 0; i < 4; i += 1) luzForca[i] = 0;
    let fogoNaFrente: Orbe | null = null;
    for (const orbe of ordem) {
      const e = estadoDe.get(orbe.elemento)!;
      const d = orbe.dinamica;
      const raio = (e.diametro / 2) * (1 + 0.06 * (d.acorda - e.foco)) * (1 + 0.04 * d.toque);
      orbe.prof.value = e.profundidade;
      orbe.foco.value = e.foco;
      orbe.carga.value = e.carga;
      orbe.colocar(e, raio);
      const slot = orbe.indice;
      const base = ELEMENTO[orbe.elemento].luz;
      luzPos[slot].set(e.x, e.y, raio, e.profundidade);
      luzCor[slot].copy(orbe.brilho);
      const pulso = e.carga * (0.5 + 0.5 * Math.sin(tempo.value * 1.4));
      luzForca[slot] = base * (0.42 + 0.48 * Math.max(d.acorda, 0) + 0.15 * d.toque + 0.12 * pulso);
      if (!silhuetaPronta) luzForca[slot] = 0;
      // The pool of its light on the ring, straight under it.
      const ux = (e.x - orbita.cx) / Math.max(orbita.rx, 1);
      const fx = anelAtual.x + limitar(ux, -1, 1) * anelAtual.rx * 0.9;
      const fy = anelAtual.y + e.profundidade * anelAtual.ry * 0.85;
      orbe.chaoU.uCentro.value.set(fx + quadro.paralaxeChao.x, fy + quadro.paralaxeChao.y);
      orbe.chaoU.uMeio.value.set(Math.max(raio * 2.2, 26), Math.max(raio * 0.75, 9));
      orbe.chaoU.uProf.value = e.profundidade;
      orbe.chaoU.uForca.value = base * (0.35 + 0.3 * (e.profundidade + 1) * 0.5 + 0.35 * Math.max(d.acorda, 0));
      if (orbe.elemento === 'fogo' && e.profundidade > -0.2) fogoNaFrente = orbe;
      const k = orbe.indice;
      const angulo = Math.atan2(e.profundidade, limitar((e.x - orbita.cx) / Math.max(orbita.rx, 1), -1, 1));
      if (k === 0) runaU.uAngulos.value.x = angulo;
      else if (k === 1) runaU.uAngulos.value.y = angulo;
      else if (k === 2) runaU.uAngulos.value.z = angulo;
      else runaU.uAngulos.value.w = angulo;
      runaU.uCores.value[k].copy(orbe.brilho);
      const f = limitar(e.foco + 0.25 * d.toque, 0, 1);
      if (k === 0) runaU.uFocos.value.x = f;
      else if (k === 1) runaU.uFocos.value.y = f;
      else if (k === 2) runaU.uFocos.value.z = f;
      else runaU.uFocos.value.w = f;
      if (e.foco > 0.6 && focoAtual !== orbe.elemento) {
        focoAtual = orbe.elemento;
        trocaDoFoco = tempo.value;
      }
      if (focoAtual === orbe.elemento) auraU.uFocoCor.value.copy(orbe.brilho);
    }
    // The aura takes the colour of the element that just came to the front, then lets it go.
    const desde = tempo.value - trocaDoFoco;
    auraU.uFocoPeso.value = reduzido ? 0.15 : 0.15 + 0.85 * Math.exp(-Math.max(desde, 0) / 0.7) * (desde >= 0 ? 1 : 0);
    auraU.uFino.value = q.passos > 8 ? 1 : 0;
    runaU.uCentro.value.set(anelAtual.x + quadro.paralaxeChao.x, anelAtual.y + quadro.paralaxeChao.y);
    runaU.uMeio.value.set(anelAtual.rx, anelAtual.ry);

    renderer.setRenderTarget(null);
    renderer.clear();
    if (silhuetaPronta) pintar(runa);
    for (const orbe of ordem) pintar(orbe.chao);

    // Back layer: everything behind the body.
    const desenharTras = () => {
      pintar(trilhaTras);
      if (!silhuetaPronta) return;
      for (const orbe of ordem) {
        const w = pesoAtras(orbe.prof.value);
        if (w <= 0.001) continue;
        orbe.peso.value = w;
        orbe.desenhar(pintar, 'tela');
      }
    };
    if (q.fundoEmTextura) {
      esc.value = dprAtual / 2;
      renderer.setRenderTarget(rtFundo);
      renderer.clear();
      desenharTras();
      renderer.setRenderTarget(null);
      esc.value = dprAtual;
      desfoque.value = q.desfoque;
      const f = fogoNaFrente;
      if (q.calor && f && !reduzido) {
        const ef = estadoDe.get('fogo')!;
        calor.value.set(ef.x, ef.y, ef.diametro / 2, limitar(0.35 + 0.45 * ef.profundidade + 0.4 * f.dinamica.acorda, 0, 1));
      } else calor.value.set(0, 0, 1, 0);
      pintar(compor);
    } else {
      esc.value = dprAtual;
      desenharTras();
    }

    // The aura lives outside the body, so it is drawn sharp, over what is behind it.
    if (silhuetaPronta) pintar(aura);
    // The orbs' light on the body.
    if (silhuetaPronta) pintar(borda);

    // Front: the near half of the track, then the orbs in front of the body.
    pintar(trilhaFrente);
    for (const orbe of ordem) {
      const w = 1 - pesoAtras(orbe.prof.value);
      if (w <= 0.001) continue;
      if (orbe.prof.value < 0 && !silhuetaPronta) continue;
      orbe.peso.value = w;
      orbe.desenhar(pintar, 'tela');
    }

    // Bloom of the fire only: drawn again, small and cheap, blurred, laid over additively.
    const f = fogoNaFrente;
    if (q.brilho && f) {
      f.peso.value = 1 - pesoAtras(f.prof.value);
      renderer.setRenderTarget(rtBrilhoA);
      renderer.clear();
      f.desenhar(pintar, 'brilho');
      borrarFonte.value = rtBrilhoA.texture;
      borrarPasso.value.set(1 / rtBrilhoA.width, 0);
      renderer.setRenderTarget(rtBrilhoB);
      pintar(borrar);
      borrarFonte.value = rtBrilhoB.texture;
      borrarPasso.value.set(0, 1 / rtBrilhoB.height);
      renderer.setRenderTarget(rtBrilhoA);
      pintar(borrar);
      renderer.setRenderTarget(null);
      brilhoForca.value = 0.16 + 0.16 * Math.max(f.dinamica.acorda, 0);
      pintar(brilho);
    }
  }

  let pendente = false;
  function redesenhar() {
    // Under reduced motion nobody calls again until something changes: redraw the last frame ourselves.
    if (!vivo || pendente) return;
    pendente = true;
    requestAnimationFrame(() => {
      pendente = false;
      if (reduzido || ultimoSegundos < 0) desenhar();
    });
  }

  const atualizar = (quadro: QuadroDosEfeitos) => {
    if (!vivo || degradado) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    if (!reduzido) {
      const veredito = governador.amostrar(quadro.segundos);
      if (veredito === 'desistir') { degradar('lento'); return; }
      if (veredito === 'baixar' || veredito === 'subir') aplicarNivel(governador.nivel());
    }
    const dt = ultimoSegundos < 0 ? 0 : limitar(quadro.segundos - ultimoSegundos, 0, 0.064);
    ultimoSegundos = quadro.segundos;
    tempo.value = reduzido ? AJUSTES.tempoEstatico : quadro.segundos;
    estadoDe.clear();
    for (const e of quadro.estados) {
      estadoDe.set(e.elemento, e);
      const orbe = orbes.find((o) => o.elemento === e.elemento);
      if (orbe) avancar(orbe, e, dt);
    }
    ultimoQuadro = quadro;
    desenhar();
  };

  const parar = () => {
    if (!vivo) return;
    vivo = false;
    canvas.removeEventListener('webglcontextlost', aoPerder);
    for (const orbe of orbes) orbe.dispose();
    for (const g of geometrias) g.dispose();
    for (const m of materiais) m.dispose();
    for (const t of texturas) t.dispose();
    if (silhueta.uSilhueta.value !== textura0) silhueta.uSilhueta.value.dispose();
    rtFundo.dispose();
    rtBrilhoA.dispose();
    rtBrilhoB.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };

  redimensionar();
  const cena: CenaEfeitos = { atualizar, definirPalco, definirAura, redimensionar, qualidade: () => nivel, parar };
  return cena;
};
