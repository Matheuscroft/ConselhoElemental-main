import { Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, WebGLRenderer } from 'three';
import { pixelRatioMaximo } from '@/lib/cerimonia/nivel';
import { DURATION } from '@/lib/motion/motion';

/**
 * The flame of the ofensiva: one quad, one procedural fragment shader (loaded with `import()`).
 * The shader draws the soft 3D-icon flame, the swirl of gold strokes, the sparks and the ring
 * at the feet. JS only maps the state (out, collapsed, lit) to a few uniforms per frame.
 * It owns no clock: the component's loop calls `desenhar(agora)`, so a hidden tab stops it.
 */

export type FaseDaChama = 'apagada' | 'colapsa' | 'acesa';

export interface OpcoesDaChama {
  readonly palco: HTMLElement;
  readonly fase: FaseDaChama;
  /** True when the lighting is the show (swirl, sparks, ring); false for a flame that was already lit. */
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
uniform float uRing;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; }
  return v;
}

// Teardrop profile: half-width at normalised height h (0 base, 1 tip).
float perfil(float h) {
  if (h <= 0.0 || h >= 1.0) return 0.0;
  return sin(3.14159 * pow(h, 0.62));
}

void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float calm = mix(0.12, 1.0, uLit);
  vec2 base = vec2(0.0, -0.6);
  float h = (p.y - base.y) / (1.25 * uH);

  float n = fbm(vec2(p.x * 2.4 / uW, h * 2.2 - uT * 1.7 * uLit));
  float sway = (n - 0.5) * 0.34 * h * calm + sin(uT * 2.3 + h * 3.0) * 0.035 * h * calm;
  float x = p.x - sway;

  float w = 0.5 * uW * perfil(h);
  float d = w - abs(x) + (n - 0.5) * 0.05 * calm * h;
  float a = smoothstep(0.0, 0.045, d);

  // Inner, smaller flame
  float h2 = (p.y - base.y - 0.04) / (0.78 * uH);
  float w2 = 0.3 * uW * perfil(h2);
  float d2 = w2 - abs(x * 1.05 - sway * 0.2);
  float a2 = smoothstep(0.0, 0.05, d2) * a;

  float r = clamp(abs(x) / max(w, 0.001), 0.0, 1.0);
  float heat = (1.0 - r * r) * (1.0 - h * 0.5) + (n - 0.5) * 0.25 * calm;

  vec3 orange = vec3(1.0, 0.43, 0.09);
  vec3 gold = vec3(1.0, 0.72, 0.16);
  vec3 cream = vec3(1.0, 0.95, 0.72);
  vec3 col = mix(orange, gold, smoothstep(0.12, 0.5, heat));
  col = mix(col, cream, smoothstep(0.62, 0.95, heat) * 0.7);
  col = mix(col, cream, a2 * 0.85);
  // Soft volume: darker rim, a bright highlight on the upper left
  col *= mix(0.72, 1.0, smoothstep(0.0, 0.09, d));
  vec2 hl = (p - vec2(-0.1 * uW, base.y + 0.5 * uH)) * vec2(1.0, 2.0);
  col += vec3(1.0, 0.9, 0.7) * smoothstep(0.2, 0.0, length(hl)) * 0.28 * a * uLit;

  vec3 cinza = vec3(0.40, 0.45, 0.53) * (0.62 + 0.5 * heat);
  col = mix(cinza, col, uLit);

  float glow = exp(-length((p - vec2(0.0, -0.2)) * vec2(1.0, 0.85)) * 2.4) * 0.5 * uLit;
  vec3 outc = col * a + vec3(1.0, 0.5, 0.12) * glow;
  float alpha = max(a, glow * 0.85);

  // Ring at the feet: a flash on the ignition, a faint line otherwise
  vec2 e = (p - vec2(0.0, -0.8)) / vec2(0.66, 0.13);
  float ring = smoothstep(0.085, 0.0, abs(length(e) - 1.0)) * smoothstep(0.35, -0.5, e.y);
  vec3 ringc = mix(vec3(0.4, 0.45, 0.53), vec3(1.0, 0.82, 0.38), uLit);
  float rv = ring * (0.18 + uRing);
  outc += ringc * rv;
  alpha = max(alpha, rv);

  // Swirl of gold strokes and sparks, only during the ignition
  if (uIgn > 0.0 && uIgn < 1.7) {
    vec2 s = p - vec2(0.0, -0.1);
    float rr = length(s);
    float ang = atan(s.y, s.x);
    float env = smoothstep(0.0, 0.12, uIgn) * (1.0 - smoothstep(0.55, 1.5, uIgn));
    float sp = fract(ang / 6.2832 * 3.0 + rr * 1.6 - uIgn * 1.2);
    float dash = smoothstep(0.0, 0.05, sp) * smoothstep(0.2, 0.1, sp);
    float rad = smoothstep(0.1, 0.25, rr) * (1.0 - smoothstep(0.35 + uIgn * 0.3, 0.55 + uIgn * 0.35, rr));
    float sw = dash * rad * env;
    outc += vec3(1.0, 0.8, 0.3) * sw;
    alpha = max(alpha, sw);

    float sparks = 0.0;
    for (int i = 0; i < 14; i++) {
      float fi = float(i);
      float an = hash(vec2(fi, 3.1)) * 6.2832;
      float spd = 0.35 + hash(vec2(fi, 7.7)) * 0.65;
      float life = 0.7 + hash(vec2(fi, 1.3)) * 0.6;
      float tt = uIgn - hash(vec2(fi, 9.9)) * 0.35;
      if (tt > 0.0 && tt < life) {
        vec2 pos = vec2(0.0, -0.25) + vec2(cos(an) * 0.8, sin(an) * 0.6 + 0.35) * spd * tt;
        float f = 1.0 - tt / life;
        sparks += smoothstep(0.02 * f + 0.004, 0.0, length(p - pos)) * f;
      }
    }
    outc += vec3(1.0, 0.86, 0.45) * sparks;
    alpha = max(alpha, min(1.0, sparks));
  }

  alpha = clamp(alpha, 0.0, 1.0);
  gl_FragColor = vec4(min(outc, vec3(alpha + 0.6)), alpha);
}`;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const easeOut = (t: number) => 1 - (1 - t) * (1 - t) * (1 - t);
const easeBack = (t: number) => { const c = 1.9; const u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };

/** Phase lengths, as multiples of the app's beats. */
const COLAPSO = DURATION.settle * 0.85;
const CRESCE = DURATION.conjure * 1.25;
const ACENDE = DURATION.reveal;
const IGN_S = DURATION.conjure * 1.4 / 1000; // seconds the ring flash plays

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
    uT: { value: 0 }, uLit: { value: 0 }, uH: { value: 0.5 }, uW: { value: 0.85 }, uIgn: { value: -1 }, uRing: { value: 0 },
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
      let lit = 0, H = 0.5, W = 0.85, ign = -1, ring = 0;
      if (fase === 'colapsa') {
        const k = easeOut(clamp01(dt / COLAPSO));
        H = mix(0.5, 0.26, k); W = mix(0.85, 1.28, k);
      } else if (fase === 'acesa') {
        const g = clamp01(dt / CRESCE);
        lit = opcoes.ignicao ? smooth(dt / ACENDE) : 1;
        H = mix(opcoes.ignicao ? 0.26 : 0.3, 1.0, easeBack(g));
        W = mix(opcoes.ignicao ? 1.28 : 1.0, 1.0, easeOut(g));
        if (opcoes.ignicao && !primeira) {
          ign = dt / 1000;
          const f = ign / IGN_S;
          ring = f < 1 ? Math.sin(f * Math.PI * 3) * 0.5 + 0.5 * (1 - f) : 0;
          ring = Math.max(0, ring) * (1 - f * 0.6);
        }
      }
      uniforms.uT.value = agora / 1000;
      uniforms.uLit.value = lit;
      uniforms.uH.value = Math.max(0.05, H);
      uniforms.uW.value = W;
      uniforms.uIgn.value = ign;
      uniforms.uRing.value = ring;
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

const smooth = (t: number) => { const k = clamp01(t); return k * k * (3 - 2 * k); };
