/**
 * O balão da Arcádia: o cronômetro do lazer, todo feito por código. Ele sai da ilha e sobe com o tempo (`fracao` é a altura): passa pelas
 * nuvens, deixa o mar de nuvens embaixo e chega às estrelas. Não há meta, então não há chegada. O fogo aceso é o tempo correndo; na pausa
 * fica só a chama-piloto e o balão paira. Com um limite do dia (`forca`), uma corda o prende: ela estica com o uso e fica de ouro ao passar.
 * O retrato do que está sendo feito (`objeto`) vai nos três medalhões do pano. O céu segue a hora do aparelho (`hora`).
 */
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Group, HemisphereLight, Mesh, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, PointLight, Points, RepeatWrapping,
  SRGBColorSpace, Scene, ShaderMaterial, SphereGeometry, TextureLoader, WebGLRenderer, type IUniform, type Object3D, type Texture,
} from 'three';
import { Bancada, aro, bola, criarMateriais, criarReflexo, fio, haste, por, soltar, sorte, torno, tornoMacio, type P2 } from '@/components/reliquias/oficina';
import { FAISCA_V, PONTO_F, sorteados, suave, type AmpulhetaEmCena } from '@/components/foco/cena-comum';
import { ceuDaHora, seloDoLugar, type LugarDaIlha } from '@/lib/arcadia/lugares';
import type { ElementId } from '@/types';
import { CEU_V, NUVEM } from './ceu';
import { Monte, VOLTA, chao, coluna, folhagem, naAgua, pintada, rochedo, terreno, type Tufo } from './ilha-pecas';

/** Quanto da cena cabe no palco e para onde a câmera olha. */
const ALTURA = 4.2, LARGURA = 2.5, MEIO = -.62, DEITA = [Math.PI / 2, 0, 0] as const;
const GOMOS = 18;

/** O céu inteiro. `uAlto` escurece o alto, traz as estrelas e a aurora; `uSobe` faz as nuvens descerem. */
const CEU_F = `uniform float uT,uDia,uTarde,uPasso,uLargo,uAlto,uSobe; varying vec2 vU; ${NUVEM}
void main(){ vec2 p=vec2((vU.x-.5)*uLargo,vU.y); float al=uAlto, longe=smoothstep(.45,1.,al); vec3 alto=mix(vec3(.004,.012,.045),vec3(.035,.13,.4),uDia), baixo=mix(vec3(.02,.06,.19),vec3(.24,.46,.8),uDia); alto=mix(alto,vec3(.03,.045,.17),uTarde*.7); baixo=mix(baixo,vec3(.78,.32,.18),uTarde*.75);
 alto=mix(alto,vec3(.004,.009,.045),longe*.92); baixo=mix(baixo,mix(vec3(.03,.1,.34),vec3(.12,.34,.78),uDia)+vec3(.5,.18,.06)*uTarde,longe*.8); float curva=p.x*p.x*.22*longe; float y=p.y+curva;
 vec3 c=mix(baixo,alto,smoothstep(.16,mix(.95,.6,longe),y)); float noite=max(1.-max(uDia,uTarde*.6),longe);
 c+=mix(vec3(.12,.3,.85),vec3(.4,.65,1.),uDia)*exp(-pow((y-.24)*13.,2.))*longe*.55;
 for(int k=0;k<2;k++){ float f=k==0?40.:84.; vec2 g=vec2(p.x,p.y+uSobe*.004)*f+float(k)*17.; vec2 i=floor(g); float n=h(i); vec2 e=fract(g)-.5-(vec2(h(i+3.),h(i+8.))-.5)*.6; c+=mix(vec3(.72,.84,1.),vec3(1.,.9,.72),h(i+5.))*step(k==0?.93:.9-longe*.08,n)*exp(-dot(e,e)*(k==0?80.:46.))*(.55+.45*sin(uT*(1.+n*3.)+n*90.))*noite*smoothstep(.22,.55,p.y)*(k==0?1.:.55); }
 if(noite*longe>.01){ float via=dot(p-vec2(.1,.62),normalize(vec2(.5,1.))); float po=fb(p*6.+3.); c+=mix(vec3(.16,.2,.5),vec3(.42,.3,.5),po)*exp(-via*via*34.)*po*po*noite*longe*1.1*smoothstep(.3,.6,p.y); }
 if(noite*al>.55){ float ax=p.x*2.4+fb(vec2(p.x*1.6+uT*.035,uT*.02))*2.2, veu=pow(rd(vec2(ax*3.2,uT*.12)),2.)*smoothstep(.3,.42,y)*smoothstep(.86,.44,y); c+=mix(vec3(.05,.75,.5),vec3(.38,.2,.95),smoothstep(.38,.8,y))*veu*(.6+.4*sin(ax*26.))*noite*smoothstep(.62,.92,al)*.5; }
 vec2 astro=vec2(-uLargo*.35,.8); float raio=mix(.05,.082,al)*(1.-uDia*.2), d=length(p-astro); vec3 luz=mix(vec3(.72,.83,1.),vec3(1.,.86,.6),max(uDia,uTarde)); float lua=1.-max(uDia,uTarde); vec2 q=(p-astro)/raio; float mancha=d<raio*1.05?fb(q*1.5+4.)*lua:0.;
 float disco=smoothstep(raio*1.03,raio*.95,d), relevo=clamp(.62+.5*dot(q,normalize(vec2(-.5,.6)))*lua+.2*(1.-lua),0.,1.15); c+=luz*(exp(-d*d/(raio*raio*5.))*.34+exp(-d*7.)*.13); float solar=1.-lua, giroSol=atan(p.y-astro.y,p.x-astro.x); c+=mix(vec3(1.,.74,.36),vec3(1.,.5,.22),uTarde)*solar*(exp(-d*d/(raio*raio*3.2))*.75+exp(-d*5.5)*.2*(.72+.28*sin(giroSol*9.+uT*.09)*sin(giroSol*5.-uT*.06))); vec3 astroCor=mix(mix(luz,vec3(1.),.45)*relevo*(1.05-mancha*.5),mix(vec3(1.35,1.25,1.02),vec3(1.25,.86,.5),smoothstep(.35,1.05,length(q))),solar); c=mix(c,astroCor,disco*.97);
 float ciclo=uT/9.+.55, ele=floor(ciclo), rasga=fract(ciclo)*9.; vec2 de=vec2((h(vec2(ele,2.))-.3)*uLargo*.8,.75+h(vec2(ele,5.))*.2), rumo=normalize(vec2(-1.,-.42)), v=p-de; float anda=dot(v,rumo), lado=abs(dot(v,vec2(-rumo.y,rumo.x))), ponta=rasga*.75; c+=vec3(.85,.93,1.)*smoothstep(.0035,.0,lado)*smoothstep(ponta-.2,ponta,anda)*step(anda,ponta)*smoothstep(.9,.3,rasga)*noite;
 if(longe<.99){ float passa=exp(-pow((al-.3)*3.6,2.)); vec2 w=vec2(p.x*1.6+uT*.012+uPasso*.2,p.y*2.7+uSobe*.16); float nv=fb(w+fb(w*1.4)*.5), alem=fb(w+vec2(-.07,.1)+fb(w*1.4+vec2(-.07,.1))*.5), cheia=smoothstep(.56-passa*.14,.78-passa*.1,nv)*(1.-longe)*smoothstep(1.05,.6,p.y-passa*.4);
 vec3 sombra=mix(vec3(.03,.065,.19),vec3(.42,.58,.86),uDia), clara=mix(vec3(.13,.21,.45),vec3(.97,.98,1.),uDia); clara=mix(clara,vec3(1.,.66,.42),uTarde*.75); sombra=mix(sombra,vec3(.36,.2,.34),uTarde*.7); c=mix(c,mix(sombra,clara,clamp(.45+(nv-alem)*4.5,0.,1.)),cheia*(.55+.3*uDia)); }
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
/** O mar de nuvens, entre a ilha e o balão: de perto no começo, longe e curvo lá do alto. */
const MAR_F = `uniform float uT,uDia,uTarde,uPasso,uLargo,uAlto,uSobe; varying vec2 vU; ${NUVEM}
void main(){ float al=uAlto, longe=smoothstep(.45,1.,al), perto=1.-smoothstep(.0,.3,al); vec2 p=vec2((vU.x-.5)*uLargo,vU.y); p.y+=p.x*p.x*.22*longe; vec3 c=vec3(0.); float a=0.;
 for(int k=0;k<4;k++){ float f=float(k), fino=mix(2.2,5.4,smoothstep(.1,.9,al)); float n=fb(vec2(p.x*(fino-f*.45)+uT*(.014+f*.009)+uPasso*(.12+f*.1)+f*9.,p.y*(5.+longe*9.)-uT*.01+f*3.)); float topo=mix(.17,.25,longe)-perto*.12-f*mix(.05,.045,longe)+(n-.5)*mix(.22,.07,longe); float m=smoothstep(topo+.03,topo-mix(.08,.025,longe),p.y);
  vec3 claro=mix(vec3(.17,.27,.54),vec3(.88,.93,1.),uDia)+vec3(.55,.2,.05)*uTarde, escuro=mix(vec3(.025,.055,.17),vec3(.34,.5,.8),uDia)+vec3(.12,.02,.04)*uTarde; vec3 q=mix(escuro,claro,smoothstep(-.12,.03,p.y-topo+(n-.5)*.12)*(.5+n*.62)); c=mix(c,q,m); a=max(a,m*(.8+f*.07)); }
 gl_FragColor=vec4(c,a);
 #include <colorspace_fragment>
}`;
/** Fiapos de nuvem que passam pela frente enquanto ele atravessa a camada. */
const VEU_F = `uniform float uT,uDia,uTarde,uLargo,uAlto,uSobe,uPasso; varying vec2 vU; ${NUVEM}
void main(){ vec2 p=vec2((vU.x-.5)*uLargo,vU.y); float passa=exp(-pow((uAlto-.27)*4.4,2.)); vec2 w=vec2(p.x*1.2-uT*.02+uPasso*.5,p.y*1.5+uSobe*.34); float n=fb(w+fb(w*1.7+3.)*.55); float a=smoothstep(.52,.86,n)*passa*(.5+.4*smoothstep(.12,.42,abs(p.x)))+smoothstep(.16,-.06,p.y+(n-.5)*.24)*.7;
 vec3 clara=mix(vec3(.2,.3,.56),vec3(.95,.97,1.),uDia); clara=mix(clara,vec3(1.,.68,.46),uTarde*.6); gl_FragColor=vec4(clara*(.6+n*.55),clamp(a,0.,.8));
 #include <colorspace_fragment>
}`;
const FOLHA_V = `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
/** O fogo do queimador: azul no pé, branco no miolo, ouro na ponta. */
const FOGO_F = `uniform float uT,uFogo; varying vec2 vU; ${NUVEM}
void main(){ vec2 p=vec2(vU.x*2.-1.,vU.y); float n=fb(vec2(p.x*1.7,p.y*2.2-uT*2.4)), m=fb(vec2(p.x*3.4+7.,p.y*4.2-uT*3.8)); p.x+=(n-.5)*.75*p.y*p.y; float largo=.82*pow(sin(3.1416*pow(clamp(p.y+.03,0.,1.),.62)),.85)+.02; float d=abs(p.x)/max(.02,largo)+(m-.45)*.75*p.y; float corpo=smoothstep(1.02,.45,d), miolo=smoothstep(.5,.0,d+p.y*.62);
 vec3 c=mix(vec3(1.,.2,.015),vec3(1.,.5,.08),smoothstep(.2,.95,corpo)); c=mix(c,vec3(1.,.86,.5),miolo*miolo*.95); c=mix(c,vec3(.2,.42,1.),smoothstep(.2,.0,p.y)*.8); float a=corpo*smoothstep(0.,.04,p.y)*smoothstep(1.,.86,p.y); gl_FragColor=vec4(c,a*.96);
 #include <colorspace_fragment>
}`;
const HALO_F = `uniform float uFogo,uDia; varying vec2 vU; void main(){ float d=length(vU*2.-1.); gl_FragColor=vec4(vec3(1.,.56,.2),(exp(-d*d*6.)-.0025)*uFogo*(.62-uDia*.34)*smoothstep(1.,.7,d)); }`;
/** Aves que rodeiam o balão: duas asas de um triângulo, batendo. */
const AVE_V = `attribute vec3 aA; uniform float uT,uAves; varying float vS; void main(){ float i=aA.y, a=uT*(.2+i*.013)+i*1.05+floor(i/3.)*2.2, r=1.75+fract(i*.37)*.8; vec3 centro=vec3(cos(a)*r,-.2+fract(i*.61)*1.1+sin(uT*.5+i)*.12,sin(a)*r*.9-.4); float bate=sin(uT*(5.+fract(i*.7)*2.)+i*2.)*smoothstep(-.4,.4,sin(uT*.6+i*1.7)); vec3 v=position; v.y+=abs(aA.x)*bate*.075; float g=-a; v.xz=mat2(cos(g),-sin(g),sin(g),cos(g))*v.xz; vS=.62+.38*bate*sign(aA.x); vec4 m=viewMatrix*vec4(centro+v*(.9*uAves),1.); gl_Position=projectionMatrix*m; }`;
const AVE_F = `uniform float uDia,uTarde; varying float vS; void main(){ vec3 c=mix(vec3(.55,.66,.95),vec3(1.),uDia); gl_FragColor=vec4(mix(c,vec3(1.,.8,.62),uTarde*.6)*(.55+vS*.5),1.);
 #include <colorspace_fragment>
}`;

/** O pano: gomos azuis, coroa de raios, três medalhões, guirlandas e a barra listrada, tudo pintado no shader para sair nítido em qualquer tela. */
const PANO = `
 float ang=atan(vL.z,vL.x), gomo=ang/6.2831853*${GOMOS}., idx=floor(gomo), meio=fract(gomo)-.5, y=vL.y, r=length(vL.xz), px=length(fwidth(vL))*.75+.0008, arco=6.2831853*r/${GOMOS}., costura=(.5-abs(meio))*arco, par=mod(idx,2.);
 vec3 pano=mix(uAzul,uNoite,par); float ouro=0.;
 float recorte=-.36+.075*(1.-pow(abs(meio)*2.,2.)); float barra=smoothstep(px,-px,y-recorte); pano=mix(pano,mix(uCreme,uAzul*1.12,par),barra);
 float raios=(y-.74)-(abs(meio)*2.)*.2-par*.09; ouro=max(ouro,smoothstep(-px,px,raios));
 ouro=max(ouro,smoothstep(px,-px,costura-.006)*(1.-.35*step(.0,y)));
 for(int k=0;k<3;k++){ float da=ang-1.5707963-float(k)*2.0943951; da=mod(da+3.1415927,6.2831853)-3.1415927; vec2 q=vec2(-da*r,(y-.2)*1.05); float d=length(q); 
  if(d<.47){ float dentro=smoothstep(px,-px,d-.335); vec3 img=texture2D(uSelo,vec2(.5)+q/.67).rgb; pano=mix(pano,mix(uNoite,img,uTemSelo),dentro); ouro*=1.-smoothstep(px,-px,d-.45); ouro=max(ouro,smoothstep(px,-px,abs(d-.365)-.03)); float conta=length(vec2((fract(atan(q.y,q.x)/6.2831853*36.)-.5)*6.2831853*d/36.,d-.425)); ouro=max(ouro,smoothstep(px,-px,conta-.017)); } }
 float fase=fract((ang-1.5707963)/2.0943951), laco=4.*fase*(1.-fase), queda=.36-.42*laco; float grosso=.012+.03*laco*(.6+.4*sin(fase*120.)); float fora=smoothstep(.14,.2,fase)*smoothstep(.14,.2,1.-fase); ouro=max(ouro,smoothstep(px,-px,abs(y-queda)-grosso)*fora);
 vec2 est=vec2((fase-.5)*2.0943951*r,y-.32); float ea=atan(est.x,est.y), er=length(est), ponta=.05+.075*pow(abs(cos(ea*4.)),6.)+.05*pow(abs(cos(ea*2.)),18.); ouro=max(ouro,smoothstep(px,-px,er-ponta));
 float faixa=min(abs(y+.225)-.016,abs(y+.305)-.016); float bolinha=length(vec2((fract(gomo*2.)-.5)*arco*.5,y+.265))-.02; ouro=max(ouro,smoothstep(px,-px,min(faixa,bolinha)));
 ouro=max(ouro,smoothstep(px,-px,abs(y-recorte)-.008)); ouro=max(ouro,smoothstep(px,-px,y+1.17));
 float dobra=.9+.1*smoothstep(0.,.09,costura); diffuseColor.rgb=mix(pano*dobra,uOuro,ouro); vOuroPano=ouro;`;

/** Nulo quando o aparelho não tem WebGL: quem chama mostra o desenho simples. */
export function montarBalao(canvas: HTMLCanvasElement, elemento: ElementId): AmpulhetaEmCena | null {
  let renderer: WebGLRenderer;
  try { renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' }); } catch { return null; }
  renderer.setClearColor(0, 0);
  const cena = new Scene(), camera = new PerspectiveCamera(18, 1, .5, 90), corpo = new Group(), voo = new Group(), base = criarMateriais(elemento), reflexo = criarReflexo(renderer, elemento), usados: { dispose(): void }[] = [base, reflexo], grupos: Group[] = [];
  cena.environment = reflexo.textura; cena.environmentIntensity = .62; cena.add(voo); voo.add(corpo);
  const cor = (c: string) => ({ value: new Color(c) });
  const u = { uT: { value: 0 }, uPx: { value: 1 }, uDia: { value: 0 }, uTarde: { value: 0 }, uPasso: { value: 0 }, uLargo: { value: 1 }, uAlto: { value: 0 }, uSobe: { value: 0 }, uFogo: { value: 0 }, uAves: { value: 1 }, uIdade: { value: 9 }, uForca: { value: 1 }, uC: cor('#ffbf6b'), uD: cor('#fff4d2'),
    uAzul: cor('#2350b4'), uNoite: cor('#152f78'), uCreme: cor('#f3e6c8'), uOuro: cor('#ffcb6a'), uSelo: { value: null as Texture | null }, uTemSelo: { value: 0 }, uFolga: { value: 1 }, uFundo: { value: .97 } } satisfies Record<string, IUniform>;
  const pele = (vertexShader: string, fragmentShader: string, extra: Partial<{ transparent: boolean; depthWrite: boolean; depthTest: boolean; soma: boolean }> = {}) => { const { soma = false, ...resto } = extra, m = new ShaderMaterial({ vertexShader, fragmentShader, uniforms: u, side: DoubleSide, transparent: soma, depthWrite: !soma, ...(soma ? { blending: AdditiveBlending } : {}), ...resto }); usados.push(m); return m; };
  const malha = <M extends ShaderMaterial | MeshStandardMaterial>(g: BufferGeometry, m: M, dono: Object3D, ordem = 0) => { const no = new Mesh(g, m); no.renderOrder = ordem; dono.add(no); usados.push(g); return no; };
  const metais = (b: Bancada, dono: Object3D) => { const g = b.montar(base); grupos.push(g); dono.add(g); return g; };
  const tinta = new MeshStandardMaterial({ vertexColors: true, roughness: .88, metalness: 0, side: DoubleSide }); usados.push(tinta);

  // ---------- O céu, o mar de nuvens e os fiapos ----------
  const chapa = new PlaneGeometry(2, 2), marNo = pele(`uniform float uFundo; ${CEU_V.replace('.9999', 'uFundo')}`, MAR_F, { transparent: true, depthWrite: false });
  for (const [m, ordem] of [[pele(CEU_V, CEU_F, { depthWrite: false }), -10], [marNo, -4], [pele(CEU_V.replace('.9999', '0.'), VEU_F, { transparent: true, depthWrite: false, depthTest: false }), 9]] as const) malha(chapa, m, cena, ordem).frustumCulled = false;
  const sol = new DirectionalLight('#fff0d0', 2), fundo = new DirectionalLight('#7fa8ff', .9), ar = new HemisphereLight('#9dbcff', '#3a3324', .8), brasa = new PointLight('#ff9d45', 0, 3.4, 1.5);
  sol.position.set(-4, 5, 5); fundo.position.set(5, 1, -4); brasa.position.set(0, -1.28, 0); cena.add(sol, fundo, ar); corpo.add(brasa);

  // ---------- A ilha, que fica embaixo ----------
  const ilha = new Group(), solo = new Monte().por(terreno()).por(rochedo()), tufos: Tufo[] = [], joias = new Bancada();
  for (let i = 0; i < 24; i++) { const a = sorte(i + 60) * VOLTA, r = .72 + sorte(i + 7) * .78, x = Math.sin(a) * r, z = Math.cos(a) * r, { fora, lado } = naAgua(x, z), alto = .3 + sorte(i + 90) * .34; if (fora > .3 && Math.abs(lado) < .4) continue; for (let k = 0; k < 3; k++) tufos.push({ em: [x, chao(x, z) + .08 + alto * (.2 + k * .28), z], raio: [.12 - k * .03, alto * .24, .12 - k * .03], folhas: 70 - k * 14, cor: '#173f33', ponta: '#6fa95c', tamanho: .05 }); }
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * VOLTA; coluna(.036, .46).forEach(g => solo.por(g, { em: [Math.sin(a) * .31, .1, Math.cos(a) * .31] })); }
  solo.por(pintada(new CylinderGeometry(.45, .47, .12, 40), '#ddd4c2', .06), { em: [0, .05, 0] }).por(pintada(new CylinderGeometry(.37, .37, .08, 40), '#e9e1d0', .05), { em: [0, .6, 0] });
  joias.por('ouro', tornoMacio([[.335, .64], [.325, .7], [.27, .79], [.17, .865], [.06, .9], [.02, .93]], 40, 20));
  malha(solo.fechar(), tinta, ilha); malha(folhagem(tufos), tinta, ilha); metais(joias, ilha); cena.add(ilha);

  // ---------- O pano ----------
  const lados = GOMOS * 10, perfil: readonly P2[] = [[.17, -1.24], [.24, -1.13], [.43, -.92], [.68, -.6], [.89, -.22], [1, .2], [.97, .56], [.8, .87], [.5, 1.07], [.2, 1.155], [.012, 1.17]], pano = tornoMacio(perfil, lados, 72), onde = pano.getAttribute('position');
  // Cada gomo estufa entre duas costuras; perto da boca o pano franze.
  for (let i = 0; i < onde.count; i++) { const x = onde.getX(i), z = onde.getZ(i), y = onde.getY(i), g = (Math.atan2(z, x) / VOLTA + 1) * GOMOS, m = Math.abs(g % 1 * 2 - 1), boca = 1 - suave((y + 1.24) / .7), k = 1 - (.035 + boca * .1) * Math.pow(m, 2.6) + boca * .03 * Math.sin(g * Math.PI * 4); onde.setX(i, x * k); onde.setZ(i, z * k); }
  pano.computeVertexNormals();
  const tecido = new MeshStandardMaterial({ color: '#ffffff', roughness: .62, metalness: 0, side: DoubleSide }); usados.push(tecido);
  tecido.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = `varying vec3 vL; uniform float uT;\n${s.vertexShader}`.replace('#include <begin_vertex>', 'vL=position; vec3 transformed=position; float solto=smoothstep(-.2,-1.24,position.y); transformed.xz*=1.+solto*.035*sin(uT*2.1+position.y*7.+atan(position.z,position.x)*3.); transformed.x+=sin(uT*.9+position.y*1.4)*.012;');
    s.fragmentShader = `varying vec3 vL; uniform vec3 uAzul,uNoite,uCreme,uOuro; uniform sampler2D uSelo; uniform float uTemSelo,uFogo,uDia; float vOuroPano;\n${s.fragmentShader}`
      .replace('#include <color_fragment>', PANO)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.42,vOuroPano);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=vOuroPano*.55;')
      // O fogo acende o pano por dentro, mais forte perto da boca.
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nfloat baixoP=smoothstep(1.05,-1.2,vL.y); totalEmissiveRadiance+=(diffuseColor.rgb*vec3(1.55,1.02,.66)+vec3(.34,.12,.02)*baixoP)*uFogo*(.3+baixoP*baixoP*1.35)*(1.-uDia*.6)+diffuseColor.rgb*vOuroPano*.14; if(!gl_FrontFacing) totalEmissiveRadiance+=vec3(.75,.32,.08)*uFogo*baixoP;`);
  };
  malha(pano, tecido, corpo);

  // ---------- O ouro, as cordas e a barquinha ----------
  const ourives = new Bancada(), cordas = new Monte(), CORDA = '#e6d3a6';
  ourives.por('ouro', tornoMacio([[.17, 1.135], [.13, 1.18], [.05, 1.2], [.03, 1.24], [.055, 1.28], [.03, 1.32], [.004, 1.37]], 32, 30)).por('ouro', aro(.175, .016, 48), { giro: DEITA, em: [0, -1.24, 0] });
  // O anel de onde a barquinha pende, com o queimador no meio.
  ourives.por('ouro', aro(.25, .014, 48), { giro: DEITA, em: [0, -1.68, 0] }).por('ouro', torno([[.02, -1.66], [.05, -1.64], [.06, -1.6], [.045, -1.57], [.095, -1.52], [.1, -1.5], [.075, -1.49], [.06, -1.53], [0, -1.54]], 30)).por('latao', haste(.012, .1), { em: [0, -1.69, 0] });
  for (let i = 0; i < 3; i++) { const a = i / 3 * VOLTA + .5; ourives.por('ouro', fio([[Math.cos(a) * .05, -1.6, Math.sin(a) * .05], [Math.cos(a) * .15, -1.64, Math.sin(a) * .15], [Math.cos(a) * .25, -1.68, Math.sin(a) * .25]], .008, 12, false, 6)); }
  for (let i = 0; i < 9; i++) { const a = i * 2 / GOMOS * VOLTA, c = Math.cos(a), s = Math.sin(a); cordas.por(pintada(fio([[c * .74, -.52, s * .74], [c * .52, -1.05, s * .52], [c * .25, -1.68, s * .25]], .0055, 14, false, 5), CORDA, .1)); }
  for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * VOLTA, c = Math.cos(a), s = Math.sin(a); cordas.por(pintada(fio([[c * .25, -1.68, s * .25], [c * .27, -1.85, s * .27], [c * .285, -2.02, s * .285]], .008, 8, false, 6), CORDA, .1)); }
  const trama = document.createElement('canvas'); trama.width = trama.height = 64; const t2 = trama.getContext('2d');
  if (t2) { t2.fillStyle = '#4a2c12'; t2.fillRect(0, 0, 64, 64); for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) { const g = (i + k) % 2 ? t2.createLinearGradient(i * 32, 0, i * 32 + 32, 0) : t2.createLinearGradient(0, k * 32, 0, k * 32 + 32); g.addColorStop(0, '#7a4d22'); g.addColorStop(.5, '#e0ab64'); g.addColorStop(1, '#7a4d22'); t2.fillStyle = g; if ((i + k) % 2) t2.fillRect(i * 32 + 4, k * 32, 24, 32); else t2.fillRect(i * 32, k * 32 + 4, 32, 24); } }
  const vime = new CanvasTexture(trama); vime.colorSpace = SRGBColorSpace; vime.wrapS = vime.wrapT = RepeatWrapping; vime.repeat.set(26, 6); vime.anisotropy = 4; const palha = new MeshStandardMaterial({ map: vime, bumpMap: vime, bumpScale: 2.4, roughness: .82, side: DoubleSide }); usados.push(vime, palha);
  malha(tornoMacio([[.225, -2.36], [.262, -2.3], [.27, -2.18], [.285, -2.02]], 56, 14), palha, corpo); malha(new CylinderGeometry(.22, .22, .02, 40).translate(0, -2.35, 0), palha, corpo);
  ourives.por('couro', aro(.29, .026, 56), { giro: DEITA, em: [0, -2.02, 0] }).por('ouro', aro(.274, .01, 56), { giro: DEITA, em: [0, -2.1, 0] }).por('ouro', aro(.23, .014, 56), { giro: DEITA, em: [0, -2.35, 0] });
  // Sacos de areia, uma luneta e as bandeirinhas.
  for (let i = 0; i < 5; i++) { const a = i / 5 * VOLTA + .35, c = Math.cos(a), s = Math.sin(a); cordas.por(pintada(new SphereGeometry(.05, 16, 12), i % 2 ? '#c9a878' : '#b98f5d', .12, .3), { escala: [1, 1.25, 1], em: [c * .33, -2.2, s * .33] }).por(pintada(new CylinderGeometry(.014, .026, .035, 10), '#8d6a3e', .1), { em: [c * .33, -2.13, s * .33] }).por(pintada(fio([[c * .33, -2.12, s * .33], [c * .33, -2.05, s * .33], [c * .3, -2.01, s * .3]], .004, 6, false, 5), CORDA, .1)); }
  ourives.por('latao', haste(.02, .12, 16, .024), { giro: [0, 0, -1.05], em: [.3, -1.93, .1] }).por('ouro', haste(.027, .09, 16, .03), { giro: [0, 0, -1.05], em: [.385, -1.881, .1] });
  const CORES = ['#e4ad4a', '#f3e6c8', '#c8443c', '#4f86e0'], bandeiras: BufferGeometry[] = [];
  for (let i = 0; i < 18; i++) { const a = (i + .5) / 18 * VOLTA, r = .262, l = .036, g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-l, 0, 0, l, 0, 0, 0, -.075, .01]), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), 3)); bandeiras.push(por(pintada(g, CORES[i % 4], 0), { giro: [0, a, 0], em: [Math.sin(a) * r, -1.715 - Math.abs(Math.sin(a * 3)) * .02, Math.cos(a) * r] })); }
  bandeiras.forEach(g => cordas.por(g)); malha(cordas.fechar(), tinta, corpo); metais(ourives, corpo);
  // Uma lanterna na proa da barquinha.
  const vela = new MeshStandardMaterial({ color: '#ffdf9e', emissive: '#ff9a3c', emissiveIntensity: 1.6 }); usados.push(vela); const lume = malha(bola(.034), vela, corpo); lume.position.set(-.3, -1.93, .16); const gaiola = new Bancada().por('ouro', aro(.04, .006, 24), { em: [-.3, -1.93, .16] }).por('ouro', aro(.04, .006, 24), { giro: [0, Math.PI / 2, 0], em: [-.3, -1.93, .16] }).por('ouro', fio([[-.3, -1.89, .16], [-.29, -1.82, .15], [-.24, -1.86, .12]], .006, 10, false, 6)); metais(gaiola, corpo);

  // ---------- O gato da ilha, que veio junto: olha em volta, pisca e, na pausa, cochila na borda ----------
  const PELO = '#e39a4c', CLARO = '#f7ead2', carona = new Group(), cabeca = new Group(), olhos = new Group(), patas = new Monte(), cara = new Monte();
  cara.por(pintada(new SphereGeometry(.082, 26, 20), PELO, .1), { escala: [1.1, .94, .96] }).por(pintada(new SphereGeometry(.036, 16, 12), CLARO, .03), { escala: [1.25, .8, .9], em: [0, -.024, .06] }).por(pintada(new SphereGeometry(.0095, 10, 8), '#8a3d3a', 0), { em: [0, -.008, .094] });
  for (const l of [-1, 1]) {
    cara.por(pintada(new ConeGeometry(.033, .062, 4), PELO, .05), { giro: [-.1, 0, l * -.3], em: [l * .052, .082, 0] }).por(pintada(new ConeGeometry(.018, .038, 4), '#e8a99a', 0), { giro: [.05, 0, l * -.3], em: [l * .051, .08, .015] });
    patas.por(pintada(new SphereGeometry(.03, 16, 12), CLARO, .03), { escala: [1, .85, 1.3], em: [l * .05, 0, 0] }); const olho = malha(new SphereGeometry(.0145, 12, 10), new MeshStandardMaterial({ color: '#20140c', roughness: .12 }), olhos); usados.push(olho.material); olho.position.set(l * .034, .014, .07);
  }
  for (const i of [-1, 0, 1]) cara.por(pintada(fio([[i * .02, .078, .03], [i * .016, .06, .056]], .0045, 5, false, 5), '#b56a28', 0));
  malha(cara.fechar(), tinta, cabeca); cabeca.add(olhos); carona.add(cabeca); malha(patas.fechar(), tinta, carona).position.set(0, -.062, .088); carona.position.set(-.11, -1.925, .185); carona.rotation.y = -.3; corpo.add(carona);

  // ---------- O fogo ----------
  const folha = new PlaneGeometry(1, 1), fogo = malha(folha, pele(FOLHA_V, FOGO_F, { transparent: true, depthWrite: false }), corpo, 4), halo = malha(folha, pele(FOLHA_V, HALO_F, { soma: true }), corpo, 3); halo.position.set(0, -1.38, 0);
  // ---------- A corda do limite, presa fora da vista ----------
  const PRESA = { x: -.23, y: -2.3 }, linha = new CylinderGeometry(.014, .014, 1, 8, 48, true), amarra = new MeshStandardMaterial({ color: '#f3e2b8', roughness: .8 }); usados.push(amarra);
  amarra.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = `uniform float uT,uFolga;\n${s.vertexShader}`.replace('#include <begin_vertex>', `float c=.5-position.y; vec3 transformed=vec3(0.,position.x,position.z); transformed.x+=${PRESA.x}-c*2.3; transformed.y+=${PRESA.y}-c*.42-4.*c*(1.-c)*uFolga*.3+sin(c*9.-uT*(1.+(1.-uFolga)*9.))*(.012*uFolga+.0035)*sin(c*3.1416); transformed.z+=c*.5;`); };
  const corda = malha(linha, amarra, voo); corda.frustumCulled = false; corda.visible = false;

  // ---------- As aves e as faíscas ----------
  const asas = new BufferGeometry(), aves = 7, pos: number[] = [], dados: number[] = []; for (let i = 0; i < aves; i++) for (const l of [-1, 1]) for (const [x, z, ponta] of [[0, .035, 0], [0, -.03, 0], [l * .125, -.02, l]]) { pos.push(x, 0, z); dados.push(ponta, i, 0); }
  asas.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); asas.setAttribute('aA', new BufferAttribute(new Float32Array(dados), 3)); const bando = malha(asas, pele(AVE_V, AVE_F), cena); bando.frustumCulled = false;
  const estouro = new BufferGeometry(), graos = sorteados(70, 7); estouro.setAttribute('position', new BufferAttribute(new Float32Array(70 * 3), 3)); estouro.setAttribute('aG', new BufferAttribute(graos, 4)); usados.push(estouro);
  const faiscas = new Group(); { const no = new Points(estouro, pele(FAISCA_V, PONTO_F, { soma: true })); no.renderOrder = 8; faiscas.add(no); } faiscas.position.set(0, -1.1, .2); faiscas.scale.setScalar(.62); voo.add(faiscas);

  let tela = { largura: 1, altura: 1 }, nitidez = 1, nasceu = 1, alto = -1, chama = .1, sopro = 0, relogio = 0, selo = '', vivo = true, leve = false, soma = 0, vezes = 0, esticou = 0, sono = 0;
  const branco = new Color(), outra = new Color(), leitor = new TextureLoader();
  const vestir = (id: string) => { selo = id; if (!id) { u.uTemSelo.value = 0; return; } leitor.load(seloDoLugar(id as LugarDaIlha), textura => { if (!vivo || selo !== id) return textura.dispose(); textura.colorSpace = SRGBColorSpace; textura.anisotropy = 4; u.uSelo.value?.dispose(); u.uSelo.value = textura; u.uTemSelo.value = 1; if (ultimo?.[0] === 0) cenaViva.desenhar(...ultimo); }); };
  let ultimo: Parameters<AmpulhetaEmCena['desenhar']> | null = null;
  const cenaViva: AmpulhetaEmCena = {
    medir: (largura, altura, densidade, palco) => {
      nitidez = densidade; tela = { largura, altura }; renderer.setPixelRatio(leve ? Math.min(1.4, densidade) : densidade); renderer.setSize(largura, altura, false);
      const escala = Math.min(palco.altura / ALTURA, palco.largura / LARGURA), cabe = altura / escala; camera.aspect = largura / altura; camera.setViewOffset(largura, altura, largura / 2 - (palco.x + palco.largura / 2), altura / 2 - (palco.y + palco.altura / 2), largura, altura);
      camera.position.set(0, MEIO, cabe / 2 / Math.tan(camera.fov * Math.PI / 360)); camera.lookAt(0, MEIO, 0);
      // O mar de nuvens fica atrás do balão e na frente da ilha.
      const z = camera.position.z + 2.2; u.uFundo.value = (camera.far + camera.near - 2 * camera.far * camera.near / z) / (camera.far - camera.near);
      u.uPx.value = altura * densidade / (2 * Math.tan(camera.fov * Math.PI / 360)); u.uLargo.value = largura / altura;
    },
    virar: aoChegar => { nasceu = 0; sopro = 1; aoChegar?.(); },
    rajada: quanto => { sopro = Math.max(sopro, quanto); if (quanto >= 1) { u.uForca.value = quanto; u.uIdade.value = 0; } },
    desenhar: (dt, giro, estado) => {
      ultimo = [dt, giro, estado]; const parada = dt === 0, ir = (de: number, para: number, r: number) => parada ? para : de + (para - de) * (1 - Math.exp(-dt * r)); u.uT.value += dt; u.uIdade.value += dt; const t = u.uT.value;
      if ((estado.objeto ?? '') !== selo) vestir(estado.objeto ?? '');
      const { dia, crepusculo } = ceuDaHora(estado.hora ?? 21); u.uDia.value = dia; u.uTarde.value = crepusculo; u.uPasso.value = giro;
      if (!leve && dt && dt < .05) { soma += dt; if (++vezes === 60) { if (soma / vezes > 1 / 42) { leve = true; renderer.setPixelRatio(Math.min(1.4, nitidez)); renderer.setSize(tela.largura, tela.altura, false); } vezes = soma = 0; } }
      // Ao abrir, ele acaba de subir até onde o tempo já o levou.
      if (alto < 0) alto = parada ? estado.fracao : estado.fracao * .6; alto = ir(alto, estado.fracao, .9); u.uAlto.value = alto; nasceu = parada ? 1 : Math.min(1, nasceu + dt / 3.2);
      if (estado.correndo && !parada) { relogio += dt; if (relogio > 8.5) { relogio = 0; sopro = Math.max(sopro, .75); } } sopro = Math.max(0, sopro - dt / 1.9);
      chama = ir(chama, estado.correndo ? .5 + suave(sopro * 1.6) * .75 : .06, estado.correndo ? 5 : 2.2); const treme = parada ? 1 : 1 + Math.sin(t * 17) * .05 + Math.sin(t * 29) * .035; u.uFogo.value = chama * treme; u.uSobe.value += dt * (.12 + chama * 1.5) * (estado.correndo ? 1 : .12);
      const pousado = 1 - Math.pow(1 - nasceu, 3), vento = parada ? 0 : 1;
      voo.position.set(Math.sin(t * .37) * .05 * vento, Math.sin(t * .7) * .035 * vento + (sopro > 0 ? suave(sopro) * .05 : 0) - (1 - pousado) * 3.1, 0); voo.rotation.z = Math.sin(t * .52) * .018 * vento; corpo.rotation.set(Math.sin(t * .44) * .016 * vento, giro + (1 - pousado) * 1.6, 0); corpo.scale.setScalar(.86 + pousado * .14); const porte = 1.05 - suave(alto / .9) * .11; voo.scale.setScalar(porte); voo.position.y += (1 - porte) * MEIO;
      fogo.rotation.y = halo.rotation.y = -corpo.rotation.y; const h = .14 + chama * .52; fogo.scale.set(.15 + chama * .13, h, 1); fogo.position.set(0, -1.51 + h / 2, 0); halo.scale.setScalar(1.7 + chama * .8); brasa.intensity = chama * treme * (3.4 - dia * 1.4);
      vela.emissiveIntensity = (1.9 - dia * 1.2) * (parada ? 1 : .92 + Math.sin(t * 9) * .08);
      // De tempos em tempos ele olha para um lado; pisca; com o fogo forte, olha para cima.
      sono = ir(sono, estado.correndo ? 0 : 1, 1.3); const pisca = !parada && t % 3.7 < .13 ? .1 : 1; olhos.scale.y = Math.max(.1, pisca * (1 - sono * .92)); cabeca.rotation.set(-.1 - suave(sopro) * .3 * (1 - sono) + sono * .34, (suave(Math.sin(t * .43) * 2 + .5) - .5) * 1.1 * (1 - sono), Math.sin(t * .6) * .06 * vento + sono * .22); cabeca.position.y = Math.sin(t * 1.6) * .003 * vento - sono * .022;
      const some = suave(alto / .2); ilha.visible = alto < .3; ilha.scale.setScalar(1.02 - some * .74); ilha.position.set(.78 - some * .6, -2.75 - some * .15 - suave((alto - .14) / .14) * 1.2 + (1 - pousado) * .3, -4.6); ilha.rotation.set(.3 + some * .35, .5 + giro * .25 + t * .01, 0);
      const temLimite = (estado.forca ?? 0) > 0; corda.visible = temLimite; if (temLimite) { u.uFolga.value = ir(u.uFolga.value, 1 - Math.min(1, estado.forca!), 1.6); esticou = ir(esticou, estado.cumprido ? 1 : 0, 2); amarra.color.set('#f3e2b8').lerp(outra.set('#ffc45a'), esticou); amarra.emissive.set('#ff9a2c'); amarra.emissiveIntensity = .1 + esticou * .6; }
      u.uAves.value = suave(alto / .06) * (1 - suave((alto - .66) / .2)); bando.visible = u.uAves.value > .01;
      sol.color.copy(branco.set('#a9c2ff')).lerp(outra.set('#fff1d6'), dia).lerp(outra.set('#ff9a5c'), crepusculo * .75); sol.intensity = 2 + dia * 1.2 + crepusculo * .5; ar.intensity = .7 + dia * .8; ar.color.set('#7d9ff0').lerp(outra.set('#cfe2ff'), dia); fundo.intensity = 1 + alto * .9;
      faiscas.visible = u.uIdade.value < 1.8; renderer.render(cena, camera);
    },
    soltar: () => { vivo = false; grupos.forEach(soltar); u.uSelo.value?.dispose(); usados.forEach(item => item.dispose()); renderer.dispose(); renderer.forceContextLoss(); },
  };
  return cenaViva;
}
