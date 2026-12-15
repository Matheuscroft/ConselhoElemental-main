/**
 * GLSL of the level-up light: the god rays behind the mage, the burst of
 * sparks, and the sparks that run off the tip of the XP ring.
 *
 * Nothing is simulated on the CPU. Every particle is a pure function of the
 * ceremony clock `uT` (ms since it mounted) and four random seeds drawn once.
 * Positions are CSS pixels on the screen (y down); no camera maths, the vertex
 * shaders write clip space straight from them.
 */

/** Pixels to clip space, and the shared uniforms of the particle shaders. */
const COMUM = /* glsl */ `
uniform float uT;
uniform vec2 uTela;
uniform float uEsc;
uniform vec3 uCor;
attribute vec4 aSeed;
varying vec3 vCor;
varying float vA;

vec4 clip(vec2 px) { return vec4(px.x / uTela.x * 2.0 - 1.0, 1.0 - px.y / uTela.y * 2.0, 0.0, 1.0); }

void esconder() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  gl_PointSize = 0.0;
  vA = 0.0;
  vCor = vec3(0.0);
}
`;

const QUENTE = /* glsl */ `vec3(1.0, 0.93, 0.7)`;

/** One full-screen triangle pair; the fragment shader does all the work. */
export const RAIOS_VERTEX = /* glsl */ `
void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/**
 * God rays plus the rune ring, in the same full-screen pass (one draw call).
 * Two fans of rays turn against each other and fade with the distance from the
 * mage. A ring of simple line-drawn glyphs (signed distance to a few segments,
 * picked per cell by a hash) widens and turns round the mage. `uJanela` is when
 * they live (ms): they swell, hold and fade. The colour is gold leaning to cream.
 */
export const RAIOS_FRAGMENT = /* glsl */ `
uniform float uT;
uniform vec2 uTela;
uniform vec2 uCentro;
uniform float uEsc;
uniform vec3 uCor;
uniform vec2 uJanela;

float seg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}

float bit(float h, float k) { return step(0.5, fract(h * k)); }

// Distance to a glyph drawn on a small grid: a spine, two branches, a bar and a dot ring, each picked by the hash.
float runa(vec2 g, float h) {
  float d = 9.0;
  d = min(d, seg(g, vec2(0.0, -0.9), vec2(0.0, 0.9)) + (1.0 - step(0.2, fract(h * 3.7))) * 9.0);
  d = min(d, seg(g, vec2(-0.55, 0.85), vec2(0.0, 0.2)) + (1.0 - bit(h, 7.31)) * 9.0);
  d = min(d, seg(g, vec2(0.55, 0.85), vec2(0.0, 0.2)) + (1.0 - bit(h, 11.17)) * 9.0);
  d = min(d, seg(g, vec2(-0.55, -0.85), vec2(0.55, -0.25)) + (1.0 - bit(h, 13.53)) * 9.0);
  d = min(d, seg(g, vec2(-0.55, -0.05), vec2(0.55, -0.05)) + (1.0 - bit(h, 17.91)) * 9.0);
  d = min(d, abs(length(g - vec2(0.0, 0.45)) - 0.28) + (1.0 - bit(h, 5.77)) * 9.0);
  return d;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x / uEsc, uTela.y - gl_FragCoord.y / uEsc) - uCentro;
  float r = length(p) / max(uTela.x, uTela.y);
  float a = atan(p.y, p.x);
  float t = clamp((uT - uJanela.x) / (uJanela.y - uJanela.x), 0.0, 1.0);
  float giro = uT * 0.00028;
  float f1 = pow(abs(sin((a + giro) * 7.0)), 5.0);
  float f2 = pow(abs(sin((a - giro * 1.6) * 11.0 + 1.3)), 9.0);
  float feixes = f1 * 0.85 + f2 * 0.55;
  float queda = exp(-r * 2.1) * smoothstep(0.02, 0.12, r);
  float vida = smoothstep(0.0, 0.22, t) * (1.0 - smoothstep(0.62, 1.0, t));
  float i = feixes * queda * vida;
  vec3 cor = mix(vec3(1.0, 0.8, 0.38), vec3(1.0, 0.96, 0.82), clamp(feixes * 0.9, 0.0, 1.0));
  float a1 = clamp(i * 1.25, 0.0, 1.0);

  // The rune ring: it widens fast, then slowly, turning against the rays.
  float rp = length(p);
  float base = min(uTela.x, uTela.y * 0.55);
  float R = base * mix(0.3, 0.72, 1.0 - pow(1.0 - t, 2.5));
  float s = R * 0.075;
  float N = 16.0;
  float w = 6.28318 / N;
  float cc = (a - uT * 0.00022) / w;
  float id = floor(cc);
  float h = fract(sin(id * 12.9898 + 4.1) * 43758.5453);
  vec2 g = vec2((fract(cc) - 0.5) * R * w / s, (rp - R) / s);
  float dr = runa(g, h) * s;
  float dc = min(abs(rp - (R - s * 1.6)), abs(rp - (R + s * 1.6)));
  float vidaR = smoothstep(0.02, 0.16, t) * (1.0 - smoothstep(0.55, 0.95, t));
  float aR = ((1.0 - smoothstep(0.7, 2.0, dr)) + exp(-dr * 0.22) * 0.22 + (1.0 - smoothstep(0.5, 1.5, dc)) * 0.6) * vidaR;
  aR = clamp(aR, 0.0, 1.0);
  vec3 corR = vec3(1.0, 0.88, 0.55);

  float aT = clamp(a1 + aR, 0.0, 1.0);
  vec3 rgb = (cor * 0.9 * a1 + uCor * 0.1 * a1 + corR * aR) / max(a1 + aR, 0.0001);
  gl_FragColor = vec4(rgb, aT);
}
`;

/**
 * The burst: from `uCentro` the sparks fly out in every direction, slow down
 * (drag) and fall a little. `uB` is the instant it goes off.
 */
export const EXPLOSAO_VERTEX = /* glsl */ `
${COMUM}
uniform vec2 uCentro;
uniform float uB;
uniform float uAlcance;
attribute float aRastro;

void main() {
  // aRastro (0..3) is how many steps behind the head this point trails: a short wand stroke.
  float a = (uT - uB) * 0.001 - aRastro * 0.024;
  float vida = 0.7 + 0.9 * aSeed.z;
  if (a < 0.0 || a > vida) { esconder(); return; }
  float ang = aSeed.x * 6.28318;
  float v = (0.45 + 0.9 * aSeed.y) * uAlcance;
  float d = v * (1.0 - exp(-a * 2.4)) / 2.4;
  vec2 p = uCentro + vec2(cos(ang), sin(ang)) * d + vec2(0.0, 150.0 * a * a);
  gl_Position = clip(p);
  float k = a / vida;
  float fio = 1.0 - aRastro * 0.2;
  float tam = (3.0 + 8.0 * aSeed.w) * (1.0 - 0.7 * k) * (0.8 + 0.2 * sin(a * 40.0 + aSeed.x * 30.0)) * fio;
  gl_PointSize = clamp(tam * uEsc, 1.0, 64.0);
  vCor = mix(${QUENTE}, uCor, smoothstep(0.1, 0.8, k));
  vA = smoothstep(0.0, 0.05, k) * (1.0 - k * k) * (1.0 - aRastro * 0.22);
}
`;

/**
 * The sparks at the tip of the ring: born on the path just behind the tip
 * (`uFrac` minus how far it travelled in the spark's age, at `uVel` per
 * second) and rising in a lazy spiral. `uAtivo` (0..1) gates how many live.
 */
export const FAISCAS_VERTEX = /* glsl */ `
${COMUM}
uniform vec2 uCentro;
uniform vec2 uR;
uniform vec2 uLut[65];
uniform float uFrac;
uniform float uVel;
uniform float uAtivo;

vec2 anel(float f) {
  float x = fract(f) * 64.0;
  int i = int(min(floor(x), 63.0));
  return mix(uLut[i], uLut[i + 1], x - float(i));
}

void main() {
  float P = 0.55 + 0.6 * aSeed.z;
  float fase = fract(uT * 0.001 / P + aSeed.x);
  float idade = fase * P;
  if (aSeed.y > uAtivo) { esconder(); return; }
  vec2 base = uCentro + anel(uFrac - uVel * idade + 1.0) * uR;
  float giro = aSeed.w * 6.28318 + idade * (4.0 + 5.0 * aSeed.y);
  vec2 p = base + vec2(sin(giro) * (4.0 + 16.0 * aSeed.y) * (0.3 + idade), -(70.0 * idade + 90.0 * aSeed.z * idade - 60.0 * idade * idade));
  gl_Position = clip(p);
  float tam = (2.5 + 6.0 * aSeed.y) * (1.0 - fase * 0.75);
  gl_PointSize = clamp(tam * uEsc, 1.0, 48.0);
  vCor = mix(${QUENTE}, uCor, smoothstep(0.0, 0.6, fase));
  vA = smoothstep(0.0, 0.08, fase) * (1.0 - fase) * uAtivo;
}
`;

/** The glowing tip of the ring: one big soft point. */
export const PONTA_VERTEX = /* glsl */ `
uniform vec2 uTela;
uniform float uEsc;
uniform vec3 uCor;
uniform vec2 uPonta;
uniform float uTam;
uniform float uIntens;
varying vec3 vCor;
varying float vA;

void main() {
  gl_Position = vec4(uPonta.x / uTela.x * 2.0 - 1.0, 1.0 - uPonta.y / uTela.y * 2.0, 0.0, 1.0);
  gl_PointSize = clamp(uTam * uEsc, 1.0, 128.0) * step(0.001, uIntens);
  vCor = uCor;
  vA = uIntens;
}
`;

/** A soft round sprite: a white-hot core, a halo of the point's colour. Additive. */
export const PARTICULA_FRAGMENT = /* glsl */ `
varying vec3 vCor;
varying float vA;

void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float d = dot(c, c);
  if (d > 1.0) discard;
  float nucleo = exp(-d * 7.0);
  float halo = (1.0 - d) * (1.0 - d);
  vec3 cor = mix(vCor, vec3(1.0, 0.97, 0.88), nucleo * 0.85);
  gl_FragColor = vec4(cor, (nucleo + 0.5 * halo) * vA);
}
`;
