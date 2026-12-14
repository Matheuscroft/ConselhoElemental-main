import { FOLGA_DE_OCLUSAO, RUIDO, SILHUETA } from './efeitos-shaders';

/**
 * Fire, alive. The ball is the painted artwork (the same fire as always), set
 * flowing: its flames stream round and upward, heat shimmers over it and hot
 * spots breathe through it. Around it, a soft corona of flames rises off the
 * rim; a few tongues break free and climb, sparks fly and are held by the
 * orb's pull, and a short trail follows it when it travels fast. Contained:
 * all of it stays close to the ball, and it parts round the face and pendant.
 *
 * Units: the orb's radius is 1, y up. `uR` is the radius in canvas pixels.
 */

/** Radius of the ball inside the artwork, as a fraction of the artwork's side (same as the other orbs). */
export const RAIO_DA_ARTE = 0.41;

/** Side of the tiling 3D noise texture (one fetch instead of eight hashes per lookup). */
export const LADO_DO_RUIDO = 32;

const RUIDO_3D = /* glsl */ `
uniform sampler3D uRuido3;
float ruidoT(vec3 p) { return texture(uRuido3, p * ${(1 / 32).toFixed(5)}).r; }
float fbmT(vec3 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 3; i++) {
    v += a * ruidoT(p);
    p = p * 2.02 + vec3(1.7, 9.2, 3.1);
    a *= 0.5;
  }
  return v / 0.875;
}
`;

/** The quad around the orb, in orb units: room for the arms, and tall enough for the crown of tongues. */
export const FOGO_QUAD = { largura: 1.55, baixo: -1.4, alto: 1.8 } as const;

/**
 * Fire's own colours as a smooth ramp, from orange through gold to a pale heart:
 * the same family as the artwork, so what is drawn around it reads as the same fire. Premultiplied;
 * `opaco` below 1 lets the flame glow over what is behind it.
 */
const CHAMA = /* glsl */ `
vec4 chama(float f, float opaco) {
  vec3 c = mix(vec3(0.88, 0.26, 0.04), vec3(1.0, 0.5, 0.1), smoothstep(0.1, 0.42, f));
  c = mix(c, vec3(1.0, 0.74, 0.28), smoothstep(0.38, 0.72, f));
  c = mix(c, vec3(1.0, 0.94, 0.74), smoothstep(0.72, 1.05, f));
  float a = smoothstep(0.08, 0.36, f);
  return vec4(c * a, a * opaco);
}
`;

/** What every piece of the fire shares to sit in depth: dimmer and duller behind, hidden by the body. */
const PROFUNDIDADE = /* glsl */ `
uniform float uProf;
uniform float uPeso;
uniform vec4 uRostoP;
uniform vec3 uPingente;
vec4 naProfundidade(vec3 rgb, float a, vec2 px) {
  float tras = clamp(-uProf, 0.0, 1.0);
  float luma = dot(rgb, vec3(0.299, 0.587, 0.114));
  rgb = mix(rgb, vec3(luma), 0.4 * tras) * (1.0 - 0.45 * tras);
  float vis = 1.0;
  if (uProf < 0.0) vis = 1.0 - corpoCobre(px, ${FOLGA_DE_OCLUSAO.toFixed(1)});
  return vec4(rgb, a) * vis * uPeso;
}
// In front of the body the fire parts around the face and the pendant: they are never covered.
float protegido(vec2 px) {
  if (uProf < -0.15) return 0.0;
  vec2 q = px - uAvParalaxe;
  float rosto = 1.0 - smoothstep(0.92, 1.18, length((q - uRostoP.xy) / max(uRostoP.zw * 1.12, vec2(1.0))));
  float pingente = 1.0 - smoothstep(uPingente.z + 3.0, uPingente.z + 11.0, length(q - uPingente.xy));
  return max(rosto, pingente);
}
`;

export const FOGO_VOLUME_VERTEX = /* glsl */ `
uniform vec2 uTela;
uniform vec2 uCentro;
uniform float uR;
varying vec2 vQ;
varying vec2 vPx;
void main() {
  vQ = vec2(position.x * ${(FOGO_QUAD.largura * 2).toFixed(2)}, ${((FOGO_QUAD.baixo + FOGO_QUAD.alto) / 2).toFixed(3)} + position.y * ${(FOGO_QUAD.alto - FOGO_QUAD.baixo).toFixed(2)});
  vec2 px = uCentro + vec2(vQ.x, -vQ.y) * uR;
  vPx = px;
  gl_Position = vec4(px.x / uTela.x * 2.0 - 1.0, 1.0 - px.y / uTela.y * 2.0, 0.0, 1.0);
}
`;

export const FOGO_VOLUME_FRAGMENT = /* glsl */ `
uniform float uT;
uniform float uR;
uniform float uFoco;
uniform float uAcorda;
uniform float uFlash;
uniform float uCarga;
uniform float uToque;
uniform float uPassos;
uniform vec2 uInclina;
uniform sampler2D uArte;
uniform float uTemArte;
varying vec2 vQ;
varying vec2 vPx;
${RUIDO}
${RUIDO_3D}
${SILHUETA}
${PROFUNDIDADE}
${CHAMA}

// The artwork, premultiplied, at a point given in orb units (y up). Nothing outside its square.
vec4 arteEm(vec2 p) {
  vec2 uv = p * ${RAIO_DA_ARTE.toFixed(2)} + 0.5;
  vec2 dentro = step(vec2(0.0), uv) * step(uv, vec2(1.0));
  return texture2D(uArte, uv) * dentro.x * dentro.y;
}

void main() {
  vec2 p = vQ;
  float t = uT;
  float acorda = clamp(uAcorda, -0.2, 1.3);
  float vivo = max(acorda, 0.0);
  float r = length(p);
  bool fino = uPassos > 8.0;
  float topo = smoothstep(-0.7, 0.9, p.y / max(r, 0.001));

  // The ball: the painted fire itself, set flowing. Two samples slide along a field that swirls
  // round the centre and climbs, half a cycle apart, and cross-fade: the flames stream for ever
  // and the picture never drifts away. Over that, a fine shimmer of heat.
  vec4 bola = vec4(0.0);
  if (uTemArte > 0.5) {
    vec2 ruidoF = vec2(ruidoT(vec3(p * 1.7, t * 0.3)), ruidoT(vec3(p * 1.7 + 7.3, t * 0.3 + 3.0))) - 0.5;
    vec2 campo = vec2(-p.y, p.x) * 0.55 + vec2(0.0, 0.5 + 0.5 * topo) + ruidoF * 0.9;
    float fase = t * (0.42 + 0.18 * vivo + 0.15 * uToque);
    float f0 = fract(fase);
    float f1 = fract(fase + 0.5);
    float passo = mix(0.05, 0.085, smoothstep(0.55, 1.1, r));
    vec2 calor = (vec2(ruidoT(vec3(p.x * 4.0, p.y * 3.0 - t * 2.4, t * 0.7)), ruidoT(vec3(p.x * 4.0 + 5.0, p.y * 3.0 - t * 2.4, t * 0.7 + 2.0))) - 0.5) * (0.05 + 0.04 * vivo);
    vec4 a0 = arteEm(p + calor - campo * f0 * passo);
    vec4 a1 = arteEm(p + calor - campo * f1 * passo + 0.031);
    bola = mix(a0, a1, abs(f0 - 0.5) * 2.0);
    // Hot spots that wander upward through it: the ball breathes, brighter where it is already bright.
    float quente = ruidoT(vec3(p * 2.1 + vec2(0.0, -t * 1.1), t * 0.6));
    float luma = dot(bola.rgb, vec3(0.3, 0.59, 0.11)) / max(bola.a, 0.001);
    float sopro = 1.0 + (0.12 + 0.12 * vivo + 0.2 * uToque + 0.3 * uFlash) * smoothstep(0.45, 0.8, quente) * luma + 0.05 * sin(t * 2.3);
    bola.rgb *= sopro;
    // Lifted toward gold where it is already hot, as the fire's own light would: the hot parts read pale and bright.
    vec3 cor = bola.rgb / max(bola.a, 0.001);
    float brilho = dot(cor, vec3(0.3, 0.59, 0.11));
    cor = mix(cor, vec3(1.0, 0.9, 0.62), smoothstep(0.38, 0.82, brilho) * 0.55);
    cor *= 1.06 + 0.2 * smoothstep(0.35, 0.8, brilho);
    bola.rgb = min(cor, vec3(1.0)) * bola.a;
  } else {
    // Without the artwork: a soft procedural ball in the same inks.
    float nb = fino ? fbmT(vec3(p * 2.3 + vec2(0.0, -t * 0.8), t * 1.25)) : ruidoT(vec3(p * 2.3 + vec2(0.0, -t * 0.8), t * 1.25));
    bola = chama((1.0 - r) * 1.4 + 0.2 + (nb - 0.5) * 0.6, 1.0);
  }

  // The corona: thin flames licking up off the rim, tallest at the top, torn by the noise into separate tongues.
  float ang = atan(p.y, p.x);
  // Noise read on a circle round the rim (many tongues, no seam) and streaming outward and up.
  vec2 aro = vec2(cos(ang), sin(ang)) * 5.5;
  vec3 qc = vec3(aro.x - uInclina.x * max(p.y, 0.0) * 2.0, aro.y + r * 1.9 - t * (2.0 + 0.6 * vivo), t * 0.55 + r * 0.6);
  float nc = fino ? fbmT(qc) : ruidoT(qc);
  float alcance = 0.14 + 0.34 * topo + 0.1 * vivo + 0.06 * uToque;
  float fC = (1.0 - max(r - 0.97, 0.0) / alcance) * 0.6 + (nc - 0.5) * 2.2 - 0.32;
  // Only past the ball's edge: inside, its own painted flames speak.
  fC *= smoothstep(0.93, 1.02, r) * (0.6 + 0.4 * topo);
  vec4 coroa = chama(fC, 0.7);

  vec4 c = bola + coroa * (1.0 - bola.a);
  float guarda = 1.0 - protegido(vPx);
  c *= guarda;

  // A low glow of the fire's own light around it: it lifts it off the dark.
  float pulso = uCarga * (0.5 + 0.5 * sin(t * 1.4));
  float halo = exp(-max(r - 0.8, 0.0) * 2.8) * (1.0 - smoothstep(1.1, ${(FOGO_QUAD.largura - 0.05).toFixed(2)}, r));
  halo *= 0.06 + 0.07 * uFoco + 0.05 * uToque + 0.08 * pulso + 0.18 * uFlash;
  c.rgb += vec3(1.0, 0.66, 0.32) * halo * (1.0 - c.a) * guarda;
  if (c.a < 0.002 && maxc(c.rgb) < 0.002) discard;
  gl_FragColor = naProfundidade(c.rgb, c.a, vPx);
}
`;

/** Sparks: short, bright, pulled back around the orb as they fly, never drifting off. Instanced streaks. */
export const FAGULHAS_VERTEX = /* glsl */ `
attribute vec4 aSemente;
uniform vec2 uTela;
uniform vec2 uCentro;
uniform float uR;
uniform float uT;
uniform float uAcorda;
uniform float uToque;
varying vec2 vUv;
varying vec2 vPx;
varying float vVida;
void main() {
  float periodo = mix(0.55, 1.15, aSemente.y);
  float u = fract(uT / periodo + aSemente.x);
  vVida = u;
  float ang = aSemente.z * 6.2831;
  vec2 dir = normalize(vec2(cos(ang), abs(sin(ang)) * 0.85 + 0.15));
  vec2 p0 = dir * 0.78;
  float forca = mix(0.6, 1.2, aSemente.w) * (0.85 + 0.3 * uAcorda + 0.25 * uToque);
  vec2 v0 = dir * forca + vec2(0.0, 0.45);
  vec2 giro = vec2(-dir.y, dir.x) * (aSemente.w - 0.5) * 2.4;
  float tt = u * periodo;
  vec2 pos = p0 + v0 * tt * (1.0 - 0.55 * tt) + giro * tt * tt + vec2(0.0, 0.55) * tt * tt;
  vec2 vel = v0 * (1.0 - 1.1 * tt) + giro * 2.0 * tt + vec2(0.0, 1.1) * tt;
  // Held by the orb: past this distance it is drawn back toward it.
  float dist = length(pos);
  pos *= min(1.0, 1.45 / max(dist, 1e-3));
  float rapidez = length(vel);
  vec2 eixo = vel / max(rapidez, 1e-3);
  vec2 normal = vec2(-eixo.y, eixo.x);
  float comprimento = (0.05 + 0.11 * rapidez) * (1.0 - u * 0.5);
  float largura = max(0.034, 0.85 / uR);
  vUv = uv;
  vec2 o = pos + eixo * position.y * 2.0 * comprimento + normal * position.x * 2.0 * largura;
  vec2 px = uCentro + vec2(o.x, -o.y) * uR;
  vPx = px;
  gl_Position = vec4(px.x / uTela.x * 2.0 - 1.0, 1.0 - px.y / uTela.y * 2.0, 0.0, 1.0);
}
`;

export const FAGULHAS_FRAGMENT = /* glsl */ `
uniform float uForca;
varying vec2 vUv;
varying vec2 vPx;
varying float vVida;
${RUIDO}
${SILHUETA}
${PROFUNDIDADE}

void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float a = (1.0 - p.x * p.x) * (1.0 - smoothstep(0.2, 1.0, abs(p.y)));
  float vida = smoothstep(0.0, 0.08, vVida) * (1.0 - smoothstep(0.45, 1.0, vVida));
  vec3 c = mix(vec3(1.0, 0.9, 0.62), vec3(1.0, 0.38, 0.07), smoothstep(0.1, 0.8, vVida)) * a * vida * uForca * (1.0 - protegido(vPx));
  float alfa = maxc(c);
  if (alfa < 0.003) discard;
  gl_FragColor = naProfundidade(c, alfa, vPx);
}
`;

/** A short trail of embers along the orbit, only when the orb travels fast. Built on the CPU as a strip. */
export const RASTRO_VERTEX = /* glsl */ `
attribute float aLado;
attribute float aIdade;
uniform vec2 uTela;
varying vec2 vPx;
varying float vLado;
varying float vIdade;
void main() {
  vLado = aLado;
  vIdade = aIdade;
  vPx = position.xy;
  gl_Position = vec4(position.x / uTela.x * 2.0 - 1.0, 1.0 - position.y / uTela.y * 2.0, 0.0, 1.0);
}
`;

export const RASTRO_FRAGMENT = /* glsl */ `
uniform float uT;
uniform float uForca;
varying vec2 vPx;
varying float vLado;
varying float vIdade;
${RUIDO}
${SILHUETA}
${PROFUNDIDADE}
${CHAMA}

// A brush stroke: full and hot at the head, dry and torn at the tail.
void main() {
  float n = ruido2(vec2(vIdade * 6.5 - uT * 4.0, vLado * 1.9 + uT * 0.7));
  float seco = ruido2(vec2(vIdade * 18.0, vLado * 5.0 + 3.0));
  float corpo = 1.0 - vLado * vLado;
  float f = (corpo * 1.05 - 0.08 + (n - 0.5) * 0.7) * pow(1.0 - vIdade, 1.2) * uForca;
  f *= mix(1.0, smoothstep(0.25, 0.6, seco), smoothstep(0.35, 0.9, vIdade));
  vec4 c = chama(f, 0.8) * (1.0 - protegido(vPx));
  if (c.a < 0.003) discard;
  gl_FragColor = naProfundidade(c.rgb, c.a, vPx);
}
`;
