/**
 * A ilha da Arcádia, viva e toda feita por código: um templo de mármore no meio e um canto para cada tipo de lazer (`lugares.ts`). Ela gira
 * com o dedo; o canto escolhido vem para a frente e ganha vida. Por cima, sete lanternas de papel: acende a de cada dia com lazer. O céu
 * segue a hora do aparelho. `rajada` é o "Feito": os vaga-lumes sobem.
 */
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, DoubleSide, Group, HemisphereLight, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, OctahedronGeometry,
  PCFShadowMap, PerspectiveCamera, PlaneGeometry, PointLight, Points, Quaternion, Scene, ShaderMaterial, Shape, SphereGeometry, Vector3, WebGLRenderer, type IUniform, type Object3D,
} from 'three';
import { Bancada, aro, bloco, bola, criarMateriais, criarReflexo, fio, haste, pedraLapidada, placaDe, por, soltar, sorte, torno, tornoMacio } from '@/components/reliquias/oficina';
import { FAISCA_V, PONTO_F, sorteados, suave, type AmpulhetaEmCena } from '@/components/foco/cena-comum';
import { LUGARES, anguloDoLugar, ceuDaHora, type LugarDaIlha } from '@/lib/arcadia/lugares';
import type { ElementId } from '@/types';
import { LONGE, Monte, RAIO, VOLTA, balao, beiraEm, capim, cesto, chao, coluna, dado, folhagem, gato, barquinho, naAgua, pedra, pintada, rede, rochedo, terreno, tronco, type Tufo } from './ilha-pecas';

/** Quanto da cena cabe no palco. */
const ALTURA = 4.05, LARGURA = 4.3, MEIO = .28, INCLINA = .36, DEITA = [Math.PI / 2, 0, 0] as const;

const CEU_V = `varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,.9999,1.); }`;
const NUVEM = `float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float rd(vec2 x){ vec2 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
float fb(vec2 p){ return rd(p)*.5+rd(p*2.03+7.)*.27+rd(p*4.1+3.)*.15+rd(p*8.3)*.08; }`;
const CEU_F = `uniform float uT,uDia,uTarde,uPasso,uLargo; varying vec2 vU; ${NUVEM}
void main(){ vec2 p=vec2((vU.x-.5)*uLargo,vU.y); vec3 alto=mix(vec3(.004,.012,.045),vec3(.035,.13,.4),uDia), baixo=mix(vec3(.02,.06,.19),vec3(.24,.46,.8),uDia); alto=mix(alto,vec3(.03,.045,.17),uTarde*.7); baixo=mix(baixo,vec3(.78,.32,.18),uTarde*.75);
 vec3 c=mix(baixo,alto,smoothstep(.12,.95,p.y)); vec2 astro=vec2(-uLargo*.36,.62); float d=length(p-astro);
 vec2 g=p*46.; vec2 i=floor(g); float n=h(i); vec2 e=fract(g)-.5-(vec2(h(i+3.),h(i+8.))-.5)*.6; c+=vec3(.75,.85,1.)*step(.93,n)*exp(-dot(e,e)*90.)*(.5+.5*sin(uT*(1.+n*3.)+n*90.))*(1.-uDia)*smoothstep(.25,.6,p.y);
 vec3 luz=mix(vec3(.7,.82,1.),vec3(1.,.86,.6),max(uDia,uTarde)); float disco=smoothstep(.058,.047,d), morde=smoothstep(.06,.054,length(p-astro-vec2(.028,.016)))*(1.-max(uDia,uTarde)); c+=luz*(exp(-d*d*26.)*.3+exp(-d*7.)*.12); c=mix(c,mix(luz,vec3(1.),smoothstep(.055,.0,d)*.6)*1.12,clamp(disco-morde,0.,1.)*.96);
 vec2 v=vec2(p.x*1.7+uT*.01+uPasso*.35,p.y*3.4); float nv=fb(v+fb(v*1.4)*.5), alem=fb(v+vec2(-.07,.1)+fb(v*1.4+vec2(-.07,.1))*.5), cheia=smoothstep(.5,.74,nv)*smoothstep(1.02,.55,p.y)*smoothstep(.1,.35,p.y); vec3 sombra=mix(vec3(.03,.065,.19),vec3(.42,.58,.86),uDia), clara=mix(vec3(.13,.21,.45),vec3(.97,.98,1.),uDia); clara=mix(clara,vec3(1.,.66,.42),uTarde*.75); sombra=mix(sombra,vec3(.36,.2,.34),uTarde*.7); c=mix(c,mix(sombra,clara,clamp(.45+(nv-alem)*4.5,0.,1.)),cheia*(.5+.3*uDia));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
/** O mar de nuvens embaixo: na frente da ponta do rochedo. */
const MAR_F = `uniform float uT,uDia,uTarde,uPasso,uLargo,uPerto; varying vec2 vU; ${NUVEM}
void main(){ vec2 p=vec2((vU.x-.5)*uLargo,vU.y+uPerto*.17); float topo=.0; vec3 c=vec3(0.); float a=0.; for(int k=0;k<3;k++){ float f=float(k); float n=fb(vec2(p.x*(2.6-f*.5)+uT*(.02+f*.012)+uPasso*(.3+f*.28)+f*9.,p.y*4.-uT*.01+f*3.)); topo=.22-f*.062+(n-.5)*.2; float m=smoothstep(topo+.03,topo-.09,p.y); vec3 claro=mix(vec3(.16,.26,.52),vec3(.86,.92,1.),uDia)+vec3(.55,.2,.05)*uTarde, escuro=mix(vec3(.025,.055,.16),vec3(.36,.5,.78),uDia); vec3 q=mix(escuro,claro,smoothstep(-.12,.03,p.y-topo+(n-.5)*.12)*(.55+n*.6)); c=mix(c,q,m); a=max(a,m*(.66+f*.17)); }
 gl_FragColor=vec4(c,a);
 #include <colorspace_fragment>
}`;
const AGUA_V = `attribute vec2 aF; varying vec2 vF; varying vec3 vP; void main(){ vF=aF; vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
/** `vF.x` corre com a água; `vF.y` diz o quanto ela cai. */
const AGUA_F = `uniform float uT,uDia,uVivo; varying vec2 vF; varying vec3 vP; ${NUVEM}
void main(){ float cai=vF.y; vec2 q=vec2(vP.x*vP.z*3.+vP.x*9.-vP.z*7.,vF.x*4.); float n=fb(q*vec2(1.6,.55)+vec2(0.,-uT*(.5+cai*1.6))), m=fb(q*vec2(3.6,1.3)+vec2(3.,-uT*(.9+cai*2.4)));
 vec3 c=mix(vec3(.02,.13,.24),vec3(.06,.36,.52),uDia*.6+.25)*(.8+n*.6); float espuma=smoothstep(.5-cai*.2,.8-cai*.24,m*.6+n*.5); c=mix(c,vec3(.72,.88,1.)*(.62+.4*uDia),espuma*(.3+cai*.6)); c+=vec3(.6,.85,1.)*pow(n,6.)*(1.4+uVivo*2.); float a=(.86-cai*.12)*smoothstep(-1.25,-.35,vP.y);
 gl_FragColor=vec4(c,a);
 #include <colorspace_fragment>
}`;
const TELA_V = `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
/** O filme: um barco atravessa o luar. */
const TELA_F = `uniform float uT,uLigada; varying vec2 vU; ${NUVEM}
void main(){ vec2 p=vU*2.-1.; p.x*=1.5; vec3 c=mix(vec3(.95,.42,.2),vec3(.13,.2,.5),smoothstep(-.1,.9,p.y)); float d=length(p-vec2(.45,.25)); c+=vec3(1.,.85,.6)*(smoothstep(.27,.25,d)+exp(-d*3.)*.4);
 float mar=step(p.y,-.12); float onda=sin(p.y*46.+uT*2.+sin(p.x*7.+uT)*1.6); c=mix(c,vec3(.05,.12,.3)+vec3(1.,.6,.3)*smoothstep(.45,1.,onda)*exp(-abs(p.x-.45)*2.2)*.8,mar);
 vec2 b=p-vec2(mod(uT*.13,3.6)-1.8,-.12+sin(uT*1.5)*.012); float casco=step(abs(b.y+.03),.035)*step(abs(b.x),.17+b.y); float vela=step(0.,b.y)*step(b.y,.42)*step(-.01,b.x)*step(b.x,.23-b.y*.5)+step(.03,b.y)*step(b.y,.36)*step(b.x,-.02)*step(-.16+b.y*.38,b.x); c=mix(c,vec3(.03,.03,.07),clamp(casco,0.,1.)); c=mix(c,vec3(1.,.93,.8),clamp(vela,0.,1.));
 vec3 pano=vec3(.62,.62,.66)*(.75+.25*vU.y); float pisca=.94+.06*sin(uT*23.)*sin(uT*7.); float borda=smoothstep(0.,.05,vU.x)*smoothstep(1.,.95,vU.x)*smoothstep(0.,.07,vU.y)*smoothstep(1.,.93,vU.y);
 gl_FragColor=vec4(mix(pano,c*pisca*1.15,uLigada*borda),1.);
 #include <colorspace_fragment>
}`;
const FEIXE_V = `attribute float aL; varying float vL; varying vec3 vN,vV; void main(){ vL=aL; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; }`;
const FEIXE_F = `uniform float uLigada; varying float vL; void main(){ gl_FragColor=vec4(vec3(1.,.86,.62),(1.-vL*.75)*.13*uLigada); }`;
/** As lanternas de papel, com a letra do dia. */
const LANTERNA_V = `attribute vec3 aDia; uniform float uT; varying vec3 vP,vN,vV; varying vec3 vD; varying float vM; void main(){ vD=aDia; vP=position; vec3 q=position; float b=sin(uT*(.9+aDia.x*.07)+aDia.x*1.9); float g=b*.07; q.xy=mat2(cos(g),-sin(g),sin(g),cos(g))*(q.xy-vec2(0.,.15))+vec2(0.,.15); q.y+=sin(uT*.8+aDia.x*1.3)*.025+aDia.y*.045; vec4 m=modelViewMatrix*instanceMatrix*vec4(q,1.); vN=normalize(normalMatrix*normal); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }`;
const LANTERNA_F = `uniform sampler2D uLetras; uniform float uT,uDia; varying vec3 vP,vN,vV; varying vec3 vD; void main(){ float acesa=vD.y, h=clamp((vP.y+.16)/.32,0.,1.); vec3 n=normalize(vN); float f=clamp(abs(dot(n,normalize(vV))),0.,1.); float aro=smoothstep(.018,.008,abs(abs(vP.y)-.151)); float nervura=.9+.1*cos(atan(vP.z,vP.x)*12.);
 vec3 fria=mix(vec3(.05,.09,.25),vec3(.17,.26,.52),pow(f,1.5))*(.75+.35*h)*(1.+uDia*.25), quente=mix(vec3(1.,.4,.07),vec3(1.,.86,.5),smoothstep(.95,.1,h)*.75+f*.3)*(1.02+.1*sin(uT*5.+vD.x*3.)*sin(uT*8.3+vD.x)); vec3 c=mix(fria,quente,acesa)*nervura; c=mix(c,vec3(.92,.66,.28)*(.55+.7*f),aro);
 vec2 l=vec2(vP.x/.21+.5,vP.y/.21+.5); float letra=vP.z>0.?texture2D(uLetras,vec2((clamp(l.x,0.,1.)+vD.x)/7.,clamp(l.y,0.,1.))).r:0.; c=mix(c,mix(vec3(.95,.97,1.),vec3(.26,.08,.01),acesa),letra*.95); c=mix(c,c+vec3(.5,.34,.1)*aro,vD.z); gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
const BRILHO_V = `attribute vec3 aB; uniform float uPx,uT; varying float vA; void main(){ vA=aB.x; vec3 q=position; q.y+=sin(uT*.8+aB.y*1.3)*.025+aB.x*.045; vec4 m=modelViewMatrix*vec4(q,1.); gl_Position=projectionMatrix*m; gl_PointSize=uPx*.95/-m.z; }`;
const BRILHO_F = `varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(1.,.55,.18,exp(-d*d*4.5)*(1.-smoothstep(.75,1.,d))*.42*vA); }`;
const COMETA_V = `attribute vec3 aB; uniform float uPx; varying float vA; void main(){ float k=aB.x/22.; vA=pow(1.-k,1.6); vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=uPx*(aB.x<.5?.62:.16*(1.-k)+.03)/-m.z; }`;
const COMETA_F = `varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=exp(-d*d*5.)*(1.-smoothstep(.75,1.,d)); gl_FragColor=vec4(mix(vec3(1.,.6,.2),vec3(1.,.96,.8),exp(-d*d*26.)),a*vA*.95); }`;
/** Como a câmera enquadra cada canto: a altura para onde olha, quanto da cena cabe, a inclinação e um giro a mais. */
const QUADROS: Record<LugarDaIlha, { y: number; cabe: number; inclina: number; giro: number }> = {
  jogos: { y: .2, cabe: 1.45, inclina: .42, giro: .1 }, passeios: { y: .27, cabe: 1.75, inclina: .32, giro: .26 }, viagens: { y: .66, cabe: 2.15, inclina: .14, giro: -.1 }, hobbies: { y: .52, cabe: 1.9, inclina: .18, giro: .06 }, telas: { y: .33, cabe: 1.45, inclina: .2, giro: 0 }, ocio: { y: .3, cabe: 1.55, inclina: .22, giro: 0 },
};
/** Vaga-lumes que rondam a ilha à noite. */
const VAGA_V = `attribute vec4 aG; uniform float uT,uPx,uDia; varying float vF; varying float vC; void main(){ float r=.5+aG.x*1.15, a=aG.y+uT*(.05+aG.z*.08); vec3 p=vec3(cos(a)*r+sin(uT*.7+aG.y*9.)*.08,.16+aG.w*.75+sin(uT*(.5+aG.x)+aG.y*7.)*.09,sin(a)*r+cos(uT*.6+aG.z*9.)*.08); vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; vC=aG.w; vF=pow(.5+.5*sin(uT*(1.1+aG.z*1.4)+aG.y*11.),3.)*(1.-uDia*.8); gl_PointSize=uPx*(.055+.03*aG.x)/-m.z; }`;

interface CantoVivo { grupo: Group; mover?: (t: number, vivo: number, dt: number) => void }

/** Só para refazer as imagens de `public/arcadia`: a câmera mira um ponto da ilha, sem nuvens na frente; `solta` tira também o céu e `perto`, o templo. */
export interface Retrato { alvo: readonly [number, number, number]; tamanho: number; inclina: number; solta?: boolean; perto?: boolean }

/** Nulo quando o aparelho não tem WebGL: quem chama mostra o desenho simples. */
export function montarIlha(canvas: HTMLCanvasElement, elemento: ElementId, retrato?: Retrato): AmpulhetaEmCena | null {
  let renderer: WebGLRenderer;
  try { renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' }); } catch { return null; }
  renderer.setClearColor(0, 0); renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const cena = new Scene(), camera = new PerspectiveCamera(18, 1, .5, 80), ilha = new Group(), base = criarMateriais(elemento), reflexo = criarReflexo(renderer, elemento), usados: { dispose(): void }[] = [base, reflexo], grupos: Group[] = [];
  cena.environment = reflexo.textura; cena.environmentIntensity = .6; cena.add(ilha);
  const u = { uT: { value: 0 }, uPx: { value: 1 }, uDia: { value: 0 }, uTarde: { value: 0 }, uPasso: { value: 0 }, uLargo: { value: 1 }, uPerto: { value: 0 }, uVivo: { value: 0 }, uLigada: { value: .45 }, uIdade: { value: 9 }, uForca: { value: 1 }, uC: { value: new Color('#ffbf6b') }, uD: { value: new Color('#fff4d2') }, uLetras: { value: null as unknown } } satisfies Record<string, IUniform>;
  const pele = (vertexShader: string, fragmentShader: string, extra: Partial<{ transparent: boolean; depthWrite: boolean; soma: boolean }> = {}) => { const { soma = false, ...resto } = extra, m = new ShaderMaterial({ vertexShader, fragmentShader, uniforms: u, side: DoubleSide, transparent: soma, depthWrite: !soma, ...(soma ? { blending: AdditiveBlending } : {}), ...resto }); usados.push(m); return m; };
  const tinta = new MeshStandardMaterial({ vertexColors: true, roughness: .88, metalness: 0, side: DoubleSide }), folha = new MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: 0, side: DoubleSide }); usados.push(tinta, folha);
  // O vento passa pelas copas; quanto mais alto, mais elas andam.
  folha.onBeforeCompile = s => { s.uniforms.uT = u.uT; s.vertexShader = `attribute float aVento; uniform float uT;\n${s.vertexShader}`.replace('#include <begin_vertex>', 'vec3 transformed=position; float v=sin(uT*1.1+position.x*3.+position.z*2.)*.6+sin(uT*2.7+position.x*9.)*.25; transformed.x+=v*aVento*.028; transformed.z+=v*aVento*.014;'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);'); };
  const malha = (g: BufferGeometry, m: MeshStandardMaterial | ShaderMaterial, dono: Object3D, sombra: 'faz' | 'recebe' | 'as duas' | '' = 'as duas') => { const no = new Mesh(g, m); no.castShadow = sombra === 'faz' || sombra === 'as duas'; no.receiveShadow = sombra === 'recebe' || sombra === 'as duas'; dono.add(no); usados.push(g); return no; };
  const metais = (b: Bancada, dono: Object3D) => { const g = b.montar(base); g.traverse(no => { if (no instanceof Mesh) no.castShadow = true; }); grupos.push(g); dono.add(g); return g; };

  // O céu e o mar de nuvens cobrem o palco inteiro.
  const chapa = new PlaneGeometry(2, 2), ceu = new Mesh(chapa, pele(CEU_V, CEU_F, { depthWrite: false })), mar = new Mesh(chapa, pele(CEU_V.replace('.9999', '0.'), MAR_F, { transparent: true, depthWrite: false })); usados.push(chapa); (mar.material as ShaderMaterial).depthTest = false;
  ceu.frustumCulled = mar.frustumCulled = false; ceu.renderOrder = -10; mar.renderOrder = 6; cena.add(ceu, mar);
  const sol = new DirectionalLight('#fff0d0', 2), fundo = new DirectionalLight('#7fa8ff', .8), ar = new HemisphereLight('#9dbcff', '#3a3324', .8), braseiro = new PointLight('#ffb060', 1.4, 2.6, 1.6); fundo.position.set(-5, 2, -4); braseiro.position.set(0, .34, 0);
  sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.radius = 3; sol.shadow.bias = -.0006; sol.shadow.normalBias = .012; Object.assign(sol.shadow.camera, { left: -2.1, right: 2.1, top: 2.1, bottom: -2.1, near: 1, far: 12 }); cena.add(sol, sol.target, fundo, ar); ilha.add(braseiro);

  // ---------- O corpo da ilha ----------
  const solo = new Monte().por(terreno()).por(rochedo()), tufos: Tufo[] = [], joias = new Bancada();
  const livre = (x: number, z: number) => { const r = Math.hypot(x, z), { fora, lado } = naAgua(x, z), a = Math.atan2(x, z), canto = Math.abs(((a / (VOLTA / 6)) % 1 + 1.5) % 1 - .5) * r * (VOLTA / 6); return r > .66 && !(fora > .4 && Math.abs(lado) < .42) && canto > .1 && r < beiraEm(a) - .06; };
  for (let i = 0; i < 26; i++) { const a = sorte(i + 60) * VOLTA, r = 1.28 + sorte(i + 61) * .36, x = Math.sin(a) * r, z = Math.cos(a) * r; if (livre(x, z)) solo.por(pedra(.025 + sorte(i + 62) * .05, i), { em: [x, chao(x, z) + .012, z] }); }
  // Os ciprestes ficam entre um canto e outro.
  const cipreste = (a: number, r: number, alto: number) => { const x = Math.sin(a) * r, z = Math.cos(a) * r, y = chao(x, z); solo.por(tronco([[x, y - .02, z], [x, y + .06, z], [x, y + .14, z]], .018)); for (let k = 0; k < 4; k++) tufos.push({ em: [x, y + .1 + alto * (.16 + k * .24), z], raio: [.1 - k * .02, alto * .2, .1 - k * .02], folhas: 150 - k * 24, cor: '#173f33', ponta: '#5f9a5a', tamanho: .03 }); };
  for (let i = 0; i < 6; i++) { const a = (i + .5) * VOLTA / 6; cipreste(a - .06, 1.3, .62 - (i % 3) * .1); if (i !== 1) cipreste(a + .1, 1.42, .44 - (i % 2) * .1); tufos.push({ em: [Math.sin(a + .02) * 1.02, chao(Math.sin(a) * 1.02, Math.cos(a) * 1.02) + .035, Math.cos(a + .02) * 1.02], raio: [.085, .06, .085], folhas: 80, cor: '#2a6a48', ponta: '#a5c662', tamanho: .024 }); }
  // Heras que caem pela beira e os cristais do rochedo.
  for (let i = 0; i < 22; i++) { const a = sorte(i + 200) * VOLTA, r = beiraEm(a) - .02, l = .1 + sorte(i + 201) * .22; tufos.push({ em: [Math.sin(a) * r, -.1 - l * .7, Math.cos(a) * r], raio: [.05, l, .05], folhas: 46, cor: '#1f5238', ponta: '#6fa352', tamanho: .024 }); }
  for (let i = 0; i < 11; i++) { const a = i / 11 * VOLTA + .3, t = .3 + sorte(i + 300) * .45, r = RAIO * (1 - Math.pow(t, 1.25)) * .98, y = -.12 - Math.pow(t, .82) * 1.4; joias.por('gema', pedraLapidada(.035 + sorte(i + 301) * .035, .2 + sorte(i + 302) * .16, 6), { giro: [2.4 + sorte(i) * .5, a, 0], em: [Math.sin(a) * r, y, Math.cos(a) * r] }); }
  // O templo: três degraus, seis colunas, a cúpula de ouro e o braseiro.
  if (!retrato?.perto) {
    for (const [r, y, h] of [[.47, .0, .05], [.43, .05, .04], [.39, .09, .035]] as const) solo.por(pintada(new CylinderGeometry(r, r + .012, h, 60), '#ddd4c2', .06), { em: [0, y + h / 2 - .005, 0] });
    for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * VOLTA; coluna(.033, .46).forEach(g => solo.por(g, { em: [Math.sin(a) * .31, .125, Math.cos(a) * .31] })); }
    solo.por(pintada(torno([[.27, .585], [.36, .585], [.36, .635], [.375, .64], [.375, .665], [.3, .67], [.27, .66]], 60), '#e9e1d0', .05)); joias.por('ouro', tornoMacio([[.335, .665], [.325, .72], [.27, .81], [.17, .885], [.06, .92], [.03, .935]], 60, 30)).por('ouro', aro(.345, .012, 60), { giro: DEITA, em: [0, .668, 0] });
    for (let i = 0; i < 12; i++) { const a = i / 12 * VOLTA; joias.por('latao', fio([[Math.sin(a) * .335, .67, Math.cos(a) * .335], [Math.sin(a) * .275, .812, Math.cos(a) * .275], [Math.sin(a) * .06, .925, Math.cos(a) * .06]], .006, 20, false, 5)); }
    joias.por('ouro', haste(.012, .1, 10), { em: [0, .97, 0] }).por('gema', pedraLapidada(.035, .09), { em: [0, 1.04, 0] }).por('latao', tornoMacio([[.02, .125], [.05, .14], [.03, .19], [.08, .25], [.085, .27]], 28, 20)).por('luz', bola(.055), { em: [0, .285, 0], escala: [1, 1.25, 1] });
  }

  // ---------- Os seis cantos ----------
  const m4 = new Matrix4(), vivos = {} as Record<LugarDaIlha, CantoVivo>, noCanto = (id: LugarDaIlha) => { const a = anguloDoLugar(id), x = Math.sin(a) * LONGE, z = Math.cos(a) * LONGE, y = id === 'passeios' ? 0 : chao(x, z), g = new Group(); g.position.set(x, y, z); g.rotation.y = a; ilha.add(g); m4.makeRotationY(a).setPosition(x, y, z); return { g, monte: new Monte(m4.clone()), folhas: (lista: readonly Tufo[]) => lista.forEach(tufo => { const p = new Vector3(...tufo.em).applyMatrix4(m4.makeRotationY(a).setPosition(x, y, z)); tufos.push({ ...tufo, em: [p.x, p.y, p.z] }); }) }; };

  { // Jogos: a mesa de xadrez, dois bancos e um par de dados.
    const { g, monte } = noCanto('jogos'), topo = .285;
    monte.por(pintada(tornoMacio([[.13, 0], [.12, .03], [.05, .07], [.045, .18], [.08, .23], [.2, .25]], 40, 26), '#d9d0be', .06)).por(pintada(new CylinderGeometry(.235, .225, .035, 56), '#ece4d3', .05), { em: [0, .262, 0] });
    for (let i = 0; i < 64; i++) monte.por(pintada(new CylinderGeometry(.0235, .0235, .008, 4, 1), (i + (i >> 3)) % 2 ? '#1c3f8c' : '#f2e7cf', .05), { giro: [0, Math.PI / 4, 0], em: [((i & 7) - 3.5) * .0335, topo, ((i >> 3) - 3.5) * .0335] });
    for (const l of [1, -1]) monte.por(pintada(tornoMacio([[.075, 0], [.055, .04], [.06, .1], [.085, .13], [.085, .15], [0, .155]], 30, 24), '#cfc5b1', .06), { em: [l * .36, 0, .03] });
    const peao = (claro: boolean, alto: number, x: number, z: number) => { const c = claro ? '#f0c46a' : '#2b58b5'; monte.por(pintada(tornoMacio([[.0125, 0], [.012, .006], [.005, .014], [.0045, alto * .6], [.009, alto * .72], [.0085, alto * .9], [0, alto]], 14, 14), c, .04, .2), { em: [(x - 3.5) * .0335, topo + .004, (z - 3.5) * .0335] }); };
    ([[0, 6], [1, 6], [3, 4], [4, 6], [6, 6], [7, 6]] as const).forEach(([x, z]) => peao(true, .036, x, z)); ([[0, 1], [2, 1], [3, 3], [5, 1], [6, 2], [7, 1]] as const).forEach(([x, z]) => peao(false, .036, x, z)); ([[4, 7, .075], [3, 7, .066], [2, 7, .054], [0, 7, .046]] as const).forEach(([x, z, h]) => peao(true, h, x, z)); ([[4, 0, .075], [3, 0, .066], [5, 0, .054], [7, 0, .046]] as const).forEach(([x, z, h]) => peao(false, h, x, z));
    const cubo = dado(.105), dados = [malha(cubo, tinta, g), malha(cubo, tinta, g)], rei = metais(new Bancada().por('ouro', tornoMacio([[.02, 0], [.018, .01], [.008, .022], [.007, .05], [.015, .062], [.013, .085], [0, .09]], 20, 20)).por('ouro', haste(.0025, .022, 6), { em: [0, .1, 0] }).por('ouro', haste(.0025, .015, 6), { giro: [0, 0, Math.PI / 2], em: [0, .102, 0] }), g);
    solo.levar(monte);
    vivos.jogos = { grupo: g, mover: (t, k) => { dados.forEach((d, i) => { const f = (t * .55 + i * .16) % 1, pula = k * Math.sin(Math.min(1, f * 1.6) * Math.PI) * .34, rola = k * Math.min(1, f * 1.6); d.position.set(i ? .24 : .1, .053 + pula, .33 - i * .05); d.rotation.set(suave(rola) * VOLTA, .5 + i * .9 + suave(rola) * Math.PI, suave(rola) * VOLTA * (i ? 1 : 0)); }); const passo = suave(Math.sin(t * 1.1) * .8 + .5); rei.position.set((4.5 - 3.5) * .0335 - passo * k * .067, topo + .004 + Math.sin(passo * Math.PI) * .05 * k, (4 - 3.5) * .0335); } };
  }
  { // Passeios: a água cai do penhasco, passa por baixo da ponte e some da ilha.
    const { g, monte } = noCanto('passeios');
    for (let i = 0; i < 17; i++) { const lado = (i % 2 ? 1 : -1) * (.17 + sorte(i + 11) * .15), z = -.5 + sorte(i + 12) * .26; monte.por(pedra(.05 + sorte(i + 13) * .07, i + 30, i % 3 ? '#8d8a8e' : '#a39a90'), { em: [lado, .1 + sorte(i + 14) * .3, z] }); }
    for (let i = 0; i < 16; i++) { const a = i / 16 * VOLTA; monte.por(pedra(.022 + sorte(i + 41) * .026, i + 60), { em: [Math.cos(a) * .33, -.005, -.02 + Math.sin(a) * .24] }); }
    for (let i = 0; i < 9; i++) { const x = (i - 4) * .062; monte.por(pintada(bloco(.05, .014, .17, .003), '#a87446', .2), { em: [x, .085 - x * x * .55, .4] }); }
    for (const z of [.32, .48]) { monte.por(pintada(fio([[-.3, .13, z], [-.15, .175, z], [0, .19, z], [.15, .175, z], [.3, .13, z]], .008, 30, false, 7), '#8b5c36', .1)); for (const x of [-.26, -.09, .09, .26]) monte.por(pintada(haste(.007, .12, 7), '#8b5c36', .1), { em: [x, .13 - x * x * .55, z] }); }
    const correr = (pontos: readonly (readonly [number, number, number, number, number])[]) => { const pos: number[] = [], f: number[] = [], ix: number[] = []; let anda = 0; pontos.forEach(([y, z, largo, cai], i) => { if (i) anda += Math.hypot(y - pontos[i - 1][0], z - pontos[i - 1][1]); for (let k = 0; k <= 10; k++) { const s = k / 10 * 2 - 1; pos.push(s * largo + (sorte(i * 3 + 1) - .5) * .015, y - Math.abs(s) * cai * .02, z + (cai > .5 ? -s * s * .035 + (sorte(i * 7 + k) - .5) * .012 : 0)); f.push(anda, cai); } if (i) for (let k = 0; k < 10; k++) { const a = (i - 1) * 11 + k; ix.push(a, a + 11, a + 1, a + 1, a + 11, a + 12); } }); const q = new BufferGeometry(); q.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); q.setAttribute('aF', new BufferAttribute(new Float32Array(f), 2)); q.setIndex(ix); return q; };
    const agua = pele(AGUA_V, AGUA_F, { transparent: true, depthWrite: false }); [correr([[.45, -.5, .09, .2, 0], [.46, -.4, .1, .4, 0], [.43, -.32, .11, 1, 0], [.3, -.275, .115, 1, 0], [.15, -.26, .125, 1, 0], [-.03, -.25, .15, 1, 0]]), correr([[-.035, -.27, .14, .2, 0], [-.035, -.14, .3, 0, 0], [-.036, .02, .33, 0, 0], [-.038, .16, .24, 0, 0], [-.04, .3, .13, .1, 0], [-.045, .45, .11, .2, 0], [-.055, .57, .12, .5, 0], [-.1, .66, .13, 1, 0], [-.3, .72, .14, 1, 0], [-.6, .75, .17, 1, 0], [-.95, .77, .2, 1, 0], [-1.3, .78, .24, 1, 0]])].forEach((q, i) => { malha(q, agua, g, '').renderOrder = 1 + i; });
    const passaro = new BufferGeometry(); passaro.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, .02, 0, 0, -.022, .085, .014, -.018]), 3)); passaro.setAttribute('normal', new BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]), 3)); passaro.setAttribute('color', new BufferAttribute(new Float32Array(9).fill(.92), 3));
    const bando = Array.from({ length: 3 }, () => { const p = new Group(), asas = [1, -1].map(l => { const d = new Group(); d.scale.x = l; d.add(new Mesh(passaro, tinta)); p.add(d); return d; }); g.add(p); return { p, asas }; }); usados.push(passaro);
    solo.levar(monte);
    const barco = malha(barquinho(), tinta, g); vivos.passeios = { grupo: g, mover: (t, k) => { u.uVivo.value = k; barco.position.set(Math.sin(t * .23) * .17, -.034 + Math.sin(t * 1.7) * .004, -.02 + Math.cos(t * .31) * .08); barco.rotation.set(Math.sin(t * 1.3) * .06, t * .17, Math.sin(t * 1.7) * .07); bando.forEach(({ p, asas }, i) => { p.visible = !retrato; const a = t * (.5 + i * .06) + i * 1.1, r = .42 + i * .07; p.position.set(Math.cos(a) * r, .78 + i * .07 + Math.sin(t * .9 + i) * .04, Math.sin(a) * r * .7 - .1); p.rotation.y = -a + Math.PI; p.rotation.z = .25; p.scale.setScalar(.7 + .5 * k); asas.forEach((d, l) => { d.rotation.z = (l ? -1 : 1) * (Math.sin(t * 8 + i * 2) * .5 + .12); }); }); } };
  }
  { // Viagens: o balão preso por uma corda, com a chama que sopra.
    const { g, monte } = noCanto('viagens');
    monte.por(pintada(haste(.02, .15, 10), '#7a5536', .2), { em: [-.2, .07, .08] }).por(pintada(bloco(.15, .1, .09, .012), '#8d5a32', .12), { em: [.2, .05, .16], giro: [0, .5, 0] }).por(pintada(bloco(.11, .07, .07, .01), '#b98a50', .12), { em: [.21, .135, .15], giro: [0, .25, 0] }).por(pintada(torno([[.05, 0], [.055, .03], [.05, .06], [0, .06]], 20), '#c9a46b', .1), { em: [.06, .0, .27] });
    const voo = new Group(); g.add(voo); malha(balao(.33), tinta, voo).position.y = .78; malha(cesto(.12), tinta, voo).position.y = .19;
    const b = new Bancada().por('ouro', aro(.075, .008, 28), { giro: DEITA, em: [0, .245, 0] }).por('ouro', aro(.066, .008, 28), { giro: DEITA, em: [0, .4, 0] }).por('latao', tornoMacio([[.012, .3], [.022, .315], [.018, .34]], 16, 10)); for (let i = 0; i < 8; i++) { const a = i / 8 * VOLTA; b.por('latao', fio([[Math.cos(a) * .072, .245, Math.sin(a) * .072], [Math.cos(a) * .066, .4, Math.sin(a) * .066]], .0035, 6, false, 5)); } metais(b, voo);
    const chama = new Mesh(new SphereGeometry(.026, 14, 12), base.luz), corda = new Mesh(new CylinderGeometry(.005, .005, 1, 6), base.couro); usados.push(chama.geometry, corda.geometry); chama.position.y = .37; voo.add(chama); g.add(corda); const de = new Vector3(-.2, .13, .08), ate = new Vector3(), meio = new Vector3(), cima = new Vector3(0, 1, 0), q = new Quaternion();
    solo.levar(monte);
    vivos.viagens = { grupo: g, mover: (t, k) => { voo.position.set(Math.sin(t * .45) * .035, .12 + k * .16 + Math.sin(t * .7) * .035, Math.cos(t * .38) * .03); voo.rotation.set(Math.sin(t * .5) * .03, t * .1, Math.cos(t * .45) * .035); const sopra = Math.max(0, Math.sin(t * 1.3)) ** 2 * (.5 + .5 * k); chama.scale.set(.75 + sopra * .3, 1 + sopra * 2.2 + Math.sin(t * 21) * .12, .75 + sopra * .3); ate.set(-.05, .1, 0).add(voo.position); meio.copy(ate).sub(de); corda.scale.y = meio.length(); q.setFromUnitVectors(cima, meio.normalize()); corda.quaternion.copy(q); corda.position.copy(de).add(ate).multiplyScalar(.5); } };
  }
  { // Hobbies: a pipa no céu e, no banco, os novelos, o vaso e o livro.
    const { g, monte } = noCanto('hobbies');
    monte.por(pintada(bloco(.36, .03, .15, .006), '#a5713f', .2), { em: [.02, .13, .1] }); for (const x of [-.12, .16]) for (const z of [.05, .15]) monte.por(pintada(haste(.011, .12, 8), '#7f5430', .15), { em: [x, .06, z] });
    const novelo = (x: number, y: number, z: number, r: number, cor: string) => { monte.por(pintada(bola(r), cor, .1), { em: [x, y, z] }); for (let i = 0; i < 6; i++) monte.por(pintada(aro(r * 1.0, r * .09, 26), cor, .1), { giro: [i * .52, i * 1.05, 0], em: [x, y, z] }); };
    novelo(-.08, .19, .1, .046, '#d4576f'); novelo(.01, .182, .13, .037, '#4f86d8'); novelo(-.22, .045, .2, .045, '#eab04f'); for (const l of [1, -1]) monte.por(pintada(haste(.0045, .19, 6), '#f0e2c4', .03), { giro: [.5, 0, l * .7], em: [-.075 + l * .02, .225, .1] });
    monte.por(pintada(tornoMacio([[.034, 0], [.05, .02], [.056, .06], [.046, .085], [.052, .095]], 24, 18), '#c2643c', .1), { em: [.13, .145, .1] }); const cantoDaPipa = anguloDoLugar('hobbies'); { const p = new Vector3(.13, .3, .1).applyMatrix4(m4.makeRotationY(cantoDaPipa).setPosition(g.position)); tufos.push({ em: [p.x, p.y, p.z], raio: [.065, .075, .065], folhas: 90, cor: '#2f7a4d', ponta: '#f2a7b8', tamanho: .02 }); }
    monte.por(pintada(haste(.016, .22, 9), '#7a5536', .2), { em: [-.33, .1, .02] });
    const pipa = new Group(), losango = new Shape(); losango.moveTo(0, .24); losango.lineTo(.165, .05); losango.lineTo(0, -.22); losango.lineTo(-.165, .05); losango.closePath(); const pano = placaDe(losango, .008, .002, 1), pp = pano.getAttribute('position'), cor = new Float32Array(pp.count * 3), tons = ['#e6b04c', '#2d5fb8', '#f4e8cf', '#c94a56'].map(c => new Color(c)); for (let i = 0; i < pp.count; i += 3) { const x = (pp.getX(i) + pp.getX(i + 1) + pp.getX(i + 2)) / 3, y = (pp.getY(i) + pp.getY(i + 1) + pp.getY(i + 2)) / 3; for (let k = 0; k < 3; k++) tons[(x > 0 ? 1 : 0) + (y > .05 ? 0 : 2)].toArray(cor, (i + k) * 3); }
    pano.setAttribute('color', new BufferAttribute(cor, 3)); malha(pano, tinta, pipa, 'faz'); metais(new Bancada().por('latao', haste(.005, .46, 6), { em: [0, .01, .008] }).por('latao', haste(.005, .33, 6), { giro: [0, 0, Math.PI / 2], em: [0, .05, .008] }), pipa); g.add(pipa);
    const laco = new BufferGeometry(); laco.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, .03, .017, 0, .03, -.017, 0, 0, 0, 0, -.03, -.017, 0, -.03, .017, 0]), 3)); laco.setAttribute('normal', new BufferAttribute(new Float32Array(Array(6).fill([0, 0, 1]).flat()), 3)); const lt = new Float32Array(18); for (let i = 0; i < 6; i++) tons[0].toArray(lt, i * 3); laco.setAttribute('color', new BufferAttribute(lt, 3)); usados.push(laco); const rabo = Array.from({ length: 7 }, () => { const n = new Mesh(laco, tinta); g.add(n); return n; });
    const linha = new Mesh(new CylinderGeometry(.0028, .0028, 1, 5), base.marfim); (linha.geometry as BufferGeometry).setAttribute('color', new BufferAttribute(new Float32Array(linha.geometry.getAttribute('position').count * 3).fill(.95), 3)); usados.push(linha.geometry); g.add(linha); const de = new Vector3(-.33, .2, .02), ate = new Vector3(), meio = new Vector3(), cima = new Vector3(0, 1, 0);
    solo.levar(monte);
    vivos.hobbies = { grupo: g, mover: (t, k) => { const a = t * (.6 + .001 * k), larga = .07 + k * .15; pipa.position.set(.1 + Math.sin(a) * larga, .93 + Math.sin(a * 2) * larga * .4, -.12 + Math.cos(a * .7) * .05); pipa.rotation.set(-.32, 0, -Math.cos(a) * (.18 + k * .35) + .15); const s = Math.sin(pipa.rotation.z), c = Math.cos(pipa.rotation.z); rabo.forEach((n, i) => { const d = .25 + i * .062, onda = Math.sin(t * 3.2 - i * .8) * .012 * (i + 1); n.position.set(pipa.position.x + s * d + onda, pipa.position.y - c * d * .96, pipa.position.z + .06 + i * .004); n.rotation.z = Math.sin(t * 3.2 - i * .8) * .6; n.rotation.y = Math.sin(t * 2 + i) * .5; }); ate.copy(pipa.position); meio.copy(ate).sub(de); linha.scale.y = meio.length(); linha.quaternion.setFromUnitVectors(cima, meio.normalize()); linha.position.copy(de).add(ate).multiplyScalar(.5); } };
  }
  { // Telas: o lençol entre dois postes, o projetor de latão e as almofadas.
    const { g, monte } = noCanto('telas');
    for (const l of [1, -1]) monte.por(pintada(haste(.015, .68, 10), '#7a5536', .2), { em: [l * .33, .32, -.16] }).por(pintada(bola(.022), '#e6b04c', .05), { em: [l * .33, .67, -.16] }); monte.por(pintada(haste(.01, .7, 8), '#7a5536', .2), { giro: [0, 0, Math.PI / 2], em: [0, .635, -.16] });
    const pano = new PlaneGeometry(.6, .42, 20, 14), pp = pano.getAttribute('position'); for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i); pp.setZ(i, Math.sin(x * 16) * .006 * (y + .3) + (.21 - y) * -.05); } pano.computeVertexNormals(); const tela = malha(pano, pele(TELA_V, TELA_F), g, 'faz'); tela.position.set(0, .41, -.155);
    for (const [x, z, cor, v] of [[-.17, .2, '#c94a56', .3], [.17, .22, '#2d5fb8', -.4], [.02, .13, '#e6b04c', .1]] as const) monte.por(pintada(new SphereGeometry(.08, 18, 12), cor, .08, .2), { escala: [1, .42, .85], giro: [0, v, 0], em: [x, .03, z] });
    metais(new Bancada().por('latao', bloco(.085, .06, .1, .008), { em: [0, .175, .36] }).por('ouro', haste(.022, .05, 18), { giro: DEITA, em: [0, .18, .295] }).por('ouro', aro(.035, .007, 26), { giro: [0, Math.PI / 2, 0], em: [.012, .235, .345] }).por('ouro', aro(.035, .007, 26), { giro: [0, Math.PI / 2, 0], em: [.012, .235, .405] }).por('luz', bola(.014), { em: [0, .18, .27] }), g); for (let i = 0; i < 3; i++) { const a = i / 3 * VOLTA; monte.por(pintada(fio([[0, .15, .36], [Math.cos(a) * .07, 0, .36 + Math.sin(a) * .07]], .006, 6, false, 6), '#6d4a2c', .1)); }
    const c = [[-.28, .61], [.28, .61], [.28, .22], [-.28, .22]], pos: number[] = [], l: number[] = []; c.forEach(([x, y], i) => { const [x2, y2] = c[(i + 1) % 4]; pos.push(0, .18, .27, x, y, -.14, x2, y2, -.14); l.push(0, 1, 1); }); const feixe = new BufferGeometry(); feixe.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); feixe.setAttribute('aL', new BufferAttribute(new Float32Array(l), 1)); malha(feixe, pele(FEIXE_V, FEIXE_F, { soma: true }), g, '').renderOrder = 4;
    const clarao = new PointLight('#ffb27a', 0, 1.1, 1.5); clarao.position.set(0, .4, .02); g.add(clarao); solo.levar(monte); vivos.telas = { grupo: g, mover: (t, k) => { u.uLigada.value = .5 + .5 * k; clarao.intensity = (.12 + .5 * k) * (.9 + Math.sin(t * 9) * .1) * (1 - u.uDia.value * .6); } };
  }
  { // Ócio: a rede entre duas oliveiras, com um livro largado na grama.
    const { g, monte, folhas } = noCanto('ocio');
    for (const l of [1, -1]) { monte.por(tronco([[l * .42, -.03, -.05], [l * .39, .15, -.06], [l * .43, .32, -.07], [l * .4, .5, -.08]], .034)).por(tronco([[l * .42, .3, -.07], [l * .48, .42, -.05], [l * .56, .52, -.03]], .017)); folhas([{ em: [l * .4, .62, -.1], raio: [.2, .14, .18], folhas: 420, cor: '#2c5a42', ponta: '#a9c07a', tamanho: .028 }, { em: [l * .54, .55, -.02], raio: [.13, .1, .13], folhas: 190, cor: '#2c5a42', ponta: '#b5c986', tamanho: .026 }, { em: [l * .28, .56, -.02], raio: [.11, .08, .12], folhas: 150, cor: '#29553f', ponta: '#a9c07a', tamanho: .026 }]); }
    monte.por(pintada(bloco(.09, .016, .065, .003), '#27519c', .05), { giro: [0, .5, 0], em: [.17, .02, .24] }).por(pintada(bloco(.08, .012, .056, .002), '#f3e8d2', .03), { giro: [0, .5, 0], em: [.17, .032, .24] }).por(pintada(tornoMacio([[.02, 0], [.026, .02], [.027, .05], [.024, .052]], 18, 12), '#f0e6d2', .04), { em: [.02, .0, .3] });
    const balanco = new Group(), pano = rede(.58, .24, .13); balanco.position.set(0, .34, -.02); malha(pano, tinta, balanco); metais(new Bancada().por('couro', fio([[-.4, .045, -.04], [-.34, .015, -.02], [-.29, 0, 0]], .006, 10, false, 6)).por('couro', fio([[.4, .045, -.04], [.34, .015, -.02], [.29, 0, 0]], .006, 10, false, 6)), balanco); balanco.children[0].castShadow = true;
    const almofada = malha(pintada(por(new SphereGeometry(.055, 18, 12), { escala: [.7, .42, 1] }), '#f0c46a', .06, .15), tinta, balanco); almofada.position.set(-.17, -.045, 0); almofada.rotation.z = -.55; g.add(balanco); const dorme = gato(), bichano = new Group(), corpo = malha(dorme.corpo, tinta, bichano), rabo = malha(dorme.rabo, tinta, bichano); bichano.position.set(-.17, .005, .22); bichano.rotation.y = .25; bichano.scale.setScalar(1.15); g.add(bichano); vivos.ocio = { grupo: g, mover: (t, k) => { corpo.scale.y = 1 + Math.sin(t * 1.5) * .035; rabo.rotation.y = Math.max(0, Math.sin(t * .8)) ** 3 * -.12 * (.4 + k); balanco.rotation.x = Math.sin(t * 1.25) * (.07 + k * .24); } };
    solo.levar(monte);
  }
  malha(solo.fechar(), tinta, ilha); metais(joias, ilha); malha(folhagem(tufos), folha, ilha); malha(capim(2300, livre), folha, ilha, 'recebe');

  // ---------- Pinos de ouro, vaga-lumes e lanternas ----------
  const brilhante = new MeshStandardMaterial({ color: '#ffd685', emissive: '#ffae2e', emissiveIntensity: .55, metalness: .25, roughness: .35, flatShading: true }), losango = new OctahedronGeometry(.036, 0); losango.scale(.8, 1.35, .8); usados.push(losango, brilhante); const ALTO_DO_PINO: Record<LugarDaIlha, number> = { jogos: .52, passeios: .62, viagens: 1.32, hobbies: .46, telas: .82, ocio: .9 };
  const pinos = LUGARES.map(({ id }) => { const p = new Mesh(losango, brilhante); vivos[id].grupo.add(p); return p; });
  const pontos = (quantos: number, semente: number, vertices: string, dono: Object3D) => { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(quantos * 3), 3)); g.setAttribute('aG', new BufferAttribute(sorteados(quantos, semente), 4)); const no = new Points(g, pele(vertices, PONTO_F, { soma: true })); no.frustumCulled = false; no.renderOrder = 7; dono.add(no); usados.push(g); return no; };
  const vagas = pontos(34, 61, VAGA_V, ilha); vagas.visible = !retrato?.solta; const faiscas = pontos(110, 340, FAISCA_V, cena); faiscas.scale.setScalar(.5);
  const papel = document.createElement('canvas'); papel.width = 448; papel.height = 64; const pena = papel.getContext('2d')!; pena.fillStyle = '#000'; pena.fillRect(0, 0, 448, 64); pena.fillStyle = '#fff'; pena.font = '600 46px Cinzel, Georgia, serif'; pena.textAlign = 'center'; pena.textBaseline = 'middle'; [...'STQQSSD'].forEach((letra, i) => { pena.save(); pena.beginPath(); pena.rect(i * 64 + 6, 4, 52, 56); pena.clip(); pena.fillText(letra, i * 64 + 32, 35); pena.restore(); }); const letras = new CanvasTexture(papel); u.uLetras.value = letras; usados.push(letras);
  const papelao = tornoMacio([[.055, -.13], [.09, -.115], [.118, -.04], [.118, .04], [.09, .115], [.055, .13]], 36, 26).scale(1.24, 1.24, 1.24), lanternas = new InstancedMesh(papelao, pele(LANTERNA_V, LANTERNA_F), 7), dias = new Float32Array(21), luzes = new BufferGeometry(), brilhos = new Float32Array(21), lugarDaLuz = new Float32Array(21), acesas = new Float32Array(7).fill(-1);
  for (let i = 0; i < 7; i++) { const k = (i - 3) / 3, x = k * 1.72, y = 1.98 - k * k * .3, z = .35 - k * k * .2; lanternas.setMatrixAt(i, m4.makeTranslation(x, y, z)); lugarDaLuz.set([x, y, z + .02], i * 3); dias[i * 3] = i; brilhos[i * 3 + 1] = i; }
  const corda = (de: number, ate: number) => Array.from({ length: 41 }, (_, i): [number, number, number] => { const k = de + (ate - de) * i / 40, no = (k * 3 + 30) % 1; return [k * 1.72, 2.19 - k * k * .3 - Math.sin(no * Math.PI) * .07, .35 - k * k * .2]; }), varal = new Group(), cordao = new Mesh(fio(corda(-1.5, 1.5), .0065, 180, false, 5), base.couro); usados.push(cordao.geometry); varal.add(cordao); cena.add(varal);
  const doDia = new InstancedBufferAttribute(dias, 3), doBrilho = new BufferAttribute(brilhos, 3); papelao.setAttribute('aDia', doDia); luzes.setAttribute('position', new BufferAttribute(lugarDaLuz, 3)); luzes.setAttribute('aB', doBrilho); lanternas.frustumCulled = false; const halos = new Points(luzes, pele(BRILHO_V, BRILHO_F, { soma: true })); halos.frustumCulled = false; halos.renderOrder = 8; varal.add(lanternas, halos); usados.push(papelao, luzes, lanternas);

  // A luz que sai do canto e acende a lanterna de hoje: uma cabeça e o rastro.
  const RASTRO = 22, rastro = new BufferGeometry(), rastroXYZ = new Float32Array(RASTRO * 3), brilhoDele = new Float32Array(RASTRO * 3); for (let i = 0; i < RASTRO; i++) brilhoDele[i * 3] = i; const ondeVai = new BufferAttribute(rastroXYZ, 3); rastro.setAttribute('position', ondeVai); rastro.setAttribute('aB', new BufferAttribute(brilhoDele, 3)); usados.push(rastro);
  const cometa = new Points(rastro, pele(COMETA_V, COMETA_F, { soma: true })); cometa.frustumCulled = false; cometa.renderOrder = 9; cometa.visible = false; cena.add(cometa); (cometa.material as ShaderMaterial).depthTest = false;

  // ---------- O movimento ----------
  const vivo: Record<LugarDaIlha, number> = { jogos: 0, passeios: 0, viagens: 0, hobbies: 0, telas: 0, ocio: 0 }, ponto = new Vector3(), noite = new Color(), cor = new Color(); let perto = 0, tela = { largura: 1, altura: 1, palco: { x: 0, y: 0, largura: 1, altura: 1 } }, longe = 10, cabe = ALTURA, quadros = 0, gesto = 0, ultimo: LugarDaIlha = 'ocio', voo = 9, nasceu = 0, vezes = 0, soma = 0, leve = false, nitidez = 1;
  const mira = { y: .3, z: LONGE, cabe: 1.6, inclina: .25, giro: 0 }, de = new Vector3(), ate = new Vector3();
  const ponha = (i: number, x: number, y: number, z: number) => { rastroXYZ[i * 3] = x; rastroXYZ[i * 3 + 1] = y; rastroXYZ[i * 3 + 2] = z; };
  const olhar = () => {
    if (retrato) { const [x, y, z] = retrato.alvo, d = retrato.tamanho / 2 / Math.tan(camera.fov * Math.PI / 360); camera.position.set(x, y + Math.sin(retrato.inclina) * d, z + Math.cos(retrato.inclina) * d); camera.near = .3; camera.far = d + 9; camera.lookAt(x, y, z); camera.updateProjectionMatrix(); return; }
    // Longe, ela vê a ilha inteira; perto, viaja até o canto escolhido.
    const k = suave(perto), d = longe * (1 - k + k * mira.cabe / cabe), y = MEIO * (1 - k) + mira.y * k, z = mira.z * k, inclina = INCLINA * (1 - k) + mira.inclina * k;
    camera.position.set(0, y + Math.sin(inclina) * d, z + Math.cos(inclina) * d); camera.near = Math.max(.3, d - 6); camera.far = d + 12; camera.lookAt(0, y, z); camera.updateProjectionMatrix();
  };
  return {
    medir: (largura, altura, densidade, palco) => {
      nitidez = densidade; renderer.setPixelRatio(leve ? Math.min(1.4, densidade) : densidade); renderer.setSize(largura, altura, false); tela = { largura, altura, palco };
      const escala = Math.min(palco.altura / ALTURA, palco.largura / LARGURA); cabe = altura / escala; longe = cabe / 2 / Math.tan(camera.fov * Math.PI / 360); camera.aspect = largura / altura; camera.setViewOffset(largura, altura, largura / 2 - (palco.x + palco.largura / 2), altura / 2 - (palco.y + palco.altura / 2), largura, altura);
      u.uPx.value = altura * densidade / (2 * Math.tan(camera.fov * Math.PI / 360)); u.uLargo.value = largura / altura; renderer.shadowMap.needsUpdate = true;
    },
    virar: aoChegar => { aoChegar?.(); },
    rajada: quanto => { u.uForca.value = quanto; gesto = 1; voo = -.35; vivos[ultimo].grupo.getWorldPosition(de); de.y += .35; },
    desenhar: (dt, giro, estado) => {
      const parada = dt === 0, ir = (de: number, para: number, r: number) => parada ? para : de + (para - de) * (1 - Math.exp(-dt * r)), dela = estado.ilha; u.uT.value += dt; u.uIdade.value += dt; const t = u.uT.value;
      const { dia, crepusculo } = ceuDaHora(dela?.hora ?? 21); u.uDia.value = dia; u.uTarde.value = crepusculo; u.uPasso.value = giro;
      sol.color.copy(noite.set('#9fbcff')).lerp(cor.set('#fff1d6'), dia).lerp(cor.set('#ff9a5c'), crepusculo * .75); sol.intensity = 2.1 + dia * 1.1 + crepusculo * .5; sol.position.set(-3.2, 4.6, 3.4); ar.intensity = .75 + dia * .75; ar.color.set('#7d9ff0').lerp(cor.set('#cfe2ff'), dia); braseiro.intensity = (1.5 - dia) * (.92 + (parada ? 0 : Math.sin(t * 8.1) * .05 + Math.sin(t * 13.7) * .04));
      // Num aparelho que não acompanha, menos pontos e sombras mais espaçadas.
      if (!leve && dt && dt < .05 && nasceu >= 1) { soma += dt; if (++vezes === 60) { if (soma / vezes > 1 / 42) { leve = true; renderer.setPixelRatio(Math.min(1.4, nitidez)); renderer.setSize(tela.largura, tela.altura, false); } vezes = soma = 0; } }
      const canto = LUGARES.find(lugar => lugar.id === dela?.escolhido)?.id; if (canto) { ultimo = canto; const q = QUADROS[canto], r = perto < .05 ? 99 : 3.2; mira.y = ir(mira.y, q.y, r); mira.cabe = ir(mira.cabe, q.cabe, r); mira.inclina = ir(mira.inclina, q.inclina, r); mira.giro = ir(mira.giro, q.giro, r); }
      perto = ir(perto, canto ? 1 : 0, 2.6); u.uPerto.value = suave(perto); gesto = Math.max(0, gesto - dt / 1.6); nasceu = parada || retrato ? 1 : Math.min(1, nasceu + dt / 2.1); olhar();
      // Ao abrir, ela sobe das nuvens girando um pouco.
      const sobe = 1 - Math.pow(1 - nasceu, 3); ilha.rotation.y = giro + (1 - suave(perto)) * .16 + suave(perto) * mira.giro - (1 - sobe) * 1.1; ilha.position.y = (parada ? 0 : Math.sin(t * .6) * .028) - (1 - sobe) * 1.9; ilha.rotation.z = parada ? 0 : Math.sin(t * .43) * .008; ilha.updateMatrixWorld(true);
      LUGARES.forEach(({ id }, i) => { const e = dela?.escolhido === id; vivo[id] = ir(vivo[id], e ? 1 : 0, 3); vivos[id].mover?.(t, Math.min(1, vivo[id] + gesto * .5 * vivo[id]), dt); const p = pinos[i]; p.position.y = ALTO_DO_PINO[id] + (parada ? 0 : Math.sin(t * 2 + i) * .018) + vivo[id] * .05; p.rotation.y = t * 1.3 + i; p.scale.setScalar(1 - vivo[id] * .999); p.visible = vivo[id] < .97 && !retrato;
        if (dela) { ponto.set(0, ALTO_DO_PINO[id] * .5, 0).applyMatrix4(vivos[id].grupo.matrixWorld); const frente = ponto.z; ponto.project(camera); dela.lugares.current[id] = { x: (ponto.x + 1) / 2 * tela.largura - tela.palco.x, y: (1 - ponto.y) / 2 * tela.altura - tela.palco.y, frente }; } });
      // A luz sai do canto, faz um arco e chega à lanterna de hoje.
      if (voo < 1) { voo = Math.min(1, voo + dt / 1.5); const h = dela?.hoje ?? 0; ate.set(lugarDaLuz[h * 3], lugarDaLuz[h * 3 + 1] + varal.position.y, lugarDaLuz[h * 3 + 2]); cometa.visible = voo > 0; for (let i = 0; i < RASTRO; i++) { const f = suave(Math.max(0, voo - i * .013)), g = 1 - f, giroDele = f * 7 + i * .05, solto = Math.sin(f * Math.PI) * .12; ponha(i, de.x * g + ate.x * f + Math.cos(giroDele) * solto, de.y * g + ate.y * f + Math.sin(f * Math.PI) * .45 + Math.sin(giroDele) * solto, (de.z * g + ate.z * f) + Math.sin(f * Math.PI) * .5); } ondeVai.needsUpdate = true; if (voo >= 1) { cometa.visible = false; u.uIdade.value = 0; faiscas.position.copy(ate); } }
      let mudou = false; for (let i = 0; i < 7; i++) { const hojeVoa = voo < 1 && i === dela?.hoje, alvo = dela?.dias[i] && !hojeVoa && (nasceu >= 1 || nasceu * 2.1 > .9 + i * .16) ? 1 : 0, antes = Math.max(0, acesas[i]); acesas[i] = hojeVoa && antes > .5 ? antes : ir(antes, alvo, 3.4); if (acesas[i] !== antes) { mudou = true; dias[i * 3 + 1] = brilhos[i * 3] = acesas[i]; } const hoje = dela?.hoje === i ? 1 : 0; if (dias[i * 3 + 2] !== hoje) { dias[i * 3 + 2] = hoje; mudou = true; } } if (mudou) doDia.needsUpdate = doBrilho.needsUpdate = true;
      varal.position.y = suave(perto) * 1.1; varal.visible = perto < .98 && !retrato; mar.visible = !retrato; ceu.visible = !retrato?.solta;
      faiscas.visible = u.uIdade.value < 1.8; if (parada || quadros++ % (leve ? 6 : 2) === 0) renderer.shadowMap.needsUpdate = true; renderer.render(cena, camera);
    },
    soltar: () => { grupos.forEach(soltar); usados.forEach(item => item.dispose()); renderer.dispose(); renderer.forceContextLoss(); },
  };
}
