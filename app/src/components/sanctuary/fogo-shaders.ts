import { FOLGA_DE_OCLUSAO, RUIDO, SILHUETA } from './efeitos-shaders';

/**
 * Fire, as a spell: painted, not simulated. The language is the one of drawn
 * effects (Arcane, Genshin): a small white heart, three arms of flame swirling
 * round it and tearing into shards at their ends, a crown of tongues, all cut
 * into a few flat inks with a crimson rim. Contained: the paint stays close to
 * the orb's own disc, so it reads as one ball of fire and not a burst. Around
 * it: a few flames that break free, a few sparks held by the orb's pull, and a
 * thin brush-stroke trail when it moves.
 *
 * Units: the orb's radius is 1, y up. `uR` is the radius in canvas pixels.
 */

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

/** Paint, not light: a heat value cut into four flat inks with a drawn, antialiased edge. Premultiplied. */
const TINTA = /* glsl */ `
vec4 tinta(float f) {
  float aa = clamp(fwidth(f) * 1.1, 0.008, 0.08);
  float b1 = smoothstep(0.15 - aa, 0.15 + aa, f);
  float b2 = smoothstep(0.33 - aa, 0.33 + aa, f);
  float b3 = smoothstep(0.55 - aa, 0.55 + aa, f);
  float b4 = smoothstep(0.79 - aa, 0.79 + aa, f);
  vec3 c = vec3(0.6, 0.08, 0.05);
  c = mix(c, vec3(0.96, 0.37, 0.05), b2);
  c = mix(c, vec3(1.0, 0.73, 0.2), b3);
  c = mix(c, vec3(1.0, 0.95, 0.83), b4);
  return vec4(c, 1.0) * b1;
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
varying vec2 vQ;
varying vec2 vPx;
${RUIDO}
${RUIDO_3D}
${SILHUETA}
${PROFUNDIDADE}
${TINTA}

void main() {
  vec2 p = vQ;
  float t = uT;
  float acorda = clamp(uAcorda, -0.2, 1.3);
  float vivo = max(acorda, 0.0);
  float r = length(p);
  bool fino = uPassos > 8.0;

  // The heart: a boiling disc, a small white core in the middle, its bands never quite round.
  float nb = ruidoT(vec3(p * 2.3 + vec2(0.0, -t * 0.8), t * 1.25));
  float raioN = 0.72 + 0.04 * sin(t * 1.9) + 0.05 * vivo;
  float fN = (1.0 - r / raioN) * 1.05 + 0.14 + (nb - 0.5) * 0.36;

  // Three arms of flame swirling round it, thinning and cooling outward, tearing into shards at the ends.
  float giro = t * (0.5 + 0.45 * vivo + 0.3 * uToque);
  float nv = ruidoT(vec3(p * 1.6, t * 0.85 + 5.0));
  float braco = atan(p.y, p.x) * 0.47746 + log(max(r, 0.04)) * 1.25 - giro + (nv - 0.5) * 0.6;
  float meio = abs(fract(braco) - 0.5) * 2.0;
  // They stay close to the disc: past a little beyond the orb's edge they are gone.
  float alcance = 1.08 + 0.1 * vivo + 0.08 * uToque;
  float rr = r + (nv - 0.5) * 0.26;
  float espessura = mix(0.7, 0.18, smoothstep(0.3, alcance, rr));
  float fV = (1.0 - meio / espessura) * mix(0.9, 0.4, smoothstep(0.35, alcance, rr));
  fV *= 1.0 - smoothstep(alcance - 0.22, alcance + 0.02, rr);
  fV *= smoothstep(0.12, 0.42, r);
  float estilhaco = smoothstep(0.32, 0.56, ruidoT(vec3(p * 3.4, t * 1.7 + 9.0)));
  fV *= mix(1.0, estilhaco, smoothstep(0.75, 1.05, rr));

  // An outer ribbon turning the other way: two fine crimson strokes hugging the rim.
  float fita = atan(p.y, p.x) * 0.31831 - log(max(r, 0.04)) * 0.85 + giro * 0.65 + (nv - 0.5) * 0.35;
  float meioF = abs(fract(fita) - 0.5) * 2.0;
  float anelF = smoothstep(0.8, 0.98, r) * (1.0 - smoothstep(alcance - 0.1, alcance + 0.06, rr));
  float fR = (1.0 - meioF / 0.12) * 0.3 * anelF * mix(1.0, estilhaco, 0.5);

  // Tongues: born inside the heart, a low crown over it that flickers and forks without climbing the chest.
  // The width grows from nothing at the base, so the flame has no straight edge anywhere.
  vec2 l = vec2(p.x - uInclina.x * max(p.y, 0.0) * 1.3, p.y);
  float altura = 0.95 + 0.25 * vivo + 0.12 * uToque;
  float u = clamp((p.y + 0.35) / (altura + 0.35), 0.0, 1.0);
  float larg = 0.64 * smoothstep(0.0, 0.3, u) * (1.0 - pow(u, 1.3));
  vec3 ql = vec3(l.x * 2.6, l.y * 1.55 - t * 2.6, t * 0.45);
  float nf = fino ? fbmT(ql) : ruidoT(ql);
  float fL = (1.0 - abs(l.x) / max(larg, 0.02)) * 0.55 + (nf - 0.5) * 1.1 + (1.0 - u) * 0.42 - 0.1;
  // Scaled by its own width: the inks then close round at the base, with no line and no hairline along the axis.
  fL *= mix(0.95, 0.5, u) * smoothstep(0.04, 0.45, larg);

  float f = max(max(fN, fR), max(fV, fL)) + 0.1 * uFlash + 0.05 * uToque;
  float guarda = 1.0 - protegido(vPx);
  vec4 c = tinta(f) * guarda;

  // A low glow of the fire's own light, only where there is no paint: it lifts it off the dark.
  float pulso = uCarga * (0.5 + 0.5 * sin(t * 1.4));
  float halo = exp(-max(r - 0.45, 0.0) * 2.6) * (1.0 - smoothstep(1.0, ${(FOGO_QUAD.largura - 0.05).toFixed(2)}, r));
  halo *= 0.08 + 0.08 * uFoco + 0.06 * uToque + 0.08 * pulso + 0.2 * uFlash;
  c.rgb += vec3(1.0, 0.54, 0.3) * halo * (1.0 - c.a) * guarda;
  if (c.a < 0.002 && maxc(c.rgb) < 0.002) discard;
  gl_FragColor = naProfundidade(c.rgb, c.a, vPx);
}
`;

/** A few small tongues that break free from the top of the ball and rise a little, cooling as they go. Instanced. */
export const LINGUAS_VERTEX = /* glsl */ `
attribute vec4 aSemente;
uniform vec2 uTela;
uniform vec2 uCentro;
uniform float uR;
uniform float uT;
uniform float uAcorda;
uniform float uToque;
uniform vec2 uInclina;
varying vec2 vUv;
varying vec2 vPx;
varying float vVida;
varying float vSemente;
void main() {
  float periodo = mix(1.25, 2.1, aSemente.y) / (0.85 + 0.5 * uAcorda + 0.3 * uToque);
  float u = fract(uT / periodo + aSemente.x);
  vVida = u;
  vSemente = aSemente.z;
  float lado = (aSemente.z - 0.5) * 0.6;
  vec2 base = vec2(lado * (1.0 - 0.45 * u), 0.55 + u * (0.85 + 0.25 * uAcorda));
  base.x += sin(u * 5.5 + aSemente.w * 6.2831) * 0.1 * u + uInclina.x * u * 1.2;
  vec2 tam = vec2(0.24, 0.42) * (1.0 - 0.5 * u) * (0.7 + 0.6 * aSemente.w) * (0.9 + 0.2 * uAcorda);
  vUv = uv;
  vec2 o = base + vec2(position.x, position.y) * 2.0 * tam;
  vec2 px = uCentro + vec2(o.x, -o.y) * uR;
  vPx = px;
  gl_Position = vec4(px.x / uTela.x * 2.0 - 1.0, 1.0 - px.y / uTela.y * 2.0, 0.0, 1.0);
}
`;

export const LINGUAS_FRAGMENT = /* glsl */ `
uniform float uT;
uniform float uForca;
varying vec2 vUv;
varying vec2 vPx;
varying float vVida;
varying float vSemente;
${RUIDO}
${SILHUETA}
${PROFUNDIDADE}
${TINTA}

void main() {
  vec2 p = vUv * 2.0 - 1.0;
  // A teardrop that closes well inside its quad: round below, a fine tip above.
  float w = mix(0.62, 0.07, clamp((p.y + 0.9) / 1.85, 0.0, 1.0));
  float sy = (p.y + 0.3) * (p.y < -0.3 ? 1.55 : 0.78);
  float forma = 1.0 - length(vec2(p.x / w, sy));
  // The noise breaks the inner bands freely but barely moves the outline, so it never reaches the quad's edge.
  float n = ruido2(p * vec2(3.0, 2.2) + vec2(vSemente * 13.0, -uT * 3.4)) - 0.5;
  float s = forma + n * mix(0.18, 0.6, smoothstep(0.0, 0.45, forma));
  s = min(s, min(1.0 - abs(p.x), min(p.y + 1.0, 1.0 - p.y)) * 2.2 - 0.05);
  float vida = smoothstep(0.0, 0.14, vVida) * (1.0 - smoothstep(0.5, 1.0, vVida));
  vec4 c = tinta(s * (1.0 - vVida * 0.5) * vida * uForca) * (1.0 - protegido(vPx));
  if (c.a < 0.003) discard;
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
${TINTA}

// A brush stroke: full and hot at the head, dry and torn at the tail.
void main() {
  float n = ruido2(vec2(vIdade * 6.5 - uT * 4.0, vLado * 1.9 + uT * 0.7));
  float seco = ruido2(vec2(vIdade * 18.0, vLado * 5.0 + 3.0));
  float corpo = 1.0 - vLado * vLado;
  float f = (corpo * 1.05 - 0.08 + (n - 0.5) * 0.7) * pow(1.0 - vIdade, 1.2) * uForca;
  f *= mix(1.0, smoothstep(0.25, 0.6, seco), smoothstep(0.35, 0.9, vIdade));
  vec4 c = tinta(f) * (1.0 - protegido(vPx));
  if (c.a < 0.003) discard;
  gl_FragColor = naProfundidade(c.rgb, c.a, vPx);
}
`;
