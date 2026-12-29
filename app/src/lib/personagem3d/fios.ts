 

import * as T from 'three';
import { VIDA } from './luz';
import { essenciais, men, un } from './base';
/* Como a luz anda num fio: brilho na casca (R), luz que atravessa (TT), brilho colorido de volta (TRT) e o espalhar entre vizinhos. */

export const FIO_LUZ = `
uniform vec3 uCabelo; uniform float uBrilho,uDens;
float gau(float b,float x){ return exp(-.5*x*x/(b*b))/(2.5066*b); }
vec3 lobos(vec3 cor,vec3 Tn,vec3 V,vec3 L,float dv,float larg,float r1,float r2,float r3){ float sl=dot(Tn,L)+dv,sv=dot(Tn,V); vec3 Lp=L-dot(Tn,L)*Tn,Vp=V-sv*Tn; float cf=dot(Lp,Vp)*inversesqrt(dot(Lp,Lp)*dot(Vp,Vp)+1e-4), chf=sqrt(clamp(.5+.5*cf,0.,1.)), cd=sqrt(clamp(.5+.5*(sqrt(max(1.-sl*sl,0.))*sqrt(max(1.-sv*sv,0.))+sl*sv),.05,1.)); float s=sl+sv;
 float fr=.045+.955*pow(1.-sqrt(clamp(.5+.5*dot(V,L),0.,1.)),5.);
 vec3 mt=cor/max(max(cor.r,max(cor.g,cor.b)),.02); vec3 R=gau(larg,s+.13)*.13*chf*fr*mix(vec3(1.),mt,.35)*r1; vec3 TRT=gau(larg*1.7,s-.21)*exp(4.*cf-4.1)*.50*pow(cor,vec3(.72/cd))*r2; vec3 TT=gau(larg*1.3,s-.06)*exp(-3.4*cf-3.6)*pow(cor,vec3(.45/cd))*r3; return R+TRT+TT; }
/* o que muda devagar ao longo da mecha: luzes de trás e a faixa larga de céu refletida no alto */
vec3 fioLento(vec3 cor,vec3 Tn,vec3 N,vec3 V,vec3 am,float ab,float dv){ float tv=dot(Tn,V); vec3 H=normalize(vec3(0.,1.,.25)+V); float th=dot(Tn,H); vec3 c=am*pow(max(1.-th*th,0.),9.)*.12*mix(vec3(.55),cor/max(max(cor.r,max(cor.g,cor.b)),.02),.8)*uBrilho;
 vec3 r1=lobos(cor,Tn,V,uRec,dv,.2,1.1,1.,1.5), r2=lobos(cor,Tn,V,uRec2,dv,.2,1.1,1.,1.5); float w1=clamp((dot(N,uRec)+.35)/1.35,0.,1.),w2=clamp((dot(N,uRec2)+.35)/1.35,0.,1.); return c+3.1416*ab*(uRecC*r1*w1+uRec2C*r2*w2); }
vec2 fioTras(vec3 N){ float w1=clamp((dot(N,uRec)+.35)/1.35,0.,1.),w2=clamp((dot(N,uRec2)+.35)/1.35,0.,1.); return vec2(w1*w1,w2*w2); }
vec3 fioPrincipal(vec3 cor,vec3 Tn,vec3 N,vec3 V,vec3 vS,float oc,float dv,float bri){ float k=uDens; float sh=sombraFio(vS,k); vec3 lum=cor/max(dot(cor,vec3(.3,.55,.15)),.001);
 float tl=dot(Tn,uKey),kaj=sqrt(max(1.-tl*tl,0.)),wr=clamp((dot(N,uKey)+.55)/1.55,0.,1.); vec3 tinta=pow(max(lum,vec3(.05)),vec3(.55*(1.-sh)));
 return uKeyC*3.1416*lobos(cor,Tn,V,uKey,dv,.17,1.,1.,.9)*wr*sh*oc*bri*uBrilho+uKeyC*(cor*.55+sqrt(cor)*.045)*tinta*mix(wr,kaj,.35)*mix(sh,sqrt(sh),.35)*oc; }
vec3 fio(vec3 cor,vec3 Tn,vec3 N,vec3 V,vec4 B,vec3 vS,float oc,float dv,float bri){ float k=uDens; float sh=sombraFio(vS,k); vec3 lum=cor/max(dot(cor,vec3(.3,.55,.15)),.001);
 float tl=dot(Tn,uKey),kaj=sqrt(max(1.-tl*tl,0.)),wr=clamp((dot(N,uKey)+.55)/1.55,0.,1.); vec3 tinta=pow(max(lum,vec3(.05)),vec3(.55*(1.-sh)));
 vec3 c=uKeyC*3.1416*lobos(cor,Tn,V,uKey,dv,.17,1.,1.,.9)*wr*sh*oc*bri*uBrilho; c+=uKeyC*(cor*.55+sqrt(cor)*.045)*tinta*mix(wr,kaj,.35)*mix(sh,sqrt(sh),.35)*oc;
 float ab=clamp(B.x*3.5449,0.,1.); vec3 am=ambiente(B); c+=am*(cor*1.25+sqrt(cor)*.045)*oc*mix(.6,1.,ab);
 /* faixa larga de céu refletida no alto das mechas */
 float tv=dot(Tn,V); vec3 H=normalize(vec3(0.,1.,.25)+V); float th=dot(Tn,H); c+=am*pow(max(1.-th*th,0.),9.)*.12*mix(vec3(.55),cor/max(max(cor.r,max(cor.g,cor.b)),.02),.8)*oc*bri*uBrilho;
 vec3 r1=lobos(cor,Tn,V,uRec,dv,.2,1.1,1.,1.5), r2=lobos(cor,Tn,V,uRec2,dv,.2,1.1,1.,1.5); float w1=clamp((dot(N,uRec)+.35)/1.35,0.,1.),w2=clamp((dot(N,uRec2)+.35)/1.35,0.,1.); c+=3.1416*ab*oc*(uRecC*r1*w1+uRec2C*r2*w2)*bri+ab*oc*cor*.8*(uRecC*w1*w1+uRec2C*w2*w2);
 return c; }`;
/* O fio tem um pixel de largura: a luz vem pronta por ponto (luzfio.js) e o pixel só mistura. */

export const FIO_V = `${VIDA}
attribute vec4 aTan; attribute vec3 aF; uniform float uPx,uBaseBanho; uniform highp sampler2D tLuzFio;
#ifdef PISCA
attribute vec3 aFecha; uniform float uPisca; uniform vec3 uE,uD;
vec3 porCima(vec3 p,vec3 d,float t,vec3 e,vec3 r){ /* a pálpebra anda por cima do globo, em arco: em linha reta a íris a atravessaria no meio da piscada */ vec3 c=abs(p.x-e.x)<abs(p.x-r.x)?e:r,a=p-c,b=a+d; return c+normalize(mix(a,b,t))*mix(length(a),length(b),t); }
#define POS porCima(position,aFecha,uPisca,uE,uD)
#else
#define POS position
#endif
varying vec3 vCor,vA;
void main(){ vec4 w=modelMatrix*vec4(vivo(POS),1.); vec3 V=cameraPosition-w.xyz; float d=length(V),lado=sign(aTan.w),g=max(aF.x,uPx*d*.62); w.xyz+=normalize(cross(mat3(modelMatrix)*vivoN(aTan.xyz,position.y),V))*lado*g; int i=int(uBaseBanho)+(gl_VertexID>>1); vCor=texelFetch(tLuzFio,ivec2(i%512,i/512),0).rgb; vA=vec3(lado,aF.x/g*aF.z,aF.y); gl_Position=projectionMatrix*viewMatrix*w; }`;

export const FIO_F = `
precision highp float; varying vec3 vCor,vA; void main(){ gl_FragColor=vec4(vCor,vA.y*smoothstep(1.02,.82,vA.z)*(1.-.35*vA.x*vA.x)); }`;
/** Junta fios finos (sempre de frente para a câmera). Guarda por ponto; a tira de dois lados nasce em geo(). */

export class Fios {
  [chave: string]: any;
  constructor(mist = 0) {
    this.P = [];
    this.N = [];
    this.G = [];
    this.K = [];
    this.F = [];
    this.D = [];
    this.fim = [];
    this.mist = mist;
  }
  /** cam: pontos; raio: meia-largura(t); fora: normal(p,i); sorte 0..1; cob, claro, oc, brilho: por fio ou por t */

  por(cam: any, raio: any, fora: any, sorte: any, cob = 1, claro = 1, oc = 1, brilho = 1) {
    const m = cam.length;
    for (let i = 0; i < m; i++) {
      const t = i / (m - 1),
        tg = un(men(cam[Math.min(m - 1, i + 1)], cam[Math.max(0, i - 1)])),
        o = typeof fora === 'function' ? fora(cam[i], i) : fora,
        v = (f: any) => typeof f === 'function' ? f(t) : f;
      this.P.push(cam[i][0], cam[i][1], cam[i][2]);
      this.N.push(o[0], o[1], o[2]);
      this.G.push(tg[0], tg[1], tg[2]);
      this.K.push(sorte, v(claro), v(oc), brilho);
      this.F.push(v(raio), t, v(cob));
    }
    this.fim.push(this.P.length / 3);
  }

  get tri() { return (this.P.length / 3 - this.fim.length) * 2; }
  /** guarda só os fios em que fica(k) é verdade */

  filtra(fica: any) {
    const n: any = { P: [], N: [], G: [], K: [], F: [], D: [] }, fim: any = [], passo: any = { P: 3, N: 3, G: 3, K: 4, F: 3, D: 3 };
    let a = 0, q = 0;
    this.fim.forEach((b: any, k: any) => {
      if (fica(k)) {
        for (const e in passo) {
          if (!this[e].length) continue;
          const s = passo[e], o = n[e], f = this[e];
          for (let i = a * s; i < b * s; i++) o.push(f[i]);
        }
        q += b - a;
        fim.push(q);
      }
      a = b;
    });
    Object.assign(this, n);
    this.fim = fim;
    return fim.length;
  }
  /** tira os pontos que não mudam a curva nem a grossura */

  enxuga(eps = .0024, salto = 6) {
    const passo: any = { P: 3, N: 3, G: 3, K: 4, F: 3, D: 3 }, n: any = { P: [], N: [], G: [], K: [], F: [], D: [] }, fim = [];
    let a = 0, q = 0;
    const { P, F } = this;

    for (const b of this.fim) {
      const fica = essenciais(b - a, salto, (j: any, s: any, e: any, t: any) => {
        let d = 0;
        for (let c = 0; c < 3; c++) {
          const x = P[(a + j) * 3 + c] - P[(a + s) * 3 + c] - (P[(a + e) * 3 + c] - P[(a + s) * 3 + c]) * t;
          d += x * x;
        }
        const w = Math.abs(F[(a + j) * 3] - F[(a + s) * 3] - (F[(a + e) * 3] - F[(a + s) * 3]) * t),
          o = Math.abs(F[(a + j) * 3 + 2] - F[(a + s) * 3 + 2] - (F[(a + e) * 3 + 2] - F[(a + s) * 3 + 2]) * t);
        return Math.max(Math.sqrt(d) / eps, w / .00035, o / .12);
      });

      for (const i of fica) for (const e in passo) {
        if (!this[e].length) continue;
        const s = passo[e], f = this[e], o = n[e];
        for (let c = 0; c < s; c++) o.push(f[(a + i) * s + c]);
      }
      q += fica.length;
      fim.push(q);
      a = b;
    }
    Object.assign(this, n);
    this.fim = fim;
  }

  geo() {
    const q = this.P.length / 3;
    if (!q) return null;
    const p = new Float32Array(q * 6),
      g = new Int8Array(q * 8),
      f = new Float32Array(q * 6),
      ix = new Uint32Array(this.tri * 3);
    let k = 0, a0 = 0;
    for (let i = 0; i < q; i++) for (let l = 0; l < 2; l++) {
      const j = i * 2 + l;
      for (let e = 0; e < 3; e++) {
        p[j * 3 + e] = this.P[i * 3 + e];
        g[j * 4 + e] = Math.round(this.G[i * 3 + e] * 127);
        f[j * 3 + e] = this.F[i * 3 + e];
      }
      g[j * 4 + 3] = l ? 127 : -127;
    }

    for (const b of this.fim) {
      for (let i = a0; i < b - 1; i++) {
        const a = i * 2;
        ix[k++] = a;
        ix[k++] = a + 1;
        ix[k++] = a + 2;
        ix[k++] = a + 1;
        ix[k++] = a + 3;
        ix[k++] = a + 2;
      }
      a0 = b;
    }

    const G = new T.BufferGeometry();
    G.setAttribute('position', new T.BufferAttribute(p, 3));
    G.setAttribute('aTan', new T.BufferAttribute(g, 4, true));
    G.setAttribute('aF', new T.BufferAttribute(f, 3));
    if (this.D.length) {
      const d = new Float32Array(q * 6);
      for (let i = 0; i < q; i++) for (let l = 0; l < 2; l++) for (let e = 0; e < 3; e++) d[(i * 2 + l) * 3 + e] = this.D[i * 3 + e];
      G.setAttribute('aFecha', new T.BufferAttribute(d, 3));
    }
    G.setIndex(new T.BufferAttribute(ix, 1));
    return G;
  }

  linhas() { return new Float32Array(this.P); }
}
