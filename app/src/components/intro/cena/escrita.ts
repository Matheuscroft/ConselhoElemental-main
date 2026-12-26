import { CanvasTexture, DoubleSide, Mesh, MeshBasicNodeMaterial, PlaneGeometry, SRGBColorSpace, Vector3, type BufferAttribute, type Object3D } from 'three/webgpu';
import { color, float, mix, mx_fractal_noise_float, smoothstep, texture, uniform, uv } from 'three/tsl';
import type { Animador } from './anima';
import { easeInOutCubic } from './anima';
import { COR } from './paleta';

/**
 * What the book writes about the person, on its empty left page: the name, the place, the moon of the night they
 * were born and their sign. One canvas, one plane that lies on the curve of the open page, and ink that spreads
 * through the grain of the paper as it arrives.
 */
export interface Escrito {
  readonly nome?: string;
  readonly lugar?: string;
  readonly data?: string;
  readonly signo?: string;
  readonly glifo?: string;
  readonly cor?: string;
  /** Moon of that night: lit share (0..1) and whether it was growing. */
  readonly lua?: { readonly fracao: number; readonly crescente: boolean };
}

export interface Escrita {
  /** Redraw the page. Only a line that is new (it was empty) spreads as ink; editing a line changes it in place. */
  escrever(e: Escrito): void;
  dispose(): void;
}

const L = 640, A = 880;
const LARGURA = 0.158, ALTURA = LARGURA * (A / L);
/** Bands of the page (share of the height from the top): each has its own ink. */
const FAIXAS = [0, 0.3, 0.43, 1] as const;

export function criarEscrita(raiz: Object3D, folhaEsquerda: Mesh | undefined, anima: Animador, curva: (x: number) => number): Escrita {
  const tela = document.createElement('canvas');
  tela.width = L; tela.height = A;
  const ctx = tela.getContext('2d')!;
  const tex = new CanvasTexture(tela);
  tex.colorSpace = SRGBColorSpace; tex.anisotropy = 4;
  const tinta = [uniform(0), uniform(0), uniform(0)];
  const mat = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide });
  const t = texture(tex, uv());
  const v = float(1).sub(uv().y);
  const progresso = mix(mix(tinta[0], tinta[1], smoothstep(FAIXAS[1] - 0.005, FAIXAS[1] + 0.005, v)), tinta[2], smoothstep(FAIXAS[2] - 0.005, FAIXAS[2] + 0.005, v));
  const grao = mx_fractal_noise_float(uv().mul(14), 3, 2.0, 0.5).mul(0.5).add(0.5);
  const chega = smoothstep(grao.mul(0.75), grao.mul(0.75).add(0.25), progresso.mul(1.25));
  // tinta fresca brilha em ouro e assenta no sépia
  mat.colorNode = mix(color(COR.ouro), t.rgb, smoothstep(0.55, 1, progresso));
  mat.opacityNode = t.a.mul(chega).mul(0.94);
  const geo = new PlaneGeometry(LARGURA, ALTURA, 24, 1);
  geo.rotateX(-Math.PI / 2);
  const malha = new Mesh(geo, mat);
  malha.name = 'EscritaPagina'; malha.renderOrder = 2; malha.visible = false; malha.frustumCulled = false;
  raiz.add(malha);

  /** Lay the plane on the real page, once, when the book is open. */
  let assentada = false;
  const assentar = () => {
    if (assentada) return;
    assentada = true;
    const centro = new Vector3(-0.107, 0.0253, -0.002);
    if (folhaEsquerda) {
      raiz.updateWorldMatrix(true, true);
      const paraRaiz = raiz.matrixWorld.clone().invert().multiply(folhaEsquerda.matrixWorld);
      const pos = folhaEsquerda.geometry.getAttribute('position') as BufferAttribute;
      const p = new Vector3();
      // a altura do papel longe da curva: o ponto mais alto da folha menos a barriga da página
      let topo = -Infinity;
      for (let i = 0; i < pos.count; i += 1) { p.fromBufferAttribute(pos, i).applyMatrix4(paraRaiz); if (p.y > topo) topo = p.y; }
      if (Number.isFinite(topo)) centro.y = topo - curva(0.107);
    }
    const g = geo.getAttribute('position') as BufferAttribute;
    for (let i = 0; i < g.count; i += 1) g.setY(i, curva(Math.abs(centro.x + g.getX(i))) + 0.0007);
    g.needsUpdate = true;
    malha.position.copy(centro);
  };

  const serifa = (px: number, peso = 500) => `${peso} ${px}px Cinzel, Georgia, serif`;
  const texto = (s: string, y: number, px: number, cor: string, maximo = L - 60) => {
    let corpo = px;
    ctx.font = serifa(corpo);
    while (ctx.measureText(s).width > maximo && corpo > 26) { corpo -= 2; ctx.font = serifa(corpo); }
    ctx.fillStyle = cor;
    ctx.fillText(s, L / 2, y, maximo);
  };
  const desenhar = (e: Escrito) => {
    ctx.clearRect(0, 0, L, A);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    if (e.nome) {
      texto(e.nome, 176, 104, COR.tinta);
      ctx.strokeStyle = 'rgba(121,84,38,.75)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(150, 226); ctx.lineTo(L / 2 - 16, 226); ctx.moveTo(L / 2 + 16, 226); ctx.lineTo(L - 150, 226); ctx.stroke();
      ctx.fillStyle = 'rgba(121,84,38,.9)';
      ctx.beginPath(); ctx.moveTo(L / 2, 216); ctx.lineTo(L / 2 + 9, 226); ctx.lineTo(L / 2, 236); ctx.lineTo(L / 2 - 9, 226); ctx.fill();
    }
    if (e.lugar) texto(e.lugar, 326, 50, '#4a3a2c');
    if (e.lua) {
      const x = L / 2, y = 548, r = 104, k = e.lua.fracao;
      ctx.save(); ctx.translate(x, y); if (!e.lua.crescente) ctx.scale(-1, 1);
      ctx.fillStyle = COR.tinta; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      // a parte acesa: meio disco à direita e o terminador em elipse
      const luz = ctx.createRadialGradient(r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      luz.addColorStop(0, '#fbf3df'); luz.addColorStop(0.7, '#e4d3ab'); luz.addColorStop(1, '#b89a63');
      ctx.fillStyle = luz;
      ctx.beginPath(); ctx.arc(0, 0, r - 5, -Math.PI / 2, Math.PI / 2);
      ctx.ellipse(0, 0, Math.abs(1 - 2 * k) * (r - 5), r - 5, 0, Math.PI / 2, -Math.PI / 2, k < 0.5); ctx.fill();
      // os mares, em aguada sépia, só onde a luz chega
      ctx.save(); ctx.clip(); if (!e.lua.crescente) ctx.scale(-1, 1);
      for (const [mx, my, mr, a] of [[-0.32, -0.34, 0.27, 0.34], [0.12, -0.42, 0.16, 0.26], [0.34, -0.12, 0.2, 0.28], [-0.46, 0.06, 0.24, 0.3], [-0.16, 0.36, 0.17, 0.2], [0.3, 0.44, 0.09, 0.24], [-0.05, 0, 0.11, 0.18]] as const) {
        const m = ctx.createRadialGradient(mx * r, my * r, 0, mx * r, my * r, mr * r);
        m.addColorStop(0, `rgba(96,68,38,${a})`); m.addColorStop(0.65, `rgba(96,68,38,${a * 0.7})`); m.addColorStop(1, 'rgba(96,68,38,0)');
        ctx.fillStyle = m; ctx.fillRect(-r, -r, r * 2, r * 2);
      }
      ctx.restore(); ctx.restore();
      // o anel de graus leva a cor do signo
      ctx.strokeStyle = e.cor ?? 'rgba(121,84,38,.8)'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(x, y, r + 14, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(96,66,30,.85)'; ctx.lineWidth = 3;
      for (let i = 0; i < 12; i += 1) { const a = (i / 12) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * (r + 22), y + Math.sin(a) * (r + 22)); ctx.lineTo(x + Math.cos(a) * (r + 34), y + Math.sin(a) * (r + 34)); ctx.stroke(); }
    }
    if (e.signo) texto(e.signo, 764, 62, COR.tinta);
    if (e.data) texto(e.data, 830, 40, '#4a3a2c');
    tex.needsUpdate = true;
  };

  let antes: Escrito = {};
  return {
    escrever(e) {
      assentar();
      malha.visible = true;
      const novas = [Boolean(e.nome) !== Boolean(antes.nome), Boolean(e.lugar) !== Boolean(antes.lugar), Boolean(e.data) !== Boolean(antes.data) || (Boolean(e.data) && e.data !== antes.data)];
      const tem = [Boolean(e.nome), Boolean(e.lugar), Boolean(e.data)];
      antes = e;
      desenhar(e);
      novas.forEach((nova, i) => {
        if (!nova) return;
        if (!tem[i]) { tinta[i].value = 0; return; }
        void anima.animar({ de: 0, para: 1, duracao: i === 0 ? 0.9 : 1.6, easing: easeInOutCubic, chave: `escrita-${i}`, aplicar: (k) => { tinta[i].value = k; } });
      });
    },
    dispose() { geo.dispose(); mat.dispose(); tex.dispose(); malha.removeFromParent(); },
  };
}
