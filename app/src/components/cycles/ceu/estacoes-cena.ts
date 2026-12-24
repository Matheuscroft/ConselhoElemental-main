/**
 * A ilha das Estações, feita por código: uma árvore só, que atravessa o ano inteiro, e em volta dela a roda do ano, de esmalte azul com os doze signos
 * incrustados. A roda passa debaixo do Sol: o signo que está ali é o do dia. O ponto do ano (`uE`, de 0 a 4, como em `estacaoEm`) decide a grama, a hora de cada
 * folha, o que cai e a surpresa do canto; com `uDia` (noite 0, dia 1), decide a luz. O lago, o canto, o balanço e a árvore respondem ao toque.
 */
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, DirectionalLight, DoubleSide, Group, HemisphereLight, Mesh, MeshDepthMaterial, MeshPhysicalMaterial, MeshStandardMaterial, NoBlending, PCFShadowMap,
  PerspectiveCamera, PlaneGeometry, PointLight, Points, RGBADepthPacking, Scene, ShaderMaterial, Vector3, WebGLRenderer, type IUniform, type Material,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Bancada, aro, bola, criarMateriais, criarReflexo, haste, pedraLapidada, por, soltar, sorte, torno } from '@/components/reliquias/oficina';
import { FAISCA_V, PONTO_F, sorteados, suave, type AmpulhetaEmCena } from '@/components/foco/cena-comum';
import { CEU_V, NUVEM } from '@/components/arcadia/ceu';
import { GLIFOS_SIGNO, SIGNOS_CEU } from '@/components/elemental/glifos-ceu';
import { AURA } from '@/lib/design/palette';
import { ladoCurto, voltaEm } from '@/lib/temporal/ciclo-lunar';
import { ANO_MS, estacaoEm, longitudeDa, longitudeDoSol } from '@/lib/temporal/ciclo-do-ano';
import type { ElementId } from '@/types';
import { coroa, criarEsmalte } from './aro-esmalte';
import { INCLINA, MEIO, RODA_ATE, RODA_DE, RODA_Y0, RODA_Y1, escalaDaIlha } from './estacoes-medidas';
import { arvore, desenhoDaFolhagem, folhagem, macas, miolo } from './estacoes-arvore';
import { AGUA_F, AGUA_V, CEU_F, DIAS, NOITES, POENTE, type Cor, type Numero } from './estacoes-luz';
import { ARVORE, CANTO, LAGO, RAIO, balanco, chaoDaIlha, espelhoDagua, paraCima, pedras, peixe, prado, relevo, rocha, surpresas } from './estacoes-pecas';

const VOLTA = Math.PI * 2, GRAU = Math.PI / 180;
/** `dura` acende e apaga alguma coisa ao longo do ano: começa em `a`, está inteira de `b` a `c` e some em `d`. */
const DURA = 'float dura(float e,float a,float b,float c,float d){ float x=mod(e-a,4.); return smoothstep(0.,b-a,x)*(1.-smoothstep(c-a,d-a,x)); }';

/** Pétalas e folhas que se soltam da copa e descem rodando; as que passam da beira caem no vazio. */
const QUEDA_V = `attribute vec3 aO; attribute vec4 aG; uniform float uT,uE,uVento,uDia; varying vec4 vC; ${DURA}
void main(){ float leva=4.5+aG.x*5., k=fract(uT/leva+aG.y), petala=dura(uE,-.05,.25,.75,1.02), folha=dura(uE,1.9,2.12,2.8,3.); float fundo=aG.z>.62?-1.5:-.0; vec3 p=aO; p.y=mix(aO.y,fundo,k); float s=uT*(1.1+aG.z)+aG.w*30.; p.x+=sin(s)*.1+k*(.1+aG.z*.75+uVento*.9); p.z+=cos(s*.83)*.09+(aG.x-.4)*k*.5;
 float t=uT*(1.4+aG.x*2.)+aG.y*40.; vec3 q=position*(petala>folha?.026:.036); float a=cos(t),b=sin(t); q.xz=mat2(a,-b,b,a)*q.xz; float f=sin(t*.7)*1.2; q.yz=mat2(cos(f),-sin(f),sin(f),cos(f))*q.yz; float some=smoothstep(0.,.08,k)*(1.-smoothstep(.93,1.,k));
 vec3 rosa=mix(vec3(1.,.5,.68),vec3(1.,.88,.93),aG.w), seca=aG.w<.4?vec3(.95,.58,.08):aG.w<.75?vec3(.86,.3,.04):vec3(.62,.12,.04); vC=vec4((petala>folha?rosa:seca)*(.62+.38*abs(a))*mix(vec3(.4,.46,.74),vec3(1.),uDia),1.); gl_Position=projectionMatrix*modelViewMatrix*vec4(p+q*some*step(aG.x*.9,max(petala,folha)),1.); }`;
const COR_F = `varying vec4 vC; void main(){ gl_FragColor=vC;
 #include <colorspace_fragment>
}`;
const NEVE_V = `attribute vec4 aG; uniform float uT,uPx,uVento; uniform vec4 uW; varying float vF; void main(){ float v=.16+aG.w*.16, y=1.75-mod(aG.x*3.3+uT*v,3.3); vec3 p=vec3(cos(aG.y)*(.2+aG.z*1.75)+sin(uT*.5+aG.w*20.)*.12+uVento*.3*sin(uT*3.+aG.x*9.),y,sin(aG.y)*(.2+aG.z*1.4)); vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; vF=uW.w*smoothstep(-1.55,-1.,y)*smoothstep(1.75,1.35,y)*(.5+.5*aG.w); gl_PointSize=uPx*(.016+.026*aG.w*aG.w)/-m.z; }`;
const NEVE_F = `varying float vF; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(.9,.95,1.,(1.-smoothstep(.45,1.,d))*vF);
 #include <colorspace_fragment>
}`;
/** Borboletas na primavera e andorinhas no verão, só de dia. `aA` traz o lado da asa e o lugar dela no corpo. */
const ASAS_V = `attribute vec3 aA; attribute vec4 aG; uniform float uT,uDia; uniform vec4 uW; varying vec4 vC; void main(){ float ave=step(.5,aG.w), vai=uT*(ave>.5?.55+aG.x*.25:.32+aG.x*.2)+aG.y, r=ave>.5?1.02+aG.x*.34:.42+aG.x*.4; vec3 c=vec3(cos(vai)*r,ave>.5?1.12+aG.z*.36+sin(uT*.6+aG.y)*.12:.2+aG.z*.45+sin(uT*1.7+aG.y*3.)*.08,sin(vai)*r*.85);
 float bate=ave>.5?sin(uT*7.+aG.y)*.55*(.45+.55*sin(uT*.9+aG.y*2.))+.12:sin(uT*17.+aG.y)*1.05+.25, tam=(ave>.5?.095:.052)*(ave>.5?uW.y:uW.x)*smoothstep(.4,.9,uDia); vec3 frente=normalize(vec3(-sin(vai),.12*cos(uT*1.7+aG.y),cos(vai)*.85)), lado=normalize(cross(vec3(0.,1.,0.),frente)), cima=cross(frente,lado); vec3 q=frente*aA.y+(lado*cos(bate)*aA.x+cima*sin(bate)*abs(aA.x)); 
 vec3 cor=ave>.5?vec3(.045,.07,.17):mix(vec3(1.,.72,.2),vec3(.72,.55,1.),step(.5,aG.x)); vC=vec4(cor*(.75+.35*sin(bate)*sign(aA.x)),1.); gl_Position=projectionMatrix*modelViewMatrix*vec4(c+q*tam,1.); }`;
/** Vaga-lumes, nas noites quentes. */
const VAGA_V = `attribute vec4 aG; uniform float uT,uPx,uDia; uniform vec4 uW; varying float vF,vC; void main(){ float r=.3+aG.x*.95, a=aG.y+uT*(.05+aG.z*.08); vec3 p=vec3(cos(a)*r+sin(uT*.7+aG.y*9.)*.08,.12+aG.w*.62+sin(uT*(.5+aG.x)+aG.y*7.)*.09,sin(a)*r*.9+cos(uT*.6+aG.z*9.)*.08); vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; vC=aG.w; vF=pow(.5+.5*sin(uT*(1.1+aG.z*1.4)+aG.y*11.),3.)*(1.-uDia)*(uW.y+uW.x*.6); gl_PointSize=uPx*(.055+.035*aG.x)/-m.z; }`;
const BRILHO_V = 'varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const SOL_F = `uniform float uT,uForca; uniform vec3 uCor; varying vec2 vU; void main(){ float d=length(vU); gl_FragColor=vec4(uCor,(exp(-d*d*16.)*.4+exp(-d*5.)*.42)*(1.-smoothstep(.7,1.,d))*uForca);
 #include <colorspace_fragment>
}`;

/** O ouro incrustado na roda: os signos, um risco a cada cinco graus e a linha entre um signo e outro. Só a frente se lê, então tudo vai de ponta-cabeça. */
function gravar(c: CanvasRenderingContext2D, w: number, h: number) {
  const em = (grau: number) => (1 - grau / 360) * w; c.lineCap = 'round'; c.lineJoin = 'round';
  c.lineWidth = 4; c.beginPath(); c.moveTo(0, h * .74); c.lineTo(w, h * .74); c.stroke();
  for (let g = 0; g < 360; g += 5) { const x = em(g), signo = g % 30 === 0; c.lineWidth = signo ? 8 : 5; c.beginPath(); c.moveTo(x, h * .95); c.lineTo(x, h * (signo ? .74 : g % 10 ? .87 : .82)); c.stroke(); }
  SIGNOS_CEU.forEach((signo, i) => {
    const x = em(i * 30 + 15), t = h * .54 / 24, y = h * .385; c.save(); c.translate(x, y); c.rotate(Math.PI); c.scale(t, t); c.translate(-12, -12); c.lineWidth = 2.1; c.stroke(new Path2D(GLIFOS_SIGNO[signo].traco)); c.restore();
    for (const l of [-1, 1]) { const px = x + l * h * .62; c.beginPath(); c.moveTo(px, y - 11); c.lineTo(px + 8, y); c.lineTo(px, y + 11); c.lineTo(px - 8, y); c.fill(); }
    const divisa = em(i * 30); c.lineWidth = 4; c.beginPath(); c.moveTo(divisa, h * .06); c.lineTo(divisa, h * .7); c.stroke();
  });
}

export function montarEstacoes(canvas: HTMLCanvasElement, elemento: ElementId): AmpulhetaEmCena | null {
  let renderer: WebGLRenderer;
  try { renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' }); } catch { return null; }
  renderer.setClearColor(0, 0); renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const cena = new Scene(), camera = new PerspectiveCamera(17, 1, .5, 60), mat = criarMateriais(elemento), reflexo = criarReflexo(renderer, elemento, '#41669f'), ponto = new Vector3();
  (mat.ouro as MeshStandardMaterial).color = new Color('#bda981'); (mat.latao as MeshStandardMaterial).color = new Color('#74654c'); for (const m of [mat.ouro, mat.latao] as MeshStandardMaterial[]) { m.envMap = reflexo.textura; m.envMapIntensity = .85; }
  const cor = () => ({ value: new Color() }), u = { uT: { value: 0 }, uE: { value: 0 }, uW: { value: new Float32Array(4) }, uVento: { value: 0 }, uPx: { value: 1 }, uLargo: { value: 1 }, uEscala: { value: 1 }, uPe: { value: .2 }, uDia: { value: 1 }, uAurora: { value: 0 }, uVolta: { value: 0 }, uLado: { value: 1 }, uLua: { value: 0 }, uRaio: { value: .05 }, uSolEm: { value: new Float32Array(2) }, uLuaEm: { value: new Float32Array(2) }, uOnda: { value: new Float32Array([LAGO.x, LAGO.z, 9]) }, uFolhas: { value: desenhoDaFolhagem() }, uAlto: cor(), uBaixo: cor(), uLuz: cor(), uNuvem: cor(), uSombra: cor(), uGrama: cor(), uClara: cor(), uAgua: cor(), uReflexo: cor(), uIdade: { value: 9 }, uForca: { value: 1 }, uC: { value: new Color('#ffd98a') }, uD: { value: new Color('#ffffff') } } satisfies Record<string, IUniform>;
  const usados: { dispose(): void }[] = [mat, reflexo, u.uFolhas.value], grupos: Group[] = [];
  const malha = <M extends Material>(g: BufferGeometry, m: M, ordem = 0) => { const no = new Mesh(g, m); no.renderOrder = ordem; usados.push(g, m); return no; };
  const sombreia = (no: Mesh, recebe = true) => { no.castShadow = true; no.receiveShadow = recebe; return no; };
  /** Um material comum que sabe em que ponto do ano está. */
  const vivo = <M extends Material>(m: M, vertice: { antes?: string; corpo?: string }, fragmento: { antes?: string; cor?: string; luz?: string; doisLados?: boolean; /** Para o molde da sombra: o que não é folha não faz sombra. */ corte?: string } = {}) => {
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = `uniform float uT,uE,uVento; uniform vec4 uW;\n${DURA}\n${vertice.antes ?? ''}\n${s.vertexShader}`; if (vertice.corpo) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', vertice.corpo);
      s.fragmentShader = `uniform float uT,uE,uDia; uniform vec4 uW; uniform vec3 uGrama,uClara; uniform sampler2D uFolhas;\n${fragmento.antes ?? ''}\n${s.fragmentShader}`; if (fragmento.corte) s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', fragmento.corte); if (fragmento.cor) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n${fragmento.cor}`); if (fragmento.luz) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', fragmento.luz); if (fragmento.doisLados) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);');
    }; m.customProgramCacheKey = () => JSON.stringify([vertice, fragmento]); return m;
  };
  /** Neve em tudo o que olha para cima. */
  const comNeve = (m: MeshStandardMaterial) => vivo(m, { antes: 'varying vec3 vCima;', corpo: 'vec3 transformed=position; vCima=objectNormal;' }, { antes: 'varying vec3 vCima;', cor: 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.88,1.),smoothstep(.25,.75,normalize(vCima).y)*uW.w*.95);' });

  const ceu = malha(new PlaneGeometry(2, 2), new ShaderMaterial({ vertexShader: CEU_V, fragmentShader: CEU_F, uniforms: u, blending: NoBlending, depthWrite: false, depthTest: false }), -10); ceu.frustumCulled = false; cena.add(ceu);
  const difusa = new HemisphereLight(0xffffff, 0xffffff, 1), chave = new DirectionalLight(0xffffff, 1); chave.position.set(-2.1, 3.3, 2.3); chave.castShadow = true; chave.shadow.mapSize.set(1024, 1024); Object.assign(chave.shadow.camera, { left: -1.5, right: 1.5, top: 1.7, bottom: -1.5, near: .5, far: 9 }); chave.shadow.bias = -.0012; chave.shadow.normalBias = .02; chave.shadow.radius = 3; cena.add(difusa, chave);

  // A ilha.
  const ilha = new Group(); cena.add(ilha);
  const chao = malha(chaoDaIlha(), vivo(new MeshStandardMaterial({ roughness: 1, metalness: 0 }), { antes: 'attribute vec3 aT; varying vec3 vT,vP,vCima;', corpo: 'vec3 transformed=position; vT=aT; vP=position; vCima=objectNormal;' }, { antes: `varying vec3 vT,vP,vCima; ${NUVEM}`, cor: `{ float n=fb(vP.xz*11.), m=fb(vP.xz*34.+5.); vec3 c=mix(uGrama,uClara,smoothstep(.2,.8,vT.x*.55+n*.5))*(.72+m*.55); c=mix(c,mix(vec3(.2,.115,.06),vec3(.36,.23,.13),m),smoothstep(.25,.75,vT.y+(n-.5)*.7)); c=mix(c,mix(vec3(.12,.1,.12),vec3(.3,.26,.27),n),smoothstep(.2,.8,vT.z+(m-.5)*.4));
  float cobre=smoothstep(0.,.3,uW.w*1.5-n*.62-(1.-normalize(vCima).y)*1.1-.12); c=mix(c,mix(vec3(.6,.72,.92),vec3(.88,.94,1.),m*.8+.2),cobre); diffuseColor.rgb=c; }` })); chao.receiveShadow = true; ilha.add(chao);
  ilha.add(malha(espelhoDagua(), new ShaderMaterial({ vertexShader: AGUA_V, fragmentShader: AGUA_F, uniforms: u })));
  const pintado = comNeve(new MeshStandardMaterial({ vertexColors: true, roughness: .9, metalness: 0, side: DoubleSide })), lasca = comNeve(new MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, flatShading: true }));
  ilha.add(malha(rocha(), lasca)); ilha.add(sombreia(malha(pedras(), pintado)));
  const tronco = arvore(); ilha.add(sombreia(malha(tronco.madeira, pintado)));

  // A copa: cada raminho tem a sua hora de virar flor, folha verde, folha seca e nada. O miolo escuro e as maçãs seguem a mesma conta.
  const BALANCA = 'float v=sin(uT*1.1+position.x*3.+position.z*2.)*.6+sin(uT*2.7+position.x*9.)*.3; ', SOPRA = (quanto: string) => `transformed.x+=v*${quanto}*(.012+uVento*.05); transformed.z+=v*${quanto}*(.006+uVento*.03);`;
  const naCopa = (g: BufferGeometry, m: MeshStandardMaterial, vertice: { antes: string; corpo: string }, fragmento: Parameters<typeof vivo>[2], corte?: string) => {
    const no = malha(g, vivo(m, vertice, fragmento)), molde = vivo(new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: DoubleSide }), vertice, { antes: fragmento?.antes, corte }); no.customDepthMaterial = molde; usados.push(molde); no.frustumCulled = false; ilha.add(sombreia(no)); return no;
  };
  naCopa(folhagem(tronco.moitas), new MeshStandardMaterial({ roughness: .85, metalness: 0, side: DoubleSide, alphaTest: .4, alphaToCoverage: true }), { antes: 'attribute vec3 aQ; attribute vec4 aS; varying vec3 vFolha,vCarta;', corpo: `float e=uE+(aS.x-.5)*.2, flor=dura(e,-.12,.06,.5,.84), folha=dura(e,.46,.98,2.34,2.86), tam=max(flor*(.9+.2*aS.z),folha*(.92+.2*aS.z)), ehFlor=step(folha,flor)*step(.001,flor);
  vec3 verde=mix(mix(vec3(.05,.2,.025),vec3(.17,.38,.04),aS.y),mix(vec3(.2,.44,.05),vec3(.42,.62,.12),aS.y),1.-smoothstep(.8,1.2,e)), seca=aS.y<.36?vec3(.95,.52,.04):aS.y<.74?vec3(.86,.25,.02):vec3(.6,.075,.02); vec3 c=mix(mix(verde,seca,smoothstep(1.86,2.04,e)),vec3(.24,.11,.04),smoothstep(2.5,2.85,e));
  vFolha=mix(c*mix(.42,1.14,aS.w),mix(vec3(.98,.36,.55),vec3(1.,.86,.92),clamp(aS.y*.5+aS.w*.72-.12,0.,1.)),ehFlor); vCarta=vec3((uv.x+1.-ehFlor)*.5,uv.y,aS.w); ${BALANCA} vec3 transformed=position+aQ*tam; ${SOPRA('aS.w')}` },
  { antes: 'varying vec3 vFolha,vCarta;', cor: 'vec4 carta=texture2D(uFolhas,vCarta.xy); carta.rgb/=max(carta.a,.004); diffuseColor.a=carta.a; diffuseColor.rgb=mix(vFolha*vec3(.82,.9,.8),vFolha*vec3(1.2,1.1,.95),carta.g)*mix(.3,1.12,carta.r); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.7,.18),carta.b*.85);', luz: 'totalEmissiveRadiance+=diffuseColor.rgb*(.08+.12*vCarta.z+.16*uW.x)*mix(.3,1.,uDia);', doisLados: true }, 'if(texture2D(uFolhas,vCarta.xy).a<.4) discard;');
  naCopa(miolo(tronco.moitas), new MeshStandardMaterial({ roughness: 1, metalness: 0 }), { antes: 'attribute vec3 aC; attribute float aS; varying vec3 vFolha;', corpo: `float e=uE+(aS-.5)*.1, flor=dura(e,-.1,.1,.46,.8), folha=dura(e,.5,1.,2.3,2.8); vFolha=mix(mix(vec3(.045,.17,.022),vec3(.5,.15,.018),smoothstep(1.86,2.04,e)),vec3(.86,.44,.56),step(folha,flor)); ${BALANCA} vec3 transformed=mix(aC,position,max(flor,folha)); ${SOPRA('.7')}` }, { antes: 'varying vec3 vFolha;', cor: 'diffuseColor.rgb=vFolha;' });
  naCopa(macas(tronco.moitas), new MeshStandardMaterial({ roughness: .32, metalness: 0 }), { antes: 'attribute vec3 aC; attribute float aS; varying vec3 vFolha;', corpo: `float e=uE+(aS-.5)*.24; vFolha=mix(vec3(.34,.46,.06),vec3(.74,.03,.025),smoothstep(1.2,1.5,e)); ${BALANCA} vec3 transformed=mix(aC,position,dura(e,1.02,1.24,2.4,2.62)); ${SOPRA('1.')}` }, { antes: 'varying vec3 vFolha;', cor: 'diffuseColor.rgb=vFolha;' });
  // O que já caiu: pétalas, depois folhas, até a neve cobrir.
  const caidas = (() => {
    const n = 430, pos: number[] = [], canto: number[] = [], dado: number[] = [], indice: number[] = [];
    for (let i = 0; i < n; i++) { const a = sorte(i + 31) * VOLTA, r = .1 + Math.pow(sorte(i + 77), .8) * .82, x = ARVORE.x + Math.sin(a) * r, z = ARVORE.z + Math.cos(a) * r; if (Math.hypot(x, z) > RAIO - .1) continue; const y = Math.max(relevo(x, z) + .008, .02), g = sorte(i + 5) * VOLTA, l = .03 * (.7 + sorte(i + 8) * .6), k = pos.length / 3; for (const [p, q] of [[-1, 0], [0, -.5], [1, 0], [0, .5]]) { pos.push(x, y, z); canto.push((Math.cos(g) * p - Math.sin(g) * q) * l, sorte(i + 12) * .008 * (p + 1), (Math.sin(g) * p + Math.cos(g) * q) * l); dado.push(sorte(i + 15), sorte(i + 19)); } indice.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('aQ', new BufferAttribute(new Float32Array(canto), 3)); g.setAttribute('aS', new BufferAttribute(new Float32Array(dado), 2)); g.setIndex(indice);
    return malha(paraCima(g), vivo(new MeshStandardMaterial({ roughness: .9, metalness: 0, side: DoubleSide }), { antes: 'attribute vec3 aQ; attribute vec2 aS; varying vec3 vFolha;', corpo: 'float e=uE+(aS.x-.5)*.5, petala=dura(e,.2,.6,1.,1.25), folha=dura(e,1.88,2.3,3.05,3.2); vFolha=petala>folha?mix(vec3(.95,.42,.58),vec3(1.,.84,.9),aS.y):aS.y<.4?vec3(.82,.42,.04):aS.y<.75?vec3(.66,.18,.02):vec3(.42,.07,.02); vec3 transformed=position+aQ*max(petala*.8,folha);' }, { antes: 'varying vec3 vFolha;', cor: 'diffuseColor.rgb=vFolha;', doisLados: true }));
  })(); caidas.receiveShadow = true; caidas.frustumCulled = false; ilha.add(caidas);
  const campo = malha(prado(900), vivo(new MeshStandardMaterial({ roughness: 1, metalness: 0, side: DoubleSide }), { antes: 'attribute vec3 aQ,aS; varying vec4 vCampo;', corpo: `float flor=dura(uE+(aS.y-.5)*.2,-.12,.12,1.55,1.95), alto=aS.x>.5?flor:mix(1.,.16,uW.w)*mix(1.,.8,uW.z); float v=sin(uT*1.6+position.x*7.+position.z*5.)*.6+sin(uT*3.1+position.x*17.)*.3; vec3 transformed=position+aQ*alto; transformed.x+=v*min(aS.z,1.)*(.006+uVento*.03)*alto;
  vec3 petala=aS.y<.3?vec3(1.,.9,.95):aS.y<.55?vec3(1.,.68,.08):aS.y<.8?vec3(.94,.3,.5):vec3(.56,.34,.95); vCampo=vec4(aS.z>1.015?petala:aS.z>1.005?vec3(1.,.8,.2):vec3(0.),aS.z>1.005?1.:0.); vCampo.rgb+=(1.-vCampo.a)*vec3(aS.y,min(aS.z,1.),0.);` }, { antes: 'varying vec4 vCampo;', cor: 'diffuseColor.rgb=mix(mix(uGrama,uClara,vCampo.r*.6+vCampo.g*.55)*1.12,vCampo.rgb,step(.5,vCampo.a));', doisLados: true })); campo.receiveShadow = true; campo.frustumCulled = false; ilha.add(campo);

  // O balanço, a lanterna e a surpresa da estação.
  const vai = new Group(), corda = tronco.balanco[1] - relevo(tronco.balanco[0], tronco.balanco[2]) - .15; vai.position.set(...tronco.balanco); vai.add(sombreia(malha(balanco(corda), pintado))); ilha.add(vai);
  const lampiao = new Group(); lampiao.position.set(...tronco.lanterna); { const g = new Bancada().por('latao', haste(.003, .07, 6), { em: [0, -.035, 0] }).por('ouro', torno([[.001, -.07], [.03, -.092], [.034, -.098], [.028, -.1], [.001, -.1]], 12)).por('ouro', torno([[.001, -.176], [.03, -.176], [.03, -.168], [.022, -.164], [.001, -.164]], 12)); for (let i = 0; i < 4; i++) g.por('ouro', haste(.0028, .068, 5), { em: [Math.sin(i / 4 * VOLTA) * .025, -.132, Math.cos(i / 4 * VOLTA) * .025] }); const m = g.montar(mat); grupos.push(m); lampiao.add(m); }
  const chama = malha(bola(.018).scale(1, 1.35, 1), new MeshStandardMaterial({ color: '#4a3018', emissive: new Color('#ffa03c'), emissiveIntensity: 0 })), vela = new PointLight('#ffab58', 0, 1.7, 1.5); chama.position.y = vela.position.y = -.134; lampiao.add(chama, vela); ilha.add(lampiao);
  const clarao = malha(new PlaneGeometry(.62, .62), new ShaderMaterial({ vertexShader: BRILHO_V, fragmentShader: SOL_F, uniforms: { uT: u.uT, uForca: { value: 0 }, uCor: { value: new Color('#ff9a3c') } }, transparent: true, depthWrite: false, blending: AdditiveBlending }), 6); lampiao.add(clarao); clarao.position.y = -.134;
  const VIRA = [.2, .5, -.25, .42], chaoDoCanto = relevo(CANTO.x, CANTO.z) + .004, canto = surpresas().map((g, i) => { const no = sombreia(malha(g, pintado)); no.position.set(CANTO.x, chaoDoCanto, CANTO.z); no.rotation.y = VIRA[i]; ilha.add(no); return no; });

  // O peixe do lago pula quando a água é tocada.
  const saltador = sombreia(malha(peixe(), pintado), false); saltador.visible = false; ilha.add(saltador);

  // O que se mexe no ar.
  { const n = 64, pos: number[] = [], origem: number[] = [], sorteio: number[] = [], indice: number[] = [], dados = sorteados(n, 17); for (let i = 0; i < n; i++) { const [x, y, z, r] = tronco.moitas[Math.floor(sorte(i + 3) * tronco.moitas.length)], k = pos.length / 3; for (const [p, q] of [[-1, 0], [0, -.5], [1, 0], [0, .5]]) { pos.push(p, 0, q); origem.push(x + (sorte(i + 60) - .5) * r, y, z + (sorte(i + 90) - .5) * r); sorteio.push(dados[i * 4], sorte(i + 200), dados[i * 4 + 2], dados[i * 4 + 3]); } indice.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('aO', new BufferAttribute(new Float32Array(origem), 3)); g.setAttribute('aG', new BufferAttribute(new Float32Array(sorteio), 4)); g.setIndex(indice); const no = malha(g, new ShaderMaterial({ vertexShader: QUEDA_V, fragmentShader: COR_F, uniforms: u, side: DoubleSide })); no.frustumCulled = false; ilha.add(no); }
  const pontos = (n: number, semente: number, m: ShaderMaterial, ordem: number) => { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aG', new BufferAttribute(sorteados(n, semente), 4)); const no = new Points(g, m); no.frustumCulled = false; no.renderOrder = ordem; usados.push(g, m); return no; };
  ilha.add(pontos(26, 23, new ShaderMaterial({ vertexShader: VAGA_V, fragmentShader: PONTO_F, uniforms: { ...u, uC: { value: new Color('#c8f060') }, uD: { value: new Color('#fff2a8') } }, transparent: true, depthWrite: false, blending: AdditiveBlending }), 5));
  const agua = { ...u, uIdade: { value: 9 }, uForca: { value: .5 }, uC: { value: new Color('#a6dcff') }, uD: { value: new Color('#ffffff') } }, respingo = pontos(34, 57, new ShaderMaterial({ vertexShader: FAISCA_V, fragmentShader: PONTO_F, uniforms: agua, transparent: true, depthWrite: false }), 6); respingo.scale.setScalar(.2); ilha.add(respingo);
  const neve = pontos(210, 71, new ShaderMaterial({ vertexShader: NEVE_V, fragmentShader: NEVE_F, uniforms: u, transparent: true, depthWrite: false }), 5); cena.add(neve);
  { const pos: number[] = [], asa: number[] = [], dado: number[] = []; for (let i = 0; i < 7; i++) { const ave = i > 3 ? 1 : 0, g = [sorte(i + 2), i * 1.9, sorte(i + 7), ave]; for (const l of [-1, 1]) for (const [x, y] of ave ? [[0, .32], [l * 1, -.05], [0, -.16], [0, .32], [l * .55, .3], [l * 1, -.05]] : [[0, .5], [l * .95, .95], [0, -.1], [0, 0], [l * .75, -.75], [0, -.45]]) { pos.push(0, 0, 0); asa.push(x, y, 0); dado.push(...g); } } const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('aA', new BufferAttribute(new Float32Array(asa), 3)); g.setAttribute('aG', new BufferAttribute(new Float32Array(dado), 4)); const no = malha(g, new ShaderMaterial({ vertexShader: ASAS_V, fragmentShader: COR_F, uniforms: u, side: DoubleSide })); no.frustumCulled = false; ilha.add(no); }

  // A roda do ano.
  const roda = new Group(); cena.add(roda);
  const esmaltado = criarEsmalte(168, (c, w, h) => gravar(c, w, h)); usados.push(esmaltado); esmaltado.material.envMap = reflexo.textura; esmaltado.material.envMapIntensity = .85; esmaltado.pintar(true); roda.add(malha(coroa(RODA_DE, RODA_ATE, RODA_Y0, RODA_Y1), esmaltado.material));
  { const g = new Bancada().por('latao', torno([[RODA_DE, RODA_Y0 - .006], [RODA_ATE, RODA_Y1 - .006], [RODA_ATE, RODA_Y1 - .05], [RODA_DE, RODA_Y0 - .05], [RODA_DE, RODA_Y0 - .006]], 160)).por('ouro', aro(RODA_DE, .014, 160), { giro: [Math.PI / 2, 0, 0], em: [0, RODA_Y0 + .002, 0] }).por('ouro', aro(RODA_ATE, .017, 160), { giro: [Math.PI / 2, 0, 0], em: [0, RODA_Y1 + .002, 0] }).montar(mat); roda.add(g); grupos.push(g); }
  // Uma joia no começo de cada estação, na cor do elemento dela.
  const meioR = (RODA_DE + RODA_ATE) / 2, meioY = (RODA_Y0 + RODA_Y1) / 2, deita = Math.atan2(RODA_Y0 - RODA_Y1, RODA_ATE - RODA_DE), joias = (['ar', 'fogo', 'terra', 'agua'] as const).map(nome => {
    const no = new Group(), c = new Color(AURA[nome]), m = new MeshPhysicalMaterial({ color: c, roughness: .12, metalness: .55, clearcoat: 1, clearcoatRoughness: .06, emissive: c, emissiveIntensity: .3, flatShading: true, envMap: reflexo.textura, envMapIntensity: 1.2 }), deitada = new Group(); deitada.rotation.x = deita; no.add(deitada); deitada.add(malha(por(pedraLapidada(.064, .06, 8), { em: [0, .03, 0] }), m)); const g = new Bancada().por('ouro', torno([[.06, -.01], [.088, -.01], [.09, .016], [.08, .03], [.068, .034], [.062, .02], [.06, -.01]], 28)).montar(mat); grupos.push(g); deitada.add(g); roda.add(no); return { no, m, luz: 0 };
  });
  // O Sol fica parado na frente, virado para nós; a roda passa por ele.
  const sol = new Group(), ouroSol = new MeshStandardMaterial({ color: '#ffd68a', metalness: .85, roughness: .28, emissive: new Color('#ff9226'), emissiveIntensity: .4, envMap: reflexo.textura });
  { const raios: BufferGeometry[] = []; for (let i = 0; i < 16; i++) { const g = torno([[.017, 0], [.0001, i % 2 ? .04 : .06]], 4); g.deleteAttribute('uv'); raios.push(por(por(g, { giro: [Math.PI / 2, 0, 0], em: [0, 0, .056] }), { giro: [0, i / 16 * VOLTA, 0] })); } const g = mergeGeometries(raios)!; raios.forEach(r => r.dispose()); const giro = new Group(); giro.add(malha(g, ouroSol), malha(bola(.061).scale(1, .62, 1), ouroSol)); sol.add(giro); sol.rotation.x = Math.PI / 2 - INCLINA; sol.position.set(0, RODA_Y0 + .055, RODA_DE + .02); cena.add(sol); }
  const brilho = malha(new PlaneGeometry(.95, .95), new ShaderMaterial({ vertexShader: BRILHO_V, fragmentShader: SOL_F, uniforms: { uT: u.uT, uForca: { value: .8 }, uCor: { value: new Color('#ffb04c') } }, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending }), 8); brilho.position.copy(sol.position); brilho.position.z += .05; brilho.rotation.x = -INCLINA; cena.add(brilho);
  const faiscas = pontos(60, 41, new ShaderMaterial({ vertexShader: FAISCA_V, fragmentShader: PONTO_F, uniforms: u, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending }), 9); faiscas.scale.setScalar(.45); cena.add(faiscas);

  let ladoSul: boolean | null = null, nasceu = 0, partida = 0, visto = NaN, longitude = 0, sombraDe = NaN, passada = -1, nitidez = 1, leve = false, soma = 0, vezes = 0, tomba = 0, luzVista = false, tela = { largura: 1, altura: 1, palco: { x: 0, y: 0, largura: 1, altura: 1 } };
  let dia = NaN, poente = 0, volta = NaN, lua = 0, tocado = 0, salto = 9, caiu = true, pulo = 9, embalo = 0;
  const peso = [0, 0, 0, 0], POR_CIMA: Partial<Record<Cor, readonly [number, number, number]>> = POENTE;
  /** A cor de agora: as quatro estações pelo peso, entre a noite e o dia, com o poente por cima. */
  const mistura = (campo: Cor, para: Color) => { const c = [0, 0, 0], por = POR_CIMA[campo]; for (let k = 0; k < 3; k++) { for (let i = 0; i < 4; i++) c[k] += (NOITES[i][campo][k] + (DIAS[i][campo][k] - NOITES[i][campo][k]) * dia) * peso[i]; if (por) c[k] += (por[k] - c[k]) * poente * .75; } para.setRGB(c[0], c[1], c[2]); };
  const numero = (campo: Numero, claro = dia) => peso.reduce((total, k, i) => total + (NOITES[i][campo] + (DIAS[i][campo] - NOITES[i][campo]) * claro) * k, 0);
  const iluminar = () => {
    for (const [campo, para] of [['alto', u.uAlto], ['baixo', u.uBaixo], ['luz', u.uLuz], ['nuvem', u.uNuvem], ['sombra', u.uSombra], ['grama', u.uGrama], ['clara', u.uClara], ['agua', u.uAgua], ['reflexo', u.uReflexo]] as const) mistura(campo, para.value);
    mistura('chave', chave.color); mistura('cima', difusa.color); mistura('chao', difusa.groundColor); chave.intensity = numero('forca'); difusa.intensity = numero('difusa'); u.uDia.value = dia; u.uAurora.value = peso[3] * (1 - dia); u.uRaio.value = numero('sol', 1) * (1 + poente * .5);
    // O Sol desce para trás do pé da cena enquanto a Lua sobe, e o contrário.
    u.uSolEm.value.set([numero('x', 1), -.3 + (numero('y', 1) + .3) * dia]); u.uLuaEm.value.set([numero('x', 0), -.3 + (numero('y', 0) + .3) * (1 - dia)]);
  };
  const naRoda = (graus: number, no: Group) => { const a = VOLTA - graus * GRAU; no.position.set(Math.sin(a) * meioR, meioY, -Math.cos(a) * meioR); no.rotation.y = Math.PI - a; };
  return {
    medir: (largura, altura, densidade, palco) => {
      nitidez = densidade; tela = { largura, altura, palco }; renderer.setPixelRatio(leve ? Math.min(1.4, densidade) : densidade); renderer.setSize(largura, altura, false);
      const longe = altura / escalaDaIlha(palco.largura, palco.altura) / 2 / Math.tan(camera.fov * GRAU / 2); camera.aspect = largura / altura; camera.setViewOffset(largura, altura, largura / 2 - (palco.x + palco.largura / 2), altura / 2 - (palco.y + palco.altura / 2), largura, altura);
      camera.position.set(0, MEIO + Math.sin(INCLINA) * longe, Math.cos(INCLINA) * longe); camera.lookAt(0, MEIO, 0); u.uPx.value = altura * densidade / (2 * Math.tan(camera.fov * GRAU / 2));
      // O céu se mede pelo palco, que vai até o pé do canvas; o resto, em cima, fica atrás do cabeçalho.
      const alto = altura - Math.max(0, palco.y - 6); u.uLargo.value = largura / alto; u.uEscala.value = altura / alto; u.uPe.value = .24 * alto / altura;
    },
    virar: aoChegar => { aoChegar?.(); },
    /** Uma lufada de vento na árvore. */
    rajada: quanto => { u.uVento.value = Math.min(1.4, u.uVento.value + quanto); },
    desenhar: (dt, _giro, estado) => {
      const dela = estado.ceu; if (!dela) return; const seco = dt === 0, v = dela.viagem.current; u.uT.value = seco ? 3.4 : u.uT.value + dt; u.uIdade.value += dt; u.uVento.value *= Math.exp(-dt * 1.1); const t = u.uT.value;
      if (dela.sul !== ladoSul) { ladoSul = dela.sul; u.uLado.value = dela.sul ? -1 : 1; joias.forEach((joia, i) => naRoda(longitudeDa(i, dela.sul ? 'south' : 'north'), joia.no)); visto = NaN; }
      if (!leve && dt && dt < .05) { soma += dt; if (++vezes === 60) { if (soma / vezes > 1 / 42) { leve = true; renderer.setPixelRatio(Math.min(1.4, nitidez)); renderer.setSize(tela.largura, tela.altura, false); } vezes = soma = 0; } }
      // Na chegada, a roda traz a estação passada até hoje. Depois, segue o dedo; longe demais, pula anos inteiros, que na roda são a mesma volta.
      if (seco) { v.agora = v.alvo; nasceu = 1; }
      else if (nasceu < 1) { if (!nasceu) partida = v.alvo - ANO_MS * .27; nasceu = v.puxando ? 1 : Math.min(1, nasceu + dt / 2.6); v.agora = partida + (v.alvo - partida) * (1 - (1 - nasceu) ** 3); }
      else { const falta = v.alvo - v.agora; if (Math.abs(falta) > ANO_MS * 1.35) v.agora += Math.trunc(falta / ANO_MS) * ANO_MS; const passo = (v.alvo - v.agora) * (1 - Math.exp(-dt * (v.puxando ? 20 : 3.4))), teto = ANO_MS * dt * .3; v.agora += v.puxando ? passo : Math.max(-teto, Math.min(teto, passo)); }
      const anda = v.agora - (Number.isNaN(visto) ? v.agora : visto);
      if (v.agora !== visto) {
        visto = v.agora; longitude = longitudeDoSol(v.agora); const E = estacaoEm(longitude, dela.sul ? 'south' : 'north'); u.uE.value = E;
        // A cara de cada estação já está pronta no primeiro dia dela: a troca acontece nos últimos dez dias da anterior.
        for (let i = 0; i < 4; i++) { const x = ((E - i + .12) % 4 + 4) % 4; peso[i] = suave(x / .14) * (1 - suave((x - 1) / .14)); } u.uW.value.set(peso);
        roda.rotation.y = Math.PI - longitude * GRAU; const inicio = longitudeDa(Math.floor(E), dela.sul ? 'south' : 'north') / 360; esmaltado.acender(inicio, inicio + (E % 1) / 4);
        canto.forEach((no, i) => { const x = peso[i], pula = x < 1 ? x * x * (2.6 * x - 1.6) : 1; no.visible = x > .02; no.scale.setScalar(Math.max(.001, pula)); });
        if (Math.abs(E - sombraDe) > .004 || Number.isNaN(sombraDe)) { sombraDe = E; renderer.shadowMap.needsUpdate = true; }
        // Passou para outra estação: a joia dela solta faíscas.
        const nova = Math.floor(E); if (passada >= 0 && nova !== passada && !seco && nasceu >= 1) { u.uForca.value = .6; u.uIdade.value = 0; } passada = nova;
      }
      // A luz: a que veio de fora ou, sem ela, a hora mais bonita de cada estação (o inverno, com a aurora).
      const querDia = dela.luz ? dela.luz.dia : 1 - peso[3], querPoente = dela.luz?.poente ?? 0, querLua = dela.luz && !dela.luz.lua ? 0 : 1, k = seco || Number.isNaN(dia) ? 1 : 1 - Math.exp(-dt * 2.1), claroAntes = dia, poenteAntes = poente;
      dia = Number.isNaN(dia) ? querDia : dia + (querDia - dia) * k; poente += (querPoente - poente) * k; lua += (querLua - lua) * k; u.uLua.value = lua * suave((1 - dia) * 1.3); if (anda || !luzVista || Math.abs(dia - claroAntes) + Math.abs(poente - poenteAntes) > 1e-5) { luzVista = true; iluminar(); }
      // A fase é a da data; numa viagem rápida ela segue com calma, para não piscar.
      const fase = voltaEm(v.agora), gira = Number.isNaN(volta) || seco ? 0 : ladoCurto(fase - volta), limite = dt * 150; volta = gira ? volta + Math.max(-limite, Math.min(limite, gira)) : fase; u.uVolta.value = volta * GRAU;
      // O que foi tocado responde.
      if (dela.toque && dela.toque.n !== tocado) { tocado = dela.toque.n; if (!seco) { const { onde } = dela.toque; if (onde === 'lago') { u.uOnda.value[2] = 0; if (peso[3] < .5) { salto = 0; caiu = false; } agua.uIdade.value = 0; respingo.position.set(LAGO.x - (peso[3] < .5 ? .13 : 0), LAGO.nivel + .02, LAGO.z); } else if (onde === 'canto') pulo = 0; else if (onde === 'balanco') embalo = .62; } }
      u.uOnda.value[2] += dt; agua.uIdade.value += dt; respingo.visible = agua.uIdade.value < 1.8; pulo += dt; embalo *= Math.exp(-dt * .45); salto += dt / .95; saltador.visible = salto < 1;
      if (salto < 1) { saltador.position.set(LAGO.x - .13 + salto * .26, LAGO.nivel - .05 + Math.sin(salto * Math.PI) * .36, LAGO.z); saltador.rotation.set(Math.sin(salto * 14) * .16, 0, Math.cos(salto * Math.PI) * 1.15); }
      else if (!caiu) { caiu = true; u.uOnda.value[2] = 0; agua.uIdade.value = 0; respingo.position.x = LAGO.x + .13; }
      canto.forEach((no, i) => { const p = pulo / .95; no.position.y = chaoDoCanto + (p < 1 ? Math.abs(Math.sin(p * Math.PI * 2)) * (1 - p) * .17 : 0); no.rotation.y = VIRA[i] + (p < 1 ? Math.sin(p * Math.PI * 3) * (1 - p) * .5 : 0); });
      const noite = Math.min(1, 1 - dia + peso[2] * .45 + poente * .5), chega = seco ? 1 : suave(nasceu * 1.6); tomba += (Math.max(-.3, Math.min(.3, -anda / ANO_MS * 26)) - tomba) * (1 - Math.exp(-dt * 5));
      ilha.rotation.y = (seco ? 0 : Math.sin(t * .22) * .06) + tomba; ilha.position.y = seco ? 0 : Math.sin(t * .8) * .012; ilha.scale.setScalar(.86 + .14 * chega);
      vai.rotation.x = seco ? .1 : Math.sin(t * 1.5) * (.13 + u.uVento.value * .3 + embalo); lampiao.rotation.z = seco ? 0 : Math.sin(t * 1.2 + 1) * (.05 + u.uVento.value * .25); const pisca = seco ? 1 : .92 + .08 * Math.sin(t * 9) * Math.sin(t * 5.3); chama.material.emissiveIntensity = noite * 3 * pisca; vela.intensity = noite * .8 * pisca; clarao.material.uniforms.uForca.value = noite * .8 * pisca; clarao.rotation.set(-INCLINA, -ilha.rotation.y, 0);
      sol.children[0].rotation.y = seco ? 0 : t * .16; ouroSol.emissiveIntensity = seco ? .4 : .4 + Math.sin(t * 1.6) * .07; const dentro = u.uE.value % 1, perto = dentro < .5 ? Math.floor(u.uE.value) : (Math.floor(u.uE.value) + 1) % 4, falta = Math.min(dentro, 1 - dentro) * 90;
      joias.forEach((joia, i) => { const quer = i === perto && falta < 8 ? 1 : 0; joia.luz = seco ? quer : joia.luz + (quer - joia.luz) * (1 - Math.exp(-dt * 6)); joia.m.emissiveIntensity = .28 + joia.luz * .5; }); joias[perto].no.getWorldPosition(faiscas.position); faiscas.visible = u.uIdade.value < 1.8;
      renderer.render(cena, camera);
      const onde = (no: Group) => { no.getWorldPosition(ponto); const frente = ponto.z > .1; ponto.project(camera); return frente ? { x: (ponto.x + 1) / 2 * tela.largura - tela.palco.x, y: (1 - ponto.y) / 2 * tela.altura - tela.palco.y } : { x: -999, y: -999 }; };
      const naIlha = (x: number, y: number, z: number) => { ponto.set(x, y, z).applyMatrix4(ilha.matrixWorld).project(camera); return { x: (ponto.x + 1) / 2 * tela.largura - tela.palco.x, y: (1 - ponto.y) / 2 * tela.altura - tela.palco.y }; };
      Object.assign(dela.lugares.current, { lago: naIlha(LAGO.x, LAGO.nivel, LAGO.z), canto: naIlha(CANTO.x, chaoDoCanto + .16, CANTO.z), lanterna: naIlha(tronco.lanterna[0], tronco.lanterna[1] - .13, tronco.lanterna[2]), balanco: naIlha(tronco.balanco[0], tronco.balanco[1] - corda, tronco.balanco[2]) });
      joias.forEach((joia, i) => { dela.lugares.current[`estacao${i}`] = onde(joia.no); }); const la = dela.lugares.current.sol = onde(sol), alca = dela.alca.current; if (alca) alca.style.translate = `${la.x.toFixed(1)}px ${la.y.toFixed(1)}px`;
    },
    soltar: () => { grupos.forEach(soltar); usados.forEach(item => item.dispose()); renderer.dispose(); renderer.forceContextLoss(); },
  };
}
