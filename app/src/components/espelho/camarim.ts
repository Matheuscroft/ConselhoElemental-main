/** O cenário das roupas vivas: o armário forrado de veludo azul, com capitonê e pregos de ouro, a luz de vela, a poeira e as faíscas. */
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DirectionalLight, DoubleSide, Group, Mesh, PerspectiveCamera, PlaneGeometry, PointLight, Points, Scene, ShaderMaterial, WebGLRenderer, type IUniform } from 'three';
import { Bancada, bloco, bola, criarMateriais, criarReflexo, fio, haste, pedraLapidada, soltar, tornoMacio, type P2 } from '@/components/reliquias/oficina';
import { FAISCA_V, POEIRA_V, PONTO_F, sorteados, type Palco } from '@/components/foco/cena-comum';
import type { ElementId } from '@/types';
import { materiaisDoCuidado } from './ferramentas';
import { criarAtelie } from './roupas';

const DEITA = [Math.PI / 2, 0, 0] as const;
const FUNDO_V = `varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
/** Veludo estofado em losangos: cada gomo é uma almofada, com um prego de ouro em cada canto. */
const FUNDO_F = `uniform float uT; uniform vec2 uLuz; varying vec2 vP;
void main(){ vec2 p=vP*vec2(1.5,1.12); vec2 q=vec2(p.x+p.y,p.x-p.y), f=fract(q)-.5; float beira=.5-max(abs(f.x),abs(f.y)); float alto=smoothstep(0.,.42,beira); vec2 n=f*(1.-alto*.65); vec3 N=normalize(vec3((n.x+n.y)*1.25,(n.x-n.y)*1.25,1.)); vec2 d=vP-uLuz; float r2=dot(d*vec2(.72,.5),d*vec2(.72,.5)); vec3 L=normalize(vec3(-d,1.5));
 float luz=max(0.,dot(N,L)), clarao=exp(-r2*1.35); vec3 c=mix(vec3(.006,.011,.036),vec3(.02,.042,.135),alto*.7+.3)*(.35+luz*.9); c+=vec3(.42,.2,.05)*pow(luz,2.2)*clarao*.3*alto; c+=vec3(.03,.07,.24)*pow(1.-N.z,1.4)*(.5+clarao);
 c*=.25+.75*smoothstep(0.,.05,beira);
 vec2 k=fract(q+.5)-.5; float prego=length(vec2(k.x+k.y,k.x-k.y)*vec2(.47,.63)); float ouro=smoothstep(.062,.048,prego); vec2 brilho=vec2(k.x+k.y,k.x-k.y)*.5+vec2(.016,-.016); c=mix(c,vec3(.5,.3,.09)*(.35+clarao)+vec3(1.,.86,.55)*exp(-dot(brilho,brilho)*2600.)*(.4+clarao),ouro);
 c*=mix(.5,1.,smoothstep(-2.3,-.6,vP.y)); gl_FragColor=vec4(c*(.45+.75*clarao),1.);
 #include <colorspace_fragment>
}`;
const PLANO_V = `varying vec2 vP; void main(){ vP=position.xy*2.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const SOMBRA_F = `uniform vec3 uC; uniform float uCheio; varying vec2 vP; void main(){ float d=length(vP); gl_FragColor=vec4(uC,exp(-d*d*2.6)*(1.-smoothstep(.75,1.,d))*uCheio);
 #include <colorspace_fragment>
}`;

export interface MedidasDoCamarim { /** Quanto da cena cabe no palco. */ altura: number; largura: number; /** A altura para onde a câmera olha, e onde fica o chão. */ meio: number; chao: number; /** O topo do armário. */ teto: number }

/** Nulo quando o aparelho não tem WebGL. */
export function criarCamarim(canvas: HTMLCanvasElement, elemento: ElementId, { altura, largura, meio, chao, teto }: MedidasDoCamarim) {
  let renderer: WebGLRenderer;
  try { renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' }); } catch { return null; }
  renderer.setClearColor(0, 0);
  const cena = new Scene(), camera = new PerspectiveCamera(17, 1, .5, 80), materiais = materiaisDoCuidado(criarMateriais(elemento)), reflexo = criarReflexo(renderer, elemento), atelie = criarAtelie(materiais.latao, materiais.madeira), usados: { dispose(): void }[] = [atelie, materiais, reflexo], grupos: Group[] = [];
  cena.environment = reflexo.textura; cena.environmentIntensity = .8;
  const janela = new DirectionalLight('#fff0d8', 2), lua = new DirectionalLight('#8fb2ff', 1.5), vela = new PointLight('#ffbf80', 6, 7, 1.5); janela.position.set(-4, 5, 7); lua.position.set(6, 2.5, 2.4); vela.position.set(0, teto - .5, 1.5); cena.add(janela, lua, vela);
  const u = { uT: { value: 0 }, uPx: { value: 1 }, uOuro: { value: 0 }, uEnergia: { value: .6 }, uIdade: { value: 9 }, uForca: { value: 1 }, uC: { value: new Color('#ffbf6b') }, uD: { value: new Color('#fff4d2') } } satisfies Record<string, IUniform>;
  const pele = (vertexShader: string, fragmentShader: string, soma = false, uniforms: Record<string, IUniform> = u) => { const feita = new ShaderMaterial({ vertexShader, fragmentShader, uniforms, side: DoubleSide, transparent: soma, depthWrite: !soma, ...(soma ? { blending: AdditiveBlending } : {}) }); usados.push(feita); return feita; };

  const veludo = new PlaneGeometry(9, 8), parede = new Mesh(veludo, pele(FUNDO_V, FUNDO_F, false, { uT: u.uT, uLuz: { value: { x: 0, y: meio + .35 } } })); parede.position.z = -.95; cena.add(parede); usados.push(veludo);
  // O teto entalhado, com a pedra no meio, e o piso com a beirada de ouro.
  const b = new Bancada(); b.por('madeira', bloco(9, .5, .5, .02), { em: [0, teto + .27, .5] }).por('madeira', bloco(9, .2, 2.2, .012), { em: [0, chao - .1, .1] });
  for (const [y, z, r] of [[teto + .03, .77, .03], [teto + .4, .77, .02], [chao - .02, 1.2, .034], [chao - .18, 1.2, .026]] as const) b.por('ouro', haste(r, 9, 12), { giro: [0, 0, Math.PI / 2], em: [0, y, z] });
  for (let i = -20; i <= 20; i++) { b.por('ouro', bola(.027), { em: [i * .21, chao - .1, 1.2] }); if (Math.abs(i) > 2) b.por('latao', bola(.02), { em: [i * .21, teto + .2, .77] }); }
  b.por('ouro', pedraLapidada(.16, .05), { giro: DEITA, em: [0, teto + .2, .76] }).por('gema', pedraLapidada(.1, .1), { giro: DEITA, em: [0, teto + .2, .79] });
  for (const l of [1, -1]) b.por('ouro', fio([[l * .16, teto + .2, .79], [l * .3, teto + .32, .79], [l * .5, teto + .26, .79], [l * .56, teto + .13, .79], [l * .45, teto + .1, .79], [l * .42, teto + .18, .79]], .02, 40, false, 8)).por('ouro', bola(.034), { em: [l * .42, teto + .18, .79] });
  const armario = b.montar(materiais); cena.add(armario); grupos.push(armario);
  // As duas colunas acompanham a beira do palco, seja qual for a largura.
  const c = new Bancada(), alto = teto - chao; c.por('madeira', bloco(.4, alto, .5, .02), { em: [0, meio, 0] }).por('pedra', tornoMacio([[.09, chao + .32], [.12, meio - .3], [.115, meio + .4], [.09, teto - .3]] as P2[], 28, 24), { em: [0, 0, .3] });
  for (const [y, r] of [[chao + .1, .17], [chao + .27, .14], [teto - .25, .14], [teto - .08, .17]] as const) c.por('ouro', haste(r, .1, 28), { em: [0, y, .3] });
  const fita: [number, number, number][] = []; for (let i = 0; i <= 70; i++) { const h = i / 70, a = h * Math.PI * 5; fita.push([Math.cos(a) * .122, chao + .34 + h * (alto - .66), .3 + Math.sin(a) * .122]); } c.por('ouro', fio(fita, .013, 120, false, 6));
  const colunas = [c.montar(materiais)]; colunas.push(colunas[0].clone()); cena.add(...colunas); grupos.push(colunas[0]);

  const pontos = (quantos: number, semente: number, vertices: string) => { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(quantos * 3), 3)); g.setAttribute('aG', new BufferAttribute(sorteados(quantos, semente), 4)); const malha = new Points(g, pele(vertices, PONTO_F, true)); malha.frustumCulled = false; malha.renderOrder = 8; cena.add(malha); usados.push(g); return malha; };
  pontos(24, 71, POEIRA_V); const faiscas = pontos(80, 410, FAISCA_V); faiscas.position.set(0, meio, .6);
  const chapa = new PlaneGeometry(1, 1), escuro = new ShaderMaterial({ vertexShader: PLANO_V, fragmentShader: SOMBRA_F, uniforms: { uC: { value: new Color('#02040c') }, uCheio: { value: .8 } }, transparent: true, depthWrite: false }); usados.push(chapa, escuro);

  return {
    cena, materiais, atelie, grupos, usados, u, pele,
    /** Uma sombra macia, para pôr atrás ou debaixo de algo. */
    sombra: (x: number, y: number) => { const malha = new Mesh(chapa, escuro); malha.scale.set(x, y, 1); return malha; },
    /** Um clarão macio, que soma luz. */
    halo: (cor: string, tamanho: number, cheio: number) => { const m = pele(PLANO_V, SOMBRA_F, true, { uC: { value: new Color(cor) }, uCheio: { value: cheio } }), malha = new Mesh(chapa, m); malha.scale.setScalar(tamanho); return malha; },
    medir(larguraDaTela: number, alturaDaTela: number, densidade: number, palco: Palco) {
      renderer.setPixelRatio(densidade); renderer.setSize(larguraDaTela, alturaDaTela, false);
      const escala = Math.min(palco.altura / altura, palco.largura / largura), longe = alturaDaTela / escala / 2 / Math.tan(camera.fov * Math.PI / 360);
      camera.aspect = larguraDaTela / alturaDaTela; camera.position.set(0, meio + longe * .035, longe); camera.near = Math.max(.5, longe - 9); camera.far = longe + 9; camera.lookAt(0, meio, 0);
      camera.setViewOffset(larguraDaTela, alturaDaTela, larguraDaTela / 2 - (palco.x + palco.largura / 2), alturaDaTela / 2 - (palco.y + palco.altura / 2), larguraDaTela, alturaDaTela);
      u.uPx.value = alturaDaTela * densidade / (2 * Math.tan(camera.fov * Math.PI / 360));
      const beira = palco.largura / escala / 2; colunas.forEach((g, i) => { g.position.set((i ? 1 : -1) * (beira - .02), 0, .45); g.scale.setScalar(1); });
    },
    faisca(quanto: number) { u.uIdade.value = 0; u.uForca.value = quanto; },
    pintar(dt: number) { u.uT.value += dt; u.uIdade.value += dt; const t = u.uT.value; vela.intensity = 7 + (dt ? Math.sin(t * 7) * .35 + Math.sin(t * 11.3) * .25 : 0); faiscas.visible = u.uIdade.value < 1.8; renderer.render(cena, camera); },
    soltar() { grupos.forEach(soltar); usados.forEach(item => item.dispose()); renderer.dispose(); renderer.forceContextLoss(); },
  };
}
/** Um pêndulo com atrito: o tecido que fica para trás quando o cabide anda. */
export interface Pendulo { x: number; z: number; vx: number; vz: number }
export const pendulo = (): Pendulo => ({ x: 0, z: 0, vx: 0, vz: 0 });
export function balancar(p: Pendulo, ax: number, az: number, dt: number) {
  if (!dt) { p.x = p.z = p.vx = p.vz = 0; return; }
  p.vx += (-ax - p.x * 34 - p.vx * 2.5) * dt; p.vz += (-az - p.z * 34 - p.vz * 2.5) * dt; p.x = Math.max(-.55, Math.min(.55, p.x + p.vx * dt)); p.z = Math.max(-.4, Math.min(.4, p.z + p.vz * dt));
}
