import {
  BufferAttribute, BufferGeometry, CustomBlending, Mesh, OneFactor, OneMinusSrcAlphaFactor, OrthographicCamera,
  PlaneGeometry, Points, Scene, ShaderMaterial, WebGLRenderer,
} from 'three';
import { pixelRatioMaximo } from '@/lib/cerimonia/nivel';
import { DURATION } from '@/lib/motion/motion';

/**
 * The flame of the ofensiva (loaded with `import()`): one body of fire, born inside the bowl.
 * The body is a single silhouette in three nested temperatures (ember, amber, ivory). Tongues are
 * born at the bowl, climb its sides and let go at the tip; a travelling wave bends everything
 * upwards, so the movement always runs from the root to the point. Ignition is an animator's
 * stretch and squash (a damped spring on height, width answering so the volume holds), with two
 * ribbons of fire climbing around it. The embers are points moved in the vertex shader.
 * It owns no clock: the component's loop calls `desenhar(agora)`, so a hidden tab stops it.
 *
 * Space: the canvas is larger than the block (see `QUADRO`), and both shaders work in block
 * units, x from the centre and y from the block's floor, so nothing here depends on pixels.
 */

export type FaseDaChama = 'apagada' | 'colapsa' | 'acesa';

export interface OpcoesDaChama {
  readonly palco: HTMLElement;
  readonly fase: FaseDaChama;
  /** True when the lighting is the show (ribbons, sparks); false for a flame that was already lit. */
  readonly ignicao: boolean;
  readonly aoPerder: () => void;
}

export interface CenaDaChama {
  mudar(fase: FaseDaChama): void;
  /** The flame gathers itself and throws: the ember that lights today's medallion leaves here. */
  impulso(): void;
  desenhar(agora: number): void;
  dispose(): void;
}

/** The canvas over the block: wider on both sides and taller, so no tongue or spark is ever cut. */
const QUADRO = { largura: 1.7, altura: 1.5 } as const;

const ESPACO = /* glsl */ `
#define QL ${QUADRO.largura.toFixed(2)}
#define QA ${QUADRO.altura.toFixed(2)}
#define BOCA 0.318
`;

const VERTEX = /* glsl */ `
${ESPACO}
varying vec2 vP;
void main() {
  vP = vec2((uv.x - 0.5) * QL, uv.y * QA);
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const FRAGMENT = /* glsl */ `
precision highp float;
${ESPACO}
varying vec2 vP;
uniform float uT;
uniform float uFluxo;
uniform float uLit;
uniform float uH;
uniform float uW;
uniform float uBalanco;
uniform float uIgn;
uniform float uVis;
uniform float uFumo;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float uniao(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (a - b) / k, 0.0, 1.0);
  return mix(b, a, h) + k * h * (1.0 - h);
}

// The bend every layer shares: waves that travel from the root to the tip, wider as they climb.
float eixo(float h, float ph) {
  float s = max(h, 0.0);
  return (sin(s * 4.2 - uFluxo * 3.1 + ph) * 0.034 + sin(s * 7.4 - uFluxo * 5.3 + ph * 1.7) * 0.016) * s * (0.4 + s)
    + uBalanco * s * s;
}

// Half width of the body at height h (0 at the mouth of the bowl, 1 at the tip):
// full and round low down, then a concave run to the point.
float perfil(float h) {
  if (h >= 1.0) return 0.0;
  float s = max(h, 0.0);
  float ombro = 0.64 * smoothstep(-0.14, -0.02, h) + 0.36 * smoothstep(-0.04, 0.17, h);
  return ombro * pow(1.0 - s, 1.62) * (1.0 + 1.5 * s);
}

// Inside distance (> 0 inside) of one body of fire.
float corpo(vec2 p, float alt, float larg, float ph, float rugas) {
  float h = p.y / alt;
  float sobe = smoothstep(0.0, 0.85, h);
  float n = noise(vec2(p.x * 6.5 + ph, p.y * 4.6 - uFluxo * 2.3)) - 0.5;
  float f = noise(vec2(p.x * 13.0 - ph, p.y * 9.0 - uFluxo * 4.1)) - 0.5;
  float x = p.x - eixo(h, ph * 0.35) - n * 0.085 * sobe * rugas;
  float d = larg * perfil(h + n * 0.16 * sobe * rugas) - abs(x);
  // Past the tip there is nothing, whatever the noise says
  return d - (f * 0.030 + 0.004) * sobe * rugas - 0.05 * smoothstep(0.80, 1.0, h);
}

// A tongue: born low on one side, it hugs the body, climbs, thins and lets go above the shoulder.
float lingua(vec2 p, float alt, float larg, float i) {
  float ciclo = uFluxo * 0.42 + i * 0.25;
  float f = fract(ciclo);
  float sorte = hash(vec2(i, floor(ciclo)));
  float lado = mod(i, 2.0) < 0.5 ? -1.0 : 1.0;
  float y = mix(0.10, 0.86, f) * alt;
  float h = y / alt;
  float x = lado * larg * mix(0.80, 0.34 + 0.20 * sorte, smoothstep(0.0, 1.0, f)) * (1.0 - 0.35 * f) + eixo(h, 0.0);
  float vida = smoothstep(0.0, 0.28, f) * (1.0 - smoothstep(0.58, 1.0, f));
  float r = (0.054 + 0.022 * sorte) * vida * (larg / 0.2);
  vec2 q = p - vec2(x, y);
  // Teardrop pointing up, curling outwards at the tip
  float s = q.y / (0.25 * alt);
  q.x -= lado * 0.040 * max(s, 0.0) * max(s, 0.0);
  float w = r * smoothstep(-0.55, 0.0, s) * (1.0 - smoothstep(-0.05, 1.0, s));
  return w > 0.0005 ? w - abs(q.x) : -0.2;
}

vec4 sobre(vec4 cima, vec4 baixo) { return cima + baixo * (1.0 - cima.a); }

// A ribbon of fire climbing around the body. x: how solid, y: how hot, z: in front (1) or behind (0).
vec3 fita(vec2 p, float lado) {
  float t = uIgn - 0.02;
  float topo = 1.12 * (1.0 - pow(1.0 - clamp(t / 0.62, 0.0, 1.0), 2.2));
  float cauda = 1.16 * smoothstep(0.12, 0.92, t);
  float s = p.y;
  if (s < cauda - 0.02 || s > topo) return vec3(0.0);
  float meio = clamp((s - cauda) / max(topo - cauda, 0.001), 0.0, 1.0);
  float ang = s * 7.2 - t * 5.0 + lado * 3.14159;
  float raio = (0.15 + 0.19 * smoothstep(0.0, 0.5, s)) * (1.0 - 0.45 * smoothstep(0.55, 1.15, s));
  float x = sin(ang) * raio;
  float inclina = cos(ang) * raio * 7.2;
  float w = 0.034 * pow(sin(3.14159 * pow(meio, 1.6)), 0.8) * (0.75 + 0.25 * cos(ang));
  float d = (w - abs(p.x - x) / sqrt(1.0 + inclina * inclina));
  float some = 1.0 - smoothstep(0.50, 0.82, t);
  return vec3(smoothstep(0.0, 0.007, d) * some, smoothstep(0.004, 0.020, d), step(0.0, cos(ang)));
}

void main() {
  vec2 p = vec2(vP.x, vP.y - BOCA);
  vec4 cor = vec4(0.0);

  // Smoke of the cold wick: one thread that widens and dissolves
  if (uFumo > 0.001 && p.y > 0.0) {
    float s = p.y / 0.62;
    float x = p.x - (sin(s * 5.0 - uT * 1.1) * 0.035 + (noise(vec2(s * 3.0 - uT * 0.5, 4.0)) - 0.5) * 0.12) * s;
    float w = 0.008 + 0.052 * s;
    float f = exp(-x * x / (w * w)) * smoothstep(0.0, 0.08, s) * (1.0 - smoothstep(0.25, 1.0, s));
    f *= 0.30 + 0.35 * noise(vec2(x * 14.0, s * 6.0 - uT * 0.9));
    cor = vec4(vec3(0.62, 0.68, 0.78) * f, f) * uFumo;
  }

  vec3 fA = vec3(0.0), fB = vec3(0.0);
  if (uIgn > 0.0 && uIgn < 1.1) { fA = fita(p, 0.0); fB = fita(p, 1.0); }

  if (uVis > 0.001) {
    float alt = 0.92 * uH, larg = 0.222 * uW;

    // Light the fire throws on the air. It reaches zero well inside the canvas.
    vec2 g = (p - vec2(0.0, 0.24 * uH)) / vec2(0.66, 0.78);
    float brilho = pow(max(0.0, 1.0 - length(g)), 2.6) * 0.46 * uLit * uVis;
    brilho *= 0.93 + 0.07 * noise(vec2(uT * 2.6, 1.0));
    cor = sobre(vec4(vec3(1.0, 0.45, 0.13) * brilho, brilho), cor);

    // Ribbons that pass behind the body
    float tras = max(fA.x * (1.0 - fA.z), fB.x * (1.0 - fB.z));
    float trasQ = max(fA.y * (1.0 - fA.z), fB.y * (1.0 - fB.z));
    cor = sobre(vec4(mix(vec3(0.72, 0.20, 0.05), vec3(1.0, 0.55, 0.14), trasQ), 1.0) * tras, cor);

    // Outer body, with the tongues growing out of it
    float d = corpo(p, alt, larg, 0.0, 1.0);
    for (int k = 0; k < 4; k++) d = uniao(d, lingua(p, alt, larg, float(k)), 0.030);
    float h = clamp(p.y / alt, 0.0, 1.0);
    float a = smoothstep(0.0, 0.012, d);
    vec3 brasa = mix(vec3(0.93, 0.25, 0.06), vec3(0.80, 0.16, 0.05), h);
    vec3 fora = mix(brasa, vec3(1.0, 0.47, 0.09), smoothstep(0.004, 0.060, d + 0.018 * (1.0 - h)));

    // Darker veins that climb inside the outer body
    float veia = noise(vec2(p.x * 17.0 + eixo(h, 0.0) * 9.0, p.y * 4.2 - uFluxo * 2.9));
    fora = mix(fora, brasa, 0.55 * smoothstep(0.54, 0.80, veia) * smoothstep(0.02, 0.25, h));

    // Amber body: shorter and late on the same wave, so the layers slide over each other
    float dm = corpo(p - vec2(0.0, -0.012), alt * 0.74, larg * 0.74, 3.7, 0.95);
    vec3 meio = mix(vec3(1.0, 0.58, 0.11), vec3(1.0, 0.79, 0.27), smoothstep(0.0, 0.060, dm));
    fora = mix(fora, meio, smoothstep(0.0, 0.026, dm));

    // Ivory heart, low in the body
    float di = corpo(p - vec2(0.0, -0.016), alt * 0.45, larg * 0.46, 7.9, 0.7);
    vec3 nucleo = mix(vec3(1.0, 0.88, 0.50), vec3(1.0, 0.965, 0.84), smoothstep(0.0, 0.040, di));
    fora = mix(fora, nucleo, smoothstep(-0.004, 0.028, di));

    // The root: the fire is thinner where it leaves the coals
    float raiz = smoothstep(-0.055, 0.035, p.y);
    fora = mix(vec3(0.98, 0.42, 0.10), fora, 0.35 + 0.65 * raiz);
    fora = mix(vec3(0.46, 0.40, 0.42), fora, 0.25 + 0.75 * uLit);
    a *= uVis * smoothstep(-0.075, -0.030, p.y);
    cor = sobre(vec4(fora * a, a), cor);
  }

  // Ribbons in front
  float frente = max(fA.x * fA.z, fB.x * fB.z);
  float frenteQ = max(fA.y * fA.z, fB.y * fB.z);
  cor = sobre(vec4(mix(vec3(1.0, 0.50, 0.10), vec3(1.0, 0.90, 0.56), frenteQ), 1.0) * frente, cor);

  // A grain under the eye's threshold keeps the light from showing bands
  cor.rgb += (hash(gl_FragCoord.xy) - 0.5) / 255.0 * step(0.002, cor.a);
  gl_FragColor = cor;
}`;

/** Embers: `aTipo` 0 rises from the lit flame for ever, 1 bursts at the ignition, 2 gathers before it. */
const BRASAS_VERTEX = /* glsl */ `
${ESPACO}
attribute float aTipo;
attribute vec4 aSorte;
uniform float uT;
uniform float uIgn;
uniform float uJunta;
uniform float uLit;
uniform float uPonto;
varying float vBrilho;
varying float vCalor;
void main() {
  vec2 p = vec2(0.0);
  float vida = 0.0, tam = 1.0;
  vCalor = aSorte.w;
  if (aTipo < 0.5) {
    float f = fract(uT * (0.16 + 0.14 * aSorte.x) + aSorte.y);
    float x = (aSorte.z - 0.5) * 0.24;
    p = vec2(x + sin(f * 7.0 + aSorte.w * 6.28) * 0.055 * f + x * f * 0.9, 0.12 + f * (0.62 + 0.36 * aSorte.w));
    vida = smoothstep(0.0, 0.14, f) * pow(1.0 - f, 1.4) * uLit * 0.9;
    tam = 0.55 + 0.6 * aSorte.x;
  } else if (aTipo < 1.5) {
    float t = uIgn - aSorte.y * 0.10;
    float dura = 0.65 + 0.75 * aSorte.x;
    if (uIgn > 0.0 && t > 0.0 && t < dura) {
      float ang = 1.5708 + (aSorte.z - 0.5) * 2.5;
      float freio = (1.0 - exp(-3.4 * t)) / 3.4;
      vec2 v = vec2(cos(ang), sin(ang)) * (1.0 + 1.6 * aSorte.w);
      p = vec2(0.0, 0.06) + v * freio + vec2(sin(t * 8.0 + aSorte.w * 6.28) * 0.012, -0.22 * t * t);
      vida = pow(1.0 - t / dura, 1.2);
      tam = 0.8 + 1.0 * aSorte.x;
    }
  } else if (uJunta > 0.0 && uJunta < 1.0) {
    float f = clamp((uJunta - aSorte.y * 0.38) / 0.60, 0.0, 1.0);
    float ang = aSorte.z * 6.2832 + f * 1.9;
    float r = (0.26 + 0.22 * aSorte.x) * (1.0 - f * f);
    p = vec2(cos(ang) * r, 0.06 + sin(ang) * r * 0.72 + 0.06 * (1.0 - f));
    vida = smoothstep(0.0, 0.25, f) * (1.0 - smoothstep(0.88, 1.0, f));
    tam = 0.7 + 0.5 * aSorte.w;
  }
  vBrilho = vida;
  gl_Position = vec4(p.x / QL * 2.0, (p.y + BOCA) / QA * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = vida > 0.001 ? uPonto * tam * (0.45 + 0.55 * vida) : 0.0;
}`;

const BRASAS_FRAGMENT = /* glsl */ `
precision mediump float;
varying float vBrilho;
varying float vCalor;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float nucleo = 1.0 - smoothstep(0.16, 0.42, r);
  float halo = pow(max(0.0, 1.0 - r), 2.2) * 0.55;
  vec3 c = mix(vec3(1.0, 0.50, 0.14), vec3(1.0, 0.86, 0.50), vCalor);
  float a = (nucleo + halo) * vBrilho;
  gl_FragColor = vec4((c * halo + mix(c, vec3(1.0, 0.95, 0.80), 0.6) * nucleo) * vBrilho, a * 0.6);
}`;

const CONTAGENS = [12, 34, 16] as const;

/** Deterministic luck, so a frame can be reproduced when it has to be looked at. */
const sorte = (n: number) => { const v = Math.sin(n * 91.7 + 13.1) * 43758.5453; return v - Math.floor(v); };

function brasas(): BufferGeometry {
  const total = CONTAGENS.reduce((a, b) => a + b, 0);
  const posicao = new Float32Array(total * 3), tipo = new Float32Array(total), sortes = new Float32Array(total * 4);
  let i = 0;
  CONTAGENS.forEach((quantas, t) => {
    for (let k = 0; k < quantas; k++, i++) {
      tipo[i] = t;
      for (let c = 0; c < 4; c++) sortes[i * 4 + c] = c === 2 ? (k + sorte(i * 7 + c) * 0.8) / quantas : sorte(i * 7 + c);
    }
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(posicao, 3));
  g.setAttribute('aTipo', new BufferAttribute(tipo, 1));
  g.setAttribute('aSorte', new BufferAttribute(sortes, 4));
  return g;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => { const k = clamp01(t); return k * k * (3 - 2 * k); };
const easeOut = (t: number) => 1 - (1 - clamp01(t)) ** 3;

/** Phase lengths, as multiples of the app's beats. */
const COLAPSO = DURATION.settle * 1.7;
const ESTICA = DURATION.feedback;
const IMPULSO = DURATION.conjure * 1.6;

/**
 * Height of the flame `dt` ms after it lights: it shoots up, falls under its own size and settles.
 * The spring is closed-form, so a dropped frame never changes where the flame ends up.
 */
export function alturaAoAcender(dt: number): number {
  if (dt <= ESTICA) return mix(0.14, 1.46, easeOut(dt / ESTICA));
  const t = (dt - ESTICA) / 1000;
  return 1 + 0.46 * Math.exp(-3.6 * t) * Math.cos(2 * Math.PI * 1.25 * t);
}

/** The throw: the flame dips, leans back and surges. Zero before and after. */
export function alturaDoImpulso(dt: number): number {
  if (dt < 0 || dt > IMPULSO) return 0;
  const t = dt / 1000;
  return -0.30 * Math.sin(2 * Math.PI * 1.9 * t) * Math.exp(-3.4 * t) * (1 - smooth(dt / IMPULSO));
}

export function criarCenaDaChama(opcoes: OpcoesDaChama): CenaDaChama | null {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const fora = (QUADRO.largura - 1) / 2;
  canvas.style.cssText = `position:absolute;inset-inline-start:${-fora * 100}%;inset-block-end:0;width:${QUADRO.largura * 100}%;height:${QUADRO.altura * 100}%;display:block;pointer-events:none`;
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  renderer.setClearColor(0x000000, 0);
  opcoes.palco.appendChild(canvas);

  const aoPerder = (evento: Event) => { evento.preventDefault(); opcoes.aoPerder(); };
  canvas.addEventListener('webglcontextlost', aoPerder);

  const u = {
    uT: { value: 0 }, uFluxo: { value: 0 }, uLit: { value: 0 }, uH: { value: 0.14 }, uW: { value: 1 }, uBalanco: { value: 0 },
    uIgn: { value: -1 }, uVis: { value: 0 }, uFumo: { value: 0 }, uJunta: { value: 0 }, uPonto: { value: 8 },
  };
  // Both shaders write premultiplied colour.
  const mistura = { transparent: true, depthTest: false, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor } as const;
  const fogo = new ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: u, ...mistura });
  const pontos = new ShaderMaterial({ vertexShader: BRASAS_VERTEX, fragmentShader: BRASAS_FRAGMENT, uniforms: u, ...mistura });
  const plano = new PlaneGeometry(2, 2), nuvem = brasas();
  const cena = new Scene();
  const quadro = new Mesh(plano, fogo), faiscas = new Points(nuvem, pontos);
  quadro.frustumCulled = faiscas.frustumCulled = false;
  faiscas.renderOrder = 1;
  cena.add(quadro, faiscas);
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const medir = () => {
    const lado = Math.max(1, opcoes.palco.clientWidth);
    const dpr = Math.min(window.devicePixelRatio || 1, pixelRatioMaximo(window.innerWidth));
    renderer.setPixelRatio(dpr);
    renderer.setSize(Math.round(lado * QUADRO.largura), Math.round(lado * QUADRO.altura), false);
    u.uPonto.value = lado * 0.046 * dpr;
  };
  medir();
  const observador = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(medir);
  observador?.observe(opcoes.palco);

  const nasceu = performance.now();
  let fase = opcoes.fase;
  let desde = nasceu, antes = nasceu, lancou = -Infinity;
  let primeira = true;

  return {
    mudar(nova) {
      if (nova === fase) return;
      fase = nova;
      desde = performance.now();
      primeira = false;
    },
    impulso() { lancou = performance.now(); },
    desenhar(agora) {
      const dt = Math.max(0, agora - desde);
      const passo = Math.min(0.1, Math.max(0, (agora - antes) / 1000));
      antes = agora;
      let lit = 0, H = 0.14, W = 1, ign = -1, vis = 0, junta = 0, fumo = 0, pressa = 1;
      if (fase === 'apagada') {
        fumo = 1;
      } else if (fase === 'colapsa') {
        // The coals call the embers back: a low tongue gathers, wide and dim.
        const k = clamp01(dt / COLAPSO);
        junta = k;
        fumo = 1 - smooth(k * 2);
        vis = smooth(k * 1.4);
        lit = 0.45 + 0.25 * k;
        H = mix(0.05, 0.16, easeOut(k)) * (1 - 0.35 * smooth((k - 0.7) / 0.3));
        W = mix(0.7, 1.15, easeOut(k));
      } else {
        const show = opcoes.ignicao && !primeira;
        vis = 1;
        lit = show ? mix(0.7, 1, smooth(dt / DURATION.press)) : 1;
        H = show ? alturaAoAcender(dt) : mix(0.55, 1, easeOut(dt / DURATION.conjure));
        W = Math.min(1.35, H ** -0.55);
        if (show) { ign = dt / 1000; pressa = 1 + 1.5 * Math.exp(-dt / DURATION.conjure); }
      }
      const jogo = alturaDoImpulso(agora - lancou);
      H *= 1 + jogo;
      W *= 1 - jogo * 0.55;
      const t = (agora - nasceu) / 1000;
      // The flow is accumulated, so changing its speed never makes the fire jump.
      u.uFluxo.value += passo * pressa * (1 + Math.abs(jogo));
      u.uT.value = t;
      u.uLit.value = lit;
      u.uH.value = Math.max(0.04, H * (1 + 0.022 * Math.sin(t * 2.1) * lit));
      u.uW.value = W;
      u.uBalanco.value = (Math.sin(t * 0.9) * 0.030 + Math.sin(t * 1.7 + 1) * 0.016) * lit;
      u.uIgn.value = ign;
      u.uVis.value = vis;
      u.uJunta.value = junta;
      u.uFumo.value = fumo;
      renderer.render(cena, camera);
    },
    dispose() {
      observador?.disconnect();
      canvas.removeEventListener('webglcontextlost', aoPerder);
      plano.dispose();
      nuvem.dispose();
      fogo.dispose();
      pontos.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
