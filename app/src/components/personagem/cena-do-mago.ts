import * as THREE from 'three';
import type { Pontos } from '@/lib/personagem/vida';
import type { Retrato } from '@/lib/personagem/retrato';
import { esquecerPulso, registrarPulso, type PulsoDoMago } from '@/lib/personagem/pulso';

/**
 * The living figure: the approved image on a relief mesh that breathes, blinks, looks around and shifts its weight.
 * Loaded on demand (three.js stays out of the first load). It returns the function that takes it all down.
 */
const W = 864, H = 1152;

const vertex = `
  uniform sampler2D relevo; uniform float t, olhar, inclina, pescoco, olhoY, prof;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec2 p = vec2(uv.x * ${W}.0, (1.0 - uv.y) * ${H}.0);
    vec3 pos = position;
    vec4 rv = texture2D(relevo, uv);
    // a real depth map when there is one (a figure's volume, in image pixels), else the silhouette made round
    float z = mix(sqrt(rv.a) * 70.0, rv.r * 120.0, prof);

    float folego = sin(t * 1.45 + 0.35 * sin(t * 0.31));
    float r = folego + 0.18 * sin(t * 2.9);
    float peito = exp(-pow((p.y - 385.0) / 105.0, 2.0)) * (1.0 - smoothstep(70.0, 150.0, abs(p.x - 432.0)));
    pos.x += (p.x - 432.0) * 0.017 * r * peito;
    pos.y += (r * 0.5 + 0.5) * 4.5 * (1.0 - smoothstep(330.0, 640.0, p.y));
    z += r * 8.0 * peito;

    float cabeca = 1.0 - smoothstep(pescoco - 28.0, pescoco + 18.0, p.y);
    float giro = (inclina + sin(t * 0.7) * 0.012) * cabeca;
    vec2 q = p - vec2(432.0, pescoco);
    pos.x += q.x * (cos(giro) - 1.0) - q.y * sin(giro);
    pos.y -= q.x * sin(giro) + q.y * (cos(giro) - 1.0);
    vec2 f = (p - vec2(432.0, olhoY + 10.0)) / vec2(46.0, 62.0);
    float rosto = exp(-dot(f, f));
    pos.x += olhar * 6.0 * rosto + olhar * 3.0 * cabeca;
    z += rosto * 18.0;

    float altura = clamp((1105.0 - p.y) / 900.0, 0.0, 1.0);
    pos.x += (sin(t * 0.37) + 0.35 * sin(t * 0.83)) * 4.5 * altura * altura;

    float braco = smoothstep(95.0, 150.0, abs(p.x - 432.0)) * smoothstep(330.0, 600.0, p.y) * (1.0 - smoothstep(700.0, 900.0, p.y));
    pos.x += sign(p.x - 432.0) * (folego * 1.8 + sin(t * 0.6 + sign(p.x - 432.0)) * 1.2) * braco;

    float barra = smoothstep(640.0, 930.0, p.y) * (1.0 - smoothstep(975.0, 1040.0, p.y));
    float lado = smoothstep(45.0, 130.0, abs(p.x - 432.0));
    pos.x += sin(t * 0.9 + p.y * 0.011 + p.x * 0.004) * 2.8 * barra * lado;

    pos.z = z - 60.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }`;

const fragment = `
  uniform sampler2D mapa, palpebras, relevo; uniform mat3 giroM; uniform float t, piscar, mira, prof, desliza; uniform vec2 olhoE, olhoD; uniform vec4 chama;
  varying vec2 vUv;
  void main() {
    vec2 p = vec2(vUv.x * ${W}.0, (1.0 - vUv.y) * ${H}.0);
    float fogo = smoothstep(chama.x, chama.x + 24.0, p.x) * (1.0 - smoothstep(chama.z - 18.0, chama.z, p.x))
      * smoothstep(chama.y, chama.y + 20.0, p.y) * (1.0 - smoothstep(chama.w - 20.0, chama.w, p.y));
    vec2 onda = vec2(sin(t * 8.0 + p.y * 0.22), sin(t * 11.0 + p.x * 0.18)) * 2.2 * fogo;
    vec2 iris = vec2(0.0);
    for (int i = 0; i < 2; i++) {
      vec2 e = (p - (i == 0 ? olhoE : olhoD)) / vec2(6.5, 3.2);
      iris.x -= mira * 1.7 * (1.0 - smoothstep(0.3, 1.0, length(e)));
    }
    vec4 cor = texture2D(mapa, vec2((p.x + onda.x + iris.x) / ${W}.0, 1.0 - (p.y + onda.y) / ${H}.0));
    for (int i = 0; i < 2; i++) {
      vec2 d = p - (i == 0 ? olhoE : olhoD);
      if (piscar > 0.0 && abs(d.x) < 13.0 && abs(d.y) < 8.0) {
        vec4 pele = texture2D(palpebras, vec2(p.x / ${W}.0, 1.0 - (p.y + (1.0 - piscar) * 10.0 * desliza) / ${H}.0));
        cor.rgb = mix(cor.rgb, pele.rgb, pele.a * mix(piscar, step(-6.0, d.y), desliza));
      }
    }
    if (prof > 0.5) {
      // light from the front-left on the depth's slope: it changes as the figure turns, which is what reads as volume
      vec2 u = vUv; vec2 e = vec2(3.0 / 432.0, 3.0 / 576.0);
      float dx = texture2D(relevo, u + vec2(e.x, 0.0)).r - texture2D(relevo, u - vec2(e.x, 0.0)).r;
      float dy = texture2D(relevo, u + vec2(0.0, e.y)).r - texture2D(relevo, u - vec2(0.0, e.y)).r;
      vec3 n = normalize(vec3(-dx * 120.0 / 12.0, -dy * 120.0 / 12.0, 1.0));
      vec3 luz = normalize(vec3(-0.45, 0.4, 0.8));
      cor.rgb *= 1.0 + 0.55 * (dot(giroM * n, luz) - dot(n, luz));
    }
    cor.rgb *= 1.0 + fogo * (0.16 * sin(t * 9.0 + p.y * 0.2) + 0.09 * sin(t * 23.0 + p.x * 0.3));
    if (cor.a < 0.02) discard;
    gl_FragColor = cor;
  }`;

const tela = (largura: number, altura: number) => {
  const c = document.createElement('canvas');
  c.width = largura; c.height = altura;
  return [c, c.getContext('2d', { willReadFrequently: true })!] as const;
};

const imagem = (url: string) => new Promise<HTMLImageElement>((ok, falha) => {
  const img = new Image();
  img.onload = () => ok(img); img.onerror = falha; img.src = url;
});

/** Closed eyes: a layer with only the eyelids, painted with the skin tone around each eye. */
function palpebrasDe(fonte: CanvasRenderingContext2D, olhos: Pontos['olhos']) {
  const [c, g] = tela(W, H);
  const tom = (x: number, y: number) => {
    const d = fonte.getImageData(x - 3, y - 1, 6, 3).data, m = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) m[k] += d[i + k] / (d.length / 4);
    return `rgb(${m.map(Math.round)})`;
  };
  for (const [x, y] of olhos) {
    const pele = g.createLinearGradient(0, y - 6, 0, y + 6);
    pele.addColorStop(0, tom(Math.round(x), Math.round(y) - 7));
    pele.addColorStop(1, tom(Math.round(x), Math.round(y) + 8));
    g.fillStyle = pele; g.beginPath(); g.ellipse(x, y, 10, 5, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(58,32,24,.9)'; g.lineWidth = 1.5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - 8.5, y + 0.5); g.quadraticCurveTo(x, y + 4.2, x + 8.5, y + 0.5); g.stroke();
  }
  return new THREE.CanvasTexture(c);
}

/** The photo's own closed eyes, in their place. */
function faixaFechada(img: HTMLImageElement, [x, y, w, h]: Retrato['faixa'], nitidez: number) {
  const [c, g] = tela(W * nitidez, H * nitidez);
  g.drawImage(img, x * nitidez, y * nitidez, w * nitidez, h * nitidez);
  return new THREE.CanvasTexture(c);
}

function disco(cores: readonly [number, string][]) {
  const [c, g] = tela(64, 64);
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [ponto, cor] of cores) grad.addColorStop(ponto, cor);
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export async function montarMago(alvo: HTMLElement, camadas: readonly string[], quadro: readonly number[], pontos: Pontos, vivo: () => boolean, foto: Retrato | null = null) {
  const imagens = await Promise.all(camadas.map(imagem)), olhosFechados = foto ? await imagem(foto.fechado) : null;
  if (!vivo()) return () => {};

  // the photo is larger than the drawn images: its texture keeps that sharpness
  const nitidez = foto ? imagens[0].width / W : 1;
  const [composta, cg] = tela(W * nitidez, H * nitidez);
  for (const img of imagens) cg.drawImage(img, 0, 0, composta.width, composta.height);
  const mapa = new THREE.CanvasTexture(composta);
  mapa.colorSpace = THREE.NoColorSpace;
  // relief: the silhouette shrunk and stretched back reads as a rounded volume (no canvas filter, for older iOS)
  const [pequena, pg] = tela(36, 48);
  pg.drawImage(composta, 0, 0, 36, 48);
  const relevo = new THREE.CanvasTexture(pequena);
  const palpebras = foto && olhosFechados ? faixaFechada(olhosFechados, foto.faixa, nitidez) : palpebrasDe(cg, pontos.olhos);
  // the depth map of the base figure (hat or not); the beard layer sits on the same relief
  const base = foto ? null : camadas[0].match(/\/personagem\/(.+)\.webp$/)?.[1];
  const fundo = base ? await imagem(`/personagem/profundidade/${base}.webp`).catch(() => null) : null;
  if (!vivo()) return () => {};
  const perfil = fundo ? new THREE.Texture(fundo) : null;
  if (perfil) { perfil.colorSpace = THREE.NoColorSpace; perfil.needsUpdate = true; }

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.domElement.setAttribute('aria-hidden', 'true');
  const cena = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -2000, 2000);

  const [[ex, ey], [dx, dy]] = pontos.olhos;
  const uniforms = {
    mapa: { value: mapa }, relevo: { value: perfil ?? relevo }, prof: { value: perfil ? 1 : 0 }, giroM: { value: new THREE.Matrix3() }, palpebras: { value: palpebras },
    desliza: { value: foto ? 0 : 1 },
    t: { value: 0 }, piscar: { value: 0 }, olhar: { value: 0 }, inclina: { value: 0 }, mira: { value: 0 },
    pescoco: { value: pontos.pescoco }, olhoY: { value: ey },
    olhoE: { value: new THREE.Vector2(ex, ey) }, olhoD: { value: new THREE.Vector2(dx, dy) },
    chama: { value: new THREE.Vector4(...(pontos.chama ?? [-100, -100, -50, -50])) },
  };
  const material = new THREE.ShaderMaterial({ uniforms, transparent: true, vertexShader: vertex, fragmentShader: fragment });
  const mago = new THREE.Group();
  const malha = new THREE.PlaneGeometry(W, H, 108, 144);
  mago.add(new THREE.Mesh(malha, material));

  const luz = disco([[0, '#fff'], [0.25, pontos.cor], [1, `${pontos.cor}00`]]);
  const brilhos = pontos.brilhos.map(([x, y, tamanho]) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: luz, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
    s.position.set(x - W / 2, H / 2 - y, 90); s.scale.setScalar(tamanho); mago.add(s); return s;
  });
  const sombra = disco([[0, 'rgba(0,0,0,.6)'], [1, 'rgba(0,0,0,0)']]);
  const chaoMaterial = new THREE.MeshBasicMaterial({ map: sombra, transparent: true, depthWrite: false });
  const chaoMalha = new THREE.PlaneGeometry(440, 64);
  const chao = new THREE.Mesh(chaoMalha, chaoMaterial);
  chao.position.set(0, H / 2 - 1100, -80);
  cena.add(chao, mago);

  // the window of the image shown, fitted like the SVG it replaces (xMidYMid meet)
  const [qx, qy, qw, qh] = quadro;
  const ajustar = () => {
    const largura = alvo.clientWidth, altura = alvo.clientHeight;
    if (!largura || !altura) return;
    renderer.setSize(largura, altura, false);
    const escala = Math.min(largura / qw, altura / qh), mx = qx + qw / 2 - W / 2, my = H / 2 - (qy + qh / 2);
    camera.left = mx - largura / escala / 2; camera.right = mx + largura / escala / 2;
    camera.top = my + altura / escala / 2; camera.bottom = my - altura / escala / 2;
    camera.updateProjectionMatrix();
  };
  const observador = new ResizeObserver(ajustar);
  observador.observe(alvo);
  alvo.append(renderer.domElement);
  ajustar();

  const dedo = new THREE.Vector2();
  const mover = (e: PointerEvent) => {
    const r = alvo.getBoundingClientRect();
    dedo.set((e.clientX - r.left) / r.width * 2 - 1, (e.clientY - r.top) / r.height * 2 - 1);
  };
  const soltar = () => dedo.set(0, 0);
  alvo.addEventListener('pointermove', mover);
  alvo.addEventListener('pointerleave', soltar);

  // the creator lets the figure turn wide (there is nothing around it to follow); elsewhere it only leans
  const amplo = !!perfil && alvo.dataset.giro === 'amplo';
  const calmo = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let t = 0, antes = 0, proxima = 2.5, olharAlvo = 0, inclinaAlvo = 0, proximoOlhar = 3;
  // Read by the effects around the figure (the Sanctuary's aura and lights), which live in another context.
  const pulso: PulsoDoMago = { t: 0, giroY: 0 };
  registrarPulso(alvo, pulso);
  const quadroAQuadro = (agora: number) => {
    const passo = antes ? Math.min((agora - antes) / 1000, 0.1) : 0;
    antes = agora;
    if (alvo.closest('[data-motion-paused="true"]')) return;
    if (!calmo) t += passo;
    const d = t - proxima;
    uniforms.t.value = t;
    uniforms.piscar.value = d < 0 ? 0 : d < 0.07 ? d / 0.07 : d < 0.11 ? 1 : d < 0.22 ? 1 - (d - 0.11) / 0.11 : 0;
    if (d >= 0.22) proxima = t + (Math.random() < 0.18 ? 0.15 : 2 + Math.random() * 3.5);
    if (t > proximoOlhar) {
      const olhando = olharAlvo === 0;
      olharAlvo = olhando ? (Math.random() < 0.5 ? -1 : 1) * (0.6 + Math.random() * 0.4) : 0;
      inclinaAlvo = olhando ? olharAlvo * 0.028 : (Math.random() - 0.5) * 0.02;
      proximoOlhar = t + (olhando ? 1.4 + Math.random() : 3.5 + Math.random() * 3);
    }
    // the eyes go first, the head follows
    uniforms.mira.value += (olharAlvo - uniforms.mira.value) * 0.16;
    uniforms.olhar.value += (olharAlvo - uniforms.olhar.value) * 0.028;
    uniforms.inclina.value += (inclinaAlvo - uniforms.inclina.value) * 0.03;
    if (!calmo) {
      mago.rotation.y += (dedo.x * (amplo ? 0.5 : 0.16) + Math.sin(t * 0.29) * 0.02 - mago.rotation.y) * 0.08;
      mago.rotation.x += (dedo.y * 0.06 - mago.rotation.x) * 0.06;
    }
    brilhos.forEach((s, i) => { s.material.opacity = 0.42 + 0.22 * Math.sin(t * (i ? 2.3 : 1.55)); });
    mago.updateMatrixWorld();
    uniforms.giroM.value.setFromMatrix4(mago.matrixWorld);
    pulso.t = t;
    pulso.giroY = mago.rotation.y;
    renderer.render(cena, camera);
  };
  renderer.setAnimationLoop(quadroAQuadro);
  alvo.dataset.vivo = '';

  return () => {
    renderer.setAnimationLoop(null);
    esquecerPulso(alvo);
    observador.disconnect();
    alvo.removeEventListener('pointermove', mover);
    alvo.removeEventListener('pointerleave', soltar);
    delete alvo.dataset.vivo;
    renderer.domElement.remove();
    for (const item of [mapa, relevo, palpebras, ...(perfil ? [perfil] : []), luz, sombra, malha, material, chaoMalha, chaoMaterial, ...brilhos.map((s) => s.material)]) item.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };
}
