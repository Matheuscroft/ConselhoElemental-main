 

import * as T from 'three';
import { RUIDO, LUZ_V, LUZ_F } from './luz';
import { LE_PELE } from './assado';

export const PORCIMA = `vec3 porCima(vec3 p,vec3 d,float t,vec3 e,vec3 r){ /* a pálpebra anda por cima do globo, em arco: em linha reta a íris a atravessaria no meio da piscada */ vec3 c=abs(p.x-e.x)<abs(p.x-r.x)?e:r,a=p-c,b=a+d; return c+normalize(mix(a,b,t))*mix(length(a),length(b),t); }`;

export const PELE_V = `
attribute vec4 aMas,aOlho,aNF; varying vec4 vOl; varying vec3 vL; attribute vec3 aPisca; attribute vec2 aPelo; varying vec2 vPelo; uniform float uPisca,uRaio; uniform vec3 uE,uD; varying float vF,vO; varying vec3 vP,vN,vW,vS; varying vec2 vUv; varying vec4 vM,vB; ${LUZ_V}
${PORCIMA}
void main(){ vPelo=aPelo; vP=position; vec3 pp=dot(aPisca,aPisca)>1e-9?porCima(position,aPisca,uPisca,uE,uD):position; vL=pp; vec4 w=modelMatrix*vec4(vivo(pp),1.);
 /* pálpebra fechada: a dobra se abre por cima do olho, então a direção e a luz ambiente passam a ser as do globo */ vec3 co=abs(position.x-uE.x)<abs(position.x-uD.x)?uE:uD,ne=normalize(pp-co); /* vO: na margem das pálpebras a pele é fina e úmida, sem o brilho alaranjado do volume */ vO=1.-smoothstep(.80,1.30,aOlho.x); float fe=smoothstep(.22,.95,uPisca),fd=smoothstep(.04,.62,uPisca); vOl=vec4(aOlho.xyz,aOlho.w*(1.-.94*fd)); fd=mix(fe,fd,step(.01,aOlho.z)*smoothstep(3.7,4.3,aOlho.x)*(1.-smoothstep(5.9,6.5,aOlho.x))); vF=fd*max(smoothstep(.010,.060,length(aPisca)),step(.01,aOlho.z)*step(1.,aOlho.x)*(1.-smoothstep(5.8,6.6,aOlho.x))); float beira=fe*.55*(1.-smoothstep(1.15,1.75,length(pp-co)/uRaio))*step(co.z,pp.z);
 vec3 nc=normalize(mix(normal,aNF.xyz,fd)); vN=normalize(mat3(modelMatrix)*vivoN(mix(nc,ne,beira*.5),position.y)); vW=w.xyz; vUv=uv; vM=aMas; vB=mix(banho(gl_VertexID),mix(.80*vec4(.2821,.3257*nc.y,.3257*nc.z,.3257*nc.x),banho(gl_VertexID+int(floor(aNF.w*127.+.5))),step(0.,aOlho.z)*smoothstep(3.,5.4,aOlho.x)*step(aOlho.x,9.6)),max(vF,beira)); vS=sombraDe(mix(position,pp+ne*.012,fe)); gl_Position=projectionMatrix*viewMatrix*w; }`;

export const PELE_F = `
precision highp float; varying float vF,vO; uniform sampler2D tPoro; uniform vec3 uPele,uCabelo,uSobra,uBarbaC; uniform float uEsc; uniform vec3 uE; uniform float uBarro,uPoro,uVoltaO; uniform vec3 uNariz; varying vec3 vP,vN,vW,vS,vL; varying vec2 vUv,vPelo; varying vec4 vM,vB,vOl; ${RUIDO} ${LUZ_F} ${LE_PELE}
vec3 relevo(vec3 n,vec3 p,float h){ vec3 dx=dFdx(p),dy=dFdy(p),r1=cross(dy,n),r2=cross(n,dx); float d=dot(dx,r1); vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(d)*n-g); }
void main(){ vec3 V=normalize(cameraPosition-vW), N=normalize(vN); vec4 A,Bo; lePele(vUv,A,Bo); float couro=smoothstep(.44,.58,vM.x), orelha=vM.z, labio=smoothstep(.2,.8,vM.y), franja=Bo.g, zt=Bo.b, poro=mix(.62,texture2D(tPoro,vUv*58.).r,uPoro*(1.-.88*smoothstep(8.6,5.8,vOl.x))), plc=smoothstep(7.6,5.4,vOl.x); /* pálpebra não tem poro aberto: tem risquinhos finos */
 vec3 pele=uPele*A.rgb*A.rgb*1.9*mix(vec3(.90,.865,.85),vec3(1.03,1.03,1.03),poro); /* fechada, a pele estica: a cor vem do tom, com veios finos, e não do mapa esticado */ if(vF>.001) pele=mix(pele,uPele*mix(vec3(.66,.55,.55),mix(vec3(.80,.755,.785),vec3(.74,.67,.68),smoothstep(.72,1.,vOl.y)),smoothstep(.04,.40,vOl.y))*(.95+.10*ruido(vL*vec3(24.,30.,24.)))*(1.-.11*exp(-pow((vOl.x-5.30)/.42,2.))*smoothstep(.05,.35,vOl.y)*(1.-smoothstep(.75,.98,vOl.y))),vF*.96*smoothstep(1.25,2.0,vOl.x)*(1.-smoothstep(5.3,6.9,vOl.x))); pele=mix(pele,mix(uSobra*mix(vec3(.98,.72,.54),vec3(.96,.86,.76),smoothstep(.02,.08,dot(uSobra,vec3(.3,.55,.15))))+pele*vec3(.105,.095,.085),mix(uBarbaC,uCabelo,smoothstep(-.62,-.34,vP.y))*vec3(.42,.31,.24)+pele*vec3(.062,.052,.045),step(.01,vPelo.y)),A.a); pele=mix(pele,uCabelo*.24+pele*.02,franja);
 float curva=clamp((vM.w-.5)*2.,-1.,1.); vec4 B=vB; float ao=clamp(vB.x*3.5449,0.,1.);
 /* uNariz: brilho do dorso, brilho da ponta, altura da ponta. Onde a pele brilha o poro fecha, senão o brilho vira pontinhos */ float bn=vP.z>.12?uNariz.x*smoothstep(.105,.045,abs(vP.x))*smoothstep(-.455,-.40,vP.y)*smoothstep(.03,-.07,vP.y)*(1.-.5*exp(-pow((vP.y+.268)/.034,2.)))+uNariz.y*exp(-dot(vec2(vP.x-.014,vP.y-uNariz.z),vec2(vP.x-.014,vP.y-uNariz.z))/.0026):0., liso=min(uNariz.y>0.?bn*1.5:0.,.75);
 float alto=(poro-.5)*.0016*(1.-max(labio*.75,liso))*(1.-.60*uEsc)+Bo.r*.0036*(1.-vF)*(1.-.62*uEsc*(1.-labio))-.001; float umida=vO*(1.-vF)*clamp(-vOl.z*2.,0.,1.); alto+=umida*(ruido(vP*230.)-.5)*.0016; if(plc>.01) alto+=plc*(1.-vO)*((ruido(vec3(vOl.y*62.,vOl.x*5.5,vP.x>0.?3.:8.))-.5)*mix(.0010*(1.-.85*vF),.0003,clamp(-vOl.z*2.,0.,1.))+(ruido(vL*vec3(170.,210.,120.))-.5)*.0007*mix(1.,.30+.45*smoothstep(.10,.55,vOl.y),clamp(-vOl.z*2.,0.,1.)))*(1.-.45*vF); vec3 Nf=relevo(N,vW,alto*(1.-couro*.8)), Nd=normalize(mix(N,Nf,.5));
 if(uBarro>.5){ pele=vec3(.42); Nf=N; Nd=N; }
 float nl=dot(N,uKey), nf=dot(Nf,uKey), nd=dot(Nd,uKey), sh=sombraPele(vS,.0012+.0022*(1.-clamp(nl,0.,1.)));
 vec3 w=vec3(.175,.112,.086)*(.7+.9*clamp(curva*1.4+.1,0.,1.))*(1.-franja*.85)*(1.-.70*vO), dif=clamp((vec3(nl*.75+nd*.25,mix(nl,nf,.6),mix(nl,nf,.85))+w)/(1.+w),0.,1.); dif=pow(dif,1.+w*1.3); dif*=pow(vec3(sh),mix(vec3(1.),vec3(.86,.985,1.045),step(.001,sh)));
 vec3 ro=clamp(pele,.02,.75), aoc=max(vec3(ao),((ao*(2.0404*ro-.3324)+(-4.7951*ro+.6417))*ao+(2.7552*ro+.6903))*ao); aoc*=vec3(1.05,1.,.96); vec3 amb=ambiente(B)*aoc/max(ao,.05); /* volta: luz principal refletida pela pele em volta, só no rosto */
 float rosto=(1.-couro*smoothstep(.10,.50,vP.y))*smoothstep(-1.45,-1.05,vP.y)*smoothstep(-.74,-.30,vP.z)*(1.-uBarro); /* na têmpora quem apaga é a profundidade, aos poucos: cortar no couro desenhava uma divisa cinza na sombra */ amb*=mix(vec3(1.),vec3(1.13,.96,.80),rosto*(1.-sh*smoothstep(-.05,.35,nl))); amb+=uKeyC*pele*(1.-ao)*.42*rosto*smoothstep(.10,.45,ao); /* debaixo do queixo chega a luz que bate no peito e na gola */ amb+=uKeyC*vec3(1.03,.93,.84)*sqrt(pele)*.050*smoothstep(.10,-.55,N.y)*smoothstep(-.72,-.98,vP.y)*smoothstep(-1.75,-1.25,vP.y)*smoothstep(-1.15,-.55,vP.z)*(1.-uBarro); /* cavidade do olho: a luz que bate no nariz, na bochecha e no osso volta para dentro dela */ { vec2 qo=vec2(abs(vP.x)-uE.x+.03,vP.y-uE.y-.055); float po=exp(-dot(qo*qo,vec2(26.,52.)))*rosto*(1.-vF)*uVoltaO; amb+=uKeyC*vec3(1.04,.92,.80)*sqrt(pele)*po*.085*(1.-smoothstep(.05,.60,nl)); }
 float nv=max(dot(Nf,V),.02); vec3 H=normalize(uKey+V); float nh=max(dot(Nf,H),0.),vh=max(dot(V,H),0.),F=.028+.972*pow(1.-vh,5.); float oleo=(.52+.85*zt+.55*labio)*mix(.45,1.25,mix(poro,.75,max(max(labio,liso),uEsc*.55)))*(1.-.36*uEsc); /* na pele escura o brilho aparece mais: menos óleo e poro mais fechado */ /* a pálpebra é seca: sem fio de brilho em cima dos cílios */ oleo*=1.-.62*(1.-umida)*plc; float nlp=max(nf,0.);
 float pelo=max(franja,A.a); oleo*=1.-pelo*.90; /* dorso e ponta do nariz: pele mais oleosa, um fio de brilho */  float sp=(GGX(nh,.40)*Vis(nlp,nv,.40)*.72+GGX(nh,.22)*Vis(nlp,nv,.22)*(.16+.20*zt+.30*labio+.62*bn)+GGX(nh,.115)*Vis(nlp,nv,.115)*(.20*labio+.085*zt+1.1*umida+.16*bn))*F*oleo*nlp*sh;
 { /* dentro da dobra a luz quase não entra; a que entra já bateu na pele e volta quente */ float fd=vOl.w*(1.-uBarro*.4); vec3 q=pow(vec3(1.-.86*fd),vec3(.80,1.10,1.18)); dif*=q; amb*=q; sp*=1.-fd; }
 vec3 c=pele*(uKeyC*dif+amb)+uKeyC*sp*3.1416; /* entre os lábios a luz atravessa a carne: a fresta é vermelha escura, nunca preta */ c+=uKeyC*vec3(.088,.0100,.0075)*labio*smoothstep(.238,.165,abs(vP.x))*(1.-smoothstep(.0,.34,dot(dif,vec3(.3,.55,.15))))*mix(.26,1.,smoothstep(-.20,.20,vP.x));
 /* recorte: luz fria por trás, um pouco de brilho rasante */
 float fv=pow(1.-max(dot(normalize(mix(N,Nf,.30)),V),.02),4.); vec3 livre=B.wyz*3.07; float r1=max(dot(N,uRec),0.),r2=max(dot(N,uRec2),0.); r1*=.75*smoothstep(.60,1.05,dot(livre,uRec)/max(r1,.06)); r2*=.75*smoothstep(.60,1.05,dot(livre,uRec2)/max(r2,.06)); { /* junto da linha do cabelo os fios tapam a luz de trás */ float jl=1.-.80*smoothstep(.34,.48,vM.x)*smoothstep(-1.1,-.6,vP.y)*(1.-orelha); r1*=jl; r2*=jl; fv*=mix(.35,1.,jl); } c+=(uRecC*pow(r1,1.3)+uRec2C*pow(r2,1.3))*(pele*.9+(.045+.5*fv)*(1.-pelo*.93)*(1.-.40*uEsc))*ao; c+=ambiente(vec4(B.x,B.yzw*0.))*fv*.32*ao*smoothstep(.45,.95,ao)*(1.-pelo*.93);
 /* orelha acesa por trás */
 c+=uPele*vec3(1.,.22,.12)*orelha*.45*(uRecC*pow(max(dot(-V,uRec),0.),2.)+uRec2C*pow(max(dot(-V,uRec2),0.),2.))*.35;
 /* narina e fresta: fundo escuro e quente */ c*=mix(vec3(1.),mix(vec3(.30,.20,.18),vec3(1.),smoothstep(.10,.46,ao)),rosto*smoothstep(.05,-.35,N.y)*(1.-smoothstep(.2,.6,vM.y))*smoothstep(-.86,-.74,vP.y)*smoothstep(.42,.28,abs(vP.x))); /* só narina e boca: debaixo do queixo isto virava um contorno preto */
 gl_FragColor=vec4(sai(c),1.); }`;
/** Poros: células pequenas com borda macia, em ladrilho. */

export function texturaDePoros() {
  const n = 512, d = new Uint8Array(n * n * 4), G = 34;
  let s = 7;
  const r = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const p = Array.from({ length: G * G }, () => [r(), r(), .35 + r() * .65]);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = i / n * G, v = j / n * G, a = Math.floor(u), b = Math.floor(v);
    let m = 9, m2 = 9, k = 1;
    for (let q = -1; q <= 1; q++) for (let e = -1; e <= 1; e++) {
      const o = p[((b + q + G) % G) * G + (a + e + G) % G], t = Math.hypot(u - a - e - o[0], v - b - q - o[1]);
      if (t < m) {
        m2 = m;
        m = t;
        k = o[2];
      } else if (t < m2) m2 = t;
    }
    const h = Math.min(1, m / .34),
      z = (1 - Math.min(1, (m2 - m) / .2)) * .3,
      y = 255 * Math.max(0, Math.min(1, .2 + .8 * (1 - (1 - h * h) * k) - z));
    d.set([y, y, y, 255], (j * n + i) * 4);
  }
  const t = new T.DataTexture(d, n, n, T.RGBAFormat);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
