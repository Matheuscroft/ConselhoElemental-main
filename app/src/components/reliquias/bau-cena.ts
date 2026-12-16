import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  CustomBlending,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Points,
  Scene,
  ShaderMaterial,
} from 'three';
import { pixelRatioMaximo } from '@/lib/cerimonia/nivel';
import { AURA } from '@/lib/design/palette';
import { DURATION } from '@/lib/motion/motion';
import type { Reliquia } from '@/lib/ofensiva/reliquias';
import { criarBau } from './bau';
import { criarRenderer, giroInicial, iluminar } from './luzes';
import { criarMateriais, soltar, sorte } from './oficina';
import { criarReliquia } from './pecas';
import { TEMPOS } from './tempos';

/**
 * The opening of the chest, in one canvas over the whole moment. The component says which phase it is in and
 * owns the clock's loop; everything here is a function of the time since the phase began, so a dropped frame
 * never changes where anything ends up.
 *
 * The camera looks straight ahead and the pieces are tilted instead, so a point on the screen and a point of
 * the scene's middle plane are the same thing: the chest leaves from its place over the week and the relic
 * lands on its place on the shelf.
 */

export type FaseDoBau = 'chega' | 'espera' | 'abre' | 'mostra' | 'guarda';
export interface Lugar { readonly x: number; readonly y: number; readonly largura: number }
export interface CenaDoBau {
  /** Resolves once every shader is ready and drawn once, so nothing stops when a light or a relic first appears. */
  readonly pronta: Promise<void>;
  fase(nova: FaseDoBau, alvo?: Lugar | null): void;
  desenhar(agora: number): void;
  dispose(): void;
}
export interface OpcoesDoBau {
  readonly palco: HTMLElement;
  readonly reliquia: Reliquia;
  /** Where the small chest is on the screen; null makes it rise from below. */
  readonly de: Lugar | null;
  readonly aoPerder: () => void;
}

const FOV = 30, DISTANCIA = 10;
const ALTURA_DO_MUNDO = 2 * Math.tan((FOV * Math.PI) / 360) * DISTANCIA;
/** Width of the chest in its own units, rings included. */
const LARGURA_DO_BAU = 2.3;
/** How small the chest gets once the relic is out: the relic is the one to look at. */
const ENCOLHE = 0.76;

const c01 = (v: number) => Math.min(1, Math.max(0, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const suave = (t: number) => { const k = c01(t); return k * k * (3 - 2 * k); };
const saida = (t: number) => 1 - (1 - c01(t)) ** 3;
/** A spring from 0 to 1 that overshoots and settles; `t` in seconds. */
const mola = (t: number, freq: number, freio: number) => (t <= 0 ? 0 : 1 - Math.exp(-freio * t) * Math.cos(2 * Math.PI * freq * t));

const RUIDO = /* glsl */ `
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ruido(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }`;
const PLANO = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

/** The column of light out of the chest: soft at its sides, streaked, fading upwards. */
const FEIXE = /* glsl */ `
precision mediump float;
uniform float uT; uniform float uForca; uniform vec3 uCor; varying vec2 vUv; varying float vBorda;
${RUIDO}
void main() {
  float sobe = vUv.y;
  float riscos = 0.55 + 0.75 * ruido(vec2(vUv.x * 22.0 + uT * 0.25, sobe * 1.3 - uT * 0.9)) * ruido(vec2(vUv.x * 9.0 - uT * 0.17, uT * 0.2));
  float a = pow(1.0 - sobe, 1.35) * smoothstep(0.0, 0.05, sobe) * pow(vBorda, 1.7) * riscos * uForca;
  vec3 c = mix(vec3(1.0, 0.93, 0.76), uCor, smoothstep(0.02, 0.6, sobe));
  a = min(a, 0.8);
  gl_FragColor = vec4(c * a, a * 0.7);
}`;
const FEIXE_VERTEX = /* glsl */ `
varying vec2 vUv; varying float vBorda;
void main() { vUv = uv; vec4 p = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal); vBorda = abs(dot(n, normalize(-p.xyz))); gl_Position = projectionMatrix * p; }`;

/** The glory behind the relic: slow rays in a soft disc. */
const GLORIA = /* glsl */ `
precision mediump float;
uniform float uT; uniform float uForca; uniform vec3 uCor; varying vec2 vUv;
${RUIDO}
void main() {
  vec2 p = vUv * 2.0 - 1.0; float r = length(p), a = atan(p.y, p.x);
  float raios = ruido(vec2(a * 5.1 + uT * 0.12 + 20.0, uT * 0.1)) * ruido(vec2(a * 11.0 - uT * 0.2 + 60.0, 3.0));
  // The angle wraps at ±π: fade the rays there so no seam shows.
  raios *= smoothstep(0.0, 0.5, 3.14159 - abs(a));
  float disco = pow(max(0.0, 1.0 - r), 2.1);
  float f = (disco * 0.62 + raios * smoothstep(1.0, 0.15, r) * smoothstep(0.05, 0.3, r) * 1.15) * uForca;
  vec3 c = mix(vec3(1.0, 0.94, 0.80), uCor, smoothstep(0.0, 0.5, r));
  gl_FragColor = vec4(c * f, f * 0.4);
}`;

/** A plain glow, also used flat as the seam of light under the lid. */
const CLARAO = /* glsl */ `
precision mediump float;
uniform float uForca; uniform vec3 uCor; uniform vec2 uForma; varying vec2 vUv;
void main() {
  vec2 p = abs(vUv * 2.0 - 1.0); float r = length(vec2(pow(p.x, uForma.x), p.y * uForma.y));
  // It covers more than it adds and never gets to 1: the core stays coloured instead of burning out to white.
  float f = 0.86 * (1.0 - exp(-1.25 * pow(max(0.0, 1.0 - r), 2.4) * uForca));
  gl_FragColor = vec4(mix(uCor, vec3(1.0, 0.95, 0.80), 0.75 * f) * f, f * 0.82);
}`;
/** What grounds the chest: a soft dark ellipse with a ring of light on it. */
const CHAO = /* glsl */ `
precision mediump float;
uniform float uForca; uniform float uLuz; uniform vec3 uCor; varying vec2 vUv;
void main() {
  float r = length(vUv * 2.0 - 1.0);
  float s = pow(max(0.0, 1.0 - r), 1.4) * 0.85 * uForca;
  float l = pow(max(0.0, 1.0 - r), 2.0) * uLuz;
  gl_FragColor = vec4(uCor * l, min(1.0, s + l * 0.2));
}`;

const FAISCAS_VERTEX = /* glsl */ `
attribute vec4 aSorte; attribute float aTipo;
uniform float uAbriu; uniform float uT; uniform float uPonto; uniform float uMostra; uniform vec3 uBoca; uniform vec3 uCentro;
varying float vVida; varying float vQuente; varying float vGiro;
void main() {
  vec3 p = vec3(0.0); float vida = 0.0, tam = 1.0;
  vQuente = aSorte.w; vGiro = aSorte.x * 6.28 + uT * (aSorte.y - 0.5) * 3.0;
  if (aTipo < 0.5) {
    // The burst: up out of the mouth and down again.
    float t = uAbriu - aSorte.w * 0.16, dura = 1.1 + aSorte.z * 1.3, f = t / dura;
    if (t > 0.0 && f < 1.0) {
      float ang = aSorte.x * 6.2832, lado = (0.35 + aSorte.y * 1.25);
      float freio = (1.0 - exp(-2.1 * t)) / 2.1;
      p = uBoca + vec3(cos(ang) * lado * freio * 1.7, (3.4 + aSorte.z * 3.4) * freio - 0.95 * t * t, sin(ang) * lado * freio * 0.8 + 0.2);
      vida = (1.0 - f * f); tam = 0.6 + aSorte.y;
    }
  } else if (uMostra > 0.0) {
    // Motes circling the relic.
    float ang = aSorte.x * 6.2832 + uT * (0.25 + aSorte.y * 0.4), r = 0.75 + aSorte.z * 0.65;
    p = uCentro + vec3(cos(ang) * r, (aSorte.w - 0.5) * 2.3 + sin(uT * 0.7 + aSorte.x * 9.0) * 0.16, sin(ang) * r * 0.6);
    vida = uMostra * (0.35 + 0.65 * pow(0.5 + 0.5 * sin(uT * (1.4 + aSorte.y * 2.0) + aSorte.z * 20.0), 2.0)); tam = 0.4 + 0.5 * aSorte.y;
  }
  vVida = vida;
  vec4 m = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * m;
  gl_PointSize = vida > 0.001 ? uPonto * tam * (0.4 + 0.6 * vida) : 0.0;
}`;
const FAISCAS = /* glsl */ `
precision mediump float;
uniform vec3 uCor; varying float vVida; varying float vQuente; varying float vGiro;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0; float s = sin(vGiro), k = cos(vGiro); p = mat2(k, -s, s, k) * p;
  float r = length(p), cruz = max(0.0, 1.0 - abs(p.x) * 7.0) * max(0.0, 1.0 - abs(p.y)) + max(0.0, 1.0 - abs(p.y) * 7.0) * max(0.0, 1.0 - abs(p.x));
  float f = (pow(max(0.0, 1.0 - r), 3.0) * 1.1 + cruz * 0.8 * step(0.45, vQuente)) * smoothstep(1.0, 0.7, r) * vVida;
  vec3 c = mix(uCor, vec3(1.0, 0.93, 0.74), vQuente);
  gl_FragColor = vec4(c * f, f * 0.5);
}`;

function nuvem(): BufferGeometry {
  const jorro = 84, soltas = 26, n = jorro + soltas;
  const sortes = new Float32Array(n * 4), tipo = new Float32Array(n);
  for (let i = 0; i < n; i++) { tipo[i] = i < jorro ? 0 : 1; for (let k = 0; k < 4; k++) sortes[i * 4 + k] = sorte(i * 4 + k); }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('aSorte', new BufferAttribute(sortes, 4));
  g.setAttribute('aTipo', new BufferAttribute(tipo, 1));
  return g;
}

export function criarCenaDoBau({ palco, reliquia, de, aoPerder }: OpcoesDoBau): CenaDoBau | null {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none';
  const renderer = criarRenderer(canvas);
  if (!renderer) return null;
  palco.appendChild(canvas);
  const perdeu = (e: Event) => { e.preventDefault(); aoPerder(); };
  canvas.addEventListener('webglcontextlost', perdeu);

  const cena = new Scene(), camera = new PerspectiveCamera(FOV, 1, 0.1, 60);
  camera.position.z = DISTANCIA;
  // The chest is lit by the ofensiva; the element only shows once it opens.
  const luzes = iluminar(cena, renderer, 'fogo');
  const matBau = criarMateriais('fogo'), matReliquia = criarMateriais(reliquia.elemento);
  const bau = criarBau(matBau), peca = criarReliquia(reliquia.id, matReliquia);
  // The shaders below write the screen's values as they are, so their colours skip the linear space the metals use.
  const cor = new Color(AURA[reliquia.elemento]), corDaLuz = cor.clone().convertLinearToSRGB(), brasa = new Color('#ffb35c').convertLinearToSRGB();

  const premult = { transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor } as const;
  const uT = { value: 0 }, uCor = { value: corDaLuz };
  const f = { feixe: { value: 0 }, gloria: { value: 0 }, fresta: { value: 0 }, boca: { value: 0 }, sombra: { value: 0 }, luz: { value: 0 } };
  const mat = {
    feixe: new ShaderMaterial({ vertexShader: FEIXE_VERTEX, fragmentShader: FEIXE, uniforms: { uT, uCor, uForca: f.feixe }, side: DoubleSide, ...premult }),
    gloria: new ShaderMaterial({ vertexShader: PLANO, fragmentShader: GLORIA, uniforms: { uT, uCor, uForca: f.gloria }, ...premult }),
    fresta: new ShaderMaterial({ vertexShader: PLANO, fragmentShader: CLARAO, uniforms: { uCor: { value: brasa }, uForca: f.fresta, uForma: { value: [7, 1] } }, ...premult }),
    boca: new ShaderMaterial({ vertexShader: PLANO, fragmentShader: CLARAO, uniforms: { uCor, uForca: f.boca, uForma: { value: [1.6, 1] } }, ...premult }),
    chao: new ShaderMaterial({ vertexShader: PLANO, fragmentShader: CHAO, uniforms: { uCor, uForca: f.sombra, uLuz: f.luz }, ...premult }),
    faiscas: new ShaderMaterial({
      vertexShader: FAISCAS_VERTEX, fragmentShader: FAISCAS, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending,
      uniforms: { uCor, uT, uAbriu: { value: -1 }, uPonto: { value: 20 }, uMostra: { value: 0 }, uBoca: { value: [0, 0, 0] }, uCentro: { value: [0, 0, 0] } },
    }),
  };
  mat.faiscas.blending = CustomBlending; mat.faiscas.blendSrc = OneFactor; mat.faiscas.blendDst = OneMinusSrcAlphaFactor;

  const quadrado = new PlaneGeometry(1, 1), cone = new CylinderGeometry(1.15, 0.62, 3.6, 40, 1, true), pontos = nuvem();
  cone.translate(0, 1.8, 0);
  const feixe = new Mesh(cone, mat.feixe), gloria = new Mesh(quadrado, mat.gloria), fresta = new Mesh(quadrado, mat.fresta), boca = new Mesh(quadrado, mat.boca), chao = new Mesh(quadrado, mat.chao), faiscas = new Points(pontos, mat.faiscas);
  faiscas.frustumCulled = false;
  gloria.scale.setScalar(5.4); gloria.position.z = -2.2; gloria.renderOrder = -2;
  chao.scale.set(4.4, 3.2, 1); chao.rotation.x = -Math.PI / 2; chao.position.y = 0.005; chao.renderOrder = -1;
  fresta.scale.set(2.35, 0.42, 1); fresta.position.set(0, bau.boca.y + 0.02, 0.76); fresta.renderOrder = 4;
  boca.scale.set(3, 1.5, 1); boca.position.set(0, bau.boca.y - 0.02, 0.1); boca.renderOrder = 3;
  feixe.scale.set(1, 1, 0.72); feixe.position.y = bau.boca.y - 0.06; feixe.renderOrder = 5;
  faiscas.renderOrder = 6;
  const dentro = new PointLight(cor, 0, 5, 1.4); dentro.position.set(0, bau.boca.y + 0.1, 0.1);

  // `corpo` squashes from the feet; `apoio` tilts the chest towards the eye.
  const corpo = new Group(), apoio = new Group(), lugar = new Group();
  corpo.add(bau.grupo);
  apoio.add(corpo, chao, feixe, boca, fresta, dentro);
  apoio.rotation.x = 0.3;
  lugar.add(apoio);
  const relic = new Group(), gira = new Group();
  gira.add(peca.grupo); relic.add(gira); relic.rotation.x = 0.13;
  // Outside the relic: hiding a light with it would change how many there are, and every metal would be compiled again.
  const lume = new PointLight(cor.clone().lerp(new Color('#fff2dc'), 0.5), 0, 7, 1.5);
  cena.add(lugar, gloria, relic, faiscas, lume);

  let W = 1, H = 1, unidade = 1;
  /** Everything that depends on the size of the screen, in world units. */
  const m = { porte: 1, chaoY: 0, baixo: 0, altoDaReliquia: 0, porteDaReliquia: 1, encolhe: ENCOLHE };
  const medir = () => {
    W = Math.max(1, palco.clientWidth); H = Math.max(1, palco.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pixelRatioMaximo(window.innerWidth)));
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    unidade = H / ALTURA_DO_MUNDO;
    const larguraUtil = Math.min(W * 0.66, H * 0.4, 320) / unidade;
    m.porte = larguraUtil / LARGURA_DO_BAU;
    m.chaoY = emMundoY(H * 0.6);
    // A short screen keeps the text where it is, so the open chest and the relic over it take less room.
    const curta = H < 640;
    m.encolhe = curta ? ENCOLHE * 0.88 : ENCOLHE;
    m.baixo = emMundoY(H * (curta ? 0.622 : 0.66));
    m.altoDaReliquia = emMundoY(H * (curta ? 0.225 : 0.265));
    m.porteDaReliquia = Math.min(W * 0.54, H * (curta ? 0.24 : 0.27), 260) / unidade / 2.1;
    mat.faiscas.uniforms.uPonto.value = Math.min(W, 480) * 0.052 * renderer.getPixelRatio();
  };
  const emMundoX = (x: number) => (x - W / 2) / unidade;
  const emMundoY = (y: number) => (H / 2 - y) / unidade;
  medir();
  const observador = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(medir);
  observador?.observe(palco);
  let viva = true;
  const pronta = (renderer.compileAsync(cena, camera) as Promise<unknown>).catch(() => undefined).then(() => {
    if (!viva) return;
    canvas.style.opacity = '0';
    renderer.render(cena, camera);
    relic.visible = false;
    renderer.clear();
    canvas.style.opacity = '';
  });

  let fase: FaseDoBau | null = null, desde = performance.now(), antes = desde, alvo: Lugar | null = null, giro = 0, girava = 0;
  const nasceu = desde;

  return {
    pronta,
    fase(nova, para = null) {
      if (nova === fase) return;
      fase = nova; desde = performance.now(); alvo = para; girava = giro;
    },
    desenhar(agora) {
      if (!fase) return;
      const dt = Math.max(0, agora - desde), t = (agora - nasceu) / 1000, passo = Math.min(0.1, Math.max(0, (agora - antes) / 1000));
      antes = agora; uT.value = t;

      // ----- the chest -----
      let x = 0, y = m.chaoY, porte = m.porte, vira = -0.32, tomba = 0, amassa = 1, aberta = 0, solta = 0, tremor = 0, some = 0;
      let fresta_ = 0, abriu = -1, feixe_ = 0, boca_ = 0, gloria_ = 0, luz_ = 0, mostra = 0;
      if (fase === 'chega') {
        const k = c01(dt / TEMPOS.chega), ida = suave(k);
        const x0 = de ? emMundoX(de.x) : 0, y0 = de ? emMundoY(de.y) : emMundoY(H * 1.25), p0 = de ? de.largura / unidade / LARGURA_DO_BAU : m.porte * 0.6;
        x = mix(x0, 0, ida);
        // An arc: it jumps off the week before it comes down on the ground.
        y = mix(y0, m.chaoY, ida) + Math.sin(k * Math.PI) * 0.9;
        porte = mix(p0, m.porte, saida(k));
        vira = -0.32 + (1 - ida) * Math.PI * 2 * (de ? -1 : 0);
        tomba = Math.sin(k * Math.PI) * 0.22;
      }
      if (fase === 'espera') {
        const s = dt / 1000;
        amassa = 1 - 0.2 * Math.exp(-5.5 * s) * Math.cos(2 * Math.PI * 2.1 * s);
        // Something inside wants out: a short shake, again and again.
        const ciclo = (s + 0.6) % 2.4, pulo = ciclo < 0.62 && s > 1.2 ? Math.sin((ciclo / 0.62) * Math.PI) : 0;
        tremor = pulo * 0.045; y += pulo * 0.05; aberta = pulo * 0.075;
        fresta_ = suave(s / 0.7) * (0.8 + 0.25 * Math.sin(s * 2.4)) + pulo * 0.9;
      }
      const jaAbriu = fase === 'mostra' || fase === 'guarda';
      if (fase === 'abre' || jaAbriu) {
        const ms = fase === 'abre' ? dt : TEMPOS.abre + dt, k = c01(ms / TEMPOS.estoura), s = (ms - TEMPOS.estoura) / 1000;
        // The shake grows, the hasp gives, it crouches...
        tremor = (1 - c01(s * 9)) * k * k * 0.1;
        solta = saida((ms - TEMPOS.trinco) / DURATION.reveal);
        fresta_ = (0.8 + k * 1.2) * (1 - c01(s * 5));
        aberta = k * 0.05;
        const agacha = suave((ms - TEMPOS.estoura + DURATION.feedback) / DURATION.feedback);
        amassa = s < 0 ? 1 - 0.16 * agacha : 1 + 0.2 * Math.exp(-5 * s) * Math.cos(2 * Math.PI * 1.9 * s + 2.4);
        if (s >= 0) {
          // ...and the lid flies open.
          abriu = s;
          aberta = mix(0.05, 1.95, mola(s, 1.15, 5.2));
          boca_ = 0.75 * Math.exp(-3 * s) + 0.62 + 0.06 * Math.sin(t * 3);
          feixe_ = saida(s / 0.16) * (0.95 * Math.exp(-0.9 * s) + 0.36);
          luz_ = 0.5 * saida(s / 0.2);
          gloria_ = suave((s - 0.35) / 0.8) * 0.8;
          mostra = suave((s - 0.8) / 0.8);
          const desce = suave((s - 0.15) / 0.95);
          y = mix(m.chaoY, m.baixo, desce); porte = m.porte * mix(1, m.encolhe, desce); vira = mix(-0.32, 0, desce * 0.6);
        }
      }
      if (fase === 'guarda') { const v = 1 - suave(dt / (TEMPOS.guarda * 0.6)); some = 1 - v; feixe_ *= v; boca_ *= v; gloria_ *= v; luz_ *= v; mostra *= v; }

      const bate = tremor * Math.sin(agora * 0.055);
      lugar.position.set(x + bate * 0.35, y - some * 1.4, 0);
      lugar.scale.setScalar(Math.max(0.0001, porte * (1 - some)));
      apoio.rotation.z = bate * 0.9 + tomba;
      corpo.rotation.y = vira;
      corpo.scale.set(1 + (1 - amassa) * 0.55, amassa, 1 + (1 - amassa) * 0.55);
      fresta.rotation.y = vira; fresta.position.set(Math.sin(vira) * 0.74, bau.boca.y * amassa + 0.02, Math.cos(vira) * 0.74);
      bau.tampa.rotation.x = -aberta;
      bau.trinco.rotation.x = -solta * 1.5;
      f.fresta.value = fresta_ * 2.2; f.feixe.value = feixe_; f.boca.value = boca_; f.gloria.value = gloria_; f.luz.value = luz_;
      f.sombra.value = fase === 'chega' ? suave((dt / TEMPOS.chega - 0.5) * 2) : 1 - some;
      dentro.intensity = boca_ * 6;
      fresta.visible = fresta_ > 0.01; feixe.visible = feixe_ > 0.01; boca.visible = boca_ > 0.01; gloria.visible = gloria_ > 0.01;

      // ----- the relic -----
      const nasce = abriu - 0.14;
      relic.visible = nasce > 0;
      if (nasce > 0) {
        const sobe = saida(nasce / 1.25), cresce = c01(mola(nasce, 0.72, 4.4) * 0.5 + saida(nasce / 0.9) * 0.5);
        const bocaY = m.baixo + bau.boca.y * m.porte * m.encolhe;
        // It leaves the chest spinning and slows to a turn the eye can follow.
        giro = fase === 'guarda' ? girava : giro + passo * (0.5 + 13 * Math.exp(-2.3 * nasce));
        let rx = 0, ry = mix(bocaY, m.altoDaReliquia, sobe) + Math.sin(t * 1.3) * 0.045 * sobe, rp = m.porteDaReliquia * mix(0.16, 1, cresce), rg = giro;
        if (fase === 'guarda' && alvo) {
          const k = c01(dt / TEMPOS.guarda), ida = suave(k), ax = emMundoX(alvo.x), ay = emMundoY(alvo.y);
          const fim = Math.ceil(giro / (Math.PI * 2)) * Math.PI * 2 + giroInicial(reliquia.id);
          rx = mix(0, ax, ida); ry = mix(ry, ay, ida) + Math.sin(k * Math.PI) * 0.55;
          rp = mix(rp, (alvo.largura / unidade) / 2.49, ida) * (1 + 0.14 * Math.sin(Math.min(1, k * 2.4) * Math.PI)); rg = mix(giro, fim, saida(k));
          relic.visible = k < 1;
        }
        relic.position.set(rx, ry, 0.4); relic.scale.setScalar(rp); gira.rotation.y = rg;
        lume.intensity = 6 * sobe; lume.position.set(rx - 0.8, ry + 0.6, 2.4);
        gloria.position.set(rx * 1.22, ry * 1.22, -2.2);
        mat.faiscas.uniforms.uCentro.value = [rx, ry, 0.4];
        for (const p of peca.gira) p.no.rotation[p.eixo] += passo * p.passo;
      }
      mat.faiscas.uniforms.uAbriu.value = abriu;
      mat.faiscas.uniforms.uMostra.value = mostra;
      mat.faiscas.uniforms.uBoca.value = [0, m.chaoY + bau.boca.y * m.porte, 0.2];
      renderer.render(cena, camera);
    },
    dispose() {
      viva = false;
      observador?.disconnect();
      canvas.removeEventListener('webglcontextlost', perdeu);
      soltar(bau.grupo); soltar(peca.grupo);
      matBau.dispose(); matReliquia.dispose(); luzes.dispose();
      Object.values(mat).forEach((x) => x.dispose());
      quadrado.dispose(); cone.dispose(); pontos.dispose();
      renderer.dispose(); renderer.forceContextLoss?.();
      canvas.remove();
    },
  };
}
