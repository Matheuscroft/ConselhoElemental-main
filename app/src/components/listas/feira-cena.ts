/**
 * A banca das Listas, toda feita por código: o toldo listrado, um caixote por corredor, a lousa com o dia da compra, a cesta de vime e o
 * gato da ilha em cima do toldo. Cada item é uma peça de verdade (`mantimentos`): marcar faz a peça voar do caixote para a cesta, desmarcar
 * a traz de volta, e terminar as compras esvazia a cesta em faíscas. O céu segue a hora do aparelho.
 */
import {
  AdditiveBlending, Box3, BufferAttribute, BufferGeometry, CanvasTexture, Color, DirectionalLight, DoubleSide, Group, HemisphereLight, Mesh, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PointLight, Points,
  SRGBColorSpace, Scene, ShaderMaterial, Shape, Vector3, WebGLRenderer, type IUniform, type Material, type Object3D,
} from 'three';
import { Bancada, aro, bloco, bola, criarMateriais, criarReflexo, fio, haste, placaDe, soltar, sorte, torno, tornoMacio } from '@/components/reliquias/oficina';
import { FAISCA_V, PONTO_F, sorteados, suave, type AmpulhetaEmCena, type FeiraEmCena } from '@/components/foco/cena-comum';
import { CEU_V, NUVEM } from '@/components/arcadia/ceu';
import { criarGato } from '@/components/arcadia/gato';
import { Monte, VOLTA, pintada } from '@/components/arcadia/ilha-pecas';
import { ceuDaHora } from '@/lib/arcadia/lugares';
import type { Retrato } from '@/lib/listas/retratos';
import type { ElementId } from '@/types';
import { criarCesta, pilha } from './cesta';
import { Despensa } from './mantimentos';

type Trio = readonly [number, number, number];
/** O que cabe no palco: a banca inteira ou, de perto, a cesta e a lousa. */
const LONGE = { largura: 4.02, altura: 3.74, x: 0, y: 1.6, z: .7 }, PERTO = { largura: 3.1, altura: 1.5, x: -.08, y: .62, z: 1.75 };
const INCLINA = .13;
const CESTA: Trio = [.78, .02, 1.95], LOUSA: Trio = [-1.02, 0, 1.85];
/** Quantas peças cada caixote e a cesta mostram; o resto está na lista. */
const NO_CAIXOTE = 6, NO_LARGO = 8, NA_CESTA = 18;

/** O fundo: o céu da hora, os telhados da vila com janelas acesas e as luzes do varal, tudo fora de foco. */
const FUNDO_F = `uniform float uT,uDia,uTarde,uLargo; varying vec2 vU; ${NUVEM}
float casas(vec2 p,float s,float semente,float base,out float acesa){ float x=p.x*s+semente, i=floor(x), f=fract(x)-.5, n=h(vec2(i,semente)); float parede=base+n*.09, topo=parede+max(0.,.5-abs(f))*(.13+n*.1)*(5.5/s)*2.; float m=smoothstep(topo+.008,topo-.008,p.y);
 vec2 j=vec2((f+.5)*5.,(p.y-base+.2)*s*5.4); vec2 k=fract(j)-.5; float liga=step(.5,h(floor(j)+vec2(i*7.,semente))); acesa=m*liga*smoothstep(.34,.14,max(abs(k.x),abs(k.y)*.8))*step(p.y,parede-.03)*step(.43,p.y); return m; }
void main(){ vec2 p=vec2((vU.x-.5)*uLargo,vU.y); float noite=1.-max(uDia,uTarde*.55); vec3 alto=mix(vec3(.006,.016,.06),vec3(.07,.2,.5),uDia), baixo=mix(vec3(.03,.075,.24),vec3(.36,.58,.86),uDia); alto=mix(alto,vec3(.05,.06,.22),uTarde*.7); baixo=mix(baixo,vec3(.86,.4,.24),uTarde*.8);
 vec3 c=mix(baixo,alto,smoothstep(.42,1.02,p.y)); for(int k=0;k<2;k++){ vec2 g=p*(k==0?34.:62.)+float(k)*13.; vec2 i=floor(g), e=fract(g)-.5; float n=h(i); c+=vec3(.8,.88,1.)*step(.93,n)*exp(-dot(e,e)*46.)*(.5+.5*sin(uT*(1.+n*2.)+n*80.))*noite*smoothstep(.55,.8,p.y); }
 float n=fb(vec2(p.x*2.2+uT*.012,p.y*5.)); c=mix(c,mix(vec3(.09,.15,.34),vec3(.95,.97,1.),uDia)+vec3(.4,.14,.02)*uTarde,smoothstep(.52,.82,n)*smoothstep(.5,.75,p.y)*.55);
 float a1,a2; float m1=casas(p,9.5,3.,.47,a1), m2=casas(p,6.6,11.,.36,a2); vec3 longe=mix(vec3(.022,.05,.15),vec3(.34,.48,.72),uDia), perto=mix(vec3(.012,.028,.09),vec3(.2,.3,.52),uDia); longe=mix(longe,vec3(.34,.17,.26),uTarde*.6); perto=mix(perto,vec3(.15,.08,.17),uTarde*.6);
 vec3 lume=vec3(1.,.62,.24)*(1.05-uDia*.85); c=mix(c,longe,m1); c+=lume*a1*.5; c=mix(c,perto,m2*(.96)); c=mix(c,perto+lume,a2*m2*.8);
 for(int k=0;k<9;k++){ float f=float(k)/8., x=(f-.5)*uLargo*1.15, y=.985-.1*(1.-pow(f*2.-1.,2.))+.004*sin(uT*.8+f*9.); float d=length(p-vec2(x,y)); c+=vec3(1.,.66,.3)*(exp(-d*d*2600.)*.9+exp(-d*d*260.)*.2)*(.8+.2*sin(uT*1.7+f*40.))*(1.-uDia*.75); }
 c=mix(c,mix(vec3(.014,.026,.07),vec3(.2,.26,.4),uDia),smoothstep(.36,.2,p.y)); gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
/** O calçamento de pedra da rua. */
const PEDRAS = `vec2 q=vChao*4.6; q.x+=step(1.,mod(floor(q.y),2.))*.5; vec2 cela=floor(q), f=fract(q)-.5; vec2 torto=(vec2(h(cela),h(cela+7.))-.5)*.12; float bloco=max(abs(f.x+torto.x)*1.04,abs(f.y+torto.y)*1.12); float junta=smoothstep(.5,.4,bloco+(rd(vChao*26.)-.5)*.07); vec3 pedra=mix(vec3(.13,.17,.29),vec3(.25,.3,.44),h(cela+3.))*(.86+rd(vChao*17.)*.3); diffuseColor.rgb=mix(vec3(.028,.04,.085),pedra,junta); diffuseColor.a*=smoothstep(-3.6,-.9,vChao.y)*smoothstep(4.6,3.1,abs(vChao.x));`;
const HALO_V = `varying vec2 vU; void main(){ vU=uv; vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.); m.xy+=(uv-.5)*1.5; gl_Position=projectionMatrix*m; }`;
const HALO_F = `uniform float uLume; varying vec2 vU; void main(){ float d=length(vU*2.-1.); gl_FragColor=vec4(vec3(1.,.58,.22),(exp(-d*d*7.)-.001)*uLume*smoothstep(1.,.7,d)); }`;

/** O toldo: gomos azuis e creme que descem, dobram na frente e terminam em bicos redondos com fio de ouro. */
function toldo(): BufferGeometry {
  const monte = new Monte(), LISTRAS = 13, largo = 3.96, passo = largo / LISTRAS, AZUL = '#2450b2', CREME = '#f4e8cc', RAMPA = .8;
  const cai = (v: number, u: number): [number, number] => {
    if (v <= RAMPA) { const t = v / RAMPA; return [3.02 - t * .4 - Math.sin(t * Math.PI) * .05 + Math.sin(u * Math.PI) * .018 * Math.sin(t * Math.PI), -.62 + t * 1.74]; }
    const t = (v - RAMPA) / (1 - RAMPA), fundo = .1 + .16 * Math.sqrt(Math.max(0, 1 - (u * 2 - 1) ** 2)); return [2.62 - t * fundo, 1.12 + Math.sin(t * Math.PI * .5) * .035];
  };
  for (let i = 0; i < LISTRAS; i++) {
    const nu = 10, nv = 20, x0 = -largo / 2 + i * passo, pos: number[] = [], indice: number[] = [], beira: Trio[] = [];
    for (let v = 0; v <= nv; v++) for (let u = 0; u <= nu; u++) { const [y, z] = cai(v / nv, u / nu); pos.push(x0 + u / nu * passo, y, z); if (v === nv) beira.push([x0 + u / nu * passo, y, z + .004]); }
    for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) { const a = v * (nu + 1) + u; indice.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2); }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setIndex(indice); g.computeVertexNormals();
    monte.por(pintada(g, i % 2 ? CREME : AZUL, .05)).por(pintada(fio(beira, .012, 18, false, 6), '#f0b95a', 0));
  }
  return monte.fechar();
}
/** Um caixote de ripas, com palha no fundo. Mede 1 de largura; a origem é o meio do fundo. */
function caixote(): BufferGeometry {
  const monte = new Monte(), ripa = (w: number, h: number, d: number, em: Trio, tom: number) => monte.por(pintada(bloco(w, h, d, .008), ['#b98045', '#a86f38', '#c58d52'][tom % 3], .16), { em });
  for (const y of [.065, .165, .265]) { ripa(1, .082, .026, [0, y, .27], Math.round(y * 30)); ripa(1, .082, .026, [0, y, -.27], Math.round(y * 20)); for (const l of [-1, 1]) ripa(.026, .082, .52, [l * .487, y, 0], Math.round(y * 40)); }
  for (const l of [-1, 1]) for (const z of [-.245, .245]) ripa(.045, .3, .045, [l * .465, .16, z], 1);
  monte.por(pintada(bloco(.96, .03, .53, .006), '#5a3a1c', .1), { em: [0, .02, 0] });
  for (let i = 0; i < 90; i++) { const x = (sorte(i) - .5) * .88, z = (sorte(i + 200) - .5) * .44, a = sorte(i + 400) * VOLTA, l = .05 + sorte(i + 600) * .05, y = .13 + sorte(i + 800) * .05; monte.por(pintada(fio([[x - Math.cos(a) * l, y, z - Math.sin(a) * l * .7], [x, y + .025, z], [x + Math.cos(a) * l, y, z + Math.sin(a) * l * .7]], .006, 4, false, 4), i % 3 ? '#dcb35e' : '#c4963f', .1)); }
  return monte.fechar();
}
/** Onde ficam as peças de um caixote. Com até três produtos, cada um ganha a sua pilha, como numa feira: atrás mais alto, na frente mais baixo. Com mais, uma peça de cada. */
function casas(larguras: readonly number[], largura: number, teto: number): { em: Trio; tamanho: number }[][] {
  const quantas = larguras.length, util = largura - .1;
  if (quantas <= (largura > 1.3 ? 5 : 3)) return larguras.map((larga, i) => {
    const zona = util / Math.max(1, quantas), tamanho = Math.min(teto, zona * 1.02 / larga), cabem = Math.max(1, Math.min(quantas === 1 ? 4 : 3, Math.floor(zona / (larga * tamanho * .8)))), meio = (i - (quantas - 1) / 2) * zona, passo = cabem < 2 ? 0 : (zona - larga * tamanho) / (cabem - 1);
    const fila = (n: number, y: number, z: number) => Array.from({ length: n }, (_, k) => ({ em: [meio + (k - (n - 1) / 2) * passo, y, z] as Trio, tamanho }));
    return [...fila(cabem, .15, .1), ...fila(Math.max(1, cabem - (cabem > 2 ? 1 : 0)), .28, -.13)];
  });
  const colunas = largura > 1.3 ? Math.min(4, Math.ceil(quantas / 2)) : quantas <= 4 ? 2 : 3, filas = Math.ceil(quantas / colunas), tamanho = Math.min(teto, .5, (largura - .08) * 1.04 / colunas);
  return larguras.map((_, i) => { const fila = Math.floor(i / colunas), nesta = Math.min(colunas, quantas - fila * colunas), x = nesta < 2 ? 0 : ((i % colunas) / (nesta - 1) - .5) * (util - tamanho * .86); return [{ em: [x, .15 + (filas - 1 - fila) * .15, filas === 1 ? -.02 : -.13 + fila * .2] as Trio, tamanho }]; });
}
interface Peca { no: Mesh; casa: Vector3; casaT: number; cesta: Vector3; cestaT: number; vai: number; alvo: number; nasce: number; espera: number; sai: number; pulo: number; caixa: string; semente: number }

/** Nulo quando o aparelho não tem WebGL: quem chama mostra o desenho simples. */
export function montarFeira(canvas: HTMLCanvasElement, elemento: ElementId): AmpulhetaEmCena | null {
  let renderer: WebGLRenderer;
  try { renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' }); } catch { return null; }
  renderer.setClearColor(0, 0); renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const cena = new Scene(), camera = new PerspectiveCamera(20, 1, .5, 60), banca = new Group(), base = criarMateriais(elemento), reflexo = criarReflexo(renderer, elemento), usados: { dispose(): void }[] = [base, reflexo], grupos: Group[] = [], despensa = new Despensa();
  usados.push({ dispose: () => despensa.soltar() }); cena.environment = reflexo.textura; cena.environmentIntensity = .5; cena.add(banca);
  const u = { uT: { value: 0 }, uPx: { value: 1 }, uDia: { value: 0 }, uTarde: { value: 0 }, uLargo: { value: 1 }, uLume: { value: 1 }, uIdade: { value: 9 }, uForca: { value: 1 }, uC: { value: new Color('#ffbf6b') }, uD: { value: new Color('#fff4d2') } } satisfies Record<string, IUniform>;
  const malha = (g: BufferGeometry, m: Material, dono: Object3D, sombra = true) => { const no = new Mesh(g, m); no.castShadow = no.receiveShadow = sombra; dono.add(no); usados.push(g); return no; };
  const metais = (b: Bancada, dono: Object3D) => { const g = b.montar(base); g.traverse(no => { no.castShadow = no.receiveShadow = true; }); grupos.push(g); dono.add(g); return g; };
  const tinta = new MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: 0, side: DoubleSide }); usados.push(tinta);

  // ---------- O fundo e a rua ----------
  const ceu = new ShaderMaterial({ vertexShader: CEU_V, fragmentShader: FUNDO_F, uniforms: u, depthWrite: false }); usados.push(ceu); { const no = malha(new PlaneGeometry(2, 2), ceu, cena, false); no.renderOrder = -10; no.frustumCulled = false; }
  const rua = new MeshStandardMaterial({ color: '#ffffff', roughness: .78, metalness: 0, transparent: true }); usados.push(rua);
  rua.onBeforeCompile = s => { s.vertexShader = `varying vec2 vChao;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvChao=position.xz;'); s.fragmentShader = `varying vec2 vChao; ${NUVEM}\n${s.fragmentShader}`.replace('#include <color_fragment>', PEDRAS); };
  { const no = malha(new PlaneGeometry(10, 9).rotateX(-Math.PI / 2).translate(0, 0, .8), rua, banca); no.castShadow = false; no.renderOrder = -5; }
  const sol = new DirectionalLight('#ffe9c8', 2), contra = new DirectionalLight('#7fa8ff', 1), ar = new HemisphereLight('#a9c4ff', '#4a3a28', .9);
  sol.position.set(-2.6, 4.4, 6.4); sol.target.position.set(0, 1, .7); contra.position.set(3.5, 2.5, -4); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); Object.assign(sol.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.4, near: 1, far: 14 }); sol.shadow.bias = -.0012; sol.shadow.normalBias = .02; sol.shadow.radius = 4; cena.add(sol, sol.target, contra, ar);

  // ---------- A madeira: postes, prateleiras e o balcão ----------
  const obra = new Bancada(), painel = new Monte();
  for (const l of [-1, 1]) {
    obra.por('madeira', bloco(.11, 2.62, .11, .02), { em: [l * 1.83, 1.31, .92] }).por('madeira', bloco(.11, 2.86, .11, .02), { em: [l * 1.83, 1.43, -.5] }).por('madeira', bloco(.08, .08, 1.42, .015), { giro: [.23, 0, 0], em: [l * 1.83, 2.68, .2] });
    obra.por('ouro', haste(.075, .05, 20, .06), { em: [l * 1.83, .06, .92] }).por('madeira', bloco(.06, .5, .06, .012), { giro: [0, 0, l * .75], em: [l * 1.66, 2.4, .92] });
  }
  obra.por('madeira', bloco(3.78, .1, .1, .015), { em: [0, 2.56, .92] }).por('madeira', bloco(3.78, .1, .1, .015), { em: [0, 2.86, -.5] });
  // O balcão, com o painel pintado e a estrela da casa.
  obra.por('madeira', bloco(3.72, .08, .8, .02), { em: [0, .66, .72] }).por('ouro', bloco(3.74, .022, .02, .006), { em: [0, .66, 1.125] });
  for (let i = 0; i < 12; i++) painel.por(pintada(bloco(.292, .58, .04, .01), i % 2 ? '#1d3f8f' : '#224aa3', .1, .22), { em: [-1.65 + i * .3, .33, 1.02] });
  obra.por('ouro', aro(.19, .014, 48), { em: [0, .33, 1.05] }); const estrela = new Shape(); for (let i = 0; i < 16; i++) { const a = i / 16 * VOLTA, r = i % 2 ? .052 : i % 4 ? .1 : .16; estrela[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } estrela.closePath(); obra.por('ouro', placaDe(estrela, .03, .008), { em: [0, .33, 1.055] });
  // O pano de fundo da banca, para os caixotes não ficarem contra o céu.
  painel.por(pintada(bloco(3.6, 2.6, .04, .01), '#12307c', .16, .45), { em: [0, 1.5, -.46] });
  metais(obra, banca); malha(painel.fechar(), tinta, banca);

  // ---------- O toldo ----------
  const pano = new MeshStandardMaterial({ vertexColors: true, roughness: .86, metalness: 0, side: DoubleSide }); usados.push(pano);
  pano.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = `uniform float uT;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat solto=smoothstep(2.64,2.34,position.y); transformed.z+=solto*.05*sin(uT*1.6+position.x*2.4); transformed.y+=.012*sin(uT*1.1+position.x*1.7+position.z*2.)*smoothstep(-.6,.6,position.z);'); };
  // Só recebe: a sombra dele cobriria os caixotes.
  malha(toldo(), pano, banca).castShadow = false;

  // ---------- Os lampiões ----------
  const vela = new MeshStandardMaterial({ color: '#ffe0a3', emissive: '#ff9f3d', emissiveIntensity: 1.8 }), halo = new ShaderMaterial({ vertexShader: HALO_V, fragmentShader: HALO_F, uniforms: u, transparent: true, depthWrite: false, blending: AdditiveBlending }); usados.push(vela, halo);
  const lampioes = [-1, 1].map(l => {
    const no = new Group(), b = new Bancada(); b.por('ouro', fio([[0, 0, 0], [0, -.14, 0]], .008, 2, false, 6)).por('ouro', torno([[0, -.13], [.03, -.14], [.09, -.2], [.1, -.215], [0, -.215]], 24)).por('ouro', torno([[0, -.41], [.05, -.4], [.095, -.375], [.1, -.36], [0, -.36]], 24)); for (let i = 0; i < 6; i++) { const a = i / 6 * VOLTA; b.por('ouro', haste(.006, .15, 6), { em: [Math.cos(a) * .085, -.288, Math.sin(a) * .085] }); }
    metais(b, no); malha(bola(.062), vela, no, false).position.y = -.288; const brilho = malha(new PlaneGeometry(1, 1), halo, no, false); brilho.position.y = -.288; brilho.renderOrder = 6; brilho.frustumCulled = false; const luz = new PointLight('#ffa552', 1, 4.2, 1.6); luz.position.y = -.3; no.add(luz); no.position.set(l * 1.67, 2.5, 1.04); banca.add(no); return { no, luz };
  });

  // ---------- As prateleiras e os caixotes: tantos quantos forem os corredores ----------
  const ripas = caixote(); usados.push(ripas); const estantes = new Group(); banca.add(estantes); let caixas: { id: string; no: Group; largura: number }[] = [], tabuas: Group | null = null;
  const armar = (ids: readonly string[]) => {
    caixas.forEach(caixa => estantes.remove(caixa.no)); caixas = []; if (tabuas) { estantes.remove(tabuas); soltar(tabuas); }
    const filas = ids.length <= 2 ? 1 : ids.length <= 8 ? 2 : 3, porFila = Math.ceil(ids.length / filas), b = new Bancada();
    for (let fila = 0; fila < filas; fila++) {
      const deles = ids.slice(fila * porFila, (fila + 1) * porFila), desce = filas - 1 - fila, y = filas === 1 ? 1.02 : (filas === 3 ? [.7, 1.12, 1.54] : [.72, 1.38])[desce], z = filas === 1 ? .5 : [.76, .26, -.14][desce], largura = Math.min(ids.length === 1 ? 2.5 : 1.68, 3.5 / porFila - .05);
      if (y > .8) b.por('madeira', bloco(3.6, .05, .62, .012), { em: [0, y - .03, z] }).por('ouro', bloco(3.6, .014, .012, .004), { em: [0, y - .03, z + .316] });
      deles.forEach((id, i) => { const no = new Group(); no.position.set((i - (deles.length - 1) / 2) * (largura + .05), y + .03, z); no.rotation.x = .3; const m = new Mesh(ripas, tinta); m.scale.set(largura, 1, 1); m.castShadow = m.receiveShadow = true; no.add(m); estantes.add(no); caixas.push({ id, no, largura }); });
    }
    tabuas = b.montar(base); tabuas.traverse(no => { no.castShadow = no.receiveShadow = true; }); estantes.add(tabuas);
  };

  // ---------- A cesta de vime, com o pano xadrez ----------
  const cesta = new Group(); cesta.position.set(...CESTA); cesta.rotation.y = -.12; banca.add(cesta);
  { const no = criarCesta(tinta, usados); no.traverse(parte => { parte.castShadow = parte.receiveShadow = true; }); cesta.add(no); }

  // ---------- A lousa com o dia ----------
  const lousa = new Group(), quadro = new Bancada(); lousa.position.set(...LOUSA); lousa.rotation.y = .16; banca.add(lousa);
  for (const l of [-1, 1]) quadro.por('madeira', bloco(.05, .98, .04, .01), { giro: [-.16, 0, 0], em: [l * .42, .48, 0] }).por('madeira', bloco(.04, .92, .03, .01), { giro: [.3, 0, 0], em: [l * .4, .44, -.26] });
  quadro.por('madeira', bloco(.89, .06, .05, .012), { giro: [-.16, 0, 0], em: [0, .93, -.073] }).por('madeira', bloco(.89, .06, .05, .012), { giro: [-.16, 0, 0], em: [0, .24, .04] }).por('ouro', bola(.032), { em: [-.42, .985, -.08] }).por('ouro', bola(.032), { em: [.42, .985, -.08] }); metais(quadro, lousa);
  const folha = document.createElement('canvas'); folha.width = 512; folha.height = 400; const lapis = folha.getContext('2d'), giz = new CanvasTexture(folha); giz.colorSpace = SRGBColorSpace; giz.anisotropy = 4;
  const ardosia = new MeshStandardMaterial({ map: giz, emissiveMap: giz, emissive: '#ffffff', emissiveIntensity: .35, roughness: .9 }); usados.push(giz, ardosia); { const no = malha(new PlaneGeometry(.8, .625), ardosia, lousa); no.position.set(0, .585, -.004); no.rotation.x = -.16; no.castShadow = false; }
  let escrito = '';
  const escrever = ([alto, dia]: readonly [string, string]) => {
    if (!lapis) return; const g = lapis, W = 512, H = 400; g.fillStyle = '#1a2a3c'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(200,215,235,${.012 + sorte(i) * .02})`; g.beginPath(); g.ellipse(sorte(i + 9) * W, sorte(i + 19) * H, 30 + sorte(i + 29) * 90, 8 + sorte(i + 39) * 20, sorte(i + 49) - .5, 0, VOLTA); g.fill(); }
    g.strokeStyle = 'rgba(244,232,204,.7)'; g.lineWidth = 4; g.strokeRect(20, 20, W - 40, H - 40); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffd487'; g.font = '500 50px Cinzel, Georgia, serif'; g.fillText(alto, W / 2, 106, W - 80);
    g.fillStyle = '#fbf5e6'; let corpoDaLetra = 108; do { g.font = `600 ${corpoDaLetra}px Cinzel, Georgia, serif`; corpoDaLetra -= 6; } while (g.measureText(dia).width > W - 76 && corpoDaLetra > 40); g.fillText(dia, W / 2, 218);
    // Um risco de giz embaixo, com a estrela.
    g.strokeStyle = 'rgba(255,212,135,.8)'; g.lineWidth = 5; g.lineCap = 'round'; for (const l of [-1, 1]) { g.beginPath(); g.moveTo(W / 2 + l * 34, 318); g.quadraticCurveTo(W / 2 + l * 90, 306, W / 2 + l * 150, 320); g.stroke(); } g.fillStyle = '#ffd487'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * VOLTA - Math.PI / 2, r = i % 2 ? 9 : 21; g.lineTo(W / 2 + Math.cos(a) * r, 316 + Math.sin(a) * r); } g.fill();
    giz.needsUpdate = true;
  };

  // ---------- O gato, em cima do toldo ----------
  const gato = criarGato(tinta, usados); gato.no.scale.setScalar(2.3); gato.no.position.set(1.02, 3.17, -.42); gato.no.rotation.set(.12, -.2, 0); banca.add(gato.no);
  { const g = new Group(); gato.no.add(g); const rabo = new Monte().por(pintada(fio([[.08, -.05, -.1], [.2, -.03, -.12], [.3, .05, -.08], [.33, .15, -.05]], .017, 20, false, 8), '#d98f42', .1)); malha(rabo.fechar(), tinta, g); g.add(malha(tornoMacio([[0, -.09], [.1, -.08], [.12, -.02], [.07, .05], [0, .06]], 24, 12).rotateX(-1.1).translate(0, -.04, -.12) as BufferGeometry, new MeshStandardMaterial({ color: '#e39a4c', roughness: .85 }), g)); }

  // ---------- As faíscas ----------
  const estouro = new BufferGeometry(); estouro.setAttribute('position', new BufferAttribute(new Float32Array(80 * 3), 3)); estouro.setAttribute('aG', new BufferAttribute(sorteados(80, 5), 4)); const brilhos = new ShaderMaterial({ vertexShader: FAISCA_V, fragmentShader: PONTO_F, uniforms: u, transparent: true, depthWrite: false, blending: AdditiveBlending }); usados.push(estouro, brilhos);
  const faiscas = new Points(estouro, brilhos); faiscas.position.set(CESTA[0], .6, CESTA[2]); faiscas.scale.setScalar(.5); faiscas.renderOrder = 8; faiscas.frustumCulled = false; banca.add(faiscas);

  let tela = { largura: 1, altura: 1, palco: { x: 0, y: 0, largura: 1, altura: 1 } }, nitidez = 1, leve = false, soma = 0, vezes = 0, zoom = -1, olha = 0, sono = 0, incha = 0, salto = 0, visto: FeiraEmCena | null = null, chave = '', fonte = false;
  const pecas = new Map<string, Peca>(), medida = new Box3(), ponto = new Vector3(), aux = new Color(), outra = new Color();
  const medidas = new Map<BufferGeometry, { pe: number; larga: number }>(), medir = (g: BufferGeometry) => { let dela = medidas.get(g); if (!dela) { medida.setFromBufferAttribute(g.getAttribute('position') as BufferAttribute); dela = { pe: -medida.min.y, larga: Math.max(.3, medida.max.x - medida.min.x) }; medidas.set(g, dela); } return dela; };
  const arrumar = (feira: FeiraEmCena, seco: boolean) => {
    const ids = feira.caixotes.map(caixa => caixa.id), nova = ids.join(); if (nova !== chave || !caixas.length) { chave = nova; armar(ids.length ? ids : ['', ' ', '  ', '   ']); }
    if (feira.placa.join() !== escrito) { escrito = feira.placa.join(); escrever(feira.placa); }
    const naCesta = feira.caixotes.flatMap(caixa => caixa.itens.filter(item => item.naCesta)).slice(-NA_CESTA), pilhaDela = pilha(naCesta.length), vistos = new Set<string>(); let ordem = 0;
    for (const caixa of feira.caixotes) {
      const dela = caixas.find(outro => outro.id === caixa.id)!, itens = caixa.itens.slice(0, dela.largura > 1.3 ? NO_LARGO : NO_CAIXOTE); dela.no.updateMatrix();
      const lugaresDela = casas(itens.map(item => medir(despensa.pegar(item.retrato as Retrato)).larga), dela.largura, caixas.length > 8 ? .46 : caixas.length > 2 ? .6 : .74);
      for (const item of caixa.itens) {
        const i = itens.indexOf(item), k = naCesta.indexOf(item); if (i < 0 && k < 0) continue;
        const g = despensa.pegar(item.retrato as Retrato), { pe } = medir(g), la = k >= 0 ? pilhaDela[k] : null;
        // A primeira peça é o item; as outras são o resto da pilha, e só encolhem para dentro da cesta junto com ela.
        (lugaresDela[i] ?? [null]).forEach((onde, n) => {
          const id = n ? `${item.id}/${n}` : item.id; vistos.add(id); let peca = pecas.get(id);
          if (!peca) { const no = new Mesh(g, despensa.pele); no.castShadow = no.receiveShadow = true; banca.add(no); peca = { no, casa: new Vector3(), casaT: 0, cesta: new Vector3(), cestaT: 0, vai: item.naCesta ? 1 : 0, alvo: 0, nasce: seco ? 1 : 0, espera: (visto ? 0 : ordem * .02) + n * .05, sai: 0, pulo: 0, caixa: caixa.id, semente: [...id].reduce((soma, letra) => (soma * 31 + letra.charCodeAt(0)) % 997, 7) }; pecas.set(id, peca); }
          ordem++; peca.no.geometry = g; peca.sai = 0; peca.caixa = caixa.id; if (peca.alvo !== +item.naCesta) { peca.alvo = +item.naCesta; peca.espera = Math.max(peca.espera, n * .05); } if (seco) peca.vai = peca.alvo;
          peca.casaT = onde?.tamanho ?? 0; if (onde) peca.casa.set(onde.em[0], onde.em[1] + pe * onde.tamanho, onde.em[2]).applyMatrix4(dela.no.matrix);
          peca.cestaT = n ? 0 : la?.tamanho ?? 0; if (la) peca.cesta.set(CESTA[0] + la.em[0], CESTA[1] + la.em[1] + pe * la.tamanho * .8, CESTA[2] + la.em[2]); else peca.cesta.set(CESTA[0], .35, CESTA[2]);
        });
      }
    }
    for (const [id, peca] of pecas) if (!vistos.has(id) && !peca.sai) { if (seco) { banca.remove(peca.no); pecas.delete(id); } else peca.sai = .001; }
    renderer.shadowMap.needsUpdate = true;
  };
  const mirar = (k: number) => {
    const { largura, altura, palco } = tela, entre = (a: number, b: number) => a + (b - a) * k, escala = Math.min(palco.altura / entre(LONGE.altura, PERTO.altura), palco.largura / entre(LONGE.largura, PERTO.largura)), longe = altura / escala / 2 / Math.tan(camera.fov * Math.PI / 360);
    const x = entre(LONGE.x, PERTO.x), y = entre(LONGE.y, PERTO.y), z = entre(LONGE.z, PERTO.z), sobe = entre(INCLINA, .36); camera.aspect = largura / altura; camera.setViewOffset(largura, altura, largura / 2 - (palco.x + palco.largura / 2), altura / 2 - (palco.y + palco.altura / 2), largura, altura);
    camera.position.set(x, y + Math.sin(sobe) * longe, z + Math.cos(sobe) * longe); camera.lookAt(x, y, z); camera.updateMatrixWorld(); u.uPx.value = altura * nitidez / (2 * Math.tan(camera.fov * Math.PI / 360));
  };
  const cenaViva: AmpulhetaEmCena = {
    medir: (largura, altura, densidade, palco) => { nitidez = densidade; tela = { largura, altura, palco }; renderer.setPixelRatio(leve ? Math.min(1.4, densidade) : densidade); renderer.setSize(largura, altura, false); u.uLargo.value = largura / altura; mirar(Math.max(0, zoom)); },
    virar: aoChegar => { aoChegar?.(); },
    rajada: quanto => { u.uForca.value = quanto; u.uIdade.value = 0; incha = 1; olha = 1; },
    desenhar: (dt, giro, estado) => {
      const feira = estado.feira; if (!feira) return; const seco = dt === 0, ir = (de: number, para: number, r: number) => seco ? para : de + (para - de) * (1 - Math.exp(-dt * r)); u.uT.value += dt; u.uIdade.value += dt; const t = u.uT.value;
      if (!fonte) { fonte = true; void document.fonts?.load('600 40px Cinzel').then(() => { if (visto) { escrever(visto.placa); if (ultimo?.[0] === 0) cenaViva.desenhar(...ultimo); } }, () => {}); }
      ultimo = [dt, giro, estado]; if (feira !== visto) { arrumar(feira, seco); visto = feira; }
      if (!leve && dt && dt < .05) { soma += dt; if (++vezes === 60) { if (soma / vezes > 1 / 42) { leve = true; renderer.setPixelRatio(Math.min(1.4, nitidez)); renderer.setSize(tela.largura, tela.altura, false); } vezes = soma = 0; } }
      const alvo = feira.perto ? 1 : 0; if (zoom < 0) zoom = alvo; if (Math.abs(zoom - alvo) > .001 || seco) { zoom = ir(zoom, alvo, 3); mirar(suave(zoom)); }
      if (feira.salto && feira.salto.n !== salto) { salto = feira.salto.n; for (const peca of pecas.values()) if (peca.caixa === feira.salto.id && peca.alvo === 0) peca.pulo = 1; }
      // As peças: caem no caixote ao chegar, voam para a cesta ao marcar e somem para cima quando a compra termina.
      let mexe = false;
      for (const [id, peca] of pecas) {
        const no = peca.no; if (peca.nasce < 1) { mexe = true; if (seco) peca.nasce = 1; else if (peca.espera > 0) peca.espera -= dt; else peca.nasce = Math.min(1, peca.nasce + dt / .5); }
        if (peca.vai !== peca.alvo) { mexe = true; const antes = peca.vai; if (peca.nasce === 1 && peca.espera > 0 && !seco) peca.espera -= dt; else peca.vai = seco ? peca.alvo : peca.vai < peca.alvo ? Math.min(1, peca.vai + dt / .72) : Math.max(0, peca.vai - dt / .6); if (peca.vai === 1 && antes < 1 && peca.cestaT) incha = 1; olha = Math.max(olha, .6); }
        if (peca.pulo > 0) { mexe = true; peca.pulo = Math.max(0, peca.pulo - dt / .55); }
        if (peca.sai) { mexe = true; peca.sai += dt / .8; if (peca.sai >= 1) { banca.remove(no); pecas.delete(id); continue; } }
        const k = suave(peca.vai), cai = 1 - peca.nasce, quica = Math.abs(Math.sin(peca.nasce * Math.PI * 1.5)) * cai * .3, tamanho = (peca.casaT + (peca.cestaT - peca.casaT) * k) * suave(peca.nasce * 3) * (1 - suave(peca.sai)), vira = (sorte(peca.semente) - .5) * .7;
        ponto.copy(peca.casa).lerp(peca.cesta, k); const arco = Math.sin(peca.vai * Math.PI); no.position.set(ponto.x, ponto.y + arco * .62 + cai * cai * .9 + quica + Math.sin(peca.pulo * Math.PI) * .16 + suave(peca.sai) * 1.1, ponto.z + arco * .5);
        no.rotation.set(.12 * (1 - k) + (sorte(peca.semente + 3) - .5) * .7 * k, vira * (.5 + k * 1.4) + peca.vai * VOLTA * (peca.vai === 1 ? 0 : 1) + peca.sai * 5 + Math.sin(peca.pulo * VOLTA) * .3, (sorte(peca.semente + 5) - .5) * .8 * k); no.scale.setScalar(Math.max(.0001, tamanho)); no.visible = tamanho > .001;
      }
      if (mexe) renderer.shadowMap.needsUpdate = true;
      incha = Math.max(0, incha - dt / .45); const quique = Math.sin(incha * Math.PI * 2) * incha * .06; cesta.scale.set(1 + quique, 1 - quique, 1 + quique);
      banca.rotation.y = Math.max(-.42, Math.min(.42, giro * .7));
      // O gato olha para a cesta quando algo cai nela; sem nada para pegar, cochila.
      olha = Math.max(0, olha - dt / 1.6); const falta = feira.caixotes.some(caixa => caixa.itens.some(item => !item.naCesta)); sono = ir(sono, falta || olha > 0 ? 0 : 1, 1.1); gato.mover(t, sono, -suave(olha * 1.4) * 1.5, seco);
      const { dia, crepusculo } = ceuDaHora(feira.hora); u.uDia.value = dia; u.uTarde.value = crepusculo; const treme = seco ? 1 : 1 + Math.sin(t * 7) * .03 + Math.sin(t * 13) * .02; u.uLume.value = (.85 - dia * .6) * treme; vela.emissiveIntensity = (2 - dia * 1.2) * treme;
      lampioes.forEach(({ no, luz }, i) => { no.rotation.z = seco ? 0 : Math.sin(t * 1.1 + i * 2) * .06; luz.intensity = (3.4 - dia * 2.4) * treme; });
      sol.color.copy(aux.set('#ffe2b8')).lerp(outra.set('#fff6e4'), dia).lerp(outra.set('#ffb27a'), crepusculo * .6); sol.intensity = 1.75 + dia * 1.2; ar.intensity = .75 + dia * .7; ar.color.set('#8fb0f5').lerp(outra.set('#dbe8ff'), dia); contra.intensity = 1.2 - dia * .4;
      faiscas.visible = u.uIdade.value < 1.8; renderer.render(cena, camera);
      const onde = (id: string, x: number, y: number, z: number, dono: Object3D) => { ponto.set(x, y, z).applyMatrix4(dono.matrixWorld).project(camera); feira.lugares.current[id] = { x: (ponto.x + 1) / 2 * tela.largura - tela.palco.x, y: (1 - ponto.y) / 2 * tela.altura - tela.palco.y }; };
      for (const caixa of caixas) if (caixa.id.trim()) onde(caixa.id, 0, .3, 0, caixa.no); onde('cesta', 0, .35, 0, cesta); onde('placa', 0, .55, 0, lousa);
    },
    soltar: () => { grupos.forEach(soltar); if (tabuas) soltar(tabuas); usados.forEach(item => item.dispose()); renderer.dispose(); renderer.forceContextLoss(); },
  };
  let ultimo: Parameters<AmpulhetaEmCena['desenhar']> | null = null;
  return cenaViva;
}
