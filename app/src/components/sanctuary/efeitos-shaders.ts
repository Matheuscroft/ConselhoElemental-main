/**
 * GLSL shared by the Sanctuary's effects scene: noise, the body's silhouette
 * (a distance field built from the avatar's own image), the rim light that the
 * orbs cast on the body, the floor, the orbit's track and the passes that
 * compose the back layer and the bloom.
 *
 * Every quad is placed in CSS pixels of the canvas (`vPx`, top-left origin),
 * so the same shader draws into the screen or into a smaller render target.
 * Output is premultiplied alpha; light that only adds keeps its alpha at the
 * brightest channel, so the browser composites it as "screen" over the page.
 */

/** The silhouette texture stores the signed distance to the outline in image pixels, from -DENTRO to +FORA. */
export const SILHUETA_DENTRO = 48;
export const SILHUETA_FORA = 208;
/** How far (image px) an orb behind the body is hidden beyond the outline, so the figure's breath never lets it show through. */
export const FOLGA_DE_OCLUSAO = 7;

export const RUIDO = /* glsl */ `
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float hash13(vec3 p3) {
  p3 = fract(p3 * 0.1031);
  p3 += dot(p3, p3.zyx + 31.32);
  return fract((p3.x + p3.y) * p3.z);
}
float ruido2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}
float ruido3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  vec3 u = f * f * (3.0 - 2.0 * f);
  float a = hash13(i);
  float b = hash13(i + vec3(1.0, 0.0, 0.0));
  float c = hash13(i + vec3(0.0, 1.0, 0.0));
  float d = hash13(i + vec3(1.0, 1.0, 0.0));
  float e = hash13(i + vec3(0.0, 0.0, 1.0));
  float g = hash13(i + vec3(1.0, 0.0, 1.0));
  float h = hash13(i + vec3(0.0, 1.0, 1.0));
  float k = hash13(i + vec3(1.0, 1.0, 1.0));
  return mix(mix(mix(a, b, u.x), mix(c, d, u.x), u.y), mix(mix(e, g, u.x), mix(h, k, u.x), u.y), u.z);
}
float fbm2(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * ruido2(p);
    p = p * 2.03 + vec2(17.1, 9.7);
    a *= 0.5;
  }
  return v / 0.9375;
}
float fbm3(vec3 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 3; i++) {
    v += a * ruido3(p);
    p = p * 2.02 + vec3(1.7, 9.2, 3.1);
    a *= 0.5;
  }
  return v / 0.875;
}
float maxc(vec3 c) { return max(c.r, max(c.g, c.b)); }
`;

/**
 * The body, read from the distance field. `imagemDe` undoes the figure's own
 * living motion (sway, breath, the turn toward the finger) so the outline
 * follows the drawn body rather than the still image.
 */
export const SILHUETA = /* glsl */ `
uniform sampler2D uSilhueta;
uniform vec2 uAvOrigem;
uniform float uAvEscala;
uniform vec2 uAvImagem;
uniform vec4 uAvJanela;
uniform vec2 uAvFade;
uniform vec3 uAvVida;
uniform vec2 uAvParalaxe;
uniform float uAvAtivo;

vec2 imagemDe(vec2 px) {
  vec2 p = (px - uAvParalaxe - uAvOrigem) / uAvEscala;
  // The figure turns last (its group), so it is undone first; its relief is about 35 px deep.
  p.x = 432.0 + (p.x - 432.0 - 35.0 * sin(uAvVida.z)) / max(cos(uAvVida.z), 0.8);
  float altura = clamp((1105.0 - p.y) / 900.0, 0.0, 1.0);
  p.x -= uAvVida.x * altura * altura;
  p.y += uAvVida.y * (1.0 - smoothstep(330.0, 640.0, p.y));
  return p;
}

/** Signed distance to the body's outline in image pixels: negative on the body. */
float distanciaAoCorpo(vec2 px) {
  vec2 p = imagemDe(px);
  float v = texture2D(uSilhueta, p / uAvImagem).r;
  float d = v * ${(SILHUETA_DENTRO + SILHUETA_FORA).toFixed(1)} - ${SILHUETA_DENTRO.toFixed(1)};
  vec2 q = px - uAvParalaxe;
  float fora = max(max(uAvJanela.x - q.x, q.x - uAvJanela.z), max(uAvJanela.y - q.y, q.y - uAvJanela.w)) / uAvEscala;
  d = max(d, fora);
  return mix(1000.0, d, uAvAtivo);
}

/** How much of this pixel the drawn body covers (1 on it). \`folga\` widens it, in image pixels. */
float corpoCobre(vec2 px, float folga) {
  float d = distanciaAoCorpo(px);
  float cob = 1.0 - smoothstep(-1.5, 1.5, d - folga);
  float y = px.y - uAvParalaxe.y;
  return cob * (1.0 - smoothstep(uAvFade.x, uAvFade.y, y));
}
`;

/** A quad in canvas pixels: centre, half-size. */
export const QUAD_VERTEX = /* glsl */ `
uniform vec2 uTela;
uniform vec2 uCentro;
uniform vec2 uMeio;
varying vec2 vPx;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec2 px = uCentro + vec2(position.x, -position.y) * 2.0 * uMeio;
  vPx = px;
  gl_Position = vec4(px.x / uTela.x * 2.0 - 1.0, 1.0 - px.y / uTela.y * 2.0, 0.0, 1.0);
}
`;

/** A quad that covers the whole target (for the passes that compose). */
export const TELA_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy * 2.0, 0.0, 1.0);
}
`;

/**
 * The light of the orbs on the body: a rim where the outline faces an orb
 * (from behind too, which is what makes it rim light), and, for an orb in
 * front, a faint spill on the torso around it. Never on the face.
 */
export const BORDA_FRAGMENT = /* glsl */ `
uniform vec4 uLuzPos[4];
uniform vec3 uLuzCor[4];
uniform float uLuzForca[4];
uniform vec4 uRosto;
varying vec2 vPx;
${RUIDO}
${SILHUETA}

void main() {
  float d = distanciaAoCorpo(vPx);
  if (d > 1.5) discard;
  float cob = corpoCobre(vPx, 0.0);
  if (cob < 0.003) discard;
  vec2 n = vec2(0.0, -1.0);
  float borda = 0.0;
  if (d > -44.0) {
    float e = 2.0;
    float gx = distanciaAoCorpo(vPx + vec2(e, 0.0)) - distanciaAoCorpo(vPx - vec2(e, 0.0));
    float gy = distanciaAoCorpo(vPx + vec2(0.0, e)) - distanciaAoCorpo(vPx - vec2(0.0, e));
    n = normalize(vec2(gx, gy) + 1e-5);
    borda = exp(min(d, 0.0) / 7.0);
  }
  vec2 r = (vPx - uAvParalaxe - uRosto.xy) / uRosto.zw;
  float rosto = 1.0 - smoothstep(0.75, 1.25, length(r));
  vec3 cor = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    vec4 L = uLuzPos[i];
    if (uLuzForca[i] <= 0.0) continue;
    vec2 para = L.xy - vPx;
    float dist = length(para);
    vec2 dir = para / max(dist, 1e-3);
    float alcance = L.z * 3.2;
    float queda = 1.0 / (1.0 + (dist / alcance) * (dist / alcance) * 2.0);
    float frente = max(L.w, 0.0);
    float tras = max(-L.w, 0.0);
    // From behind the light wraps the outline (that is what rim light is); from the front it only catches the side facing it.
    float voltado = mix(pow(max(dot(n, dir), 0.0), 1.4), 0.45 + 0.55 * max(dot(n, dir), 0.0), tras);
    float aceso = voltado * borda;
    float derrame = (1.0 - smoothstep(0.0, alcance * 0.8, dist)) * 0.3 * frente;
    cor += uLuzCor[i] * uLuzForca[i] * queda * (aceso * 0.6 + derrame);
  }
  cor *= cob * (1.0 - rosto * 0.88);
  gl_FragColor = vec4(cor, maxc(cor));
}
`;

/**
 * The floor: a pool of each orb's light on the ground, a glint on the
 * engraved ring right under it, and the orb's colour smeared faintly on the
 * floor like a reflection on stone.
 */
export const CHAO_FRAGMENT = /* glsl */ `
uniform vec3 uCor;
uniform float uForca;
uniform float uT;
uniform float uTremor;
uniform vec4 uAnel;
uniform vec2 uChaoParalaxe;
uniform vec2 uTela;
uniform float uProf;
varying vec2 vPx;
varying vec2 vUv;
${RUIDO}
${SILHUETA}

void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float poca = exp(-dot(p, p) * 2.6);
  vec2 a = (vPx - uChaoParalaxe - uAnel.xy) / uAnel.zw;
  float anel = exp(-pow((length(a) - 1.0) * uAnel.w / 1.4, 2.0)) * exp(-dot(p, p) * 1.4);
  float reflexo = exp(-p.x * p.x * 2.5) * smoothstep(-0.9, -0.2, p.y) * (1.0 - smoothstep(0.2, 0.9, p.y)) * 0.5;
  float tremor = 1.0 + uTremor * (fbm2(vec2(uT * 3.1, p.x * 2.0)) - 0.5);
  vec3 cor = uCor * uForca * tremor * (poca * 0.3 + anel * 1.15 + reflexo * 0.07);
  // Behind the body the floor is under its fading hem; and nothing ends in a line at the canvas edge.
  if (uProf < 0.0) cor *= 1.0 - corpoCobre(vPx, 0.0);
  cor *= 1.0 - smoothstep(uTela.y - 10.0, uTela.y, vPx.y);
  gl_FragColor = vec4(cor, maxc(cor));
}
`;

/** The orbit's track: a thin line of light. Each half is drawn in its own layer, so the back half passes behind the body. */
export const TRILHA_FRAGMENT = /* glsl */ `
uniform vec4 uElipse;
uniform float uInclinacao;
uniform float uMetade;
uniform float uForca;
uniform vec3 uCor;
uniform float uTras;
varying vec2 vPx;
${RUIDO}
${SILHUETA}

void main() {
  vec2 q = vPx - uElipse.xy;
  float c = cos(-uInclinacao);
  float s = sin(-uInclinacao);
  q = vec2(q.x * c - q.y * s, q.x * s + q.y * c);
  vec2 e = q / uElipse.zw;
  float r = length(e);
  float largura = 0.75;
  float linha = exp(-pow((r - 1.0) * uElipse.z / largura, 2.0));
  float lado = smoothstep(-0.08, 0.08, e.y * uMetade);
  float cor = linha * lado * uForca * (0.55 + 0.45 * smoothstep(-1.0, 1.0, e.y));
  cor *= 1.0 - uTras * corpoCobre(vPx, 2.0);
  vec3 rgb = uCor * cor;
  gl_FragColor = vec4(rgb, maxc(rgb));
}
`;

/**
 * The back layer, drawn at half resolution, onto the screen: a little out of
 * focus (depth of field) and bent by the heat of the fire when the fire is
 * near.
 */
export const COMPOR_FUNDO_FRAGMENT = /* glsl */ `
uniform sampler2D uFundo;
uniform vec2 uTexel;
uniform vec2 uTela;
uniform vec4 uCalor;
uniform float uT;
uniform float uDesfoque;
varying vec2 vUv;
${RUIDO}

void main() {
  vec2 px = vec2(vUv.x, 1.0 - vUv.y) * uTela;
  vec2 uv = vUv;
  if (uCalor.w > 0.0) {
    vec2 c = (px - uCalor.xy) / (uCalor.z * vec2(1.25, 2.3));
    c.y += 0.55;
    float zona = exp(-dot(c, c) * 1.6) * uCalor.w;
    if (zona > 0.01) {
      vec2 q = px * 0.11 + vec2(0.0, uT * 2.6);
      vec2 o = vec2(ruido2(q), ruido2(q + 31.7)) - 0.5;
      uv += o * zona * 3.2 / uTela * vec2(1.0, -1.0);
    }
  }
  vec4 cor = texture2D(uFundo, uv);
  if (uDesfoque > 0.0) {
    vec2 t = uTexel * uDesfoque;
    cor = cor * 0.36 + (texture2D(uFundo, uv + vec2(t.x, 0.0)) + texture2D(uFundo, uv - vec2(t.x, 0.0))
      + texture2D(uFundo, uv + vec2(0.0, t.y)) + texture2D(uFundo, uv - vec2(0.0, t.y))) * 0.16;
  }
  gl_FragColor = cor;
}
`;

/** One direction of a 9-tap gaussian, for the bloom at a quarter of the resolution. */
export const BORRAR_FRAGMENT = /* glsl */ `
uniform sampler2D uFonte;
uniform vec2 uPasso;
varying vec2 vUv;
void main() {
  vec4 c = texture2D(uFonte, vUv) * 0.2270270270;
  c += (texture2D(uFonte, vUv + uPasso * 1.3846153846) + texture2D(uFonte, vUv - uPasso * 1.3846153846)) * 0.3162162162;
  c += (texture2D(uFonte, vUv + uPasso * 3.2307692308) + texture2D(uFonte, vUv - uPasso * 3.2307692308)) * 0.0702702703;
  gl_FragColor = c;
}
`;

/** The bloom on the screen: only what is bright enough glows, and it never reaches white. */
export const BRILHO_FRAGMENT = /* glsl */ `
uniform sampler2D uFonte;
uniform float uForca;
varying vec2 vUv;
float maxc(vec3 c) { return max(c.r, max(c.g, c.b)); }
void main() {
  vec3 c = texture2D(uFonte, vUv).rgb;
  c = max(c - 0.08, 0.0) * uForca;
  c = 1.0 - exp(-c);
  gl_FragColor = vec4(c, maxc(c));
}
`;

/**
 * The aura, with presence but light: it is born on the body's outline (a thin
 * line of light and a short field) and leaves it as filaments, long strands
 * that climb from the shoulders and the hat and break into strokes as they
 * go. Its colour comes from the sign and its reach from the level; the breath
 * swells it; for a moment it takes on the colour of the element that comes to
 * the front. It never crosses the face and never washes it.
 */
export const AURA_VIVA_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform vec3 uColour;
uniform float uScale;
uniform float uRise;
uniform float uTurbulence;
uniform float uPulse;
uniform float uAuraForca;
uniform vec3 uFocoCor;
uniform float uFocoPeso;
uniform float uFino;
uniform vec4 uRosto;
varying vec2 vPx;
${RUIDO}
${SILHUETA}

void main() {
  float d = distanciaAoCorpo(vPx) * uAvEscala;
  // Reach from the level: auraScale goes from 1 (level 1) to 1.75 (level 50).
  float alcance = 15.0 + 24.0 * clamp((uScale - 1.0) / 0.75, 0.0, 1.0);
  if (d < -1.5 || d > alcance * 3.2) discard;
  vec2 q = vPx - uAvParalaxe;
  float t = uTime;
  float folego = clamp(uAvVida.y / 4.5, 0.0, 1.0);
  float pulso = 0.82 + 0.12 * folego + 0.06 * sin(t * uPulse);

  float contorno = exp(-max(d, 0.0) / 3.2) * smoothstep(-1.5, 1.0, d);
  float campo = exp(-max(d, 0.0) / (alcance * 0.5));

  float filamentos = 0.0;
  if (d < alcance * 2.4) {
    float subida = t * (24.0 + 70.0 * uRise);
    vec2 s = vec2(q.x / 10.5 + (0.3 + 0.4 * uTurbulence) * sin(q.y / 41.0 + t * 0.5), (q.y + subida) / 78.0);
    float n = uFino > 0.5 ? fbm2(s) : ruido2(s * 1.6);
    float fio = pow(1.0 - abs(n * 2.0 - 1.0), 18.0);
    float traco = smoothstep(0.44, 0.7, ruido2(vec2(q.x / 15.0, (q.y + subida * 1.7) / 26.0)));
    filamentos = fio * traco * exp(-max(d - 1.0, 0.0) / (alcance * 0.75)) * smoothstep(0.5, 3.0, d);
  }
  // Strongest above the chest, where they climb past the shoulders and the hat.
  float y = (q.y - uAvJanela.y) / max(uAvFade.x - uAvJanela.y, 1.0);
  float cima = 1.0 - smoothstep(0.4, 0.95, y);
  float rosto = smoothstep(0.9, 1.3, length((q - uRosto.xy) / max(uRosto.zw * vec2(1.3, 1.15), vec2(1.0))));
  float barra = 1.0 - smoothstep(uAvFade.x, uAvFade.y, q.y);

  vec3 cor = mix(uColour, uFocoCor, clamp(uFocoPeso, 0.0, 1.0) * 0.5);
  float a = (contorno * 0.36 + campo * 0.12 + filamentos * (0.8 + 0.75 * cima)) * pulso * rosto * barra * uAuraForca;
  vec3 c = cor * a + vec3(0.12) * filamentos * a;
  gl_FragColor = vec4(c, a);
}
`;

/**
 * The Seal of the Council engraved on the floor, inside the ring: two circles
 * with a band of ticks, an inner circle and four quadrants, one per element,
 * that turn with the orbit. The quadrant of the element at the front fills
 * with its colour; the rest stays a faint engraving in the aura's colour.
 */
export const RUNA_FRAGMENT = /* glsl */ `
uniform vec4 uAnel;
uniform vec2 uChaoParalaxe;
uniform vec2 uTela;
uniform float uT;
uniform vec3 uCor;
uniform vec4 uAngulos;
uniform vec3 uCores[4];
uniform vec4 uFocos;
uniform float uForca;
varying vec2 vPx;
${RUIDO}
${SILHUETA}

// A line a given number of screen pixels wide, whatever the squash of the floor.
float traco(float d, float px) {
  float f = max(fwidth(d), 1e-5);
  return 1.0 - smoothstep(px * 0.5 * f, (px * 0.5 + 1.0) * f, abs(d));
}
float volta(float a) { return a - 6.28318 * floor((a + 3.14159) / 6.28318); }

void main() {
  vec2 a = (vPx - uChaoParalaxe - uAnel.xy) / uAnel.zw;
  float r = length(a);
  if (r > 0.97) discard;
  float ang = atan(a.y, a.x);
  float linhas = traco(r - 0.88, 1.3) + 0.8 * traco(r - 0.76, 1.0) + 0.7 * traco(r - 0.4, 1.0);
  float marcas = traco((fract(ang * 7.63944 + uAngulos.x * 7.63944) - 0.5) * 0.1309 * r, 1.0) * step(0.77, r) * step(r, 0.87);
  linhas += 0.55 * marcas;
  vec3 sinais = vec3(0.0);
  for (int k = 0; k < 4; k++) {
    float da = volta(ang - uAngulos[k]);
    linhas += 0.6 * traco(volta(ang - uAngulos[k] - 0.785398) * r, 1.0) * step(0.4, r) * step(r, 0.76);
    vec2 c = vec2(cos(uAngulos[k]), sin(uAngulos[k])) * 0.58;
    float sinal = traco(length((a - c) * vec2(1.0, 0.75)) - 0.07, 1.3) + traco(da * r, 1.1) * step(0.4, r) * step(r, 0.505);
    float faixa = smoothstep(0.765, 0.79, r) * (1.0 - smoothstep(0.85, 0.875, r)) * (1.0 - smoothstep(0.3, 0.78, abs(da)));
    float f = uFocos[k];
    sinais += uCores[k] * (sinal * (0.25 + 0.85 * f) + faixa * (0.05 + 0.5 * f));
  }
  float vivo = 0.85 + 0.15 * sin(uT * 1.1 + ang * 3.0);
  vec3 cor = (uCor * linhas * 0.42 * vivo + sinais * 0.78) * uForca;
  if (a.y < 0.0) cor *= 1.0 - corpoCobre(vPx, 0.0);
  cor *= 1.0 - smoothstep(0.9, 0.97, r);
  cor *= 1.0 - smoothstep(uTela.y - 10.0, uTela.y, vPx.y);
  gl_FragColor = vec4(cor, maxc(cor));
}
`;
