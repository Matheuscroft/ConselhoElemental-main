 

import * as T from 'three';
import { RUIDO } from './luz';
/* Pele assada: manchas, sardas, lábio, base de sobrancelha, barba e couro são calculados uma vez, quando a pele ou a marca muda, e guardados em textura.
   A cor do cabelo e o tom ficam de fora: continuam mudando enquanto o dedo arrasta. */

export const JANELA = [.655, .295, .320, .375]; // pedaço do mapa da pele onde fica o rosto

const V = `attribute vec4 aMas; attribute vec4 aOlho; varying vec4 vOl; attribute vec2 aPelo; attribute vec2 aFora; uniform vec4 uJan; uniform float uSaia; varying vec3 vP; varying vec2 vUv,vPelo; varying vec4 vM;
void main(){ vP=position; vPelo=aPelo; vM=aMas; vUv=uv; vOl=aOlho; gl_Position=vec4((uv+aFora*uSaia-uJan.xy)/uJan.zw*2.-1.,0.,1.); }`;

const F = `precision highp float; layout(location=0) out vec4 oA; layout(location=1) out vec4 oB; uniform sampler2D tPele,tRet; uniform float uRet,uRetR; uniform vec3 uPele,uE,uD,uMedia; uniform vec3 uMargem; uniform float uBoca,uCantoF,uSardas,uCouro,uRaio,uRimel,uLabio,uFoto,uCorado,uSombraOlho; uniform vec4 uBocaA[16]; uniform float uBocaX,uBordaL,uOlheira; uniform vec4 uAsa; uniform vec2 uRiscaA[4]; varying vec3 vP; varying vec2 vUv,vPelo; varying vec4 vM,vOl; ${RUIDO}
float mancha(vec3 q,float r){ return exp(-dot(q,q)/(r*r)); }
void main(){ float lado=sign(vP.x); vec3 d=vP-(vP.x>0.?uE:uD); d.x*=lado;
 vec2 uv=(vUv-vec2(.60547,.14062))/vec2(.39453,.69336); vec3 raz=pow(texture(tPele,uv).rgb,vec3(2.2))/uMedia; float couro=smoothstep(.44,.58,vM.x), orelha=vM.z, labio=smoothstep(.02,1.,vM.y+(ruido(vP*vec3(22.,20.,20.))-.5)*.10), tL=9., cimaL=smoothstep(-.014,.014,vP.y-uBoca), cantoL=0., linhaL=9.;
 if(uBocaX>0.){ float X=abs(vP.x),k=clamp(X/uBocaX,0.,1.)*15.; int i=int(min(k,14.)); vec4 b=mix(uBocaA[i],uBocaA[i+1],k-float(i)); linhaL=vP.y-b.x; cimaL=smoothstep(-.004,.004,linhaL); tL=linhaL>0.?linhaL/max(b.y-b.x,.004):-linhaL/max(b.x-b.z,.004); tL+=(ruido(vP*vec3(26.,24.,20.))-.5)*.10; cantoL=smoothstep(.70,1.0,X/uBocaX); labio=smoothstep(mix(1.10,1.24,uBordaL),mix(.90,.66,uBordaL),tL)*smoothstep(uBocaX*1.01,uBocaX*mix(.88,.78,uBordaL),X)*step(-.35,vP.z)*step(abs(linhaL),.2); }
 float zo=1.-smoothstep(6.0,8.8,vOl.x); /* retrato aprovado: a cor da pele sem a luz da foto (razão sobre a pele em volta); serve em qualquer tom */ vec2 ur=(vUv-vec2(.7766,.3888))/vec2(.176,.1875); float kr=uRet*smoothstep(.0,.03,min(min(ur.x,1.-ur.x),min(ur.y,1.-ur.y))), fino=0.; vec3 rt=vec3(1.); if(kr>0.){ rt=texture(tRet,ur).rgb; rt*=rt*2.; vec3 me=textureLod(tRet,ur,2.6).rgb; me*=me*2.; fino=clamp(dot(rt,vec3(.30,.55,.15))/max(dot(me,vec3(.30,.55,.15)),.05)-1.,-.5,.5)*kr*(1.-zo); /* na pálpebra a dobra é relevo: do retrato fica só o tom geral, sem traço */ vec3 lg=textureLod(tRet,ur,4.6).rgb; lg*=lg*2.; rt=mix(rt,mix(vec3(1.),lg,.55),zo); rt=mix(vec3(1.),rt,kr); }
 raz=mix(raz,vec3(dot(raz,vec3(.3,.5,.2))),.60); raz=pow(max(raz,vec3(.02)),vec3(uFoto)); raz=mix(raz,vec3(1.),clamp(couro*smoothstep(.10,.50,vP.y)+smoothstep(-.20,-.42,vP.z)+smoothstep(-1.3,-1.6,vP.y),0.,1.)*.88); raz=mix(vec3(1.),raz,smoothstep(.005,.06,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)))*(1.-kr*.75)*(1.-zo*.9)); /* a sombra de barba da foto acabava num corte, na costura entre o rosto e o pescoço: morre antes dela */ raz=mix(vec3(1.),raz,smoothstep(.002,.040,1.1150-(.887*vUv.x+.461*(.483+abs(vUv.y-.483)))));
 /* sangue (h) e melanina (m) mudam a cor pelos mesmos eixos da pele real */
 float g1=ruido(vP*3.1),g2=ruido(vP*8.3+4.),g3=ruido(vP*21.);
 float h=(g1-.5)*.24+(g2-.5)*.18+(g3-.5)*.12, m=(ruido(vP*2.2+9.)-.5)*.20+(ruido(vP*13.+3.)-.5)*.08+(g3-.5)*.07;
 float mos=.62+.76*(ruido(vP*11.+2.)*.6+ruido(vP*27.+6.)*.4); float hc=uCorado*(.60*mos*mancha((d-vec3(.10,-.35,0.))*vec3(1.,1.2,.6),.28)+.42*mancha((vP-vec3(0.,-.29,.3))*vec3(1.2,1.1,.5),.17)+.16*mancha((vP-vec3(0.,-.86,.2))*vec3(1.,1.,.5),.18)); h+=.44*orelha+.05*mancha((d-vec3(0.,-.10,0.))*vec3(.8,1.6,.6),.15);
 m+=.10*mancha((vP-vec3(0.,.45,.1))*vec3(.7,1.,.5),.35)+.07*mancha((vP-vec3(0.,-.14,.3))*vec3(2.,1.,.5),.25); h+=.16*mancha((vP-vec3(0.,-.10,.3))*vec3(2.2,1.,.5),.24);
 /* sardas e pintas */
 float onde=.24+1.0*mancha((d-vec3(.04,-.25,0.))*vec3(.70,1.15,.4),.30)+.95*mancha((vP-vec3(0.,-.18,.3))*vec3(1.1,1.2,.4),.17)+.22*mancha((vP-vec3(0.,.42,.1))*vec3(.8,1.,.4),.34), s=0.;
 for(int k=0;k<3;k++){ float e=k==0?31.:k==1?46.:68.; vec3 q=vP*e+float(k)*7.3,c=floor(q); float fs=ruido(q*2.3+5.)*.65+ruido(q*5.1)*.35; for(int i=0;i<8;i++){ vec3 o=c+floor(fract(q)+.5)-1.+vec3(float(i&1),float((i>>1)&1),float(i>>2)); float r=h31(o+1.7); if(r<.14) continue; vec3 a=o+vec3(h31(o),h31(o+5.),h31(o+9.))*.7+.15; float hr=h31(o+3.),raio=.13+.22*hr*hr, tom=h31(o+11.); vec3 e2=q-a; float cs=cos(r*31.),sn=sin(r*31.); e2.xy=mat2(cs,sn,-sn,cs)*e2.xy; e2.x*=.72+.5*tom; s=max(s,smoothstep(raio*1.12,raio*.10,length(e2)+.16*(fs-.5))*(.15+.30*tom*tom)*(k==2?.80:k==0?.72:1.)); } }
 m+=s*min(onde,1.2)*uSardas*(1.-couro)*(1.-labio*.7)*1.05;
 { vec3 q=vP*3.4+vec3(2.7,1.3,.4),c=floor(q); float p=0.; for(int i=0;i<8;i++){ vec3 o=c+floor(fract(q)+.5)-1.+vec3(float(i&1),float((i>>1)&1),float(i>>2)); if(h31(o+21.)<.955) continue; vec3 a=o+vec3(h31(o+2.),h31(o+15.),h31(o+19.))*.8+.1; p=max(p,smoothstep(.036,.020,length(q-a))); } m+=p*1.7*step(vP.y,.62)*(1.-couro); }
 { float kp=mix(.55,1.,smoothstep(.05,.30,uPele.r)); h*=kp; hc*=kp; } vec3 pele=uPele*pow(max(raz,vec3(.02)),vec3(.85))*pow(vec3(1.,.66,.63),vec3(h))*pow(vec3(1.01,.67,.755),vec3(hc))*pow(vec3(.72,.56,.44),vec3(m));
 pele=mix(vec3(dot(pele,vec3(.32,.52,.16))),pele,.82); pele*=rt;
 /* base macia da sobrancelha e da barba: quanto da cor do cabelo aparece por baixo da pele */
 float traco=ruido(vec3(vP.x*170.+vP.y*22.,vP.y*34.,vP.z*150.))*.62+ruido(vec3(vP.x*330.,vP.y*60.,vP.z*300.))*.38, nev=ruido(vP*vec3(150.,150.,110.)); /* barba: a base só aparece onde ela já é cheia; na beira ficam os fios sobre a pele. Entre um fio e outro a raiz é sombra */ float cheia=smoothstep(.30,1.12,vPelo.y/.86+(nev-.5)*.10), rs=smoothstep(.30,.76,traco), cb=cheia*mix(.44,.66,rs), funda=cheia*mix(.56,.26,rs), cs=vPelo.x*(nev*.22+.86);
 /* lábios */
 float linhas=ruido(vec3(vP.x*70.,vP.y*7.,3.))*.6+ruido(vec3(vP.x*150.,vP.y*12.,8.))*.4, mioL=smoothstep(.35,1.,labio), riscoL=mioL*mix(1.,.40,cimaL); vec3 corL=uPele*mix(mix(vec3(.735,.590,.735),vec3(.605,.395,.468),cimaL),mix(vec3(.875,.560,.715),vec3(.665,.380,.462),cimaL),uBordaL)*mix(vec3(1.),vec3(.84+.28*linhas),riscoL)*(.94+.12*g3);
 if(uBocaX>0.){ corL*=mix(mix(vec3(.74,.62,.63),vec3(1.),smoothstep(.0,.34,tL)),vec3(1.),0.)*mix(vec3(1.),vec3(1.06,1.10,1.08),smoothstep(.6,1.,tL)*cimaL); }
 pele=mix(pele,corL*mix(vec3(1.),rt/max(dot(rt,vec3(.30,.55,.15)),.05),kr*.35)*(1.+fino*1.2),labio*uLabio*mix(1.,mix(.30,.70,cimaL),cantoL)*(1.-kr*(1.-uRetR)));
 if(uBocaX>0.){ float X=abs(vP.x)/uBocaX, li=exp(-pow(linhaL/mix(.0085,.0060,cantoL),2.))*smoothstep(1.06,.90,X)*step(-.35,vP.z); pele*=mix(vec3(1.),vec3(.34,.20,.20),li*mix(.72,.22,uBordaL)*mix(1.,.15,cantoL)); /* cova do canto e sombra leve sob o lábio */ pele*=mix(vec3(1.),vec3(.60,.50,.49),mancha(vec3((X-1.02)/.105,(vP.y-uBocaA[15].x)/.024,0.),1.)); }
 float altoD=0.;
 /* sulco da asa do nariz: contorna a asa por trás e por cima, rosado */
 if(uAsa.w>0.&&vP.z>.02){ vec2 q=vec2(abs(vP.x)-uAsa.x,(vP.y-uAsa.y)*1.05); float a=atan(q.y,q.x), w=clamp((a+.95)/.6,0.,1.)*clamp((1.75-a)/.8,0.,1.)*uAsa.w, li=exp(-pow((length(q)-uAsa.z)/.0105,2.)); pele*=mix(vec3(1.),vec3(.66,.47,.45),li*w*.55); pele*=mix(vec3(1.),vec3(1.03,.88,.87),exp(-pow((length(q)-uAsa.z*.5)/.045,2.))*w*.5); altoD-=.0010*li*w; }
 /* ---- olho: a pintura segue os anéis da pálpebra (r) e a coluna (t, do nariz para fora); serve em qualquer rosto, tom e formato de olho */
 { float r=vOl.x,t=vOl.y,up=clamp(vOl.z*1.6,0.,1.),lo=clamp(-vOl.z*1.6,0.,1.); if(r<9.5){ float X=abs(vP.x),n1=ruido(vec3(X*95.,2.,vP.x>0.?3.:8.))-.5,n2=ruido(vP*vec3(30.,46.,30.)+2.)-.5;
  /* pele fina da pálpebra que se move: mais rosada, sobretudo perto do nariz */ float ce=smoothstep(.0,.30,t)*(1.-smoothstep(.78,1.,t)), pl=up*smoothstep(1.,1.6,r)*(1.-smoothstep(4.4,6.4,r))*mix(.35,1.,ce); vec3 cp=mix(vec3(.66,.56,.54),vec3(.75,.735,.755),smoothstep(.02,.42,t)); cp=mix(cp,vec3(.66,.59,.58),smoothstep(.74,1.,t)); pele*=mix(vec3(1.),cp*(1.+n2*.10),pl*(.82+.18*uSombraOlho));
  /* fundo da dobra */ float fd=up*exp(-pow((r-5.15)/.50,2.))*smoothstep(.02,.25,t); pele*=mix(vec3(1.),vec3(.76,.55,.48),fd*.55*mix(.3,1.,ce));
  /* pele que cai da sobrancelha até a dobra */ float co=up*smoothstep(4.6,5.8,r)*(1.-smoothstep(5.9,8.5,r)); pele*=mix(vec3(1.),mix(vec3(.80,.68,.62),vec3(.68,.60,.55),smoothstep(.2,.6,t)),co*(.72+.28*uSombraOlho));
  /* raiz dos cílios de cima: sombra castanha e macia, mais cheia para fora */ float rim=clamp(uRimel/1.3,0.,1.), lg=mix(.9,1.9,rim)*mix(.40,1.,smoothstep(.06,.58,t)), n3=ruido(vec3(X*64.,1.,vP.x>0.?5.:11.))-.5, ra=up*step(.05,r)*smoothstep(.06,.40,t)*(1.-smoothstep(.10,1.,(r-1.)/lg+n1*.24+n3*.55)), rh=up*smoothstep(.8,1.,r)*(1.-smoothstep(1.,1.6+lg*1.2,r))*smoothstep(.03,.30,t); pele*=mix(vec3(1.),vec3(.70,.60,.57),rh*(.35+.45*rim)); pele*=mix(vec3(1.),mix(vec3(.26,.175,.140),vec3(.085,.060,.054),rim),ra*mix(.62,.96,rim));
  /* debaixo: rosado fino, raiz dos cílios quase sem linha */ float vb=lo*smoothstep(1.,1.7,r)*(1.-smoothstep(2.2,5.4,r)); pele*=mix(vec3(1.),vec3(.86,.73,.71),vb*.85); float rb=lo*exp(-pow((r-1.18-.2*n1)/.34,2.))*smoothstep(.12,.45,t); pele*=mix(vec3(1.),vec3(.52,.39,.36),rb*(.26+.44*uRimel));
  /* olheira: pele fina e um pouco fria, mais funda perto do nariz */ float ol=lo*smoothstep(1.6,3.2,r)*(1.-smoothstep(5.2,8.2,r))*(1.-smoothstep(.30,.80,t)); pele*=mix(vec3(1.),vec3(.84,.78,.84),ol*min(1.,uOlheira*2.5));
  /* margem úmida: rosa claro embaixo, funda em cima; por dentro, mucosa */ float mg=1.-smoothstep(.62,1.04,r); vec3 cm=mix(vec3(.78,.47,.45),vec3(.99,.84,.85)*uMargem,smoothstep(.04,.30,t))*mix(1.,.72,smoothstep(.90,1.,t)); pele=mix(pele,uPele*mix(cm,mix(vec3(.60,.39,.36),vec3(.24,.155,.135),smoothstep(.12,.48,t)),up),mg*.92); pele=mix(pele,uPele*vec3(.60,.33,.30),1.-smoothstep(-.55,-.02,r));
  /* canto de dentro: rosado e sem contorno; canto de fora: sombra quente que a dobra deixa */ float cd=(1.-smoothstep(.0,.13,t))*(1.-smoothstep(1.,3.4,r)); pele*=mix(vec3(1.),vec3(.88,.70,.67),cd*.7); float cf=smoothstep(.86,1.,t)*(1.-smoothstep(1.,4.6,r))*smoothstep(.6,1.2,r); pele*=mix(vec3(1.),vec3(.62,.47,.43),cf*uCantoF);
  /* riscos finos da pele, acompanhando a borda */ { float w1=ruido(vec3(X*20.,r*1.7,vP.x>0.?3.:8.))*2.4,a1=abs(ruido(vec3(X*40.+r*1.3,r*4.6+w1,vP.x>0.?3.:8.))-.5),a2=abs(ruido(vec3(X*52.-r*1.9,r*3.4-w1,vP.x>0.?6.:1.))-.5); altoD-=(pl*.7+vb*(1.-smoothstep(2.4,4.6,r))*.5)*((1.-smoothstep(.0,.16,a1))+(1.-smoothstep(.0,.13,a2))*.7)*.00034; } } }
 /* couro cabeludo: raiz escura do cabelo escolhido, some na linha da testa em pontinhos */
 float franja; if(uRiscaA[0].x>8.) franja=smoothstep(-.02,.13,vM.x-.505+(ruido(vP*9.)-.5)*.045+(ruido(vP*vec3(60.,46.,60.))-.5)*.05)*uCouro; else { float xr=uRiscaA[3].y; for(int i=0;i<3;i++){ vec2 a=uRiscaA[i],b=uRiscaA[i+1]; if(vP.z>=a.x&&vP.z<b.x) xr=mix(a.y,b.y,(vP.z-a.x)/(b.x-a.x)); } float rl=ruido(vP*vec3(34.,34.,34.))-.5, lr=smoothstep(.0095,.0015,abs(vP.x-xr+rl*.010))*step(.4,vP.y)*smoothstep(-1.28,-1.02,vP.z)*smoothstep(.10,.55,ruido(vP*vec3(9.,9.,46.))+.18);
  /* na têmpora a linha do cabelo é feita de fios finos: a sombra do couro começa rala e só fecha mais para dentro */
  float rt=(ruido(vP*vec3(18.,24.,18.))-.5)*.10+(ruido(vP*vec3(70.,52.,70.))-.5)*.07, tp=smoothstep(.46,.26,vP.y)*smoothstep(-.80,-.70,vP.z);
  float jr=smoothstep(.13,.02,abs(vP.x-xr))*step(.4,vP.y); franja=mix(smoothstep(mix(-.03,-.085,jr),mix(.16,.030,jr),vM.x-.505+(ruido(vP*9.)-.5)*.045+(ruido(vP*vec3(90.,30.,30.))-.5)*.022*jr)*(1.-.045*lr),pow(smoothstep(.49,1.02,vM.x+rt+(ruido(vP*vec3(15.,110.,15.))-.5)*.13+(ruido(vP*vec3(48.,90.,48.))-.5)*.12),1.25)*smoothstep(-.14,.16,vP.y+rt*.5)*.80,tp)*uCouro; }
 float zt=mancha((vP-vec3(0.,.35,.1))*vec3(1.1,.8,.3),.45)*(1.-.9*mancha((vP-vec3(0.,.0,.2))*vec3(1.,.8,.2),.13))+mancha((vP-vec3(0.,-.3,.3))*vec3(1.6,.8,.3),.3)+.35*mancha((vP-vec3(0.,-1.05,.2)),.2);
 float alto=fino*.0026+(ruido(vP*150.)-.5)*.0007+(g3-.5)*.0008+labio*labio*.0026*linhas*mix(1.,.40,cimaL);
 vec3 rz=pele/max(uPele,vec3(.004))/1.9; rz/=max(1.,max(rz.r,max(rz.g,rz.b))); /* passa do limite sem mudar de tom */ oA=vec4(sqrt(clamp(rz,0.,1.)),clamp(max(cs,cb),0.,.94)); oB=vec4((alto+altoD+.001)/.0036,max(franja*.95,funda),clamp(zt,0.,1.),1.); }`;

export const LE_PELE = `uniform sampler2D tRoA,tRoB,tReA,tReB; const vec4 JAN=vec4(${JANELA.map(x => x.toFixed(4)).join(',')});
void lePele(vec2 uv,out vec4 A,out vec4 B){ vec2 gx=dFdx(uv)*.8,gy=dFdy(uv)*.8,q=(uv-JAN.xy)/JAN.zw; if(min(min(q.x,q.y),min(1.-q.x,1.-q.y))>.004){ gx/=JAN.zw; gy/=JAN.zw; A=textureGrad(tRoA,q,gx,gy); B=textureGrad(tRoB,q,gx,gy); } else { A=textureGrad(tReA,uv,gx,gy); B=textureGrad(tReB,uv,gx,gy); } }`;

export class Assado {
  [chave: string]: any;
  constructor(r: any, cab: any, u: any, q = 1) {
    this.r = r;
    this.cab = cab;
    const al = (w: any, h: any) => {
      const t = new T.WebGLRenderTarget(w, h, {
        count: 2,
        format: T.RGBAFormat,
        type: T.UnsignedByteType,
        minFilter: T.LinearMipmapLinearFilter,
        magFilter: T.LinearFilter,
        generateMipmaps: true,
        depthBuffer: false,
        anisotropy: 4
      });
      return t;
    };
    this.ro = al(Math.round(1792 * q), Math.round(2048 * q));
    this.re = al(1024, 1024);

    this.mat = new T.ShaderMaterial({
      glslVersion: T.GLSL3,
      vertexShader: V,
      fragmentShader: F,
      side: T.DoubleSide,
      depthTest: false,
      depthWrite: false,
      uniforms: { ...u, uJan: { value: new T.Vector4() }, uSaia: { value: 0 } }
    });
    this.cena = new T.Scene();
    this.cam = new T.Camera();

    this.saia = new T.Mesh(new T.BufferGeometry(), this.mat);
    this.malha = new T.Mesh(cab.geo, this.mat);
    this.saia.renderOrder = -1;
    this.saia.frustumCulled = this.malha.frustumCulled = false;
    this.cena.add(this.saia, this.malha);
    this.bordas();
    Object.assign(u, { tRoA: { value: this.ro.textures[0] }, tRoB: { value: this.ro.textures[1] }, tReA: { value: this.re.textures[0] }, tReB: { value: this.re.textures[1] } });
  }
  /** Uma aba fina em volta de cada ilha do mapa: a leitura filtrada na costura não pega o vazio. */

  bordas() {
    const g = this.cab.geo, I = g.index.array, U = g.attributes.uv.array, N = this.cab.n, m = new Map();
    for (let k = 0; k < I.length; k += 3) for (let e = 0; e < 3; e++) {
      const a = I[k + e], b = I[k + (e + 1) % 3], c = I[k + (e + 2) % 3], h = a < b ? a * N + b : b * N + a;
      if (m.has(h)) m.set(h, null); else m.set(h, [a, b, c]);
    }

    const org = [], fora = [], idx = [];
    for (const q of m.values()) {
      if (!q) continue;
      const [a, b, c] = q;
      const dx = U[b * 2] - U[a * 2], dy = U[b * 2 + 1] - U[a * 2 + 1], l = Math.hypot(dx, dy) || 1;
      let nx = dy / l, ny = -dx / l;
      if (nx * (U[c * 2] - U[a * 2]) + ny * (U[c * 2 + 1] - U[a * 2 + 1]) > 0) {
        nx = -nx;
        ny = -ny;
      }
      const s = org.length;
      org.push(a, b, b, a);
      const tx = dx / l * .9, ty = dy / l * .9;
      fora.push(0, 0, 0, 0, nx + tx, ny + ty, nx - tx, ny - ty);
      idx.push(s, s + 1, s + 2, s, s + 2, s + 3);
    }
    this.org = org;
    const G = this.saia.geometry;
    G.setIndex(idx);
    G.setAttribute('aFora', new T.Float32BufferAttribute(fora, 2));
    this.copia();
  }

  copia() {
    const g = this.cab.geo, G = this.saia.geometry;
    for (const n of ['position', 'uv', 'aMas', 'aPelo', 'aOlho']) {
      const a = g.attributes[n];
      if (!a) continue;
      const k = a.itemSize, o = new a.array.constructor(this.org.length * k);
      this.org.forEach((q: any, i: any) => { for (let j = 0; j < k; j++) o[i * k + j] = a.array[q * k + j]; });
      G.setAttribute(n, new T.BufferAttribute(o, k, a.normalized));
    }
  }

  fim() {
    this.ro.dispose();
    this.re.dispose();
    this.mat.dispose();
    this.saia.geometry.dispose();
  }

  assar() {
    this.copia();
    const r = this.r, u = this.mat.uniforms, c = new T.Color(), a = r.getClearAlpha();
    r.getClearColor(c);
    r.setClearColor(new T.Color(.725, .725, .725), 0);
    for (const [t, j, s] of [[this.ro, JANELA, JANELA[3] / this.ro.height * 3], [this.re, [0, 0, 1, 1], 3 / 1024]]) {
      u.uJan.value.set(...j);
      u.uSaia.value = s;
      r.setRenderTarget(t);
      r.clear();
      r.render(this.cena, this.cam);
    }
    r.setRenderTarget(null);
    r.setClearColor(c, a);
  }
}
