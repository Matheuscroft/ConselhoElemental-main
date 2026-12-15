import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import {
  ANEL,
  ROTEIRO,
  pixelRatioMaximo,
  pontoDoAnel,
  quantidadeDeParticulas,
  tabelaDoAnel,
} from '@/lib/cerimonia/nivel';
import {
  EXPLOSAO_VERTEX,
  FAISCAS_VERTEX,
  PARTICULA_FRAGMENT,
  PONTA_VERTEX,
  RAIOS_FRAGMENT,
  RAIOS_VERTEX,
} from './ascensao-shaders';

/**
 * The WebGL half of the level-up (loaded with `import()` only when the
 * ceremony opens, so three never reaches the entry bundle). One transparent
 * canvas over the CSS scene draws, in five draw calls at most: the god rays
 * and the rune ring round the mage (one pass), the burst of sparks (each with a short wand trail), the burst at the ring closing, the
 * sparks off the ring's tip, and the glowing tip.
 *
 * It owns no clock. The component's loop calls `desenhar(ms, fracao)` once per
 * frame, so a hidden tab stops it for free. Buffers are filled once; a frame
 * only writes uniforms.
 */

export interface LayoutDaAscensao {
  /** The viewport, in CSS px. */
  readonly largura: number;
  readonly altura: number;
  /** The XP ring's centre and radii on screen, in CSS px. */
  readonly anel: { readonly x: number; readonly y: number; readonly rx: number; readonly ry: number };
  /** Where the light bursts from during the intro: the mage's centre, in CSS px. */
  readonly mago: { readonly x: number; readonly y: number };
}

export interface OpcoesDaAscensao {
  /** Where the canvas is appended. */
  readonly palco: HTMLElement;
  /** The colour of the element that tints the sparks, as `#rrggbb`. */
  readonly cor: string;
  /** Called if the browser takes the GL context away; the caller falls back to CSS. */
  readonly aoPerder: () => void;
}

export interface CenaDaAscensao {
  medir(layout: LayoutDaAscensao): void;
  /** `ms`: ceremony clock; `fracao`: how full the ring is right now (0..1). */
  desenhar(ms: number, fracao: number): void;
  desmontar(): void;
}

/** How long the sparks of a burst and of the ring may live (ms): past this nothing is left to draw. */
const VIDA_MAXIMA = 1700;

function sementes(quantidade: number): Float32Array {
  const dados = new Float32Array(quantidade * 4);
  for (let i = 0; i < dados.length; i += 1) dados[i] = Math.random();
  return dados;
}

/** Each spark is drawn `passos + 1` times, lagging one step behind the last: the head and a short wand stroke. */
function geometriaComRastro(quantidade: number, passos: number): BufferGeometry {
  const copias = passos + 1;
  const base = sementes(quantidade);
  const dados = new Float32Array(quantidade * copias * 4);
  const rastro = new Float32Array(quantidade * copias);
  for (let c = 0; c < copias; c += 1) {
    dados.set(base, c * base.length);
    rastro.fill(c, c * quantidade, (c + 1) * quantidade);
  }
  const geometria = new BufferGeometry();
  geometria.setAttribute('position', new BufferAttribute(new Float32Array(quantidade * copias * 3), 3));
  geometria.setAttribute('aSeed', new BufferAttribute(dados, 4));
  geometria.setAttribute('aRastro', new BufferAttribute(rastro, 1));
  return geometria;
}

function geometriaDePontos(quantidade: number): BufferGeometry {
  const geometria = new BufferGeometry();
  geometria.setAttribute('position', new BufferAttribute(new Float32Array(quantidade * 3), 3));
  geometria.setAttribute('aSeed', new BufferAttribute(sementes(quantidade), 4));
  return geometria;
}

export function criarCenaDaAscensao(opcoes: OpcoesDaAscensao): CenaDaAscensao | null {
  let renderer: WebGLRenderer;
  const canvas = document.createElement('canvas');
  canvas.className = 'cn-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  try {
    renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }
  renderer.setClearColor(0x000000, 0);
  opcoes.palco.appendChild(canvas);

  const aoPerder = (evento: Event) => {
    evento.preventDefault();
    opcoes.aoPerder();
  };
  canvas.addEventListener('webglcontextlost', aoPerder);

  const largura0 = typeof window === 'undefined' ? 390 : window.innerWidth;
  const total = quantidadeDeParticulas(largura0);
  const nExplosao = Math.round(total * 0.3);
  const nFaiscas = Math.round(total * 0.2);

  const cena = new Scene();
  // The shaders write clip space from CSS px, so the camera is only a formality.
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  // The shaders write sRGB straight to the canvas, so the colour stays as typed (no colour management).
  const hex = Number.parseInt(opcoes.cor.replace('#', ''), 16) || 0xffffff;

  // Uniforms shared by every material, so a frame writes each one once.
  const tela = { value: new Vector2(390, 844) };
  const esc = { value: 1 };
  const tempo = { value: 0 };
  const corU = { value: new Vector3(((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255) };
  const centroMago = { value: new Vector2(195, 350) };
  const centroAnel = { value: new Vector2(195, 600) };
  const raiosAnel = { value: new Vector2(190, 27) };
  const lut = { value: tabelaDoAnel(64) };
  const aditivo = { transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending } as const;

  // The god rays: one quad over the screen.
  const geoRaios = new PlaneGeometry(2, 2);
  const matRaios = new ShaderMaterial({
    ...aditivo,
    vertexShader: RAIOS_VERTEX,
    fragmentShader: RAIOS_FRAGMENT,
    uniforms: { uT: tempo, uTela: tela, uEsc: esc, uCor: corU, uCentro: centroMago, uJanela: { value: new Vector2(ROTEIRO.faixa, ROTEIRO.circulo) } },
  });
  const raios = new Mesh(geoRaios, matRaios);
  raios.frustumCulled = false;

  // The burst on the mage and the burst on the closing ring share their buffers.
  const geoExplosao = geometriaComRastro(nExplosao, 3);
  const alcanceMago = { value: 600 };
  const matExplosao = new ShaderMaterial({
    ...aditivo,
    vertexShader: EXPLOSAO_VERTEX,
    fragmentShader: PARTICULA_FRAGMENT,
    uniforms: { uT: tempo, uTela: tela, uEsc: esc, uCor: corU, uCentro: centroMago, uB: { value: ROTEIRO.faixa }, uAlcance: alcanceMago },
  });
  const explosao = new Points(geoExplosao, matExplosao);
  explosao.frustumCulled = false;

  const pontaDoFecho = { value: new Vector2(195, 600) };
  const matFecho = new ShaderMaterial({
    ...aditivo,
    vertexShader: EXPLOSAO_VERTEX,
    fragmentShader: PARTICULA_FRAGMENT,
    uniforms: { uT: tempo, uTela: tela, uEsc: esc, uCor: corU, uCentro: pontaDoFecho, uB: { value: ANEL.fecha }, uAlcance: { value: 300 } },
  });
  const fecho = new Points(geoExplosao, matFecho);
  fecho.frustumCulled = false;

  // The sparks off the tip of the ring.
  const geoFaiscas = geometriaDePontos(nFaiscas);
  const fracaoU = { value: 0 };
  const velocidade = { value: 0 };
  const ativo = { value: 0 };
  const matFaiscas = new ShaderMaterial({
    ...aditivo,
    vertexShader: FAISCAS_VERTEX,
    fragmentShader: PARTICULA_FRAGMENT,
    uniforms: { uT: tempo, uTela: tela, uEsc: esc, uCor: corU, uCentro: centroAnel, uR: raiosAnel, uLut: lut, uFrac: fracaoU, uVel: velocidade, uAtivo: ativo },
  });
  const faiscas = new Points(geoFaiscas, matFaiscas);
  faiscas.frustumCulled = false;

  // The glowing tip.
  const geoPonta = new BufferGeometry();
  geoPonta.setAttribute('position', new BufferAttribute(new Float32Array(3), 3));
  const ponta = { value: new Vector2(195, 600) };
  const tamPonta = { value: 30 };
  const intensidade = { value: 0 };
  const matPonta = new ShaderMaterial({
    ...aditivo,
    vertexShader: PONTA_VERTEX,
    fragmentShader: PARTICULA_FRAGMENT,
    uniforms: { uTela: tela, uEsc: esc, uCor: corU, uPonta: ponta, uTam: tamPonta, uIntens: intensidade },
  });
  const ladoPonta = new Points(geoPonta, matPonta);
  ladoPonta.frustumCulled = false;

  // Back to front.
  raios.renderOrder = 0;
  explosao.renderOrder = 1;
  faiscas.renderOrder = 2;
  fecho.renderOrder = 3;
  ladoPonta.renderOrder = 4;
  cena.add(raios, explosao, faiscas, fecho, ladoPonta);

  const reutilizado = { x: 0, y: 0 };
  let vivo = true;
  let anteriorMs = 0;
  let anteriorFracao = 0;

  const medir = (layout: LayoutDaAscensao) => {
    if (!vivo || layout.largura <= 0 || layout.altura <= 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, pixelRatioMaximo(layout.largura));
    renderer.setPixelRatio(dpr);
    renderer.setSize(layout.largura, layout.altura, false);
    tela.value.set(layout.largura, layout.altura);
    esc.value = dpr;
    centroMago.value.set(layout.mago.x, layout.mago.y);
    centroAnel.value.set(layout.anel.x, layout.anel.y);
    raiosAnel.value.set(layout.anel.rx, layout.anel.ry);
    alcanceMago.value = Math.max(layout.largura, layout.altura) * 0.8;
    pontoDoAnel(lut.value, 1, reutilizado);
    pontaDoFecho.value.set(layout.anel.x + reutilizado.x * layout.anel.rx, layout.anel.y + reutilizado.y * layout.anel.ry);
  };

  const desenhar = (ms: number, fracao: number) => {
    if (!vivo) return;
    tempo.value = ms;

    raios.visible = ms >= ROTEIRO.faixa && ms <= ROTEIRO.circulo;
    explosao.visible = ms >= ROTEIRO.faixa && ms <= ROTEIRO.faixa + VIDA_MAXIMA;
    fecho.visible = ms >= ANEL.fecha && ms <= ANEL.fecha + VIDA_MAXIMA;

    // The ring runs from the wipe until the second fill ends; the tip and its sparks live there.
    const noAnel = ms >= ROTEIRO.circulo && ms <= ROTEIRO.resultado + VIDA_MAXIMA;
    const passo = ms - anteriorMs;
    if (passo > 0 && passo < 200) {
      const v = (fracao - anteriorFracao) / (passo / 1000);
      // The restart from zero is a jump, not a speed.
      if (v > -2) velocidade.value += (Math.max(0, v) - velocidade.value) * 0.25;
    }
    anteriorMs = ms;
    anteriorFracao = fracao;
    fracaoU.value = fracao;
    ativo.value = noAnel ? Math.min(1, velocidade.value * 3.5) * (ms < ROTEIRO.resultado ? 1 : 0) : 0;
    faiscas.visible = noAnel && ms < ROTEIRO.resultado + VIDA_MAXIMA;

    // The tip: runs round the ring while it fills, flares at the front as it closes.
    const emMovimento = ms >= ROTEIRO.circulo && ms < ROTEIRO.resultado;
    if (emMovimento) {
      pontoDoAnel(lut.value, fracao, reutilizado);
      ponta.value.set(centroAnel.value.x + reutilizado.x * raiosAnel.value.x, centroAnel.value.y + reutilizado.y * raiosAnel.value.y);
      const depois = ms - ANEL.fecha;
      if (depois < 0) {
        intensidade.value = Math.min(1, (ms - ROTEIRO.circulo) / 200);
        tamPonta.value = 30 + 6 * Math.sin(ms * 0.025);
      } else if (depois < 600) {
        intensidade.value = Math.max(0, 1 - depois / 600) * 1.6;
        tamPonta.value = 30 + 60 * Math.min(1, depois / 220);
      } else {
        intensidade.value = ms >= ANEL.recomeca ? 1 : 0;
        tamPonta.value = 30;
      }
    } else {
      intensidade.value = 0;
    }
    ladoPonta.visible = intensidade.value > 0;
    renderer.render(cena, camera);
  };

  const desmontar = () => {
    if (!vivo) return;
    vivo = false;
    canvas.removeEventListener('webglcontextlost', aoPerder);
    geoRaios.dispose();
    geoExplosao.dispose();
    geoFaiscas.dispose();
    geoPonta.dispose();
    matRaios.dispose();
    matExplosao.dispose();
    matFecho.dispose();
    matFaiscas.dispose();
    matPonta.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };

  return { medir, desenhar, desmontar };
}
