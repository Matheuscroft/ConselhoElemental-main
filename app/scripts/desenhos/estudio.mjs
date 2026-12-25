/**
 * O estúdio das pedras do Compêndio: cada pedra é uma forma descrita por conta (SDF), iluminada por traçado de caminhos em WebGL e
 * salva com fundo transparente. Nenhuma foto nem arte de terceiros. Só roda na nossa máquina; o app recebe as imagens prontas.
 */
export const VERTICE = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;

/** A luz do estúdio, de dia. Uma peça pode trazer a sua em `ceu`, como a casa à noite. */
const DIA = `
  vec3 c = mix(vec3(.13, .11, .16), vec3(.42, .46, .58), d.y*.5 + .5);
  c += caixaDeLuz(d, vec3(-.6, .8, .55), .8, .88)*vec3(9., 8.5, 7.6);
  c += caixaDeLuz(d, vec3(.95, .15, -.15), .86, .93)*vec3(3.2, 3.9, 5.4);
  c += caixaDeLuz(d, vec3(.25, -.9, .5), .75, .95)*vec3(1.3, .9, .5);
  c += caixaDeLuz(d, vec3(.45, .55, .9), .955, .975)*vec3(4.);
  return c + caixaDeLuz(d, vec3(-.9, -.1, -.5), .9, .95)*vec3(2.4, 2.2, 2.6);
`;

export const fragmento = ({ mapa, material, giro = 'p', passos = 96, saltos = 7, ceu = DIA }) => `#version 300 es
precision highp float; precision highp int;
uniform int quadro; uniform float lado; /* centro e meia-medida do enquadramento */ uniform vec3 moldura; out vec4 saida;
const float PI = 3.14159265;
uint sem;
float rnd(){ sem = sem*747796405u + 2891336453u; uint w = ((sem >> ((sem >> 28) + 4u)) ^ sem)*277803737u; return float((w >> 22) ^ w)/4294967296.; }
vec3 k(float r, float g, float b){ return pow(vec3(r, g, b)/255., vec3(2.2)); }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
vec3 rx(vec3 p, float a){ p.yz = rot(a)*p.yz; return p; }
vec3 ry(vec3 p, float a){ p.xz = rot(a)*p.xz; return p; }
vec3 rz(vec3 p, float a){ p.xy = rot(a)*p.xy; return p; }
float h1(vec3 p){ p = fract(p*.3183099 + .1); p *= 17.; return fract(p.x*p.y*p.z*(p.x + p.y + p.z)); }
vec3 h3(vec3 p){ return fract(sin(vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))))*43758.5453); }
float ruido(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3. - 2.*f);
  return mix(mix(mix(h1(i), h1(i + vec3(1,0,0)), f.x), mix(h1(i + vec3(0,1,0)), h1(i + vec3(1,1,0)), f.x), f.y), mix(mix(h1(i + vec3(0,0,1)), h1(i + vec3(1,0,1)), f.x), mix(h1(i + vec3(0,1,1)), h1(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ return ruido(p)*.5 + ruido(p*2.03 + 7.)*.26 + ruido(p*4.1 + 3.)*.14 + ruido(p*8.3)*.1; }
/** x: distância à célula mais próxima; y: à segunda; z: um número da célula. */
vec3 celulas(vec3 p){ vec3 i = floor(p), f = fract(p); vec3 r = vec3(9., 9., 0.);
  for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) for (int c = -1; c <= 1; c++) { vec3 g = vec3(a, b, c), o = h3(i + g), d = g + o - f; float q = dot(d, d); if (q < r.x) r = vec3(q, r.x, o.x); else if (q < r.y) r.y = q; }
  return vec3(sqrt(r.xy), r.z); }
float smin(float a, float b, float t){ float q = max(t - abs(a - b), 0.)/t; return min(a, b) - q*q*t*.25; }
float smax(float a, float b, float t){ return -smin(-a, -b, t); }
float caixa(vec3 p, vec3 b){ vec3 q = abs(p) - b; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.); }
float capsula(vec3 p, vec3 a, vec3 b, float r, float s){ vec3 pa = p - a, ba = b - a; float t = clamp(dot(pa, ba)/dot(ba, ba), 0., 1.); return length(pa - ba*t) - mix(r, s, t); }
float seixo(vec3 p, vec3 r, float amp, float s){ return ((length(p/r) - 1.)*min(r.x, min(r.y, r.z)) - (ruido(p*1.5 + s) - .5)*amp)*.8; }
vec2 dobra(vec2 p, float n, float f){ float a = atan(p.y, p.x) + f, s = 2.*PI/n; a = mod(a + s*.5, s) - s*.5; return length(p)*vec2(cos(a), sin(a)); }
/** Meia-medida de um hexágono: a maior distância às seis faces. */
float seis(vec2 q){ q = abs(q); return max(q.x, dot(q, vec2(.5, .8660254))); }
float cristal(vec3 p, float r, float h){ float a = seis(p.xz); return max(max(a - r, a*.787 + (p.y - h)*.617), -p.y - .5); }
float prisma(vec3 p, float r, float h){ return max(seis(p.xz) - r, abs(p.y) - h); }
/** Lapidação redonda: mesa, coroa e pavilhão. y é o eixo. */
float brilhante(vec3 p, float funda){
  vec2 a = dobra(p.xz, 8., 0.), b = dobra(p.xz, 8., PI/8.), c = dobra(p.xz, 16., PI/16.);
  float d = max(p.y - .3, length(p.xz) - .995);
  d = max(d, dot(vec2(a.x, p.y) - vec2(1., .03), vec2(.566, .824)));
  d = max(d, dot(vec2(b.x, p.y) - vec2(.78, .165), vec2(.4, .916)));
  d = max(d, dot(vec2(c.x, p.y) - vec2(1., .03), vec2(.67, .742)));
  d = max(d, dot(vec2(a.x, p.y) - vec2(1., -.03), normalize(vec2(funda, -1.))));
  return max(d, dot(vec2(c.x, p.y) - vec2(1., -.03), normalize(vec2(funda*1.07, -1.))));
}
/** Lapidação em degraus, a da esmeralda. */
float degraus(vec3 p, vec2 b, float canto){
  vec2 q = abs(p.xz); float e = max(max(q.x - b.x, q.y - b.y), (q.x + q.y - b.x - b.y + canto)*.7071);
  float d = max(p.y - .3, e);
  d = max(d, dot(vec2(e, p.y - .04), normalize(vec2(1.5, 1.)))); d = max(d, dot(vec2(e + .1, p.y - .17), normalize(vec2(.85, 1.)))); d = max(d, dot(vec2(e + .2, p.y - .25), normalize(vec2(.45, 1.))));
  d = max(d, dot(vec2(e, p.y + .04), normalize(vec2(1.9, -1.)))); d = max(d, dot(vec2(e + .12, p.y + .26), normalize(vec2(1.15, -1.)))); return max(d, dot(vec2(e + .3, p.y + .45), normalize(vec2(.7, -1.))));
}
float cabochao(vec3 p, vec3 r){ return smax((length(p/r) - 1.)*min(r.x, min(r.y, r.z)), -p.z - .12, .12)*.85; }

/** tipo: 0 opaca, 1 transparente, 2 metal. */
struct M { int tipo; vec3 cor; float rug; float luz; vec3 some; float ior; float leite; vec3 dentro; };
vec3 ob(vec3 p){ return ${giro}; }
float forma(vec3 p){ ${mapa} }
float map(vec3 p){ return forma(ob(p)); }
void materia(vec3 p, vec3 n, inout M m){ ${material} }
vec3 normal(vec3 p){ const vec2 e = vec2(1., -1.)*.0009; return normalize(e.xyy*map(p + e.xyy) + e.yyx*map(p + e.yyx) + e.yxy*map(p + e.yxy) + e.xxx*map(p + e.xxx)); }
float caixaDeLuz(vec3 d, vec3 c, float a, float b){ return smoothstep(a, b, dot(d, normalize(c))); }
vec3 ambiente(vec3 d){${ceu}}
vec3 naEsfera(){ float z = rnd()*2. - 1., a = rnd()*2.*PI, r = sqrt(1. - z*z); return vec3(r*cos(a), r*sin(a), z); }
float marcha(vec3 o, vec3 d, float s, float longe){ float t = 0.; for (int i = 0; i < ${passos}; i++) { float q = s*map(o + d*t); if (q < .0006) return t; t += q; if (t > longe) return -1.; } return t; }
void main(){
  sem = uint(gl_FragCoord.x)*1973u + uint(gl_FragCoord.y)*9277u + uint(quadro)*26699u + 1u; rnd(); rnd();
  vec2 uv = (gl_FragCoord.xy + vec2(rnd(), rnd()) - .5)/lado*2. - 1.;
  vec3 o = vec3(0., 0., 7.), d = normalize(vec3(moldura.xy + uv*moldura.z, -7.)), tr = vec3(1.), luz = vec3(0.); bool dentro = false, saiu = false; float alfa = 0.;
  for (int s = 0; s < ${saltos}; s++) {
    float t = marcha(o, d, dentro ? -1. : 1., 11.);
    if (t < 0.) { if (s == 0) break; luz += tr*min(ambiente(d), vec3(9.)); saiu = true; break; }
    alfa = 1.; vec3 p = o + d*t, n = normal(p);
    M m; m.tipo = 0; m.cor = vec3(.5); m.rug = .12; m.luz = 0.; m.some = vec3(0.); m.ior = 1.55; m.leite = 0.; m.dentro = vec3(0.);
    materia(ob(p), n, m);
    // De dentro do cristal, a rocha da base é só um fundo.
    if (dentro && m.tipo != 1) { luz += tr*m.cor*vec3(.5); saiu = true; break; }
    if (m.tipo == 1) {
      if (dentro) { vec3 f = exp(-m.some*t); float turva = 1. - exp(-m.leite*t); luz += tr*f*m.dentro*turva; tr *= f*(1. - turva); }
      vec3 nn = dentro ? -n : n; float r = dentro ? m.ior : 1./m.ior, c = max(0., dot(-d, nn)), f0 = (m.ior - 1.)/(m.ior + 1.); f0 *= f0;
      vec3 q = refract(d, nn, r); float fr = f0 + (1. - f0)*pow(1. - c, 5.);
      if (dot(q, q) < .1 || rnd() < fr) { if (s == 0) tr *= .3; /* o brilho de fora não esconde a cor */ d = reflect(d, nn); o = p + nn*.003; } else { d = normalize(q + naEsfera()*m.rug*.15); o = p - nn*.003; dentro = !dentro; }
    } else if (m.tipo == 2) { d = normalize(reflect(d, n) + naEsfera()*m.rug); if (dot(d, n) < 0.) d = reflect(d, n); tr *= m.cor + (1. - m.cor)*pow(1. - max(0., dot(d, n)), 5.); o = p + n*.003; }
    else {
      float fr = .045 + .955*pow(1. - max(0., dot(-d, n)), 5.)*(1. - m.rug);
      if (rnd() < fr) { d = normalize(reflect(d, n) + naEsfera()*m.rug); if (dot(d, n) < 0.) d = reflect(d, n); }
      else { if (m.luz > 0.) { float fina = 1. - clamp(-map(p - n*.45)/.45, 0., 1.); luz += tr*m.cor*m.luz*(.25 + 1.3*fina); } luz += tr*m.dentro; tr *= m.cor; d = normalize(n + naEsfera()*.999); }
      o = p + n*.003;
    }
    if (max(tr.x, max(tr.y, tr.z)) < .01) break;
  }
  // Luz que ficou presa lá dentro: sem isto, o miolo dos cristais sai preto.
  if (!saiu && alfa > 0.) luz += tr*vec3(.34, .33, .4);
  saida = vec4(min(luz, vec3(6.))*alfa, alfa);
}`;
