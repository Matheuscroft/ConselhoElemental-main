/**
 * O corpo humano da Enfermaria em 3D: pele, olhos, cabelo curto e roupa de exame, com as marcas de cada situação na própria
 * pele. Cada situação tem cor e forma: cheio, pontos, listras e contorno. Parte ausente some e deixa um traço de luz; prótese
 * vira metal. Nada aqui diagnostica: só mostra o que foi registrado.
 */
import {
  Box3, BufferAttribute, BufferGeometry, CircleGeometry, Color, CustomBlending, DepthTexture, DoubleSide, Group, InstancedBufferGeometry, LessEqualCompare, LineBasicMaterial, LinearFilter, Matrix4, OrthographicCamera, LineLoop, LineSegments, MathUtils, Mesh, PerspectiveCamera, Points, Raycaster, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget,
  OneFactor, OneMinusSrcAlphaFactor, UnsignedIntType, type IUniform,
} from 'three';
import { RUIDO } from '@/components/foco/cena-comum';
import { chaveDoLocal, type Local } from '@/lib/enfermaria/corpo';
import type { CabeloId } from '@/lib/enfermaria/aparencia';
import { lerCorpo, lerMalha, pertence, type CorpoDaMalha, type CorpoId, type Malha } from '@/lib/enfermaria/malha';
import type { SituacaoDoProblema } from '@/lib/enfermaria/tipos';
import { COR_DA_SITUACAO } from './comum';

/** `parte` aproxima da parte dada em `focar`. */
export type Enquadre = 'corpo' | 'rosto' | 'parte';
export interface MarcasDoCorpo { situacoes: ReadonlyMap<string, SituacaoDoProblema>; proteses: ReadonlySet<string>; ausentes: ReadonlySet<string>; /** Onde o problema começa: ganha um ponto de luz. O que só é afetado fica sem ponto. */ origens: ReadonlySet<string> }
export interface CorpoEmCena {
  medir: (largura: number, altura: number, dpr: number) => void;
  desenhar: (dt: number, giro: number, enquadre: Enquadre) => void;
  marcar: (marcas: MarcasDoCorpo) => void;
  escolher: (chaves: readonly string[]) => void;
  focar: (chaves: readonly string[]) => void;
  vestir: (corpo: CorpoId, pele: string, cabelo: CabeloId) => Promise<void>;
  /** A parte sob o ponto do canvas, em pixels. */
  tocar: (x: number, y: number) => Local | null;
  soltar: () => void;
}

const SITUACOES: readonly SituacaoDoProblema[] = ['ativo', 'investigando', 'recuperacao', 'acompanhando'];

const ROSTO = new Set(['cabeca', 'olhos', 'ouvidos', 'nariz-garganta', 'boca-dentes']);
const COSTAS = new Set<string>(['coluna-cervical', 'coluna-toracica', 'coluna-lombar', 'costas', 'gluteos']);

const MOVE = `attribute vec4 aMarca; attribute vec3 aEstado; attribute vec4 aTom; attribute vec3 aMais; uniform float uRespira;
vec3 respirar(vec3 p){ float peito=exp(-pow((p.y-12.1)/1.5,2.))*smoothstep(2.3,1.2,abs(p.x)); p+=normal*vec3(.35,.2,1.)*peito*uRespira*.07; p.y+=smoothstep(10.,13.,p.y)*uRespira*.025; return p; }`;
/** Com PANO, a mesma malha um pouco para fora da pele: é a roupa, com espessura e barra. */
const CORPO_V = `${MOVE} uniform mat4 uParaLuz; varying vec3 vP,vN,vV,vS,vMais; varying vec4 vMarca,vTom; varying vec3 vEstado;
void main(){ vec3 p=respirar(position);
#ifdef PANO
 float d=max(aMais.x,aMais.y)-.5; p+=normal*(.035+.05*smoothstep(0.,.12,d)+.09*max(.5-aMais.z,0.));
#endif
 vP=position; vN=normalMatrix*normal; vMarca=aMarca; vEstado=aEstado; vTom=aTom; vMais=aMais; vec4 g=modelMatrix*vec4(p,1.); vS=(uParaLuz*g).xyz; vec4 m=viewMatrix*g; vV=-m.xyz; gl_Position=projectionMatrix*m; }`;
/** Quanto da luz principal chega: a profundidade vista da luz, com a borda macia. */
const SOMBRA = `uniform sampler2DShadow uSombra; uniform float uPasso;
float chega(vec3 s,float folga){ if(max(abs(s.x-.5),abs(s.y-.5))>.49) return 1.; float t=0.; for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) t+=texture(uSombra,vec3(s.xy+vec2(float(x),float(y))*uPasso,s.z-folga)); return t/9.; }`;
const ESCURO_V = `${MOVE} varying float vFora; void main(){ vFora=aEstado.z; gl_Position=projectionMatrix*modelViewMatrix*vec4(respirar(position)-normal*.03,1.); }`;
const ESCURO_F = `varying float vFora; void main(){ if(vFora>.5) discard; gl_FragColor=vec4(1.); }`;
/** O cabelo: a pele da cabeça repetida em camadas, cada vez mais fora; em cada camada só aparecem os fios que chegam até ela. */
const CAMADAS = 26;
const CABELO_V = `${MOVE} uniform mat4 uParaLuz; uniform float uFio,uCacho,uOlhoY; varying vec3 vR,vN,vV,vS,vT; varying float vH,vM; ${RUIDO}
void main(){ float h=(float(gl_InstanceID)+1.)/${CAMADAS}.; vec3 p=position, n=normalize(normal); float topo=smoothstep(uOlhoY+.15,uOlhoY+1.,p.y);
 float testa=smoothstep(.35,.95,p.z)*topo; vec3 rumo=mix(vec3(p.x*.5,-.8+.4*topo,-.2+.2*topo),vec3(.55,.5,-.1),testa); vec3 t=normalize(rumo-n*dot(rumo,n)+1e-4);
 float mecha=ruido(p*5.)*.6+ruido(p*11.)*.4, corte=uFio*mix(.42,1.,mix(topo,1.,uCacho))*(.72+.56*mecha)*smoothstep(.46,.8,aTom.w);
 vec3 enrola=(vec3(ruido(p*7.+h*2.6),ruido(p*7.+19.+h*2.6),ruido(p*7.+41.+h*2.6))-.5)*h*.24;
 vec3 liso=n*h*(1.-.42*h)+t*h*(.35+.75*h), solto=n*h; p+=mix(liso,solto,uCacho)*corte+enrola*uCacho*step(.001,corte)+(vec3(ruido(p*9.),0.,ruido(p*9.+7.))-.5)*h*h*.1*(1.-uCacho);
 vR=position; vH=h; vM=aTom.w; vN=normalMatrix*n; vT=normalMatrix*mix(normalize(n*(1.-h)+t*(.4+h)),n,uCacho); vec4 g=modelMatrix*vec4(p,1.); vS=(uParaLuz*g).xyz; vec4 m=viewMatrix*g; vV=-m.xyz; gl_Position=projectionMatrix*m; }`;
const CABELO_F = `uniform vec3 uPele,uLuz; uniform float uCacho,uPerto,uVarre; varying vec3 vR,vN,vV,vS,vT; varying float vH,vM; ${RUIDO} ${SOMBRA}
void main(){ float grosso=mix(34.,60.,clamp((uPerto-1.)/3.,0.,1.)); vec3 q=vR*grosso+(vec3(ruido(vR*13.),ruido(vR*13.+5.),ruido(vR*13.+9.))-.5)*1.6; vec3 cel=floor(q); float sorte=h31(cel), alto=mix(.45,.68,uCacho)+mix(.55,.32,uCacho)*sorte;
 if(vM+(h31(cel+3.)-.5)*.2<.56) discard; float r=length(fract(q)-.5-(vec3(h31(cel+7.),h31(cel+8.),h31(cel+9.))-.5)*.3); if(vH>alto||r>mix(.86,mix(.3,.55,uCacho),vH/alto)) discard;
 vec3 N=normalize(vN),V=normalize(vV),T=normalize(vT),L=normalize(vec3(-.62,.66,.58)),Lc=normalize(vec3(.75,.35,-.75)),Lc2=normalize(vec3(-.85,.25,-.6)); vec3 cor=mix(vec3(.034,.022,.017),uPele*.1,.3)*(.75+.5*sorte);
 float luz=chega(vS,.012), nl=clamp((dot(N,L)+.35)/1.35,0.,1.), fundo=mix(.34,1.,vH); float th=dot(T,normalize(L+V)), th2=dot(T,normalize(L+V+N*.35)); float b=pow(sqrt(max(1.-th*th,0.)),70.)*.2+pow(sqrt(max(1.-th2*th2,0.)),22.)*.09;
 vec3 c=cor*(vec3(1.5,1.44,1.36)*nl*mix(.35,1.,luz)+vec3(.42,.48,.6)*.7)*fundo+vec3(1.,.86,.7)*b*mix(1.,.35,uCacho)*nl*luz*fundo;
 c+=(uLuz*.16*pow(max(dot(N,Lc),0.),1.5)+vec3(.34,.5,.75)*.1*pow(max(dot(N,Lc2),0.),1.5))*(.05+.6*pow(1.-max(dot(N,V),0.),3.))*fundo; c=mix(uPele*.3*(.4+.8*nl),c,smoothstep(.56,.76,vM)); gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
/** aTom: sombra, lábio, unha, cabelo. aMais: calção, faixa, relevo. aEstado: escolhida, prótese, ausente. */
const CORPO_F = `uniform vec3 uPele,uOlhoE,uOlhoD,uCores[4],uLuz; uniform float uT,uFaixa,uVarre,uPerto; varying vec3 vP,vN,vV,vS,vMais; varying vec4 vMarca,vTom; varying vec3 vEstado; uniform float uRaspado; ${RUIDO} ${SOMBRA}
float luzDe(vec3 n,vec3 l){ return max(dot(n,l),0.); }
void main(){ if(vEstado.z>.5) discard; float eOlho=step(.99,vMais.x)*step(.99,vMais.y);
 // Cílios: fios soltos que afinam da raiz à ponta.
 if(eOlho>.5&&vTom.y>.9){
#ifdef PANO
  discard;
#endif
  float fio=abs(fract(vTom.w*21.+sin(vTom.w*40.)*.12)-.5); if(vTom.z>.62+.2*sin(vTom.w*61.)*.5||fio>mix(.5,.05,smoothstep(.02,.55,vTom.z))) discard; gl_FragColor=vec4(.012,.009,.009,1.); return; }
 vec3 V=normalize(vV), N=normalize(vN); bool corte=!gl_FrontFacing; if(corte) N=normalize(V+vec3(0.,.25,0.));
 float poro=ruido(vP*34.)*.5+ruido(vP*90.)*.5, mancha=ruido(vP*2.3), manchinha=ruido(vP*9.); vec3 Nf=normalize(N+(vec3(ruido(vP*70.),ruido(vP*70.+31.),ruido(vP*70.+67.))-.5)*.055*(.4+.6*uPerto));
 float ao=clamp(vTom.x*1.12,0.,1.); vec3 pele=uPele*(.9+.16*mancha)*(.96+.08*poro); pele=mix(pele,pele*vec3(1.05,.93,.91),smoothstep(.4,.85,manchinha)*.3);
 vec3 olho=vP.x>0.?uOlhoE:uOlhoD, d=vP-olho; float lado=sign(vP.x);
 // Rosto: faces e nariz mais corados, sobrancelha e a sombra das pálpebras.
 float corado=exp(-dot(d-vec3(lado*.12,-.42,.1),d-vec3(lado*.12,-.42,.1))*9.)+exp(-dot(vP-vec3(0.,olho.y-.34,olho.z+.5),vP-vec3(0.,olho.y-.34,olho.z+.5))*16.); pele=mix(pele,pele*vec3(1.08,.86,.83),clamp(corado,0.,1.)*.45);
 float funda=clamp(.5-vMais.z,0.,.5), salta=clamp(vMais.z-.5,0.,.5); pele*=1.-funda*.75; pele=mix(pele,pele*vec3(1.1,.95,.92),funda*.9); pele*=1.+salta*.28;
 float bx=d.x*lado, arco=.235+.05*sin(clamp((bx+.24)/.62,0.,1.)*3.1416)-.05*smoothstep(.1,.4,bx), fio=ruido(vec3(bx*58.-d.y*46.,d.y*20.,3.));
 float cenho=smoothstep(.066,.024,abs(d.y-arco)*(1.+.9*smoothstep(.05,.4,bx))+.022*(1.-fio))*smoothstep(-.27,-.18,bx)*smoothstep(.42,.24,bx)*step(0.,d.z);
 float grao=ruido(vP*11.)*.45+ruido(vP*26.)*.35+ruido(vP*55.)*.2; float cabelo=smoothstep(.43,.62,vTom.w+(grao-.5)*.2), fios=ruido(vP*vec3(46.,20.,46.))*.6+ruido(vP*80.)*.4; vec3 corCabelo=mix(vec3(.036,.027,.025),uPele*.2,.25); cabelo*=mix(1.,.86,uRaspado);
 pele=mix(pele,mix(pele*.42,corCabelo,.78+.22*fios),cabelo*(.9+.08*fios)); pele=mix(pele,corCabelo,cenho*.9*(.72+.28*fio));
 pele=mix(pele,uPele*vec3(.86,.5,.5),smoothstep(.12,.75,vTom.y)*.62*(1.-eOlho)); pele=mix(pele,uPele*vec3(1.08,.96,.95)+.05,smoothstep(.3,.8,vTom.z)*.55*(1.-eOlho));
 float dentroCalcao=vMais.x, dentroFaixa=mix(0.,vMais.y,uFaixa), dentroPano=max(dentroCalcao,dentroFaixa), roupa=0.; float barra=smoothstep(.565,.56,dentroPano);
#ifdef PANO
 if(dentroPano<.5||eOlho>.5) discard; roupa=1.; float costura=smoothstep(.0035,.0015,abs(dentroPano-.562)); vec3 dobra=vec3(ruido(vP*vec3(2.6,1.1,2.6)+3.),ruido(vP*vec3(2.2,1.,2.2)+23.),ruido(vP*vec3(2.6,1.1,2.6)+43.))-.5; Nf=normalize(N+dobra*.34*(1.-barra)+(vec3(ruido(vP*60.),ruido(vP*60.+9.),ruido(vP*60.+19.))-.5)*.05);
#else
 if(eOlho<.5){ ao*=1.-.55*smoothstep(.455,.5,dentroPano); if(dentroPano>.53) ao*=.5; }
#endif
 float trama=.86+.14*sin(vP.y*120.)*sin(atan(vP.x,vP.z)*150.); vec3 pano=mix(vec3(.056,.082,.13),vec3(.088,.125,.182),barra)*trama*(.85+.3*mancha);
#ifdef PANO
 ao=mix(ao,1.,.78); pano*=1.-costura*.5; pano*=.9+.2*vMais.z;
#endif

 vec3 L=normalize(vec3(-.62,.66,.58)), L2=normalize(vec3(.85,.15,.45)), Lc=normalize(vec3(.75,.35,-.75)), Lc2=normalize(vec3(-.85,.25,-.6));
 float nl=dot(Nf,L), luzLa=corte?1.:chega(vS,.004+.006*(1.-max(dot(N,L),0.))), abre=clamp((nl+.3)/1.3,0.,1.); luzLa=mix(luzLa,1.,.8*smoothstep(9.4,8.6,vP.y)); abre*=abre; vec3 difusa=mix(vec3(abre),vec3(pow(abre,.82),abre,pow(abre,1.06)),.85); difusa*=mix(vec3(.34,.21,.18),vec3(1.),luzLa); vec3 sombra=pow(vec3(ao),vec3(1.25,1.6,1.7));
 vec3 H=normalize(L+V), H2=normalize(L2+V); float f=pow(1.-max(dot(N,V),0.),4.), nh=luzDe(Nf,H); float oleoso=.88+.12*poro; float brilho=(pow(nh,16.)*.13+pow(nh,60.)*.08)*oleoso*(1.-cenho*.8)*luzLa*(.7+vMais.z*.6)+pow(luzDe(Nf,H2),30.)*.05;
 vec3 base=mix(pele,pano,roupa); vec3 ceu=mix(vec3(.12,.1,.1),vec3(.34,.4,.52),N.y*.5+.5);
 vec3 c=base*(difusa*vec3(1.5,1.45,1.38)*mix(sombra,vec3(1.),.25)+ceu*sombra*.8+vec3(.2,.27,.4)*luzDe(Nf,L2)*sombra); c+=mix(vec3(1.,.95,.88)*brilho*(1.-cabelo*.75),vec3(.1)*pow(nh,8.),roupa)*sombra;
 c+=(uLuz*.55*pow(luzDe(N,Lc),1.5)+vec3(.34,.5,.75)*.5*pow(luzDe(N,Lc2),1.5))*(.25+f)*ao*mix(1.,.6,roupa);
 if(eOlho>.5){ float r=length(d.xy)/max(length(d),.001), frente=step(0.,d.z); float iris=smoothstep(.53,.49,r)*frente, menina=smoothstep(.23,.19,r)*frente; vec3 bola=mix(vec3(.66,.63,.61),vec3(.62,.42,.38),smoothstep(.5,1.,r)*.6); vec3 cor=mix(vec3(.2,.105,.05),vec3(.36,.2,.09),ruido(vec3(atan(d.y,d.x)*7.,r*8.,1.))); cor*=.4+.8*smoothstep(.53,.34,r);
  c=mix(mix(bola,cor,iris),vec3(.012),menina)*(.2+.85*abre)*mix(.45,1.,ao)*mix(.5,1.,luzLa)*(.55+.45*smoothstep(.16,-.02,d.y)); c+=vec3(1.)*pow(luzDe(N,normalize(H+vec3(-.06,.12,0.))),240.)*.9; }
 // Prótese: metal escovado, com um aro de luz no encaixe.
 float metal=smoothstep(.47,.53,vEstado.y); if(metal>0.){ float esc=.9+.1*ruido(vec3(vP.x*4.,vP.y*70.,vP.z*4.)); vec3 R=reflect(-V,N); float cel=smoothstep(-.2,.9,R.y)*.55+pow(max(dot(R,L),0.),14.)*1.1+pow(max(dot(R,L2),0.),10.)*.35; vec3 aco=vec3(.42,.47,.54)*(.18+cel)*esc*mix(.5,1.,ao)+f*vec3(.3,.4,.55); aco+=uLuz*exp(-pow((vEstado.y-.56)/.035,2.))*.9; float anel=smoothstep(.86,1.,sin(vP.y*5.5)); aco*=1.-anel*.35; c=mix(c,aco,metal); }
 if(corte){ c=pele*(.55+.4*nl); }
 // As marcas: um calor por baixo da pele, com a borda fina e limpa. A forma diz a situação mesmo sem a cor.
 float onda=.5+.5*sin(uT*2.2); vec2 malha2=vec2(vP.y*3.4,(abs(N.x)>.75?vP.z:vP.x)*3.4);
 for(int i=0;i<4;i++){ float w=vMarca[i]; if(w<.02) continue; float larg=max(fwidth(w),1e-4), dist=(w-.5)/larg, traco=1.-smoothstep(.7,1.7,abs(dist)), halo=exp(-pow((w-.5)/.2,2.)), dentro=smoothstep(-1.,1.,dist), cheio=smoothstep(.42,1.,w), forma; vec3 k=uCores[i];
  if(i==0) forma=dentro*(.26+.42*cheio+.1*onda*cheio); else if(i==1){ vec2 g=fract(malha2*1.25)-.5; forma=dentro*(.16+.66*smoothstep(.26,.18,length(g))); } else if(i==2) forma=dentro*(.2+.62*smoothstep(.04,-.04,abs(fract((malha2.x+malha2.y)*.75)-.5)-.2)); else forma=dentro*.12;
  vec3 pintado=k*(.26+.8*abre*mix(.45,1.,luzLa)+.3*ceu)*mix(.5,1.,ao)+k*brilho; c=mix(c,pintado,forma); c=mix(c,k*1.05,traco*(i==3?.95:.6)); c+=k*halo*(i==3?.1:.05)*(.7+.3*onda); }
 float esc=vEstado.x; if(esc>.02){ float beira=1.-smoothstep(.8,2.2,abs(esc-.5)/max(fwidth(esc),1e-4)), halo=exp(-pow((esc-.5)/.22,2.)), dentro=smoothstep(.35,.65,esc); c=mix(c,c*vec3(1.16,1.06,.86)+uLuz*.08,dentro); c+=uLuz*(beira*.85+halo*(.16+.1*onda)+dentro*f*.7); }
 float v=(vP.y-uVarre)/.16; c+=uLuz*(exp(-v*v)*.85+.2*exp(-max(-v,0.)*.16)*step(v,0.)*step(-.5,uVarre))*step(uVarre,17.5);
 c=c/(1.+max(max(c.r,c.g),c.b)*.16)*1.1; gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
/** O que falta: só um contorno de luz, em traços. */
const FALTA_F = `uniform vec3 uLuz; uniform float uT; varying vec3 vP,vN,vV; varying vec3 vEstado;
void main(){ if(vEstado.z<.5) discard; float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.6), traco=smoothstep(.35,.5,fract(vP.y*2.6)); float a=f*(.18+.5*traco); gl_FragColor=vec4(mix(vec3(.5,.62,.8),uLuz,.25)*a,a*.35);
 #include <colorspace_fragment>
}`;
const PONTO_V = `attribute vec3 aCor; attribute vec3 aFora; uniform float uTam; varying vec3 vCor; varying float vVe;
void main(){ vec4 m=modelViewMatrix*vec4(position+aFora*.12,1.); vVe=smoothstep(-.05,.35,dot(normalize(normalMatrix*aFora),normalize(-m.xyz))); vCor=aCor; gl_PointSize=uTam; m.z+=.5; gl_Position=projectionMatrix*m; }`;
const PONTO_F = `uniform float uT; varying vec3 vCor; varying float vVe;
void main(){ float r=length(gl_PointCoord-.5)*2., pulso=fract(uT*.45); float miolo=smoothstep(.27,.21,r), claro=smoothstep(.36,.3,r)*(1.-miolo), anel=exp(-pow((r-mix(.34,.95,pulso))/.06,2.))*(1.-pulso); float a=max(max(miolo,claro),anel*.8)*vVe; if(a<.01) discard; gl_FragColor=vec4(mix(vCor,vec3(1.),claro*(1.-miolo)*.85),a);
 #include <colorspace_fragment>
}`;

/** O prato: um clarão sob os pés e a sombra de contato de cada um. */
const CHAO_F = `uniform vec2 uPes[2]; uniform vec3 uLuz; varying vec2 vC; void main(){ float r=length(vC), luz=smoothstep(3.1,.2,r)*.11, so=0.; for(int i=0;i<2;i++){ vec2 d=(vC-uPes[i])*vec2(1.5,.95); so=max(so,exp(-dot(d,d)*1.5)); } float a=max(luz*.5,so*.8)*smoothstep(3.1,2.9,r); gl_FragColor=vec4(uLuz*luz*(1.-so*.9),a);
 #include <colorspace_fragment>
}`;

const guardados = new Map<string, Promise<ArrayBuffer>>();
/** Cada arquivo desce uma vez por visita. */
function baixar(nome: string): Promise<ArrayBuffer> {
  let vem = guardados.get(nome);
  if (!vem) { vem = fetch(`/enfermaria/${nome}.bin`).then(r => { if (!r.ok) throw new Error(`Corpo: ${r.status}`); return r.arrayBuffer(); }); guardados.set(nome, vem); vem.catch(() => guardados.delete(nome)); }
  return vem;
}

export async function montarCorpo(canvas: HTMLCanvasElement, corpo: CorpoId, pele: string, cabelo: CabeloId, parada: boolean): Promise<CorpoEmCena | null> {
  let renderer: WebGLRenderer;
  try { renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { return null; }
  let malha: Malha, atual: CorpoDaMalha;
  try { malha = lerMalha(await baixar('malha')); atual = lerCorpo(await baixar(corpo), malha.vertices); } catch (erro) { renderer.dispose(); renderer.forceContextLoss(); throw erro; }
  renderer.setClearColor(0, 0);

  const luz = new Color('#f2c777'), cena = new Scene(), camera = new PerspectiveCamera(20, 1, 1, 200), girador = new Group();
  const u: Record<string, IUniform> = {
    uPele: { value: new Color(pele) }, uOlhoE: { value: new Vector3() }, uOlhoD: { value: new Vector3() }, uCores: { value: SITUACOES.map(s => new Color(COR_DA_SITUACAO[s])) }, uLuz: { value: luz },
    uT: { value: 0 }, uFaixa: { value: 1 }, uVarre: { value: parada ? 99 : -1 }, uPerto: { value: 1 }, uRespira: { value: 0 }, uTam: { value: 26 }, uParaLuz: { value: new Matrix4() }, uSombra: { value: null }, uPasso: { value: 1 / 1024 }, uFio: { value: 0 }, uCacho: { value: 0 }, uRaspado: { value: 0 }, uOlhoY: { value: 0 }, uPes: { value: [new Vector2(), new Vector2()] },
  };
  const geo = new BufferGeometry(), n = malha.vertices, tom = new Uint8Array(n * 4), mais = new Uint8Array(n * 3), marca = new Float32Array(n * 4), estado = new Float32Array(n * 3);
  geo.setIndex(new BufferAttribute(malha.indices, 1));
  for (let i = 0; i < n; i++) { tom[i * 4 + 1] = malha.labio[i]; tom[i * 4 + 2] = malha.unha[i]; tom[i * 4 + 3] = malha.cabelo[i]; mais[i * 3] = malha.calcao[i]; mais[i * 3 + 1] = malha.faixa[i]; }
  geo.setAttribute('aTom', new BufferAttribute(tom, 4, true)); geo.setAttribute('aMais', new BufferAttribute(mais, 3, true)); geo.setAttribute('aMarca', new BufferAttribute(marca, 4)); geo.setAttribute('aEstado', new BufferAttribute(estado, 3));
  const pintura = new ShaderMaterial({ uniforms: u, vertexShader: CORPO_V, fragmentShader: CORPO_F, side: DoubleSide });
  const pano = new ShaderMaterial({ uniforms: u, vertexShader: CORPO_V, fragmentShader: CORPO_F, side: DoubleSide, defines: { PANO: 1 } });
  // A sombra que o próprio corpo faz: uma volta de profundidade vista da luz.
  const escuro = new ShaderMaterial({ uniforms: u, vertexShader: ESCURO_V, fragmentShader: ESCURO_F, side: DoubleSide }), LADO = 1024, alvo = new WebGLRenderTarget(LADO, LADO), daLuz = new OrthographicCamera(-9, 9, 9, -9, 1, 60), rumoDaLuz = new Vector3(-.62, .66, .58).normalize(), quadro = new Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  const fundura = new DepthTexture(LADO, LADO, UnsignedIntType); fundura.compareFunction = LessEqualCompare; fundura.minFilter = fundura.magFilter = LinearFilter; alvo.depthTexture = fundura; u.uSombra.value = fundura;
  // Só a pele da cabeça vira cabelo.
  const couro: number[] = []; for (let t = 0; t < malha.indices.length; t += 3) { const [a, b, c] = [malha.indices[t], malha.indices[t + 1], malha.indices[t + 2]]; if (Math.max(malha.cabelo[a], malha.cabelo[b], malha.cabelo[c]) > 120 && malha.calcao[a] < 250) couro.push(a, b, c); }
  const cabeloGeo = new InstancedBufferGeometry(); cabeloGeo.setIndex(couro); cabeloGeo.instanceCount = CAMADAS;
  const cabeloMat = new ShaderMaterial({ uniforms: u, vertexShader: CABELO_V, fragmentShader: CABELO_F, side: DoubleSide }), fios = new Mesh(cabeloGeo, cabeloMat); fios.frustumCulled = false;
  const falta = new ShaderMaterial({ uniforms: u, vertexShader: CORPO_V, fragmentShader: FALTA_F, transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor });
  const figura = new Mesh(geo, pintura), roupa = new Mesh(geo, pano), sombraDoQueFalta = new Mesh(geo, falta); sombraDoQueFalta.visible = false; sombraDoQueFalta.renderOrder = 2;
  const pontosGeo = new BufferGeometry(), pontosMat = new ShaderMaterial({ uniforms: u, vertexShader: PONTO_V, fragmentShader: PONTO_F, transparent: true, depthWrite: false }), pontos = new Points(pontosGeo, pontosMat); pontos.frustumCulled = false; pontos.renderOrder = 3;
  girador.add(figura, roupa, fios, sombraDoQueFalta, pontos); cena.add(girador);

  // O homem vitruviano: o círculo e o quadrado ao fundo, e o prato graduado no chão.
  const fio = new LineBasicMaterial({ color: luz, transparent: true, opacity: .2, depthWrite: false }), chao = new LineBasicMaterial({ color: luz, transparent: true, opacity: .42, depthWrite: false });
  const linha = (pts: number[], mat: LineBasicMaterial, fechada = true) => { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pts), 3)); const l = fechada ? new LineLoop(g, mat) : new LineSegments(g, mat); l.renderOrder = -1; return l; };
  const volta = (raio: number, y: number, deitada: boolean, z = 0) => Array.from({ length: 128 }, (_, i) => { const a = i / 128 * Math.PI * 2; return deitada ? [Math.sin(a) * raio, y, Math.cos(a) * raio] : [Math.sin(a) * raio, y + Math.cos(a) * raio, z]; }).flat();
  const fundo = new Group(), prato = new Group(); fundo.add(linha(volta(7.1, 8.6, false, -5), fio), linha([-5.4, -.2, -5, 5.4, -.2, -5, 5.4, 17.3, -5, -5.4, 17.3, -5], fio)); cena.add(fundo);
  prato.add(linha(volta(3.1, 0, true), chao), linha(volta(3.45, 0, true), fio), linha(Array.from({ length: 72 }, (_, i) => { const a = i / 72 * Math.PI * 2, r = i % 6 ? 3.24 : 3.1; return [Math.sin(a) * r, 0, Math.cos(a) * r, Math.sin(a) * 3.45, 0, Math.cos(a) * 3.45]; }).flat(), chao, false)); girador.add(prato);
  const chaoGeo = new CircleGeometry(3.1, 48).rotateX(-Math.PI / 2), chaoMat = new ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 vC; void main(){ vC=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: CHAO_F, transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor }), piso = new Mesh(chaoGeo, chaoMat); piso.position.y = -.02; piso.renderOrder = -2; prato.add(piso);
  const pentear = (id: CabeloId) => { fios.visible = id !== 'raspado'; u.uRaspado.value = id === 'raspado' ? 1 : 0; u.uCacho.value = id === 'crespo' ? 1 : 0; u.uFio.value = id === 'crespo' ? .4 : .3; };
  pentear(cabelo);

  const atualizarCorpo = (c: CorpoDaMalha, id: CorpoId) => {
    atual = c; geo.setAttribute('position', new BufferAttribute(c.posicoes, 3)); geo.computeVertexNormals(); geo.computeBoundingSphere();
    for (let i = 0; i < n; i++) { tom[i * 4] = c.sombra[i]; mais[i * 3 + 2] = c.relevo[i]; }
    geo.attributes.aTom.needsUpdate = true; geo.attributes.aMais.needsUpdate = true; for (const nome of Object.keys(geo.attributes)) cabeloGeo.setAttribute(nome, geo.attributes[nome]); u.uOlhoY.value = c.olhos[0][1];
    const pes = u.uPes.value as Vector2[], conta = [0, 0]; pes.forEach(p => p.set(0, 0)); for (let i = 0; i < n; i++) if (c.posicoes[i * 3 + 1] < .35) { const k = c.posicoes[i * 3] > 0 ? 1 : 0; pes[k].x += c.posicoes[i * 3]; pes[k].y += c.posicoes[i * 3 + 2]; conta[k]++; } pes.forEach((p, k) => p.divideScalar(conta[k] || 1)); (u.uOlhoE.value as Vector3).fromArray(c.olhos[0]); (u.uOlhoD.value as Vector3).fromArray(c.olhos[1]); u.uFaixa.value = id === 'masculino' ? 0 : 1;
  };
  atualizarCorpo(atual, corpo);

  let marcas: MarcasDoCorpo = { situacoes: new Map(), proteses: new Set(), ausentes: new Set(), origens: new Set() }, escolhida = '', brilhoAlvo = 0, brilho = 0, pesoEscolhida = new Float32Array(n), focadas: ReadonlySet<string> = new Set();
  const foco = { meio: new Vector3(), raio: 0 };
  const olhar = { x: 0, y: 0, longe: 0, alto: 0, pronto: false };
  /** O ponto da pele que mais representa a parte: o mais próximo do meio dela, na camada de fora. */
  const pontosDasMarcas = () => {
    const pos = geo.attributes.position, nor = geo.attributes.normal, p: number[] = [], cor: number[] = [], fora: number[] = [];
    malha.locais.forEach((local, k) => {
      const situacao = marcas.situacoes.get(chaveDoLocal(local)); if (!situacao || !marcas.origens.has(chaveDoLocal(local)) || marcas.ausentes.has(chaveDoLocal(local))) return;
      // Olhos e ouvidos são dois: cada um ganha o seu ponto. No resto sem lado, o ponto fica no meio do corpo.
      const aosPares = local.parte === 'olhos' || local.parte === 'ouvidos', costas = COSTAS.has(local.parte), v = new Vector3();
      for (const lado of aosPares ? [-1, 1] : [0]) {
        const meio = new Vector3(), serve = (i: number) => malha.parteDe[i] === k && (!lado || pos.getX(i) * lado > 0); let quantos = 0;
        for (let i = 0; i < n; i++) if (serve(i)) { meio.add(v.fromBufferAttribute(pos, i)); quantos++; }
        meio.divideScalar(quantos || 1); if (!lado && !local.lado) meio.x = 0; meio.z += costas ? -2 : 2;
        let melhor = 0, dist = Infinity; for (let i = 0; i < n; i++) if (serve(i)) { v.fromBufferAttribute(pos, i).sub(meio); const d = v.x * v.x * 5 + v.y * v.y * 2 + v.z * v.z; if (d < dist) { dist = d; melhor = i; } }
        p.push(pos.getX(melhor), pos.getY(melhor), pos.getZ(melhor)); fora.push(nor.getX(melhor), nor.getY(melhor), nor.getZ(melhor)); new Color(COR_DA_SITUACAO[situacao]).toArray(cor, cor.length);
      }
    });
    pontosGeo.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); pontosGeo.setAttribute('aCor', new BufferAttribute(new Float32Array(cor), 3)); pontosGeo.setAttribute('aFora', new BufferAttribute(new Float32Array(fora), 3)); pontos.visible = p.length > 0;
  };
  /** No corpo a borda corre lisa; no rosto as partes são pequenas e pedem menos voltas. */
  const suave = (chaves: readonly string[]) => { const doRosto = chaves.filter(c => ROSTO.has(c)), a = pertence(malha, new Set(chaves.filter(c => !ROSTO.has(c))), 9); if (doRosto.length) { const b = pertence(malha, new Set(doRosto), doRosto.includes('cabeca') ? 5 : 3); for (let i = 0; i < n; i++) a[i] = Math.max(a[i], b[i]); } return a; };
  const pintar = () => {
    SITUACOES.forEach((s, k) => { const peso = suave([...marcas.situacoes].filter(([, qual]) => qual === s).map(([chave]) => chave)); for (let i = 0; i < n; i++) marca[i * 4 + k] = peso[i]; });
    const metal = pertence(malha, marcas.proteses, 4), some = pertence(malha, marcas.ausentes, 4); for (let i = 0; i < n; i++) { estado[i * 3 + 1] = metal[i]; estado[i * 3 + 2] = some[i]; }
    geo.attributes.aMarca.needsUpdate = true; geo.attributes.aEstado.needsUpdate = true; sombraDoQueFalta.visible = marcas.ausentes.size > 0; pontosDasMarcas();
  };
  const acender = () => { for (let i = 0; i < n; i++) estado[i * 3] = pesoEscolhida[i] * brilho; geo.attributes.aEstado.needsUpdate = true; };
  let pedidoDeCorpo = 0, proporcao = 1, alturaPx = 1; const raio = new Raycaster(), mira = new Vector2();

  const medirFoco = () => {
    const pos = geo.attributes.position, v = new Vector3(), caixa = new Box3(); for (let i = 0; i < n; i++) if (focadas.has(chaveDoLocal(malha.locais[malha.parteDe[i]]))) caixa.expandByPoint(v.fromBufferAttribute(pos, i));
    if (caixa.isEmpty()) foco.raio = 0; else { caixa.getCenter(foco.meio); foco.raio = caixa.getSize(v).length() / 2; }
  };
  /** Leva a câmera ao quadro pedido: `quanto` é a fração do caminho neste quadro. */
  const enquadrar = (enquadre: Enquadre, quanto: number) => {
    const meioFov = Math.tan(MathUtils.degToRad(camera.fov / 2)), olhoY = atual.olhos[0][1], topo = olhoY + 1.45, tudo = Math.max((topo + .9) / 2 / meioFov, 3.75 / meioFov / proporcao), g = girador.rotation.y;
    const naParte = enquadre === 'parte' && foco.raio > 0, rosto = enquadre === 'rosto';
    // Um pouco para o lado do meio do corpo: a parte fica no quadro com o corpo em volta, e não solta num canto.
    const x = naParte ? (foco.meio.x * Math.cos(g) + foco.meio.z * Math.sin(g)) * .72 : 0, y = naParte ? foco.meio.y + (foco.meio.y > 8 && foco.meio.y < 11 ? .7 : 0) : rosto ? olhoY - .1 : topo / 2 - .1;
    const longe = naParte ? Math.max(foco.raio * 1.45, 1.75) / meioFov / Math.min(1, proporcao) : rosto ? 1.5 / meioFov / Math.min(1, proporcao * 1.1) : tudo, alto = naParte || rosto ? 0 : 1.4, q = olhar.pronto ? quanto : 1;
    // A primeira vista é sempre o corpo inteiro; a parte vem se aproximando dele.
    if (!olhar.pronto && quanto < 1) { olhar.x = 0; olhar.y = topo / 2 - .1; olhar.longe = tudo; olhar.alto = 1.4; } else { olhar.x += (x - olhar.x) * q; olhar.y += (y - olhar.y) * q; olhar.longe += (longe - olhar.longe) * q; olhar.alto += (alto - olhar.alto) * q; }
    olhar.pronto = true; camera.position.set(olhar.x, olhar.y + olhar.alto, olhar.longe); camera.lookAt(olhar.x, olhar.y, 0); camera.updateMatrixWorld();
    const perto = MathUtils.clamp((tudo / olhar.longe - 1) / 3, 0, 1); u.uPerto.value = 1 + perto * 3; fio.opacity = .2 * (1 - perto); u.uTam.value = Math.min(30, alturaPx / 440 * 24) * (1 + perto * .5);
  };
  /** A luz acompanha o quadro: de perto, a sombra fica mais fina. */
  const sombrear = () => {
    const meia = Math.min(9.4, Math.max(3.6, olhar.longe * Math.tan(MathUtils.degToRad(camera.fov / 2)) * 1.25)); daLuz.left = daLuz.bottom = -meia; daLuz.right = daLuz.top = meia; daLuz.position.set(olhar.x, olhar.y, 0).addScaledVector(rumoDaLuz, 30); daLuz.lookAt(olhar.x, olhar.y, 0); daLuz.updateProjectionMatrix(); daLuz.updateMatrixWorld();
    (u.uParaLuz.value as Matrix4).copy(quadro).multiply(daLuz.projectionMatrix).multiply(daLuz.matrixWorldInverse); u.uPasso.value = 2 / LADO;
    const tudo = [roupa, fios, sombraDoQueFalta, pontos, fundo, prato], antes = tudo.map(o => o.visible); tudo.forEach(o => { o.visible = false; }); figura.material = escuro; renderer.setRenderTarget(alvo); renderer.clear(); renderer.render(cena, daLuz); renderer.setRenderTarget(null); figura.material = pintura; tudo.forEach((o, k) => { o.visible = antes[k]; });
  };
  return {
    medir(largura, altura, dpr) { renderer.setPixelRatio(dpr); renderer.setSize(largura, altura, false); proporcao = largura / altura; alturaPx = altura * dpr; camera.aspect = proporcao; camera.updateProjectionMatrix(); },
    desenhar(dt, giro, enquadre) {
      const novo = dt ? MathUtils.damp(brilho, brilhoAlvo, 9, dt) : brilhoAlvo; if (Math.abs(novo - brilho) > .002 || (novo !== brilho && novo === brilhoAlvo)) { brilho = novo; acender(); }
      u.uT.value += dt; u.uRespira.value = dt ? Math.sin(u.uT.value * 1.35) : 0; if (u.uVarre.value < 18) u.uVarre.value += dt * 9; if (!dt) u.uVarre.value = 99;
      girador.rotation.y = giro; enquadrar(enquadre, dt ? 1 - Math.exp(-dt * 4.5) : 1); sombrear(); renderer.render(cena, camera);
    },
    marcar(novas) { marcas = novas; pintar(); },
    escolher(chaves) { const chave = chaves.join(); if (chave === escolhida) return; escolhida = chave; if (chave) { pesoEscolhida = suave(chaves); brilho = parada ? 1 : .15; acender(); } brilhoAlvo = chave ? 1 : 0; },
    focar(chaves) { focadas = new Set(chaves); medirFoco(); },
    async vestir(id, tomDePele, novoCabelo) {
      pentear(novoCabelo);
      (u.uPele.value as Color).set(tomDePele); const meu = ++pedidoDeCorpo, bytes = await baixar(id); if (meu !== pedidoDeCorpo) return;
      atualizarCorpo(lerCorpo(bytes, n), id); medirFoco(); pontosDasMarcas();
    },
    tocar(x, y) {
      const { width, height } = canvas.getBoundingClientRect(); mira.set(x / width * 2 - 1, 1 - y / height * 2); girador.updateMatrixWorld(true); raio.setFromCamera(mira, camera);
      for (const { face } of raio.intersectObject(figura, false)) { if (!face) continue; const local = malha.locais[malha.parteDe[[face.a, face.b, face.c].find((v, _, t) => t.filter(o => malha.parteDe[o] === malha.parteDe[v]).length > 1) ?? face.a]]; if (!marcas.ausentes.has(chaveDoLocal(local))) return local; }
      return null;
    },
    soltar() { cena.traverse(o => { if (o instanceof Mesh || o instanceof LineLoop || o instanceof LineSegments) o.geometry.dispose(); }); cabeloGeo.dispose(); alvo.dispose(); fundura.dispose(); [pintura, pano, escuro, cabeloMat, chaoMat, falta, pontosMat, fio, chao].forEach(m => m.dispose()); pontosGeo.dispose(); renderer.dispose(); renderer.forceContextLoss(); },
  };
}
