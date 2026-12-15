import { Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, WebGLRenderer } from 'three';
import { pixelRatioMaximo } from '@/lib/cerimonia/nivel';
import { DURATION } from '@/lib/motion/motion';

/**
 * The flame of the ofensiva: one quad, one procedural fragment shader (loaded with `import()`).
 * The silhouette is drawn, not simulated: three heraldic tongues (a signed-distance mask of
 * a leaf profile), layered copper > orange > amber > ivory with a thin gold outline. Noise only
 * sways the tongues and shimmers the layer edges inside that shape. The swirl of gold strokes
 * and the sparks play on ignition. The brazier and the rune ring are SVG under the canvas.
 * It owns no clock: the component's loop calls `desenhar(agora)`, so a hidden tab stops it.
 */

export type FaseDaChama = 'apagada' | 'colapsa' | 'acesa';

export interface OpcoesDaChama {
  readonly palco: HTMLElement;
  readonly fase: FaseDaChama;
  /** True when the lighting is the show (swirl, sparks); false for a flame that was already lit. */
  readonly ignicao: boolean;
  readonly aoPerder: () => void;
}

export interface CenaDaChama {
  mudar(fase: FaseDaChama): void;
  desenhar(agora: number): void;
  dispose(): void;
}

const VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uT;
uniform float uLit;
uniform float uH;
uniform float uW;
uniform float uIgn;
uniform float uVis;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

// One tongue: a leaf profile with a bend. Returns the inside distance (> 0 inside),
// and the distance normalised by the local half width (0 edge, 1 spine).
float lingua(vec2 p, float cx, float base, float H, float W, float bend, float ph, out float h, out float dn) {
  h = (p.y - base) / max(H, 0.01);
  dn = 0.0;
  if (h <= 0.0 || h >= 1.0) return -1.0;
  float calm = mix(0.15, 1.0, uLit);
  float n = noise(vec2(ph * 3.0 + h * 2.0, ph - uT * 1.3 * uLit));
  float off = bend * h * h + (n - 0.5) * 0.14 * h * calm + sin(uT * 2.2 + ph + h * 3.0) * 0.028 * h * calm;
  float w = 0.5 * W * sin(3.14159 * pow(h, 0.55));
  float d = w - abs(p.x - cx - off);
  dn = clamp(d / max(w, 0.001), 0.0, 1.0);
  return d;
}

// Flat, cel-shaded layers with a gold outline: clean bands, no blur.
vec4 camada(float d, float dn, float h, float core, float seed) {
  float a = smoothstep(0.0, 0.010, d);
  float calm = mix(0.2, 1.0, uLit);
  float k = (dn + (noise(vec2(h * 4.0 + seed, uT * 1.6 * uLit + seed)) - 0.5) * 0.10 * calm) * (1.0 - 0.32 * h);
  vec3 cobre = vec3(0.68, 0.25, 0.07);
  vec3 laranja = vec3(1.0, 0.46, 0.10);
  vec3 ambar = vec3(1.0, 0.73, 0.22);
  vec3 marfim = vec3(1.0, 0.96, 0.80);
  vec3 c = cobre;
  c = mix(c, laranja, smoothstep(0.10, 0.14, k));
  c = mix(c, ambar, smoothstep(0.36, 0.40, k));
  c = mix(c, marfim, smoothstep(0.66, 0.70, k) * core);
  float ol = 1.0 - smoothstep(0.013, 0.019, d);
  c = mix(c, vec3(1.0, 0.84, 0.46), ol);
  vec3 cinza = vec3(0.42, 0.46, 0.54);
  c = mix(cinza, c, uLit);
  return vec4(c, a);
}

vec4 sobre(vec4 s, vec4 d) {
  float a = s.a + d.a * (1.0 - s.a);
  vec3 rgb = (s.rgb * s.a + d.rgb * d.a * (1.0 - s.a)) / max(a, 0.001);
  return vec4(rgb, a);
}

void main() {
  vec2 p = vUv * 2.0 - 1.0;
  vec2 base = vec2(0.0, -0.38);

  float hA, hB, hC, nA, nB, nC;
  float dA = lingua(p, 0.0, base.y, 1.1 * uH, 0.52 * uW, 0.04, 0.0, hA, nA);
  float dB = lingua(p, -0.2, base.y + 0.01, 0.62 * uH, 0.30 * uW, -0.20, 2.1, hB, nB);
  float dC = lingua(p, 0.2, base.y + 0.01, 0.70 * uH, 0.32 * uW, 0.22, 4.3, hC, nC);

  vec4 acc = vec4(0.0);
  acc = sobre(camada(dB, nB, hB, 0.0, 2.1), acc);
  acc = sobre(camada(dC, nC, hC, 0.0, 4.3), acc);
  acc = sobre(camada(dA, nA, hA, 1.0, 0.0), acc);

  // Small warm halo right behind the flame, nothing wider
  float glow = exp(-length((p - vec2(0.0, -0.08)) * vec2(1.0, 0.8)) * 3.4) * 0.42 * uLit * uVis;
  float alpha = max(acc.a * uVis, glow * 0.8);
  vec3 outc = acc.rgb * acc.a * uVis + vec3(1.0, 0.5, 0.12) * glow;

  // Swirl of gold strokes and sparks, only during the ignition
  if (uIgn > 0.0 && uIgn < 1.7) {
    vec2 s = p - vec2(0.0, -0.12);
    float rr = length(s);
    float ang = atan(s.y, s.x);
    float env = smoothstep(0.0, 0.12, uIgn) * (1.0 - smoothstep(0.55, 1.5, uIgn));
    float sp = fract(ang / 6.2832 * 3.0 + rr * 1.6 - uIgn * 1.2);
    float dash = smoothstep(0.0, 0.05, sp) * smoothstep(0.2, 0.1, sp);
    float rad = smoothstep(0.1, 0.25, rr) * (1.0 - smoothstep(0.35 + uIgn * 0.3, 0.55 + uIgn * 0.35, rr));
    float sw = dash * rad * env;
    outc += vec3(1.0, 0.82, 0.34) * sw;
    alpha = max(alpha, sw);

    float sparks = 0.0;
    for (int i = 0; i < 16; i++) {
      float fi = float(i);
      float an = hash(vec2(fi, 3.1)) * 6.2832;
      float spd = 0.35 + hash(vec2(fi, 7.7)) * 0.65;
      float life = 0.7 + hash(vec2(fi, 1.3)) * 0.6;
      float tt = uIgn - hash(vec2(fi, 9.9)) * 0.35;
      if (tt > 0.0 && tt < life) {
        vec2 pos = vec2(0.0, -0.2) + vec2(cos(an) * 0.8, sin(an) * 0.6 + 0.35) * spd * tt;
        float f = 1.0 - tt / life;
        sparks += smoothstep(0.026 * f + 0.004, 0.0, length(p - pos)) * f;
      }
    }
    outc += vec3(1.0, 0.88, 0.5) * sparks;
    alpha = max(alpha, min(1.0, sparks));
  }

  alpha = clamp(alpha, 0.0, 1.0);
  gl_FragColor = vec4(outc / max(alpha, 0.001), alpha);
}`;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const easeOut = (t: number) => 1 - (1 - t) * (1 - t) * (1 - t);
const easeBack = (t: number) => { const c = 1.9; const u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };
const smooth = (t: number) => { const k = clamp01(t); return k * k * (3 - 2 * k); };

/** Phase lengths, as multiples of the app's beats. */
const COLAPSO = DURATION.settle * 0.85;
const CRESCE = DURATION.conjure * 1.25;
const ACENDE = DURATION.reveal;

export function criarCenaDaChama(opcoes: OpcoesDaChama): CenaDaChama | null {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none';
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

  const uniforms = {
    uT: { value: 0 }, uLit: { value: 0 }, uH: { value: 0.5 }, uW: { value: 0.85 }, uIgn: { value: -1 }, uVis: { value: 0 },
  };
  const material = new ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms, transparent: true, depthTest: false, depthWrite: false });
  const geometry = new PlaneGeometry(2, 2);
  const cena = new Scene();
  cena.add(new Mesh(geometry, material));
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const medir = () => {
    const w = Math.max(1, opcoes.palco.clientWidth), h = Math.max(1, opcoes.palco.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pixelRatioMaximo(window.innerWidth)));
    renderer.setSize(w, h, false);
  };
  medir();
  const observador = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(medir);
  observador?.observe(opcoes.palco);

  let fase = opcoes.fase;
  let desde = performance.now();
  let primeira = true;

  return {
    mudar(nova) {
      if (nova === fase) return;
      fase = nova;
      desde = performance.now();
      primeira = false;
    },
    desenhar(agora) {
      const dt = agora - desde;
      let lit = 0, H = 0.5, W = 0.85, ign = -1, vis = 0;
      if (fase === 'colapsa') {
        // The wick gathers its last ember: a tiny, dim tongue.
        const k = easeOut(clamp01(dt / COLAPSO));
        H = mix(0.04, 0.15, k); W = mix(0.7, 1.1, k); lit = 0.4; vis = k;
      } else if (fase === 'acesa') {
        const g = clamp01(dt / CRESCE);
        lit = opcoes.ignicao ? smooth(dt / ACENDE) : 1;
        vis = 1;
        H = mix(opcoes.ignicao ? 0.15 : 0.3, 1.0, easeBack(g));
        W = mix(opcoes.ignicao ? 1.1 : 1.0, 1.0, easeOut(g));
        if (opcoes.ignicao && !primeira) ign = dt / 1000;
      }
      uniforms.uT.value = agora / 1000;
      uniforms.uLit.value = lit;
      uniforms.uH.value = Math.max(0.05, H);
      uniforms.uW.value = W;
      uniforms.uIgn.value = ign;
      uniforms.uVis.value = vis;
      renderer.render(cena, camera);
    },
    dispose() {
      observador?.disconnect();
      canvas.removeEventListener('webglcontextlost', aoPerder);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
