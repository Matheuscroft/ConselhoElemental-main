/* eslint-disable @typescript-eslint/no-unused-vars */

import * as T from 'three';
import { Tinta } from './tinta';
import { RUIDO, LUZ_V, LUZ_F, SOMBRA_LONGE } from './luz';
/* Um material só para metal, couro e pano: muda a trama, a aspereza e a penugem. uv em decímetros. */

const V = `
attribute vec4 aCor; varying vec3 vN,vW,vS,vP; varying vec2 vUv; varying vec4 vB,vC; ${LUZ_V}
#ifdef CORPO
uniform mat4 uSombraM2; varying vec3 vS2;
#endif
void main(){
#ifdef CORPO
vS2=(uSombraM2*vec4(vivoP(position,uVidaS),1.)).xyz;
#endif
 vec4 w=modelMatrix*vec4(vivo(position),1.); vP=position; vN=normalize(mat3(modelMatrix)*vivoN(normal,position.y)); vW=w.xyz; vUv=uv; vB=banho(gl_VertexID); vC=aCor; vS=sombraDe(position); gl_Position=projectionMatrix*viewMatrix*w; }`;

const F = `
precision highp float; uniform vec3 uCor,uCor2; uniform float uRug,uMetal,uTrama,uPelo,uBordado,uVeludo,uGalao,uCanal,uPiso; uniform vec4 uForro,uForroN; uniform vec3 uCorN,uCor2N,uElo; uniform vec2 uOnda; uniform float uTinge; uniform sampler2D tBordado; varying vec3 vN,vW,vS,vP; varying vec2 vUv; varying vec4 vB,vC; ${RUIDO} ${LUZ_F}
#ifdef CORPO
varying vec3 vS2; ${SOMBRA_LONGE}
#endif
vec3 relevo(vec3 n,vec3 p,float h){ vec3 dx=dFdx(p),dy=dFdy(p),r1=cross(dy,n),r2=cross(n,dx); float d=dot(dx,r1); vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(d)*n-g); }
void main(){ vec3 V=normalize(cameraPosition-vW),N=normalize(vN); bool avesso=!gl_FrontFacing; if(avesso) N=-N; /* troca de elemento: a cor nova sobe do chão aos ombros numa beira de luz */ vec3 c1=uCor,c2=uCor2; vec4 fo=uForro; float beira=0.; if(uTinge>.5&&uOnda.y>0.){ float y=vW.y+.9*(ruido(vP*1.7)-.5)+.35*(ruido(vP*5.3)-.5),on=smoothstep(uOnda.x+.30,uOnda.x-.30,y); c1=mix(c1,uCorN,on); c2=mix(c2,uCor2N,on); fo=mix(fo,uForroN,on); beira=exp(-pow((y-uOnda.x)/.34,2.))*uOnda.y; } vec3 cor=mix(c1,c2,uBordado>1.5?0.:vC.x); if(avesso&&fo.w>.5) cor=fo.rgb; float rug=uRug,h=0.,oc=1.; vec2 dh=vec2(0.);
 if(uTrama>.5&&uTrama<1.5){ /* lã: sarja em diagonal e fiapos */ vec2 q=vUv*vec2(78.,78.); float so=1.-smoothstep(.22,.62,max(fwidth(q.x),fwidth(q.y))); float d=mix(.5,abs(fract((q.x+q.y)*.5)-.5)*2.,so), f=mix(.5,ruido(vec3(q*1.7,2.)),so); h=(d*.0016+f*.0022); cor*=.80+.24*d+.22*(f-.5); cor*=.90+.22*ruido(vec3(vUv*5.,5.)); float w1=ruido(vec3(vUv*vec2(2.6,5.2),9.)),w2=ruido(vec3(vUv*vec2(6.5,11.)+w1*2.2,4.)); h+=.034*abs(w1-.5)+.015*abs(w2-.5); cor*=.84+.42*w1; float fl=ruido(vec3(q*.9,7.)); cor*=1.+(smoothstep(.62,.92,fl)*.30-smoothstep(.34,.10,fl)*.20)*so; }
 else if(uTrama>1.5&&uTrama<2.5){ /* linho: fio por cima, fio por baixo */ vec2 q=vUv*118.,c=floor(q),f=fract(q)-.5; float so=1.-smoothstep(.25,.7,max(fwidth(q.x),fwidth(q.y))); float s=mod(c.x+c.y,2.), a=s>.5?1.-abs(f.x)*1.7:1.-abs(f.y)*1.7, nq=ruido(vec3(c.x*.7,c.y*.05,1.))*ruido(vec3(c.x*.05,c.y*.7,3.)); a=mix(.5,a,so); h=a*.0011; cor*=.78+.26*clamp(a,0.,1.)+.30*(nq-.25)*so; }
 else if(uTrama>4.5&&uTrama<5.5){ /* pano fino de alfaiate: sarja miúda, sem caroço */ vec2 q=vUv*150.; float so=1.-smoothstep(.22,.62,max(fwidth(q.x),fwidth(q.y))); float d=mix(.5,abs(fract((q.x+q.y)*.5)-.5)*2.,so),f=mix(.5,ruido(vec3(q*vec2(1.2,.35),2.)),so),w1=ruido(vec3(vUv*vec2(3.1,1.6),9.)); h=d*.0008+f*.0007+.010*abs(w1-.5); cor*=.86+.17*d+.14*(f-.5); cor*=.90+.20*w1; }
  else if(uTrama>2.5&&uTrama<4.5){ /* couro */ float f=ruido(vP*26.)*.6+ruido(vP*63.)*.4; h=f*.0035; cor*=.82+.34*f; rug*=.85+.3*f; }
 float metal=uMetal,pelu=uPelo,vel=uVeludo; vec3 Nv=N;
 if(uVeludo>.5){ /* veludo: o pelo deita para lados diferentes em manchas largas; a trama só aparece de perto */ vec3 tx=normalize(cross(vec3(0.,1.,.2),N)),ty=cross(N,tx); float a1=ruido(vec3(vUv*vec2(2.6,1.2),3.)),a2=ruido(vec3(vUv*vec2(7.4,3.1)+a1*1.6,11.)),a3=ruido(vec3(vUv*vec2(23.,9.)+a2*1.4,5.)); Nv=normalize(N+tx*((a1-.5)*.30+(a2-.5)*.24+(a3-.5)*.14)+ty*((a2-.5)*.22-(a1-.5)*.12-.14)); float so=1.-smoothstep(.25,.7,max(fwidth(vUv.x),fwidth(vUv.y))*150.); float g=ruido(vec3(vUv*150.,2.)); h+=(g-.5)*.0011*so; cor*=.95+.10*a2+.12*(g-.5)*so; }
 if(uGalao>.5){ /* galão: dois cabos trançados em espinha, com sulco no meio e nas beiras */ float x=vUv.x*2.-1.,ax=abs(x),z=vUv.y*21.; float nit=1.-smoothstep(.20,.55,fwidth(z)); float f=fract(z+ax*.62),dente=sin(f*3.14159),sul=smoothstep(.0,.16,ax)*smoothstep(1.,.80,ax),fi=.5+.5*sin((z*1.9-ax*2.6)*18.); h+=(.0075*sqrt(max(dente,0.))+.006*sul)*nit+.0006*fi*nit*(1.-smoothstep(.02,.07,fwidth(z))); cor*=mix(.80,mix(.34,1.12,sqrt(max(dente,0.))*mix(.45,1.,sul)),nit); rug=mix(rug,.40+.12*fi,nit); }
 if(uBordado>1.5&&vC.z>.01&&!avesso){ /* bordado desenhado: fio de seda metálica com meio alto */ vec2 q=vec2(vC.x,vC.w),gx=dFdx(q),gy=dFdy(q); vec4 a=texture2D(tBordado,q),ax4=texture2D(tBordado,q+gx),ay4=texture2D(tBordado,q+gy); vec2 e=uCanal>.5?a.ba:a.rg; float hx=uCanal>.5?ax4.a:ax4.g,hy=uCanal>.5?ay4.a:ay4.g; float m=smoothstep(.28,.72,e.x)*vC.z; float s1=ruido(vec3(q*vec2(520.,520.),1.)),s2=ruido(vec3(q*vec2(90.,240.),4.)); dh+=vec2(hx-e.y,hy-e.y)*.0135*vC.z; vec3 fio=c2*(.52+.50*e.y)*(.84+.32*mix(s2,s1,.35)); cor=mix(cor,fio,m); metal=mix(metal,.58,m); rug=mix(rug,.43+.14*s2,m); pelu*=1.-m; vel*=1.-m; cor*=1.-.42*(1.-m)*smoothstep(.02,.45,e.y)*vC.z; }
 else if(uBordado>.5&&vC.z>.01){ /* ramo bordado: haste em onda, folhas e pontos de fio dourado */ float x=vUv.x, y=(vC.w-.695)*.88, ps=.125, id=floor(x/ps); float dd=abs(y)-.0065; for(int k=0;k<3;k++){ float b=(id-1.+float(k))*ps; vec2 q=vec2(x-b,abs(y)-.012); q=mat2(.77,-.64,.64,.77)*q; q.x-=.066; float an=q.x/.062; dd=min(dd,max(abs(q.y)-.021*(1.-an*an)*(1.-.25*an),abs(q.x)-.062)); vec2 g=vec2(x-b-ps*.80,abs(y)-.118); dd=min(dd,length(g)-.0085); } float w=max(fwidth(y),.0012), m=smoothstep(w,-w,dd)*vC.z; float fioO=.5+.5*mix(0.,sin((vUv.x*1.3+vUv.y*.9)*330.),1.-smoothstep(.6,2.2,fwidth(vUv.x)*330.)); cor=mix(cor,c2*(.72+.5*fioO),m); h+=m*(.007+.0016*fioO); metal=mix(metal,.62,m); rug=mix(rug,.46,m); pelu*=1.-m; float li=min(abs(vC.w-.50),abs(vC.w-.885))-.006, wl=max(fwidth(vC.w),.002), ml=smoothstep(wl,-wl,li)*step(.44,vC.w); cor=mix(cor,c2*.95,ml); metal=mix(metal,.6,ml); h+=ml*.004; }
 vec3 Nf=N; { vec3 dx=dFdx(vW),dy=dFdy(vW),r1=cross(dy,N),r2=cross(N,dx); float d=dot(dx,r1); vec3 g=sign(d)*((dFdx(h)+dh.x)*r1+(dFdy(h)+dh.y)*r2); Nf=normalize(abs(d)*N-g); } cor*=vC.y;
 float ab=max(clamp(vB.x*3.5449,0.,1.),uPiso); vec3 am=ambiente(vB)*1.55+vec3(.016,.020,.026);
#ifdef CORPO
am=am*1.18+vec3(.026,.030,.035)*(1.-ab);
#endif
if(avesso&&fo.w>.5){ am*=.62; ab*=.5; } /* peça miúda colada na pele: a luz de volta não some */ am=max(am,uPiso*vec3(.105,.098,.090)); float nl=dot(Nf,uKey), sh=
#ifdef CORPO
sombraDoCorpo(vS,vS2,.0016+.003*(1.-clamp(dot(N,uKey),0.,1.)),1.-clamp(dot(N,uKey),0.,1.));
#else
sombraPele(vS,.0016+.003*(1.-clamp(dot(N,uKey),0.,1.)));
#endif
 vec3 H=normalize(uKey+V); float nv=max(dot(Nf,V),.03),nh=max(dot(Nf,H),0.),vh=max(dot(V,H),0.); vec3 F0=mix(vec3(.04),cor,metal),Fr=F0+(1.-F0)*pow(1.-vh,5.); float nlp=max(nl,0.);
 float pano=(uTrama>.5&&uTrama<2.5)||(uTrama>4.5&&uTrama<5.5)?1.-metal:0.; vec3 dif=cor*(1.-metal); vec3 c=dif*(uKeyC*clamp((nl+.12*pelu)/(1.+.12*pelu),0.,1.)*sh+am); c+=uKeyC*3.1416*GGX(nh,rug*rug)*Vis(nlp,nv,rug*rug)*Fr*nlp*sh*(1.-.75*pano);
 if(uTrama>5.5){ /* pele das mãos: a luz entra e volta mais quente na passagem para a sombra */ float w1=clamp((nl+.30)/1.30,0.,1.); vec3 es=mix(vec3(nlp),vec3(w1*w1,mix(nlp,w1*w1,.45),mix(nlp,w1*w1,.25)),.7); c=cor*vec3(.76,.745,.74)*(uKeyC*es*mix(vec3(sh),vec3(1.),vec3(.10,.03,.02))+am*1.05)+uKeyC*3.1416*GGX(nh,.30)*Vis(nlp,nv,.30)*.030*nlp*sh; }
 if(vel>.01){ /* veludo: escuro de frente, aceso de lado, e a luz corre pelas manchas do pelo */ vec3 Nw=normalize(Nv+(Nf-N)*.6); float vv=max(dot(Nw,V),0.),bo=pow(1.-vv,1.9),lv=dot(Nw,uKey); vec3 cl=mix(vec3(dot(cor,vec3(.35,.45,.20))),cor,.76)*1.55+.0025; vec3 cv=cor*(uKeyC*sh*(.30*max(nl,0.)+.34*max(lv,0.)*max(lv,0.))+am*.62)+cl*bo*(uKeyC*sh*smoothstep(-.25,.95,lv)*.72+am*.95); cv+=cl*(uRecC*max(dot(Nw,uRec),0.)+uRec2C*max(dot(Nw,uRec2),0.))*(.35+.85*bo)*ab; c=mix(c,cv,vel); }
 /* metal reflete o estúdio: caixa quente de um lado, céu frio do outro, chão escuro */
 vec3 R=reflect(-V,Nf); if(metal>.01){ float cx=smoothstep(.80-.3*rug,.97,dot(R,uKey)),fr=smoothstep(.72-.3*rug,.95,dot(R,normalize(vec3(-.75,.45,.5)))); vec3 e=mix(vec3(.018,.016,.015),vec3(.10,.135,.16),smoothstep(-.5,.9,R.y+.25*(ruido(vP*7.)-.5)))+uKeyC*cx*1.25*mix(.25,1.,sh)+vec3(.22,.29,.34)*fr; c+=e*mix(F0,vec3(1.),pow(1.-nv,5.))*metal*ab; }
 /* penugem do pano: borda acesa */
 float pe=pow(1.-nv,3.)*pelu*(1.-vel); c+=(am*1.6+uKeyC*.30*sh*max(nl+.3,0.))*pe*mix(cor*.8+.05,cor*1.5+.004,pano); float r1=max(dot(Nf,uRec),0.),r2=max(dot(Nf,uRec2),0.); c+=(uRecC*r1+uRec2C*r2)*(dif*.9+(F0*.8+pe*.10)*(1.-.82*pano))*ab*(1.-vel);
 if(uTrama>3.5&&uTrama<4.5){ vec3 rt=refract(-V,Nf,.62); float sai1=pow(clamp(dot(-rt,uKey)*.5+.5,0.,1.),1.),cau=pow(clamp(dot(Nf,normalize(V*1.15-uKey)),0.,1.),2.6), veio=ruido(vP*21.+3.)*.6+ruido(vP*47.)*.4; vec3 fundo=cor*cor*.55; c=mix(fundo,cor*1.5,cau)*(.55+.9*veio)*(uKeyC*(.35+.65*sh)*1.25+am)*(.6+.4*sai1); vec3 R3=reflect(-V,Nf); float jan=smoothstep(.90,.965,dot(R3,uKey)),ceu=smoothstep(.55,.95,dot(R3,normalize(vec3(-.55,.55,.62)))); c+=uKeyC*jan*1.9*mix(.3,1.,sh)+vec3(.10,.14,.17)*ceu; c+=(am*.9+.02)*pow(1.-nv,4.); }
 c+=uElo*beira*(.35+1.1*pow(1.-nv,1.5)); gl_FragColor=vec4(sai(c),1.); }`;

const forro = (c: any) => new T.Vector4(...(c ? [c.r, c.g, c.b, 1] : [0, 0, 0, 0]));

export const materia = (u: any, o: any) => new T.ShaderMaterial({
  userData: { tintas: [o.cor, o.cor2 || o.cor, o.forro || null] },
  uniforms: {
    ...u,
    uTinge: { value: [o.cor, o.cor2, o.forro].some((c) => c instanceof Tinta) ? 1 : 0 },
    uCorN: { value: o.cor },
    uCor2N: { value: o.cor2 || o.cor },
    uForroN: { value: forro(o.forro) },
    uBaseBanho: { value: 0 },
    uCor: { value: o.cor },
    uCor2: { value: o.cor2 || o.cor },
    uRug: { value: o.rug ?? .6 },
    uMetal: { value: o.metal ?? 0 },
    uTrama: { value: o.trama ?? 0 },
    uPelo: { value: o.pelo ?? 0 },
    uBordado: { value: o.bordado ?? 0 },
    uVeludo: { value: o.veludo ?? 0 },
    uGalao: { value: o.galao ? 1 : 0 },
    uCanal: { value: o.canal ?? 0 },
    uPiso: { value: o.piso ?? 0 },
    tBordado: { value: o.desenho || null },
    uForro: { value: forro(o.forro) }
  },
  defines: o.corpo ? { CORPO: 1 } : {},
  vertexShader: V,
  fragmentShader: F,
  side: T.DoubleSide
});

/** Prepara a roupa para trocar de cor: `cores` são as partes do traje no elemento novo. Quem anda a onda é o palco. */
export function tingeRoupa(raiz: T.Object3D, cores: Record<string, string>) {
  raiz.traverse((m: any) => {
    const t = m.material?.userData?.tintas, u = m.material?.uniforms;
    if (!t || !u?.uTinge?.value) return;
    const nova = (c: any) => (c instanceof Tinta && cores[c.papel] ? new T.Color(cores[c.papel]).multiplyScalar(c.forca) : c);
    u.uCorN.value = nova(t[0]);
    u.uCor2N.value = nova(t[1]);
    u.uForroN.value = forro(nova(t[2]));
  });
}
/** Fecha a troca: a cor nova passa a ser a cor do traje. */
export function assentaRoupa(raiz: T.Object3D) {
  raiz.traverse((m: any) => {
    const t = m.material?.userData?.tintas, u = m.material?.uniforms;
    if (!t || !u?.uTinge?.value) return;
    // cópia por valor: peças que dividem a mesma cor (e a mão, que usa a da pele) continuam ligadas ao objeto de origem
    if (t[0] instanceof Tinta) t[0].copy(u.uCorN.value);
    if (t[1] instanceof Tinta) t[1].copy(u.uCor2N.value);
    if (t[2] instanceof Tinta) t[2].copy(u.uForroN.value);
    u.uForro.value.copy(u.uForroN.value);
  });
}
/** Junta várias malhas simples {p,n?,uv,cor,i} numa geometria. */

export class Malha {
  [chave: string]: any;
  constructor() {
    this.p = [];
    this.u = [];
    this.c = [];
    this.i = [];
  }
  /** grade de nu×nv pontos dada por f(u,v) → [x,y,z]; fecha em u quando pedido */

  grade(nu: any, nv: any, f: any, { fecha = false, uv = (u: any, v: any) => [u, v], cor = (_u?: any, _v?: any): any => [0, 1, 0, 1], vira = false, arco = false } = {}) {
    const b = this.p.length / 3;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const u = i / (fecha ? nu : nu - 1), v = j / (nv - 1), q = f(u, v);
      this.p.push(...q);
      this.u.push(...(uv as any)(u, v, q));
      this.c.push(...(cor as any)(u, v, q));
    }
    for (let j = 0; j < nv - 1; j++) for (let i = 0; i < (fecha ? nu : nu - 1); i++) {
      const a = b + j * nu + i, c = b + j * nu + (i + 1) % nu, d = a + nu, e = c + nu;
      if (vira) this.i.push(a, d, c, c, d, e); else this.i.push(a, c, d, c, e, d);
    }

    if (arco) { // uv pelo comprimento do pano, em dm: a trama acompanha o caimento

      const q = (i: any, j: any) => {
        const k = (b + j * nu + i) * 3;
        return [this.p[k], this.p[k + 1], this.p[k + 2]];
      },
        ds = (a: any, c: any) => Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]),
        U = [0],
        m = Math.floor(nv / 2);
      for (let i = 1; i < nu; i++) U.push(U[i - 1] + ds(q(i, m), q(i - 1, m)));
      for (let i = 0; i < nu; i++) {
        let l = 0;
        for (let j = 0; j < nv; j++) {
          if (j) l += ds(q(i, j), q(i, j - 1));
          const k = (b + j * nu + i) * 2;
          this.u[k] = U[i];
          this.u[k + 1] = l;
        }
      }
    }

    return this;
  }
  /** tubo de seção elíptica ao longo de pontos */

  tubo(c: any, rx: any, ry: any, lados = 10, cor = [0, 1, 0, 1], cima: any = [0, 1, 0], fecha = false) {
    const b = this.p.length / 3, m = c.length;
    for (let i = 0; i < m; i++) {
      const a = c[fecha ? (i + m - 1) % m : Math.max(0, i - 1)],
        d = c[fecha ? (i + 1) % m : Math.min(m - 1, i + 1)],
        t = [d[0] - a[0], d[1] - a[1], d[2] - a[2]],
        tl = Math.hypot(...t) || 1;
      t.forEach((x, k) => t[k] = x / tl);
      const up = typeof cima === 'function' ? cima(i / (m - 1), c[i]) : cima;
      let s = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]];
      const sl = Math.hypot(...s) || 1;
      s = s.map(x => x / sl);
      const v = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]],
        RX = typeof rx === 'function' ? rx(i / (m - 1)) : rx,
        RY = typeof ry === 'function' ? ry(i / (m - 1)) : ry;
      for (let k = 0; k < lados; k++) {
        const g = k / lados * Math.PI * 2, x = Math.cos(g) * RX, y = Math.sin(g) * RY;
        this.p.push(c[i][0] + s[0] * x + v[0] * y, c[i][1] + s[1] * x + v[1] * y, c[i][2] + s[2] * x + v[2] * y);
        this.u.push(k / lados * .1, i / m);
        this.c.push(...cor);
      }
    }
    const q = fecha ? m : m - 1;
    for (let i = 0; i < q; i++) for (let k = 0; k < lados; k++) {
      const a = b + i * lados + k, d = b + i * lados + (k + 1) % lados, e = b + ((i + 1) % m) * lados + k, f = b + ((i + 1) % m) * lados + (k + 1) % lados;
      this.i.push(a, d, e, d, f, e);
    }
    return this;
  }

  geo() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
    g.setAttribute('aCor', new T.Float32BufferAttribute(this.c, 4));
    g.setIndex(this.i);
    if (this.nor) {
      g.setAttribute('normal', new T.Float32BufferAttribute(this.nor, 3));
      return g;
    }
    g.computeVertexNormals();
    if (this.solda) { /* panos emendados na mesma malha: a normal da emenda é uma só */
      const p = this.p, n = g.attributes.normal.array, m = new Map();
      for (let i = 0; i < p.length / 3; i++) {
        const k = Math.round(p[i * 3] * 2e3) + ',' + Math.round(p[i * 3 + 1] * 2e3) + ',' + Math.round(p[i * 3 + 2] * 2e3), l = m.get(k);
        if (l) l.push(i); else m.set(k, [i]);
      }
      for (const l of m.values()) if (l.length > 1) {
        const s = [0, 0, 0];
        for (const i of l) for (let j = 0; j < 3; j++) s[j] += n[i * 3 + j];
        const t = Math.hypot(...s) || 1;
        for (const i of l) for (let j = 0; j < 3; j++) n[i * 3 + j] = s[j] / t;
      }
    }
    return g;
  }
}
