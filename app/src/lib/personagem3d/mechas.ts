/* eslint-disable prefer-const, @typescript-eslint/no-unused-vars */

import * as T from 'three';
import { RUIDO, LUZ_V, LUZ_F, VIDA } from './luz';
import { FIO_LUZ, Fios } from './fios';
import { essenciais, dado, prende, mis, liso, soma, men, esc, pt, cz, tam, un, misv, raso, gira, rampa, ruido1 } from './base';
import { CORTES } from './cortes';
/* ---------- a textura: feixes de fios com vão, cruzamento e pontas em alturas diferentes ---------- */

const TW = 1024, TH = 1024;
export const FAIXAS = [[0, 240], [240, 470], [470, 680], [680, 870], [870, 1016]]; // cheia, cheia, média, rala, muito rala

export function texturaDeMechas() {
  const N = TW * TH,
    R = new Float32Array(N).fill(.5),
    G = new Float32Array(N).fill(.34),
    B = new Float32Array(N).fill(.5),
    A = new Float32Array(N),
    r = dado(23);
  /* três tamanhos de coisa: mechinhas de larguras desiguais, fios grossos dentro delas e fios finos por cima. É a mechinha que se vê no celular: o fio sozinho é menor que o pixel.
     Pinta de baixo para cima, e cada fio cobre o anterior com a borda suave: nenhum degrau aparece de perto */

  FAIXAS.forEach(([x0, x1], v) => {
    const L = x1 - x0,
      larg = Array.from({ length: [15, 14, 11, 8, 5][v] }, () => .34 + 1.75 * Math.pow(r(), 2)),
      tudo = larg.reduce((a, b) => a + b, 0),
      lista = [];
    let c0 = 0;

    const F = larg.map(w => {
      const l = w / tudo,
        m = {
          c: c0 + l / 2,
          l: l * (v < 2 ? 1.34 : 1.12),
          z: r(),
          so: .5 + (r() - .5) * 1.05,
          f: .7 + 1.3 * r(),
          a: r() * 6.3,
          m: .008 + .020 * r(),
          f2: 2 + 2.2 * r(),
          a2: r() * 6.3,
          m2: .002 + .006 * r(),
          fim: .84 + .20 * r()
        };
      c0 += l;
      return m;
    });

    for (const f of F) {
      const px = f.l * L, nf = Math.max(4, Math.round(px / (v < 2 ? 1.75 : 2.3)));
      for (let k = 0; k < nf; k++) {
        const grosso = Math.pow(r(), 3.2), u = prende((k + .5) / nf * 2 - 1 + (r() - .5) * .55, -1, 1);
        lista.push({
          f,
          u,
          z: f.z * .62 + .34 * (1 - u * u) + .16 * r() + .10 * grosso,
          so: prende(f.so * .62 + .5 * r() - .06 + .10 * grosso),
          esp: .85 + 2.9 * grosso + .5 * r(),
          fim: Math.min(1, f.fim * (.86 + .18 * r())),
          g: 2 + 3 * r(),
          ga: r() * 6.3,
          gm: .003 + .009 * r(),
          junta: .55 + .4 * r(),
          foge: r() < .10 ? (r() - .5) * .16 : 0
        });
      }
    }

    lista.sort((a, b) => a.z - b.z);
    for (const { f, u, z, so, esp, fim, g, ga, gm, junta, foge } of lista) {
      const alt = prende(.05 + 1.02 * z);

      for (let y = 0; y < TH; y++) {
        const t = y / (TH - 1);
        if (t > fim) break;
        const q = t / fim,
          cx = x0 + L * (.03 + .94 * prende(f.c + Math.sin(t * f.f * 6.28 + f.a) * f.m + Math.sin(t * f.f2 * 6.28 + f.a2) * f.m2 + u * f.l * .5 * (1 - junta * liso(.35, 1, q)) + foge * (q - .5) + Math.sin(t * g * 6.28 + ga) * gm * (.3 + t))),
          w = esp * (q > .76 ? 1 - Math.pow((q - .76) / .24, 1.5) * .85 : 1) * (q < .02 ? .35 + q * 32 : 1);

        for (let x = Math.max(x0 + 1, Math.floor(cx - w - 1)), X = Math.min(x1 - 2, cx + w + 1); x <= X; x++) {
          const d = (x - cx) / w, a = prende((1 - Math.abs(d)) * w + .5);
          if (a <= 0) continue;
          const i = y * TW + x, D = prende(d, -1, 1);
          R[i] += (so - R[i]) * a;
          G[i] += (alt * (1 - .30 * D * D) - G[i]) * a;
          B[i] += (prende(.5 + .36 * u + .20 * D) - B[i]) * a;
          if (a > A[i]) A[i] = a;
        }
      }
    }
  });

  const d = new Uint8Array(N * 4);
  for (let i = 0; i < N; i++) {
    d[i * 4] = R[i] * 255;
    d[i * 4 + 1] = G[i] * 255;
    d[i * 4 + 2] = B[i] * 255;
    d[i * 4 + 3] = A[i] * 255;
  }

  const t = new T.DataTexture(d, TW, TH, T.RGBAFormat);
  t.generateMipmaps = true;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
/* ---------- material das fitas ---------- */

export const VIRA = `attribute vec4 aTan; attribute vec4 aBin; attribute vec4 aU; attribute vec4 aI; uniform float uVira; uniform vec4 uOrelha[2];
/* por dentro da orelha nenhuma fita aparece: os fios acabam em ponta na borda dela */
float livre(){ return aTan.w*mix(1.,smoothstep(.95,1.30,length((position+aBin.xyz*sign(aBin.w)*aI.w*.2-uOrelha[0].xyz)/uOrelha[1].xyz)),uOrelha[0].w); }
/* a fita é plana; de perfil ela viraria um risco. Aqui ela se abre para a câmera, e a silhueta do cabelo fica feita de fios */
vec4 lugar(){ vec3 c=(modelMatrix*vec4(vivo(position),1.)).xyz; mat3 M=mat3(modelMatrix); vec3 B=normalize(M*vivoN(aBin.xyz,position.y)),V=normalize(cameraPosition-c),S0=cross(M*vivoN(aTan.xyz,position.y),V),S=normalize(S0); float s=dot(B,S),q=abs(s),deita=smoothstep(.20,.55,length(S0)); S*=s<0.?-1.:1.; vec3 D=normalize(mix(B,S,uVira*deita*smoothstep(.0,.42,q)*(1.-smoothstep(.45,.97,q))*smoothstep(.0,.045,aU.w))); return vec4(c+D*sign(aBin.w)*aI.w*.2,1.); }`;

export const FITA_V = `#define SEMENTE vec2(3.,5.)
${LUZ_V} ${VIRA} ${RUIDO} ${LUZ_F} ${FIO_LUZ}
uniform float uMechaC,uPx,uDegrau,uTorce; uniform vec3 uVao; varying float vFw; varying vec3 vT,vN,vW,vS,vLento,vTras; varying vec2 vU; varying vec4 vI,vAm; varying float vX,vSo;
void main(){ vec4 w=lugar(); { vec3 c0=(modelMatrix*vec4(vivo(position),1.)).xyz,l=w.xyz-c0,o=cameraPosition-w.xyz; float fx=aU.x<.2347?.2344:aU.x<.4593?.2246:aU.x<.6643?.2051:aU.x<.8499?.1855:.1426; vFw=fx*100.*uPx*length(o)/max(length(cross(l,normalize(o))),1e-5); } vSo=livre()*smoothstep(.0012,.0060,aI.w*.2); /* mais fina que o pixel, a ponta viraria pontinhos */ vT=normalize(mat3(modelMatrix)*vivoN(aTan.xyz,position.y)); vN=normalize(mat3(modelMatrix)*vivoN(normal,position.y)); vW=w.xyz; vU=aU.xy; vX=aU.z; vI=vec4(aU.w,aI.xyz); vec4 B=banho(gl_VertexID>>1); float ab=clamp(B.x*3.5449,.07,1.); { float k=pow(ab,-.24); B*=k; ab*=k; } vAm=vec4(ambiente(B),ab); { vec3 V=normalize(cameraPosition-w.xyz),N=vN; if(dot(N,V)<0.) N=normalize(N-1.6*dot(N,V)*V); vec3 cor=uCabelo*mix(1.-uMechaC,1.+uMechaC,aI.x); vLento=fioLento(cor,vT,N,V,vAm.rgb,ab,(aI.x-.5)*uVao.z); vec2 q=fioTras(N); vTras=ab*.8*(uRecC*q.x+uRec2C*q.y); } vS=sombraDe(position+aBin.xyz*sign(aBin.w)*aI.w*.2); vec4 pv=viewMatrix*w; gl_Position=projectionMatrix*pv;
 /* fitas quase no mesmo plano trocariam de ordem a cada passo, com um corte reto: a camada de cada uma decide, no comprimento todo, quem fica na frente */
 vec4 pf=projectionMatrix*(pv+vec4(0.,0.,aI.y*uDegrau+sign(aBin.w)*(fract(aI.y*7.31+aI.x*3.7)-.5)*uTorce,0.)); gl_Position.z=pf.z/pf.w*gl_Position.w; }`;

const ALFA = `varying float vFw; float sorteRaiz(float a,float b){ return fract(sin(a*91.7+b*37.3)*437.5); }
/* onde cada fio da fita começa e em quanto tempo aparece. De longe, quando os fios ficam menores que o pixel, vira uma entrada gradual */
uniform float uRaizL;
vec2 nascer(vec2 U,vec4 I,float fw){ float c=U.x*200.+I.y*97.,k=smoothstep(.5,1.8,fw),i=floor(c),f=c-i,n=mix(sorteRaiz(i,1.),sorteRaiz(i+1.,1.),f*f*(3.-2.*f)),alc=.40*I.w; return vec2(.004*uRaizL+alc*n*(1.-k),max(.026*uRaizL,alc*k)); }
/* Cada fio entra e sai em ponta, na sua hora: na raiz (I.w diz até onde) e onde a mecha mergulha debaixo de outra (so). De longe, quando o fio fica menor que o pixel, vira uma passagem gradual. */
float alfa(vec4 x,vec4 I,vec2 U,float so){ float a=x.a, fw=vFw, tx=fw*4.4, alc=.40*I.w, m=1.;
 /* passada a raiz, e longe de onde a mecha mergulha, todo fio já nasceu inteiro: a conta das pontas daria sempre 1 */
 if(I.x<.076*uRaizL+alc||so<.995){ float c=U.x*200.+I.y*97., i=floor(c), f=c-i, k=smoothstep(.5,1.8,fw), ini=.004*uRaizL+alc*sorteRaiz(i,1.)*(1.-k), dur=max(.026*uRaizL,alc*k)+.045*uRaizL, b=clamp((I.x-ini)/dur,0.,1.), v=clamp((so-sorteRaiz(i,3.)*.60)/.40,0.,1.), w=min(b,v);
 float ponta=smoothstep(-fw-.10,fw+.10,w*(1.25+2.*fw)-abs(2.*f-1.)); m=mix(ponta,min(b,smoothstep(.0,.9,so)),k); }
 float nit=clamp((a-.42)/max(fwidth(a),.001)*.7+.5,0.,1.); a=mix(mix(a*1.15,nit,.55),smoothstep(.10,.42,a),smoothstep(1.2,3.6,tx))*m; return clamp(a+(ign(gl_FragCoord.xy+I.y*61.)-.5)*.06*step(.02,m),0.,1.); }`;

export const FITA_F = `
precision highp float; uniform sampler2D tMecha; uniform float uRaiz,uBarro,uFiosC,uFundo,uMechaC,uRaizS; uniform vec3 uVao; varying vec3 vT,vN,vW,vS,vLento,vTras; varying vec2 vU; varying vec4 vI,vAm; varying float vX,vSo; ${RUIDO} ${LUZ_F} ${FIO_LUZ}
${ALFA}
void main(){ vec4 x=textureLod(tMecha,vU,max(0.,log2(max(vFw,.0001)*5.12)-.35)); float t=vI.x, a=alfa(x,vI,vU,vSo); if(a<.1) discard;
 vec3 V=normalize(cameraPosition-vW),Tn=normalize(vT),N=normalize(vN); vec3 Bi=normalize(cross(Tn,N)); N=normalize(N+Bi*(x.b-.5)*1.5); if(dot(N,V)<0.) N=normalize(N-1.6*dot(N,V)*V);
 float sorte=.5+(x.r-.5)*uFiosC; vec3 cor=uCabelo*(.66+.68*sorte)*mix(1.-uMechaC,1.+uMechaC,vI.y); float nasce=1.-step(.9,vI.w); float dentro=smoothstep(.10,.22,vI.w); cor*=mix(1.,mix(mix(.62,.86,dentro),1.,smoothstep(0.,.28*mix(1.,uRaizL,.6),t)),nasce*uRaiz); cor=mix(cor,cor*vec3(1.28,1.12,.96),smoothstep(.45,1.,t)*.55);
 float fwU=vFw, ini=0.; if(t<.004*uRaizL+.40*vI.w+.18*max(uRaizL,1.)) ini=nascer(vU,vI,fwU).x; float oc=mix(uVao.x,1.,x.g)*mix(1.,uVao.y,vX*vX)*mix(.80,1.,vI.z)*mix(mix(mix(.38,.10,uRaizS),1.,smoothstep(ini,ini+.17*uRaizL*uRaizS,t)),mix(mix(.55,1.,smoothstep(0.,.16*uRaizL,t)),mix(uFundo,1.,smoothstep(ini,ini+.16*mix(uRaizL,1.,.4),t)),dentro),nasce); vec3 Tf=normalize(Tn+Bi*(sorte-.5)*.16); float bri=.24+.50*sorte+1.60*sorte*sorte*sorte; vec3 c=fioPrincipal(cor,Tf,N,V,vS,oc,(sorte-.5)*.20+(vI.y-.5)*uVao.z,bri)+vAm.rgb*(cor*1.25+sqrt(cor)*.045)*oc*mix(.6,1.,vAm.a)+vLento*oc*bri+vTras*oc*cor; gl_FragColor=vec4(sai(c),a); if(uBarro>1.5) gl_FragColor=vec4(t,1.-t,fract(vI.y*7.),a); if(uBarro>2.5) gl_FragColor=vec4(step(.9,vI.w),t,oc,a); if(uBarro>3.5) gl_FragColor=vec4(vec3(vAm.a),a); if(uBarro>4.5) gl_FragColor=vec4(vec3(sombraFio(vS,uDens)),a); if(uBarro>5.5) gl_FragColor=vec4((.5+.5*cos(6.2832*(vI.y*5.3+vec3(0.,.33,.67))))*mix(.35,1.,x.r)*mix(.4,1.,t),a); }`;

const FITA_PV = VIDA + 'attribute vec4 aBin; attribute vec4 aU; attribute vec4 aI; varying vec2 vU; varying float vZ; void main(){ vU=aU.xy; vec4 p=viewMatrix*modelMatrix*vec4(vivo(position+aBin.xyz*sign(aBin.w)*aI.w*.2),1.); vZ=-p.z; gl_Position=projectionMatrix*p; }';

export const materiaisDeFita = (u: any) => ({
  cor: new T.ShaderMaterial({ uniforms: { ...u, uBaseBanho: { value: 0 }, uRaiz: { value: 1 } }, vertexShader: FITA_V, fragmentShader: FITA_F, side: T.DoubleSide, alphaToCoverage: true }),

  prof: new T.ShaderMaterial({
    uniforms: u,
    vertexShader: FITA_PV,
    fragmentShader: 'uniform sampler2D tMecha; varying vec2 vU; varying float vZ; void main(){ if(texture2D(tMecha,vU).a<.45) discard; gl_FragColor=vec4(vZ,0.,0.,1.); }',
    side: T.DoubleSide
  }),

  sombra: new T.ShaderMaterial({
    uniforms: u,
    vertexShader: FITA_PV,
    fragmentShader: 'uniform sampler2D tMecha; varying vec2 vU; void main(){ if(texture2D(tMecha,vU).a<.4) discard; gl_FragColor=vec4(gl_FragCoord.z,0.,0.,1.); }',
    side: T.DoubleSide
  })
});

export class Fitas {
  [chave: string]: any;
  constructor() {
    this.p = [];
    this.n = [];
    this.g = [];
    this.s = [];
    this.b = [];
    this.u = [];
    this.k = [];
    this.i = [];
    this.fim = [];
  }
  /** cam: pontos do meio; bin/nor: eixos por ponto; larg(t): largura inteira; faixa: [u0,u1]; v0..v1: trecho da textura; x: onde a fita está na mecha (−1..1) */

  por(cam: any, bin: any, nor: any, larg: any, faixa: any, v0: any, v1: any, x: any, meiaX: any, mecha: any, camada: any, franja = 0, so = null) {
    const m = cam.length, b = this.p.length / 3;
    let Lg = new Array(m);
    for (let i = 0; i < m; i++) {
      let l = larg(i / (m - 1)) / 2;
      if (i > 0 && i < m - 1 && l > .012) {
        const A = men(cam[i], cam[i - 1]),
          B = men(cam[i + 1], cam[i]),
          la = tam(A) || 1e-6,
          lb = tam(B) || 1e-6,
          k = Math.abs(pt(B, bin[i]) / lb - pt(A, bin[i]) / la) / ((la + lb) / 2);
        l = Math.min(l, Math.max(.012, .62 / Math.max(k, 1e-6)));
      }
      Lg[i] = l;
    }
    for (let i = 1; i < m; i++) Lg[i] = Math.min(Lg[i], Lg[i - 1] + .30 * tam(men(cam[i], cam[i - 1])) + .004);
    for (let i = m - 2; i >= 0; i--) Lg[i] = Math.min(Lg[i], Lg[i + 1] + .30 * tam(men(cam[i], cam[i + 1])) + .004);
    for (let i = 0; i < m; i++) {
      const t = i / (m - 1), tg = un(men(cam[Math.min(m - 1, i + 1)], cam[Math.max(0, i - 1)])), l = Lg[i];
      for (const s of [-1, 1]) {
        const X = x + s * meiaX, p = cam[i], n = un(soma(nor[i], bin[i], X * .95));
        this.p.push(p[0], p[1], p[2]);
        this.b.push(bin[i][0], bin[i][1], bin[i][2], s);
        this.n.push(n[0], n[1], n[2]);
        this.g.push(tg[0], tg[1], tg[2]);
        this.s.push(so ? so[i] : 1);
        this.u.push((s < 0 ? faixa[0] : faixa[1]) / TW, mis(v0, v1, t), X, t);
        this.k.push(mecha, camada, franja, l / .2);
      }
      if (i < m - 1) {
        const a = b + i * 2;
        this.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    this.fim.push(this.p.length / 3);
  }

  filtra(fica: any) {
    const n: any = { p: [], n: [], g: [], s: [], b: [], u: [], k: [] }, passo: any = { p: 3, n: 3, g: 3, s: 1, b: 4, u: 4, k: 4 }, fim: any = [], ix: any = [];
    let a = 0, q = 0;
    this.fim.forEach((b: any, k: any) => {
      if (fica(k)) {
        for (const e in passo) {
          const s = passo[e], o = n[e], f = this[e];
          for (let i = a * s; i < b * s; i++) o.push(f[i]);
        }
        for (let i = 0; i < (b - a) / 2 - 1; i++) {
          const v = q + i * 2;
          ix.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
        }
        q += b - a;
        fim.push(q);
      }
      a = b;
    });
    Object.assign(this, n);
    this.i = ix;
    this.fim = fim;
    return fim.length;
  }

  geo() {
    const g = new T.BufferGeometry(),
      q = this.p.length / 3,
      oito = (a: any, s?: any) => {
        const o = new Int8Array(q * 4);
        for (let i = 0; i < q; i++) {
          for (let j = 0; j < 3; j++) o[i * 4 + j] = Math.round(a[i * 3 + j] * 127);
          if (s) o[i * 4 + 3] = Math.round(prende(s[i]) * 127);
        }
        return new T.BufferAttribute(o, 4, true);
      };
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', oito(this.n));
    g.setAttribute('aTan', oito(this.g, this.s));
    g.setAttribute('aBin', new T.BufferAttribute(new Int8Array(this.b.map((x: any) => Math.round(x * 127))), 4, true));
    g.setAttribute('aU', new T.Float32BufferAttribute(this.u, 4));
    g.setAttribute('aI', new T.BufferAttribute(new Uint8Array(this.k.map((x: any) => Math.round(prende(x) * 255))), 4, true));
    g.setIndex(this.i);
    return g;
  }
  /** tira as linhas que não mudam a curva, a largura nem a direção da luz */

  enxuga(eps = .0018, salto = 4) {
    const n: any = { p: [], n: [], g: [], b: [], u: [], k: [] }, passo: any = { p: 3, n: 3, g: 3, b: 4, u: 4, k: 4 }, fim = [], ix = [];
    let a = 0, q = 0;
    const { p: P, n: N, k: K } = this;

    for (const b of this.fim) {
      const m = (b - a) / 2,
        fica = essenciais(m, salto, (j: any, s: any, e: any, t: any) => {
          let d = 0, dn = 0;
          const J = (a + j * 2) * 3, A = (a + s * 2) * 3, B = (a + e * 2) * 3;
          for (let c = 0; c < 3; c++) {
            const x = P[J + c] - P[A + c] - (P[B + c] - P[A + c]) * t;
            d += x * x;
            const y = N[J + c] - N[A + c] - (N[B + c] - N[A + c]) * t;
            dn += y * y;
          }
          const w = Math.abs(K[(a + j * 2) * 4 + 3] - K[(a + s * 2) * 4 + 3] - (K[(a + e * 2) * 4 + 3] - K[(a + s * 2) * 4 + 3]) * t) * .2;
          return Math.max(Math.sqrt(d) / eps, Math.sqrt(dn) / .10, w / .004);
        });

      for (const i of fica) for (let l = 0; l < 2; l++) {
        const v = a + i * 2 + l;
        for (const e in passo) {
          const s = passo[e], f = this[e], o = n[e];
          for (let c = 0; c < s; c++) o.push(f[v * s + c]);
        }
      }
      for (let i = 0; i < fica.length - 1; i++) {
        const v = q + i * 2;
        ix.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
      }
      q += fica.length * 2;
      fim.push(q);
      a = b;
    }

    Object.assign(this, n);
    this.i = ix;
    this.fim = fim;
  }

  linhas() {
    const q = this.p.length / 6, o = new Float32Array(q * 3);
    for (let i = 0; i < q; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = this.p[i * 6 + j];
    return o;
  }
}
/* ---------- guias: do desenho do corte a caminhos no espaço ---------- */

const NG = 48;
let op_solta = 0, op_cai = 0;

export function curva(P: any, n: any) {
  const m = P.length, q = (i: any) => P[Math.max(0, Math.min(m - 1, i))];
  const fino = [];
  for (let i = 0; i < m - 1; i++) for (let k = 0; k < 12; k++) {
    const t = k / 12, t2 = t * t, t3 = t2 * t, a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2);
    fino.push([0, 1, 2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)));
  }
  fino.push(P[m - 1]);
  return porComprimento(fino, n);
}

export function porComprimento(f: any, n: any, peso?: any) {
  const ac = [0];
  for (let i = 1; i < f.length; i++) {
    let d = tam(men(f[i], f[i - 1]));
    if (peso) d *= peso(i);
    ac.push(ac[i - 1] + d);
  }
  const L: any = ac.at(-1), out = [];
  let k = 0;
  for (let i = 0; i < n; i++) {
    const x = L * i / (n - 1);
    while (k < f.length - 2 && ac[k + 1] < x) k++;
    const w = (x - ac[k]) / ((ac[k + 1] - ac[k]) || 1);
    const t = prende(w), a = f[k > 0 ? k - 1 : 0], b = f[k], c = f[k + 1] || f[k], d = f[Math.min(f.length - 1, k + 2)], t2 = t * t, t3 = t2 * t;
    out.push([0, 1, 2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)));
  }
  return out;
}

export const mede = (c: any) => {
  let L = 0;
  for (let i = 1; i < c.length; i++) L += tam(men(c[i], c[i - 1]));
  return L;
};

function guias(cab: any, E: any) {
  const faz = (l: any, lado: any) => (l || []).map((g: any) => {
    const P = [cab.ponto(g.r[0], g.r[1], -.01), ...g.p.map((q: any) => q[0] === 'x' ? [q[1] * cab.largo / .77, q[2], q[3]] : cab.ponto(...q))],
      c = curva(P, NG);
    return { lado, r: c[0], L: mede(c), d: c.map(x => men(x, c[0])) };
  });
  return [...faz(E.A, -1), ...faz(E.B, 1), ...faz(E.N, 0)];
}
/** Caminho de uma raiz: mistura as guias mais próximas do mesmo lado da risca. */

function penteia(gs: any, p: any, lado: any, _sem?: any) {
  const w = [];
  for (const g of gs) {
    if (g.lado && lado && g.lado !== lado) continue;
    const d = men(g.r, p), q = pt(d, d);
    w.push([1 / Math.pow(q + .006, 1.6), g]);
  }
  w.sort((a, b) => b[0] - a[0]);
  const u = w.slice(0, 4);
  const corte = u.length > 3 ? w[4]?.[0] || 0 : 0;
  let s = 0;
  for (const x of u) {
    x[0] = Math.max(0, x[0] - corte);
    s += x[0];
  }
  const c = Array.from({ length: NG }, () => [p[0], p[1], p[2]]);
  let L = 0;
  for (const [k, g] of u) {
    const f = k / s;
    L += g.L * f;
    for (let i = 0; i < NG; i++) {
      const d = g.d[i];
      c[i][0] += d[0] * f;
      c[i][1] += d[1] * f;
      c[i][2] += d[2] * f;
    }
  }
  return { c, L };
}

const tangente = (c: any, i: any) => un(men(c[Math.min(c.length - 1, i + 1)], c[Math.max(0, i - 1)]));
/** Eixos ao longo do caminho: transporta a normal da raiz e a puxa de leve para fora da cabeça. */

function eixos(cab: any, c: any, n0: any, puxa = .18) {
  const n = [], b = [];
  let a = un(raso(n0, tangente(c, 0)));
  for (let i = 0; i < c.length; i++) {
    const t = tangente(c, i);
    a = un(raso(a, t));
    if (puxa) {
      const f = raso(cab.fora(c[i]), t), k = tam(f);
      a = un(raso(misv(a, un(f), puxa * k * k), t));
    }
    n.push(a);
    b.push(cz(t, a));
  }
  return { n, b };
}
/* a onda de um lado e a do outro se encontram na nuca com a mesma fase */

const FASE_NUCA = .55 * (ruido1(3 + Math.PI * 1.7, 11) + ruido1(3 - Math.PI * 1.7, 11)) + .65;
/** Corta no comprimento, dá onda e vira a ponta. `m` traz as medidas do tufo. */

function acaba(cab: any, c0: any, m: any, E: any, dif = 0) {
  const f = c0.slice(0, Math.max(6, Math.ceil(NG * m.T))),
    c = porComprimento(f, NG),
    L = mede(c),
    h = L / (NG - 1),
    { n, b } = eixos(cab, c, m.n),
    O = E.onda,
    D = Math.min(m.D, L * .55),
    Kc = m.K * prende(L / 1.3, .25, 1);
  let rot = 0;
  const eixo = un(soma(esc(b[NG - 1], m.fora), n[NG - 1], m.lado));
  // vira a ponta: reanda os últimos centímetros girando cada passo

  const T = c.map((_, i) => tangente(c, i));
  let q = [c[0]];
  for (let i = 1; i < NG; i++) {
    const s = i * h, x = prende((s - (L - D)) / D);
    rot += Kc * 2 * x * h / D;
    const t = rot ? gira(T[i], eixo, -rot) : T[i];
    q.push(x > 0 ? soma(q[i - 1], t, h) : c[i]);
  }

  const amp = m.a * prende(L / 1.4, .12, 1.15);
  for (let i = 0; i < NG; i++) {
    const t = i / (NG - 1), s = t * L, A = amp * liso(O.de, O.ate, t) * (1 - .45 * liso(.8, 1, t)), co = O.coeso || 0;
    let w = m.fase + s / m.l * 6.2832, wn = w;
    if (co) {
      const p = c[i],
        az = Math.atan2(p[0], p[2] + .72),
        y = (1 - p[1]) / O.lc * 6.2832 + mis(1.1 * ruido1(az * 1.7 + 3, 11) + (p[0] > 0 ? 1.3 : 0), FASE_NUCA, liso(2.2, 3.05, Math.abs(az)));
      wn = y + m.fn;
      w = y + m.fl;
    }
    q[i] = soma(soma(q[i], b[i], Math.sin(w + dif) * A), n[i], (Math.cos(wn + dif * .4) * (O.n ?? .45) + .30) * A + m.alto * liso(0, .35, t));
  }

  if (m.va) for (let i = 1; i < NG; i++) {
    const t = i / (NG - 1);
    q[i] = soma(q[i], b[i], m.va * (Math.sin(t * L / m.vl * 6.2832 + m.vf) - Math.sin(m.vf) * (1 - liso(0, .35, t))) * liso(.02, .20, t) * (1 - .55 * liso(.5, 1, t)));
  }

  let bateu = false;
  const empurra = () => {
    for (let i = 1; i < NG; i++) {
      const t = i / (NG - 1), min = .012 + .022 * liso(0, .2, t), d = cab.dist(q[i]);
      if (d < min) {
        q[i] = soma(q[i], cab.fora(q[i]), min - d);
        if (min - d > .02) bateu = true;
      }
    }
  };
  // o que entraria no pano começa a se afastar antes de encostar e só volta depois: uma curva, sem degrau
  // (abaixo do queixo o desvio é na horizontal: o fio escorrega por cima do capuz ou da gola em vez de amontoar)

  {
    const e = new Float32Array(NG), d: any = [];
    let ha = 0;
    for (let i = 1; i < NG; i++) {
      const p = q[i];
      if (p[1] > -.80) {
        d[i] = cab.fora(p);
        const x = .030 - cab.dist(p);
        if (x > .02) {
          e[i] = x;
          ha = 1;
        }
      } else {
        let u = un([p[0], 0, p[2] + .78]);
        if (op_solta) u = un(soma(u, cab.fora(p), op_solta));
        d[i] = u;
        let s = 0;
        while (s < 1.35 && cab.dist(soma(p, u, s)) < .036) s += .03;
        if (s > .03) {
          e[i] = s;
          ha = 1;
        }
      }
    }
    // cabelo curto que só encosta na gola termina nela, em vez de atravessar

    if (ha && !E.longo) {
      let i = 1;
      while (i < NG && !(e[i] && q[i][1] < -.80)) i++;
      if (i < NG) {
        q = porComprimento(q.slice(0, Math.max(7, i + 1)), NG);
        ha = 0;
      }
    }

    if (ha) {
      const LG = Math.max(4, .46 / h);
      q = q.map((p, i) => {
        if (i < 3) return p;
        let m = 0, w = i;
        for (let j = 1; j < NG; j++) if (e[j]) {
          const z = (i - j) / (i < j ? LG * 1.3 : LG * .9), k = e[j] * Math.exp(-z * z);
          if (k > m) {
            m = k;
            w = j;
          }
        }
        return m > .002 ? soma(p, un(soma(d[w], d[i], .6)), m * liso(2, 9, i)) : p;
      });
      for (let k = 0; k < 4; k++) {
        const c = q;
        q = c.map((p, i) => i < 4 || i === NG - 1 ? p : [0, 1, 2].map(j => (c[i - 1][j] + p[j] * 2 + c[i + 1][j]) / 4));
      }
    }
  }
  // o que bateu na pele ou no pano se desvia aos poucos, sem quina

  empurra();
  for (let v = 0; v < 2 && bateu; v++) {
    bateu = false;
    for (let k = 0; k < 6; k++) {
      const c = q;
      q = c.map((p, i) => i < 3 || i === NG - 1 ? p : [0, 1, 2].map(j => (c[i - 1][j] + p[j] * 2 + c[i + 1][j]) / 4));
    }
    empurra();
  }
  // a dobra que sai da raiz fica redonda

  for (let k = 0; k < 5; k++) {
    const c = q;
    q = c.map((p, i) => i < 1 || i > 15 ? p : [0, 1, 2].map(j => (c[i - 1][j] + p[j] * 2 + c[i + 1][j]) / 4));
  }
  for (let i = 1; i < 16; i++) {
    const d = cab.dist(q[i]), min = .010 + .020 * liso(0, .2, i / (NG - 1));
    if (d < min) q[i] = soma(q[i], cab.fora(q[i]), min - d);
  }

  if (bateu) for (let k = 0; k < 9; k++) {
    const c = q;
    q = c.map((p, i) => i < 3 ? p : i === NG - 1 ? [0, 1, 2].map(j => p[j] * .4 + (2 * c[i - 1][j] - c[i - 2][j]) * .6) : [0, 1, 2].map(j => (c[i - 1][j] + p[j] * 2 + c[i + 1][j]) / 4));
  }

  if (op_cai) for (let v = 0; v < 3; v++) { /* abaixo do ombro o peso traz a mecha de volta para o pano: ela não fica no ar */
    const s = q.map((p, i) => {
      const k = liso(-1.45, -1.85, p[1]);
      if (k <= 0 || i < 8) return 0;
      const D = cab.dist(p) - (.085 + .05 * (m.fl % 1));
      return D > 0 ? D * k * op_cai : 0;
    });
    let a = s;
    for (let k = 0; k < 6; k++) a = a.map((x, i) => i && i < NG - 1 ? (a[i - 1] + 2 * x + a[i + 1]) / 4 : x);
    q = q.map((p, i) => a[i] > 1e-4 ? soma(p, cab.fora(p), -a[i]) : p);
  }

  return q;
}
/** Luz de volume: cada ponto de fita divide a normal com a vizinhança (célula de 1,3 cm). Onde duas mechas se cruzam, a luz passa de uma para a outra sem degrau. */

function assenta(f: any, k: any, cel = .13) {
  if (!k || !f.p.length) return;
  const P = f.p,
    N = f.n,
    q = P.length / 6,
    o = [-2, -3.2, -2.9],
    d = [Math.ceil(4 / cel) + 2, Math.ceil(4.8 / cel) + 2, Math.ceil(4 / cel) + 2],
    sx = d[0],
    sxy = d[0] * d[1];
  let g = new Float32Array(sxy * d[2] * 3);
  const casa = (i: any, faz: any) => {
    const x = (P[i * 6] - o[0]) / cel,
      y = (P[i * 6 + 1] - o[1]) / cel,
      z = (P[i * 6 + 2] - o[2]) / cel,
      a = Math.floor(x),
      b = Math.floor(y),
      c = Math.floor(z);
    if (a < 0 || b < 0 || c < 0 || a >= d[0] - 1 || b >= d[1] - 1 || c >= d[2] - 1) return;
    const u = x - a, v = y - b, w = z - c;
    for (let e = 0; e < 8; e++) faz((a + (e & 1) + (b + ((e >> 1) & 1)) * sx + (c + (e >> 2)) * sxy) * 3, ((e & 1) ? u : 1 - u) * ((e & 2) ? v : 1 - v) * ((e & 4) ? w : 1 - w));
  };

  for (let i = 0; i < q; i++) {
    const a = N[i * 6] + N[i * 6 + 3], b = N[i * 6 + 1] + N[i * 6 + 4], c = N[i * 6 + 2] + N[i * 6 + 5];
    casa(i, (j: any, w: any) => {
      g[j] += a * w;
      g[j + 1] += b * w;
      g[j + 2] += c * w;
    });
  }

  for (const e of [3, sx * 3, sxy * 3]) {
    const n = new Float32Array(g.length);
    for (let i = e; i < g.length - e; i++) n[i] = g[i] * .5 + (g[i - e] + g[i + e]) * .25;
    g = n;
  }

  for (let i = 0; i < q; i++) {
    let a = 0, b = 0, c = 0;
    casa(i, (j: any, w: any) => {
      a += g[j] * w;
      b += g[j + 1] * w;
      c += g[j + 2] * w;
    });
    const t = Math.hypot(a, b, c);
    if (t < 1e-4) continue;
    for (let l = 0; l < 2; l++) {
      const j = i * 6 + l * 3, n = un([mis(N[j], a / t, k), mis(N[j + 1], b / t, k), mis(N[j + 2], c / t, k)]);
      N[j] = n[0];
      N[j + 1] = n[1];
      N[j + 2] = n[2];
    }
  }
}
/** Monta o corte: tufos → mechas (fitas) → fios soltos, penugem da linha e fios rebeldes. */
/* fio que dá um nó (vira mais de uns 130 graus num pedacinho) não entra */
/* cacho que avança para cima do rosto (têmpora, sobrancelha, olho) */

const praFrente = (c: any) => {
  const f = c.at(-1);
  return c.some((p: any, i: any) => i > c.length * .3 && p[2] > -.42 && p[1] < .52 && p[1] > -1.1) && (f[2] > c[Math.floor(c.length * .35)][2] - .02 || f[2] > -.30);
};

const temNo = (c: any) => {
  const n = c.length, a = [];
  for (let i = 1; i < n - 1; i++) {
    const u = men(c[i], c[i - 1]), v = men(c[i + 1], c[i]), l = tam(u) * tam(v);
    a.push(l < 1e-9 ? 0 : Math.acos(Math.max(-1, Math.min(1, pt(u, v) / l))));
  }
  const passo = mede(c) / (n - 1), J = Math.max(2, Math.round(.16 / passo));
  let s = 0;
  for (let i = 0; i < a.length; i++) {
    s += a[i] - (i >= J ? a[i - J] : 0);
    if (s > 2.2) return true;
  }
  return false;
};

export function cabelo(cab: any, nome: any, op: any, r: any) {
  op_solta = op?.solta ?? (CORTES[nome]?.sobre?.[0] || 0);
  op_cai = op?.cai ?? (CORTES[nome]?.sobre?.[1] || 0);
  const E: any = { ...CORTES[nome], ...(op.ajuste || {}) },
    fitas = new Fitas(),
    fios = new Fios(),
    fioPor = fios.por.bind(fios); /* onde a mecha entraria no pano ela acaba: nada ressurge sozinho mais embaixo */
  const sobPano = (p: any) => p[1] < -1.25 && cab.dist(p) < -.004,
    entra = (c: any) => {
      for (let i = Math.max(4, Math.floor(c.length * .3)); i < c.length; i++) if (c[i][1] < -1.25 && cab.dist(c[i]) < -.012) return i;
      return -1;
    };
  if (E.casca) fios.por = (c, ...x) => {
    if (temNo(c)) return;
    const i = entra(c);
    if (i >= 0) {
      if (i < 6) return;
      c = c.slice(0, i);
    }
    fioPor(c, ...x);
  };
  const gs = guias(cab, E), entre2 = (a: any) => mis(a[0], a[1], r());
  const lado = (p: any) => p[2] < -1.3 || p[1] < -.1 && p[2] < -1 ? 0 : (p[0] < rampa(p[2], E.risca) ? -1 : 1);
  const costeleta = (p: any) => p[2] > -.64 && p[1] < .13;
  const recuo = (p: any) => E.casca?.recuo && p[2] > -.60 && p[1] > .10 ? E.casca.recuo : 0;
  const area = (p: any, _n: any, m: any) => {
    if (m[0] <= .505 + recuo(p) || costeleta(p)) return 0;
    const d = Math.abs(p[0] - rampa(p[2], E.risca));
    return p[2] > -1.25 && p[1] > .4 && d < .1 ? 1.9 : 1;
  };

  const Va = E.vagueia;
  const medidas = (x: any) => ({
    n: x.n,
    T: mis(E.camadas[0], E.camadas[1], Math.pow(r(), .75)),
    D: entre2(E.ponta.d),
    K: entre2(E.ponta.k) * (r() < E.ponta.fora ? 1 : -.55),
    fora: E.ponta.ff ?? 1,
    lado: E.ponta.ff ? (ruido1(x.p[0] * 2.6 + x.p[2] * 1.9 + x.p[1] * 1.3 + 4, 9) + (r() * 2 - 1) * .45 > 0 ? 1 : -1) * mis(.6, 1.1, r()) * E.ponta.lado : (r() * 2 - 1) * E.ponta.lado,
    a: entre2(E.onda.a),
    l: entre2(E.onda.l),
    fase: r() * 6.283,
    fn: (r() - .5) * .35,
    fl: (r() - .5) * 2.4 * (1 - (E.onda.coeso || 0)),
    alto: (r() - .35) * E.pente,
    sorte: r(),
    va: Va ? (r() * 2 - 1) * Va[0] : 0,
    vl: Va ? mis(Va[1], Va[2], r()) : 1,
    vf: Va ? r() * 6.283 : 0
  });
  /* cabelo comprido: a camada de fora nasce toda na risca e na coroa e desce inteira por cima do resto. O que nasce no lado e na nuca só enche por dentro */

  const Ca = E.casca,
    gsC = Ca?.leque ? guias(cab, { N: Ca.leque }) : gs,
    gsT = Ca?.tempora ? guias(cab, { N: Ca.tempora }) : gs,
    gsDe = (z: any) => z === 1 ? gsC : z === 5 ? gsT : gs,
    laDe = (z: any, la: any) => z === 1 || z === 5 && Ca?.tempora ? 0 : la,
    dR = (p: any) => p[0] - rampa(p[2], E.risca),
    naRisca = (p: any, f: any) => p[2] > Ca.fim && p[1] > .45 && Math.abs(dR(p)) < f,
    naCoroa = (p: any, f: any) => Math.hypot(p[0] - Ca.coroa[0], p[2] - Ca.coroa[1]) < f && p[1] > .3,
    presoB = (p: any) => Ca.semCosteletaB && p[0] > 0 && p[2] > -.80 && p[1] < .13,
    orelha = (p: any) => {
      if (!Ca?.orelhaB || p[0] < 0) return 0;
      const [o, R] = Ca.orelhaB, a = (p[0] - o[0]) / R[0], b = (p[1] - o[1]) / R[1], c = (p[2] - o[2]) / R[2];
      return a * a + b * b + c * c < 1 ? 1 : 0;
    };

  const zonas = !Ca ? null : [
    {
      t: Ca.tufos,
      te: Ca.entre,
      tp: (p: any, _n: any, m: any) => m[0] > .512 + recuo(p) * .75 + (Ca.recuoRisca || 0) && naRisca(p, Ca.faixa) ? (Math.abs(dR(p)) < .022 ? 1 : .35) : 0,
      m: Ca.mechas,
      mj: Ca.junto,
      Rr: Ca.raio,
      z: 0
    },
    {
      t: Ca.tufosCoroa,
      te: Ca.entreCoroa,
      tp: (p: any, _n: any, m: any) => m[0] > .515 && !naRisca(p, Ca.faixa) && naCoroa(p, Ca.raioCoroa) ? 1 : 0,
      m: Ca.mechasCoroa,
      mj: .040,
      Rr: Ca.raio * 1.4,
      z: 1
    },
    {
      t: Ca.tufosLinha,
      te: .115,
      tp: (p: any, _n: any, m: any) => m[0] > .505 + recuo(p) && m[0] < .60 + recuo(p) && p[2] > -.80 && p[1] > .12 && !costeleta(p) && !presoB(p) && Math.abs(dR(p)) > .12 ? 1 : 0,
      m: Ca.mechasLinha,
      mj: .045,
      Rr: .08,
      z: 2
    },
    {
      t: 14,
      te: .050,
      tp: (p: any, _n: any, m: any) => m[0] > .484 + recuo(p) * .8 && m[0] < .545 + recuo(p) * .8 && p[2] > -.20 && Math.abs(dR(p)) < .26 ? (Math.abs(dR(p)) < .07 ? 1 : .45) : 0,
      m: Ca.mechasEntrada,
      mj: .018,
      Rr: .05,
      z: 4
    },
    {
      t: 10,
      te: .070,
      tp: (p: any, _n: any, m: any) => Ca.semCosteletaB && p[0] > .3 && p[2] > -.60 && p[1] > .0 && p[1] < .52 && m[0] > .50 && m[0] < .97 ? 1 : 0,
      m: Ca.mechasTempora || 0,
      mj: .017,
      Rr: .05,
      z: 5
    },
    {
      t: E.tufos,
      te: E.entre,
      tp: (p: any, n: any, m: any) => area(p, n, m) && !presoB(p) && !naRisca(p, .16) && !naCoroa(p, Ca.raioCoroa + .16) ? 1 : 0,
      m: E.mechas,
      mj: E.junto,
      Rr: E.entre * .62,
      z: 3
    }
  ];

  const baixa = (c: any) => c.map((p: any, i: any) => {
    if (i < 2 || p[1] < -1.0) return p;
    const d = cab.distCabeca(p),
      t = i / (c.length - 1),
      k = 1 - (1 - .52 * liso(-1.0, -.55, p[1])) * mis(1, mis(.18, 1, liso(.06, .50, t)), liso(-1.0, -.55, p[1]));
    return d > .016 ? soma(p, cab.fora(p), -(d - .016) * k) : p;
  });
  /* a raiz que nasce perto da risca é levada até ela (e um fio para lá dela), para a mecha já aparecer cheia na linha */

  const naLinha = (x: any) => {
    if (!Ca || !(x.zona === 0 || x.zona === 4)) return x;
    const d = dR(x.p);
    if (x.zona === 4 && Math.abs(d) > .085) return x;
    const l = d < 0 ? -1 : 1,
      a = x.zona === 4 ? d * .35 : 0,
      alvo = a - l * .010 * r(),
      t = un(raso([1, 0, 0], x.n)),
      p = soma(x.p, t, alvo - d);
    return { ...x, p, la: l };
  };

  const semeia = zonas ? zonas.flatMap(q => cab.semear(r, q.t, q.tp, q.te).map((x: any) => naLinha({ ...x, zona: q.z, Rr: q.Rr, Rm: Ca.meio[q.z] }))) : cab.semear(r, E.tufos, (p: any, n: any, m: any) => area(p, n, m) ? 1 : 0, E.entre);

  const tufos = semeia.map((x: any) => {
    const la = x.la ?? lado(x.p),
      k = penteia(gsDe(x.zona), Ca && x.zona === 0 ? soma(x.p, [0, 0, (r() - .5) * Ca.cruza]) : x.p, laDe(x.zona, la)),
      m = medidas(x);
    if (Ca && x.zona < 2) {
      m.alto *= E.altoCoroa ?? .45;
      k.c = k.c.map((p, i) => i ? p : x.p);
    }
    if (Ca && x.zona === 3) k.c = baixa(k.c);
    let c = acaba(cab, k.c, m, E);
    if (Ca?.sobeSolta && praFrente(c)) {
      m.lado *= -1;
      c = acaba(cab, k.c, m, E);
      if (praFrente(c)) {
        m.K *= -.6;
        c = acaba(cab, k.c, m, E);
      }
      if (praFrente(c)) {
        m.K *= .2;
        c = acaba(cab, k.c, m, E);
      }
    }
    return { ...x, la, m, c, ...eixos(cab, c, x.n) };
  });
  // ordem de camadas: a mecha que passa por cima da raiz da outra fica por cima dela no caminho todo, como numa aplicação de mechas

  const topete = E.topete || (() => false), MT = tufos.length, antes = tufos.map(() => []);
  tufos.forEach((t: any, i: any) => {
    t.id = i;
    t.nota = 0;
    t.top = topete(t.p);
  });
  for (const a of tufos) for (const b of tufos) {
    if (a === b) continue;
    let m = 9, l = 0;
    for (let i = 4; i < NG; i++) {
      const d = men(a.c[i], b.p), q = pt(d, d);
      if (q < m) {
        m = q;
        l = i;
      }
    }
    if (m < .075 && l > 4) {
      antes[b.id].push(a.id);
      a.nota++;
      b.nota--;
    }
  }

  {
    const posto = new Uint8Array(MT);
    for (let k = 0; k < MT; k++) {
      let v = null, n = 1e9;
      for (const t of tufos) {
        if (posto[t.id]) continue;
        const f = antes[t.id].reduce((x: any, j: any) => x + (posto[j] ? 0 : 1), 0) * 1000 - t.nota;
        if (f < n) {
          n = f;
          v = t;
        }
      }
      posto[v.id] = 1;
      v.vez = k;
    }
  }

  const raizes = zonas ? zonas.flatMap(q => cab.semear(r, q.m, q.tp, q.mj).map((x: any) => naLinha({ ...x, zona: q.z, fina: q.z >= 4 || q.z === 2 && r() < .5 ? 1 : 0 }))) : cab.semear(r, E.mechas, area, E.junto);
  if (E.frente) for (const x of cab.semear(r, E.frente, (p: any, _n: any, m: any) => m[0] > .505 && m[0] < .565 && p[2] > -.80 && p[1] > .12 && !costeleta(p) ? 1 : 0, .030)) raizes.push({ ...x, fina: 1 });
  if (E.risco) for (const x of cab.semear(r, E.risco, (p: any, _n: any, m: any) => m[0] > .505 && p[1] > .5 && p[2] > -1.1 && Math.abs(p[0] - rampa(p[2], E.risca)) < .075 ? 1 : 0, .032)) raizes.push({ ...x, fina: 1 });
  let nm = 0;
  const Rt = E.entre * .62;

  const NS = op.passos || E.passos || 30,
    forma = (t: any) => (.36 + .64 * liso(0, .20, t)) * (1 - .90 * Math.pow(liso(E.afina ?? .42, 1.03, t), 1.25));
  /* superfície do cabelo penteado: por onde as mechas soltas andam */

  const CASA = .20,
    casas = new Map(),
    casa = (p: any) => [0, 1, 2].map(j => Math.floor((p[j] + 8) / CASA)),
    sobreposto = (p: any, n: any) => {
      const [a, b, c] = casa(p);
      let m = null;
      for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) {
        const l = casas.get(((a + i) * 128 + b + j) * 128 + c + k);
        if (l) for (const q of l) {
          const d = men(q, p), h = pt(d, n);
          if (h > .32 || h < -.32) continue;
          if (pt(d, d) - h * h < .0085 && (m === null || h > m)) m = h;
        }
      }
      return m;
    };
  /* por baixo de que altura a mecha precisa passar neste ponto: a face de baixo da camada mais baixa de outro tufo */

  const teto = (p: any, n: any, tu: any) => {
    const [a, b, c] = casa(soma(p, n, -.10));
    let m = null;
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) {
      const l = casas.get(((a + i) * 128 + b + j) * 128 + c + k);
      if (l) for (const q of l) {
        if (q[3] === tu.id || (tu.top && tufos[q[3]].top)) continue;
        const x = q[0] - p[0], y = q[1] - p[1], z = q[2] - p[2], h = x * n[0] + y * n[1] + z * n[2];
        if (h > .10 || h < -.30) continue;
        if (x * x + y * y + z * z - h * h < .0075) {
          const v = h - q[4];
          if (m === null || v < m) m = v;
        }
      }
    }
    return m;
  };

  const lista = [];
  for (const x of raizes) {
    const la = x.la ?? lado(x.p);
    let tu = null, dm = 9;
    for (const t of tufos) {
      if ((t.la && la && t.la !== la) || (x.zona !== undefined && t.zona !== undefined && t.zona !== x.zona)) continue;
      const d = tam(men(t.p, x.p));
      if (d < dm) {
        dm = d;
        tu = t;
      }
    }
    if (!tu) continue;
    nm++;
    const borda = liso(.505, .64, x.m[0]),
      m = { ...tu.m, n: x.n, T: tu.m.T * mis(.90, 1.04, r()), K: tu.m.K * mis(.75, 1.25, r()), alto: tu.m.alto + (r() - .5) * .02 },
      own0 = penteia(gsDe(x.zona), x.p, laDe(x.zona, la)).c,
      own = acaba(cab, Ca && x.zona === 3 ? baixa(own0) : own0, m, E, (r() - .5) * .5);

    const Rx = tu.Rr || Rt,
      Ry = tu.Rm || Rt,
      X = Ca && tu.zona < 2 ? prende(pt(men(x.p, tu.p), tu.b[0]) / Rx * .5 + (r() * 2 - 1) * .8, -1.15, 1.15) : prende(pt(men(x.p, tu.p), tu.b[0]) / Rx, -1.2, 1.2),
      Z = r() * 2 - 1;
    let c = own.map((p, i) => {
      const t = i / (NG - 1),
        k = E.junta * liso(.05, .6, t),
        ap = mis(1, .38, liso(.25, 1, t)),
        alvo = soma(soma(tu.c[i], tu.b[i], X * (Ca ? mis(Rx, Ry, liso(0, .16, t)) : Rt) * ap), tu.n[i], E.gomo * (.55 - X * X) * ap * liso(0, .2, t) * mis(.4, 1, borda) + Z * .022 * ap);
      return misv(p, alvo, k);
    });

    if (Ca && x.zona >= 2 && c.some((p, i) => orelha(p) && (x.zona !== 5 || p[1] < -.06 || (i > 8 && cab.dist(p) < .006)))) continue;
    if (Ca && x.zona === 3 && c.some((p, i) => i > 2 && i < NG * .6 && p[1] < -.42 && p[1] > -1.35 && p[2] > -1.42 && Math.abs(p[1] - c[i - 1][1]) < .42 * tam(men(p, c[i - 1])))) continue;
    /* ponta que se enrola deitada (no plano da própria fita) não existe em cabelo: a mecha acaba onde começaria a voltar */

    if (Ca) {
      const { b: bb } = eixos(cab, c, x.n, .10);
      let g = 0;
      for (let i = Math.floor(NG * .45); i < NG - 1; i++) {
        g += pt(un(men(c[i + 1], c[i])), bb[i]) - pt(un(men(c[i], c[i - 1])), bb[i]);
        if (Math.abs(g) > (E.volta ?? .95)) {
          c = porComprimento(c.slice(0, Math.max(12, i + 1)), NG);
          break;
        }
      }
    }
    // as camadas são montadas com pontos a distâncias iguais; a concentração nas curvas vem depois

    lista.push({ x, tu, c: porComprimento(c, NS), X, borda });
  }

  const naCurva = (c: any) => {
    let k = c.map((p: any, i: any) => i && i < NS - 1 ? 1 - pt(un(men(p, c[i - 1])), un(men(c[i + 1], p))) : 0);
    k = k.map((v: any) => Math.min(1.8, v * 36));
    for (let q = 0; q < 4; q++) {
      const a = k;
      k = a.map((v: any, i: any) => i && i < NS - 1 ? (a[i - 1] + 2 * v + a[i + 1]) / 4 : v);
    }
    return porComprimento(c, NS, (i: any) => 1 + k[i]);
  };

  if (op.ordem ?? 1) lista.sort((a, b) => a.tu.vez - b.tu.vez);
  /* para onde a mecha sobe ou desce: para fora da cabeça e, da nuca para baixo, para longe do eixo do corpo. É liso no espaço, então a onda não fecha ao subir */

  const rumos = (c: any) => {
    let d = c.map((p: any) => {
      const k = liso(-.05, -.45, p[1]), h = un([p[0], .0, p[2] + .76]);
      return k >= 1 ? h : un(misv(cab.fora(p), h, k));
    });
    for (let q = 0; q < 3; q++) {
      const a = d;
      d = a.map((v: any, i: any) => i && i < NS - 1 ? un([0, 1, 2].map(j => a[i - 1][j] + 2 * v[j] + a[i + 1][j])) : v);
    }
    return d;
  };
  /* nenhuma mecha dobra em quina: onde o caminho faz um canto mais fechado que uns 3 cm de raio, ele é arredondado */

  const alisa = (c: any, lim = .0042) => {
    if (!Ca) return c;
    for (let q = 0; q < 14; q++) {
      const a = c;
      let mexeu = false;
      c = a.map((p: any, i: any) => {
        if (i < 2 || i > a.length - 3) return p;
        const x = (a[i - 1][0] + a[i + 1][0]) / 2 - p[0],
          y = (a[i - 1][1] + a[i + 1][1]) / 2 - p[1],
          z = (a[i - 1][2] + a[i + 1][2]) / 2 - p[2],
          l = Math.hypot(x, y, z);
        if (l < lim) return p;
        mexeu = true;
        const k = .62 * (1 - lim / l);
        return [p[0] + x * k, p[1] + y * k, p[2] + z * k];
      });
      if (!mexeu) break;
    }
    return c;
  };

  const guarda = (M: any, c: any, nor: any, tu: any, H0: any, W0 = .18, qual = -1) => {
    for (let i = 0; i < NS; i++) {
      const f = H0 * forma(i / (NS - 1)), q = soma(c[i], nor[i], f * .6);
      q.push(tu.id, f * 1.1, W0 * forma(i / (NS - 1)) * .5, qual);
      const [a, b, e] = casa(q), k = (a * 128 + b) * 128 + e, l = M.get(k);
      if (l) l.push(q); else M.set(k, [q]);
    }
  };

  lista.forEach((it: any, k) => { it.k = k; });

  for (const it of (lista as any)) {
    const { x, tu, X, borda } = it;
    let c = it.c;
    const e0 = { n: rumos(c) };

    const W0 = E.largura * (.70 + .6 * r()) * mis(.62, 1, borda) * (x.fina ? .62 : 1) * (Ca ? Ca.larg[x.zona ?? 3] : 1),
      H0 = (E.grossura || .05) * (.7 + .6 * r()) * mis(.35, 1, borda),
      so = E.marca === 1 ? tu.vez / MT : E.marca === 2 ? ((lista.indexOf(it) * 37) % 101) / 101 : tu.m.sorte * .6 + r() * .4,
      inc = X * .42;
    // desce para debaixo das camadas já postas, até a pele

    if (op.ordem ?? 1) {
      let s = c.map((p: any, i: any) => {
        if (i < 2 || (E.longo && !Ca && Math.abs(p[0]) > .50 && p[1] < .36 && p[1] > -.60 && p[2] > -1.15 && p[2] < -.40)) return 0;
        const h = teto(p, e0.n[i], tu);
        if (h === null) return 0;
        const f = h - H0 * forma(i / (NS - 1)) * .55 - .022;
        return f >= 0 ? 0 : Math.max(f, -(E.desce ?? .20), -Math.max(0, cab.dist(p) - (p[1] < -.8 ? .09 : .014)));
      });
      s = s.map((v: any, i: any) => Math.min(v, (s[i - 1] ?? 0) * .85, (s[i + 1] ?? 0) * .85, (s[i - 2] ?? 0) * .6, (s[i + 2] ?? 0) * .6));
      for (let k = 0; k < 5; k++) {
        const a = s;
        s = a.map((v: any, i: any) => i && i < NS - 1 ? (a[i - 1] + 2 * v + a[i + 1]) / 4 : v);
      }
      if (Math.min(...s) < -.002) c = c.map((p: any, i: any) => soma(p, e0.n[i], s[i]));
      c = alisa(c);
    }

    {
      const e = eixos(cab, c, x.n, .10);
      for (let i = 0; i < NS; i++) e.n[i] = un(soma(e.n[i], e.b[i], inc * liso(0, .2, i / (NS - 1))));
      guarda(casas, c, e.n, tu, H0, W0, it.k);
    }
    Object.assign(it, { c, W0, H0, so, inc });
  }
  // o que ainda atravessa (a de baixo já encostou na pele ou no pano) sobe: a camada de cima passa por cima, sem linha de corte

  if ((op.ordem ?? 1) && (E.sobe ?? .16) > 0) {
    casas.clear();
    const piso = (p: any, n: any, tu: any) => {
      const [a, b, c] = casa(soma(p, n, .08));
      let m = null;
      for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) {
        const l = casas.get(((a + i) * 128 + b + j) * 128 + c + k);
        if (l) for (const q of l) {
          if (q[3] === tu.id || (tu.top && tufos[q[3]].top)) continue;
          const x = q[0] - p[0], y = q[1] - p[1], z = q[2] - p[2], h = x * n[0] + y * n[1] + z * n[2];
          if (h < -.12 || h > (E.sobe ?? .16) + .12) continue;
          if (x * x + y * y + z * z - h * h < .0085) {
            const v = h + q[4] * .75;
            if (m === null || v > m) m = v;
          }
        }
      }
      return m;
    };

    for (let g = lista.length - 1; g >= 0; g--) {
      const it: any = lista[g], { x, tu, H0, inc }: any = it;
      let c = it.c;
      const e0 = { n: rumos(c) };
      let s = c.map((p: any, i: any) => {
        if (i < 3) return 0;
        const h = piso(p, e0.n[i], tu);
        return h === null || h < -.004 ? 0 : Math.min(E.sobe ?? .16, h + .006) * (liso as any)(...(E.sobeDe || [.02, .14]), i / (NS - 1));
      });
      s = s.map((v: any, i: any) => Math.max(v, (s[i - 1] ?? 0) * .9, (s[i + 1] ?? 0) * .9, (s[i - 2] ?? 0) * .72, (s[i + 2] ?? 0) * .72));
      for (let k = 0; k < 7; k++) {
        const a = s;
        s = a.map((v: any, i: any) => i && i < NS - 1 ? (a[i - 1] + 2 * v + a[i + 1]) / 4 : v);
      }
      if (Math.max(...s) > .003) c = c.map((p: any, i: any) => soma(p, e0.n[i], s[i]));
      it.c = c = alisa(c);

      const e = eixos(cab, c, x.n, .10);
      for (let i = 0; i < NS; i++) e.n[i] = un(soma(e.n[i], e.b[i], inc * liso(0, .2, i / (NS - 1))));
      guarda(casas, c, e.n, tu, H0, it.W0, it.k);
    }
  }
  /* o alto da cabeça é uma superfície só: a mecha que ficou mais alta que as vizinhas da frente e de trás desce até elas (guardando a ordem), e o perfil não mostra degrau */

  if (Ca && E.nivela) {
    const U = .07,
      GX = 34,
      GZ = 40,
      M = new Float32Array(GX * GZ).fill(-1),
      onde = (p: any) => {
        const a = Math.floor((p[0] + 1.19) / U), b = Math.floor((p[2] + 2.2) / U);
        return a < 0 || b < 0 || a >= GX || b >= GZ || p[1] < .30 ? -1 : b * GX + a;
      };

    for (const it of lista) for (let i = 3; i < NS; i++) {
      const k = onde(it.c[i]);
      if (k < 0) continue;
      const d = cab.distCabeca(it.c[i]);
      if (d > M[k]) M[k] = d;
    }

    let H = Float32Array.from(M, v => v < 0 ? 0 : v), P = Float32Array.from(M, v => v < 0 ? 0 : 1);
    const passa = (dv: any) => {
      const h = new Float32Array(H.length), p = new Float32Array(H.length);
      for (let i = 0; i < H.length; i++) {
        const x = i % GX, a = dv === 1 && !x ? i : i - dv, b = dv === 1 && x === GX - 1 ? i : i + dv;
        const A = a < 0 ? i : a, B = b >= H.length ? i : b;
        h[i] = (H[A] + 2 * H[i] + H[B]) / 4;
        p[i] = (P[A] + 2 * P[i] + P[B]) / 4;
      }
      H = h;
      P = p;
    };
    for (let q = 0; q < 14; q++) passa(GX);
    passa(1);

    for (const it of lista) {
      let s = it.c.map((p, i) => {
        const k = i < 3 ? -1 : onde(p);
        if (k < 0 || P[k] < .02) return 0;
        const teto = H[k] / P[k], d = cab.distCabeca(p);
        return d > teto ? -(d - teto) * .80 * liso(.36, .66, p[1]) : 0;
      });
      if (Math.min(...s) > -.003) continue;
      for (let k = 0; k < 4; k++) {
        const a = s;
        s = a.map((v, i) => i && i < NS - 1 ? (a[i - 1] + 2 * v + a[i + 1]) / 4 : v);
      }
      const n = rumos(it.c);
      it.c = alisa(it.c.map((p, i) => soma(p, n[i], s[i])));
    }
  }
  /* a mecha tem largura: se uma das bordas entrar na pele do rosto, ela inteira se afasta, com folga, antes e depois do ponto */

  if (Ca) for (const it of lista) {
    const { x, W0 }: any = it;
    let c = it.c;
    for (let v = 0; v < 3; v++) {
      const e = eixos(cab, c, x.n, .10);
      const s = c.map((p, i) => {
        const t = i / (NS - 1);
        if (i < 3 || p[2] < -.90 || p[1] < -1.25) return 0;
        const b = e.b[i],
          w = W0 * forma(t) * .72,
          d = Math.min(cab.dist(soma(p, b, w)), cab.dist(soma(p, b, -w)), cab.dist(p) - .004);
        return d < .014 ? Math.min(.12, .016 - d) * liso(.03, .13, t) : 0;
      });
      if (Math.max(...s) < .0015) break;
      let q = s.map((u, i) => Math.max(u, (s[i - 1] ?? 0) * .90, (s[i + 1] ?? 0) * .90, (s[i - 2] ?? 0) * .72, (s[i + 2] ?? 0) * .72));
      for (let k = 0; k < 3; k++) {
        const a = q;
        q = a.map((u, i) => i && i < NS - 1 ? (a[i - 1] + 2 * u + a[i + 1]) / 4 : u);
      }
      const n = rumos(c);
      c = c.map((p, i) => soma(p, n[i], q[i]));
    }
    it.c = c;
  }
  /* Fitas de um corte comprido: primeiro todas são traçadas, depois se acha onde uma atravessa a outra. Do lado em que está por cima, a fita afina fio a fio até o cruzamento; do lado de baixo segue inteira. Assim nunca se vê um corte reto nem um buraco. */

  const fila: any = [],
    por = (k: any, cc: any, bin: any, nor: any, w: any, ...resto: any[]) => {
      if (!Ca) return (fitas as any).por(cc, bin, nor, w, ...resto);
      fila.push({ k, cc, bin, nor, w, resto });
    };

  const cruzar = () => {
    const n = NS,
      q = fila.length,
      R = E.saida ?? .17,
      CE = .125,
      PA = 2,
      nn = Math.ceil(n / PA),
      T = q * nn,
      P = new Float32Array(T * 3),
      L = new Float32Array(T),
      cel = new Int32Array(T),
      B = 1 << 16,
      h32 = (a: any, b: any, c: any) => ((a * 73856093) ^ (b * 19349663) ^ (c * 83492791)) & (B - 1),
      C = new Int16Array(T * 3),
      topo = new Int32Array(B + 1),
      dono = new Int32Array(q);

    fila.forEach((f: any, a: any) => {
      dono[a] = f.k;
      for (let u = 0; u < nn; u++) {
        const i = Math.min(n - 1, u * PA),
          p = f.cc[i],
          o = a * nn + u,
          x = Math.floor((p[0] + 8) / CE),
          y = Math.floor((p[1] + 8) / CE),
          z = Math.floor((p[2] + 8) / CE);
        P[o * 3] = p[0];
        P[o * 3 + 1] = p[1];
        P[o * 3 + 2] = p[2];
        C[o * 3] = x;
        C[o * 3 + 1] = y;
        C[o * 3 + 2] = z;
        L[o] = f.w(i / (n - 1)) * .5;
        topo[(cel[o] = h32(x, y, z)) + 1]++;
      }
    });
    /* os pontos ficam guardados em ordem de casa, um ao lado do outro: a busca anda em linha reta na memória */

    for (let c = 0; c < B; c++) topo[c + 1] += topo[c];
    const onde = topo.slice(0, B), V = new Float32Array(T * 4), K = new Int32Array(T), Q = new Int16Array(T * 3);
    for (let o = 0; o < T; o++) {
      const w = onde[cel[o]]++;
      V[w * 4] = P[o * 3];
      V[w * 4 + 1] = P[o * 3 + 1];
      V[w * 4 + 2] = P[o * 3 + 2];
      V[w * 4 + 3] = L[o];
      K[w] = (o / nn) | 0;
      Q[w * 3] = C[o * 3];
      Q[w * 3 + 1] = C[o * 3 + 1];
      Q[w * 3 + 2] = C[o * 3 + 2];
    }

    const hA = new Float32Array(q),
      eA = new Float32Array(q),
      vA = new Int32Array(q).fill(-1),
      hB = new Float32Array(q),
      vB = new Int32Array(q).fill(-1),
      novos = new Int32Array(q);
    let vez = 0;

    fila.forEach((f: any, a: any) => {
      const s = new Float32Array(n).fill(1), meu = f.k;
      vez += 2;
      for (let u = 0; u < nn; u++) {
        const i = Math.min(n - 1, u * PA),
          N = f.nor[i],
          n0 = N[0],
          n1 = N[1],
          n2 = N[2],
          b = a * nn + u,
          x = P[b * 3],
          y = P[b * 3 + 1],
          z = P[b * 3 + 2],
          la = L[b] * .7,
          cx = C[b * 3],
          cy = C[b * 3 + 1],
          cz3 = C[b * 3 + 2];
        vez++;
        let nv = 0;

        for (let du = -1; du < 2; du++) for (let dv = -1; dv < 2; dv++) for (let dw = -1; dw < 2; dw++) {
          const gx = cx + du, gy = cy + dv, gz = cz3 + dw, hh = h32(gx, gy, gz);
          for (let w = topo[hh], W = topo[hh + 1]; w < W; w++) {
            const X = x - V[w * 4], Y = y - V[w * 4 + 1], Z = z - V[w * 4 + 2], h = X * n0 + Y * n1 + Z * n2;
            if (h > .06 || h < -.06) continue;
            const e = X * X + Y * Y + Z * Z - h * h, r = la + V[w * 4 + 3];
            if (e > r * r + .0016) continue;
            const k = K[w];
            if (k === a || (dono[k] === meu && !E.cruzaTudo) || Q[w * 3] !== gx || Q[w * 3 + 1] !== gy || Q[w * 3 + 2] !== gz) continue;
            if (vA[k] !== vez) {
              vA[k] = vez;
              hA[k] = h;
              eA[k] = e;
              novos[nv++] = k;
            } else if (e < eA[k]) {
              hA[k] = h;
              eA[k] = e;
            }
          }
        }

        for (let c = 0; c < nv; c++) {
          const k = novos[c];
          if (vB[k] === vez - 1 && (hB[k] > 0) !== (hA[k] > 0)) {
            const h0 = hB[k], h1 = hA[k], de = (u - 1) * PA, xc = de + (i - de) * h0 / (h0 - h1);
            if (h0 > 0) for (let m = Math.floor(xc); m >= 0 && m > xc - 7; m--) s[m] = Math.min(s[m], .08 + R * (xc - m)); else for (let m = Math.ceil(xc); m < n && m < xc + 7; m++) s[m] = Math.min(s[m], .08 + R * (m - xc));
          }
        }

        for (let c = 0; c < nv; c++) {
          const k = novos[c];
          hB[k] = hA[k];
          vB[k] = vez;
        }
      }

      const o = Array.from(s, (v, i) => i && i < n - 1 ? (s[i - 1] + 2 * v + s[i + 1]) / 4 : v), ie = entra(f.cc);
      if (ie >= 0) for (let i = 0; i < n; i++) o[i] *= prende((ie - i) / 4);
      (fitas as any).por(f.cc, f.bin, f.nor, f.w, ...f.resto, o);
    });
  };

  for (const { x, tu, c: c9, borda, W0, H0, so, inc, k: qual } of (lista as any)) {
    if (E.sóTufo && !E.sóTufo.includes(tu.vez)) continue;
    if (E.menosTufo?.includes(tu.vez)) continue;
    const c = naCurva(c9), { n: nor, b: bin } = eixos(cab, c, x.n, .10);
    for (let i = 0; i < NS; i++) nor[i] = un(soma(nor[i], bin[i], inc * liso(0, .2, i / (NS - 1))));

    const corre = (a: any, b: any, solta: any, fs: any) => c.map((p, i) => {
      const t = i / (NS - 1), W = W0 * forma(t) * .5, H = H0 * forma(t) * mis(.12, 1, liso(0, .13, t)), des = solta * t * t;
      return soma(soma(p, bin[i], a * W + des * Math.sin(fs + t * 3)), nor[i], b * H + des * .5 * Math.cos(fs * 1.7 + t * 4));
    });

    const dentroC = x.fina ? 0 : liso(.66, .85, x.m[0]) * (Ca && (x.p[2] <= Ca.fim || x.p[1] < .45) ? 1 : liso(.14, .42, Math.abs(x.p[0] - rampa(x.p[2], E.risca)))),
      fr = prende((Ca && x.zona < 2 ? .035 : Ca && x.zona === 3 ? .62 : Ca && x.p[0] > .36 && (x.zona === 5 || x.zona === 2) ? .30 : mis(mis(.05, .20, (1 - borda) * liso(-1.05, -.80, x.p[2])), .34, dentroC)) / (.40 * mede(c)), 0, .8),
      frT = Ca?.raizFrente && x.p[2] > -.60 && x.p[1] > .10 ? prende(Ca.raizFrente * (1 - liso(.57, .72, x.m[0])) * (x.fina ? .6 : 1) / (.40 * mede(c)), 0, .8) : 0;
    const base = x.fina ? 1 : Ca ? Ca.base[x.zona ?? 3] : E.base ?? 3;
    for (let k = 0; k < base; k++) {
      const u = base === 1 ? 0 : (k / (base - 1) * 2 - 1) * .55,
        cc = corre(u * 1.05 + (r() - .5) * .12, .5 * (1 - u * u) + r() * .12, .05 * r(), r() * 6.3),
        f = FAIXAS[r() < .5 ? 0 : 1];
      por(qual, cc, bin, nor, (t: any) => W0 * forma(t) * .80 * (1 + .2 * t), r() < .5 ? [f[1], f[0]] : f, 0, mis(.92, 1.03, r()), u, .42, so, .30 + .25 * r(), Math.max(fr, frT));
    }

    for (let k = 0; k < (x.fina ? 1 : Ca ? Ca.cima[x.zona ?? 3] : E.cima ?? 2); k++) {
      const u = (r() * 2 - 1) * .7, cc = corre(u * 1.1, 1.0 + .4 * r(), .10 * r(), r() * 6.3), f = FAIXAS[2 + Math.floor(r() * 2.4)];
      por(qual, cc, bin, nor, (t: any) => W0 * forma(t) * .62 * (1 + .35 * t), r() < .5 ? [f[1], f[0]] : f, 0, mis(.9, 1.05, r()), u, .33, prende(so + (r() - .5) * .35), .75 + .25 * r(), Math.max(fr, frT));
    }

    const nf = x.fina ? 5 : Ca ? Ca.fios[x.zona ?? 3] : E.fios ?? 9;
    for (let k = 0; k < nf; k++) {
      const u = (r() * 2 - 1) * 1.15,
        cc = corre(u, .55 + .8 * r(), (E.solta ?? .10) * (.3 + 1.4 * r()) * (E.escapa && r() < E.escapa[0] ? E.escapa[1] : 1), r() * 6.3),
        sf = r(),
        corta = Math.max(8, Math.floor(NS * (.80 + .20 * r())));
      if (Ca && cc.some(orelha)) continue;
      (fios as any).por(cc.slice(0, corta), (t: any) => (E.fio ?? .0034) * (.75 + .5 * sf) * (1 - .72 * t * t), (_: any, i: any) => un(soma(nor[Math.min(i, NS - 1)], bin[Math.min(i, NS - 1)], u * .6)), sf, (t: any) => liso(0, .06, t) * .95, mis(.8, 1.2, so), (t: any) => mis(.55, 1, liso(0, .16, t)), .7 + .6 * sf);
    }
  }

  if (Ca) cruzar();  // mechas soltas: nascem debaixo das outras, sobem e andam por cima delas até virar a ponta, cada uma numa altura

  const aparaPonta = (c: any) => {
    const n = c.length;
    let g = 0, d = 0;
    for (let i = 1; i < n - 1; i++) {
      const a = un(men(c[i], c[i - 1])), b = un(men(c[i + 1], c[i])), fo = cab.fora(c[i]);
      d += Math.atan2(pt(cz(a, b), fo), pt(a, b)); /* quanto já virou deitada no couro */
      if (i > n * .30) g += Math.acos(prende(pt(a, b), -1, 1));
      if ((c[i][1] > -.20 && i > n * .30 && b[1] > -.10) || g > (E.volta ?? .95) * 1.25 || (c[i][1] > -.05 && Math.abs(d) > .50)) return i < n * .45 ? null : porComprimento(c.slice(0, i + 1), n);
    }
    return c;
  };

  const So = E.soltas;
  if (So) for (let q = 0; q < So.n; q++) {
    const tu = tufos[Math.floor(r() * tufos.length)];
    if (tu.p[2] > -.35 && tu.p[1] > .45 && r() < .7) continue;
    const sx = r() * 2 - 1,
      alto = mis(.012, .075, r() * r()),
      m = {
        ...tu.m,
        T: tu.m.T * mis(So.T[0], So.T[1], r()),
        D: entre2(So.d),
        K: entre2(So.k),
        fora: (r() < .82 ? 1 : -.4) * (So.ff ?? 1),
        lado: So.ff ? Math.sign(tu.m.lado || 1) * mis(.7, 1.2, r()) : (r() * 2 - 1) * 1.1,
        a: tu.m.a * mis(.9, 1.6, r()),
        fase: tu.m.fase + (r() - .5) * 1.6,
        alto: tu.m.alto
      };
    const i0 = Math.floor(NG * mis(So.de[0], So.de[1], r())),
      cheio = acaba(cab, penteia(gs, soma(tu.p, tu.b[0], sx * Rt * .8), tu.la).c, m, E, (r() - .5) * .8),
      alvo = cheio.map((p, i) => {
        const t = i / (NG - 1), k = (1 - liso(.35, .8, t)) * .75;
        return misv(p, soma(soma(tu.c[i], tu.b[i], sx * Rt * .7), tu.n[i], E.gomo * (.4 - sx * sx * .6)), k);
      }),
      n = Math.max(12, Math.round(NS * .62));

    let c = porComprimento(alvo.slice(i0), n);
    {
      const e = eixos(cab, c, tu.n[i0], .10);
      let s = c.map((p, i) => {
        const t = i / (n - 1), h = sobreposto(p, e.n[i]), rel = mis(-.055, alto, liso(0, .30, t));
        return h === null ? (t < .2 ? -.05 : 0) : t < .3 ? h + rel : Math.max(0, h + rel);
      });
      if (Math.max(...s) > .26) continue;
      for (let k = 0; k < 5; k++) {
        const a = s;
        s = a.map((x, i) => i && i < n - 1 ? (a[i - 1] + 2 * x + a[i + 1]) / 4 : x);
      }
      c = c.map((p, i) => soma(p, e.n[i], s[i]));
      for (let k = 0; k < 2; k++) {
        const a = c;
        c = a.map((p, i) => i && i < n - 1 ? [0, 1, 2].map(j => (a[i - 1][j] + 2 * p[j] + a[i + 1][j]) / 4) : p);
      }
      c = alisa(c);
    }
    if (Ca && !Ca.sobeSolta && c.some((p, i) => i > n * .45 && i < n - 1 && c[i + 1][1] - p[1] > -.12 * tam(men(c[i + 1], p)))) continue;

    if (Ca) {
      c = aparaPonta(c);
      if (!c) continue;
    }
    if (Ca?.sobeSolta && praFrente(c) || Ca && c.some(sobPano)) continue;
    const { n: nor, b: bin } = eixos(cab, c, tu.n[i0], .10),
      W = So.larg * (.6 + .8 * r()),
      so = prende(tu.m.sorte * .5 + r() * .6),
      fo = (t: any) => (.16 + .84 * liso(0, .30, t)) * (1 - .93 * Math.pow(liso(.35, 1.02, t), 1.2));

    for (let k = 0; k < 2; k++) {
      const f = FAIXAS[k ? 3 : 1 + Math.floor(r() * 2)],
        u = (r() * 2 - 1) * .4 * k,
        cc = c.map((p, i) => soma(soma(p, bin[i], u * W * .5), nor[i], k * .012));
      fitas.por(cc, bin, nor, (t: any) => W * fo(t) * (k ? .7 : 1), r() < .5 ? [f[1], f[0]] : f, .04, mis(.94, 1.04, r()), u, .5, so, .9, 1);
    }

    for (let k = 0; k < (So.fios ?? 5); k++) {
      const u = r() * 2 - 1, d = .05 + .10 * r(), fs = r() * 6.3;
      (fios as any).por(c.map((p, i) => {
        const t = i / (n - 1);
        return soma(soma(p, bin[i], u * W * fo(t) * .55 + d * t * t * Math.sin(fs + t * 3)), nor[i], .012 + d * .6 * t * t * Math.cos(fs + t * 4));
      }), (t: any) => (E.fio ?? .0034) * .85 * (1 - .75 * t * t), (_: any, i: any) => nor[i], r(), (t: any) => liso(.02, .34, t) * .9, mis(.8, 1.2, so), 1, .9);
    }
  }
  // plumas: pontinhas que largam o cabelo e se enrolam para fora; são elas que quebram o contorno

  fitas.leves = fitas.fim.length;
  fios.leves = fios.fim.length;
  const Pl = E.plumas;
  if (Pl) for (let q = 0, feito = 0; q < Pl.n * 6 && feito < Pl.n; q++) {
    const tu = tufos[Math.floor(r() * tufos.length)],
      i0 = Math.floor(NG * mis(Pl.de[0], Pl.de[1], r())),
      sx = (r() * 2 - 1) * .8,
      p0 = soma(tu.c[i0], tu.b[i0], sx * Rt * .6);
    if (p0[1] > (Pl.teto ?? .55) || p0[1] < (Pl.piso ?? -9) || (p0[2] > -.25 && Math.abs(p0[0]) < .55)) continue;
    const t0 = tangente(tu.c, i0),
      u0 = p0[1] > -.05 ? cab.fora(p0) : un([p0[0], 0, p0[2] + .76]),
      o = un(raso(u0, t0)),
      h0 = sobreposto(p0, o) ?? 0;
    if (h0 > .30) continue;
    const L = mis(Pl.L[0], Pl.L[1], r()),
      gir = mis(Pl.k[0], Pl.k[1], r()) * (r() < .86 ? 1 : -.5),
      lat = (r() * 2 - 1) * .9,
      n = 16,
      h = L / (n - 1),
      ei = un(soma(cz(o, t0), t0, lat * .35));
    let p = soma(p0, o, h0 - .045), t = un(soma(t0, o, .06)), c = [p], rot = 0;
    for (let i = 1; i < n; i++) {
      const x = i / (n - 1);
      rot = gir * Math.pow(x, 2.7);
      p = soma(p, un(soma(gira(t, ei, -rot), cz(t0, o), lat * .45 * x)), h);
      c.push(p);
    }
    if (c.some((p, i) => i > 3 && cab.dist(p) < .03) || Ca?.sobeSolta && praFrente(c) || Ca && c.some(sobPano)) continue;
    feito++;

    const { n: nor, b: bin } = eixos(cab, c, o, 0),
      W = Pl.larg * (.6 + .8 * r()),
      so = r(),
      fo = (t: any) => (.30 + .70 * liso(0, .25, t)) * (1 - .96 * Math.pow(liso(.12, 1.0, t), .9)),
      f = FAIXAS[1 + Math.floor(r() * 3)];
    fitas.por(c, bin, nor, (t: any) => W * fo(t), r() < .5 ? [f[1], f[0]] : f, .10, mis(.94, 1.04, r()), 0, .4, so, .95, 1);

    for (let k = 0; k < (Pl.fios ?? 5); k++) {
      const u = r() * 2 - 1, d = (.03 + .07 * r()) * (r() < .5 ? -1 : 1), corta = Math.max(7, Math.round(n * (.72 + .28 * r())));
      (fios as any).por(c.map((p, i) => {
        const t = i / (n - 1);
        return soma(soma(p, bin[i], u * W * fo(t) * .7 + d * t * t), nor[i], .008 + .05 * t * t * (r() * .2 + .4));
      }).slice(0, corta), (t: any) => (E.fio ?? .0034) * .8 * (1 - .8 * t * t), (_: any, i: any) => nor[i], r(), (t: any) => liso(.0, .30, t) * .9, mis(.8, 1.2, so), 1, .9);
    }
  }
  // penugem: fios curtos e finos na linha da testa e das têmporas

  const pen = cab.semear(r, E.penugem ?? 900, (p: any, _n: any, m: any) => (m[0] > .468 && m[0] < (E.penugemAte ?? .575) && p[2] > -.95 && !costeleta(p) && (!Ca || (Math.abs(dR(p)) > .05 && !(Ca.semCosteletaB && p[0] > .45 && p[1] < .44)))) ? 1 : 0, 0);
  for (const x of pen) {
    const k = penteia(gs, x.p, lado(x.p)), den: any = liso(.468, .56, x.m[0]);

    if (Ca) {
      const PL = E.penugemL || [.05, .22],
        L = mis(PL[0], PL[1], Math.pow(r(), 1.6)) * (.50 + .60 * den),
        q = Math.max(4, Math.round(NG * L / k.L)),
        c0 = porComprimento(k.c.slice(0, q + 1), 8),
        b = un(cz(un(men(c0[2], c0[0])), x.n)),
        dv = (r() - .5) * .50 * L,
        sobe = .004 + .020 * r(),
        f = c0.map((p, i) => {
          const t = i / 7, o = soma(p, b, dv * t * t), fo = cab.fora(o), D = cab.dist(o), max = .008 + (E.penugemSobe ?? .16) * L * t; /* rente ao couro: solto do penteado, viraria um topete arrepiado */
          return soma(o, fo, D > max ? max - D : Math.max(.0015 - D, 0) + Math.min(sobe * liso(0, .6, t), max - Math.max(D, .0015)));
        });
      if (f.some(orelha)) continue;
      const op8: any = mis(.30, .85, den) * (.7 + .3 * r());
      (fios as any).por(f, (t: any) => .0012 * (1 - .60 * t), x.n, r(), (t: any) => op8 * liso(-.10, .38, t) * (1 - .80 * t * t), mis(.75, 1.25, r()), .9, .5);
      continue;
    }

    const L = (.07 + .30 * r() * r()) * (.5 + .9 * den),
      t0 = un(men(k.c[3], k.c[0])),
      b = cz(t0, x.n),
      desv = (r() - .5) * 1.1,
      cai = r() * .5;
    const f = [];
    for (let i = 0; i < 6; i++) {
      const t = i / 5;
      let o = soma(soma(soma(x.p, t0, L * t * (1 - .25 * t)), b, L * desv * t), x.n, .003 + .03 * t * r());
      o = soma(o, [0, -1, 0], L * cai * t * t * .4);
      const d = cab.dist(o);
      f.push(d < .003 ? soma(o, x.n, .003 - d) : o);
    }
    if (f.some(orelha)) continue;
    (fios as any).por(f, (t: any) => .0011 * (1 - .70 * t), x.n, r(), (t: any) => mis(.26, .72, den) * liso(-.12, .42, t) * (1 - .75 * t * t), 1.15, .9, .4);
  }
  // entrada da risca: fios curtos nascem na testa, de cada lado da risca, e sobem para dentro do penteado

  if (Ca) {
    const ent = cab.semear(r, Ca.fiosEntrada ?? 680, (p: any, _n: any, m: any) => {
      const d = Math.abs(dR(p));
      if (p[2] < -.40 || m[0] < .440 || m[0] > .56) return 0;
      const beira = dR(p) > .12 && p[1] > .36 ? .62 * liso(.12, .22, d) * liso(.36, .46, p[1]) * liso(.440, .48, m[0]) * liso(.56, .50, m[0]) : 0;
      return Math.max(beira, p[1] > .5 && d < .19 && m[0] > .455 ? liso(.19, .04, d) * (.30 + .70 * liso(.455, .50, m[0])) : 0);
    }, 0);

    for (const x of ent) {
      const d = dR(x.p),
        l = d < 0 ? -1 : 1,
        g = penteia(gs, x.p, l),
        den = liso(.455, .52, x.m[0]),
        L = (.055 + .150 * r()) * (.55 + .65 * den),
        q = Math.max(5, Math.round(NG * L / g.L)),
        c0 = porComprimento(g.c.slice(0, q + 1), 9),
        t0 = un(raso([l * (.10 + .55 * r()), .55, -.6], x.n)),
        f = c0.map((p, i) => {
          const t = i / 8, k = t * (1 - t) * 1.6;
          let o = soma(p, t0, L * (Ca.entradaK ?? .34) * k);
          const min = .0015 + .010 * t, D = cab.dist(o);
          return D < min ? soma(o, cab.fora(o), min - D) : o;
        });

      const op6: any = mis(.40, .95, den) * (.75 + .25 * r());
      (fios as any).por(f, (t: any) => .0014 * (1 - .65 * t), x.n, r(), (t: any) => op6 * liso(-.04, .18, t) * (1 - .55 * t), mis(.55, .85, r()), .9, .25);
    }
  }
  // risca: fios finos nascem na própria linha, dos dois lados, e acompanham a mecha: cobrem a faixa de couro

  if (Ca?.fiosRisca) {
    const rs = cab.semear(r, Ca.fiosRisca, (p: any, _n: any, m: any) => m[0] > .478 && p[2] > Ca.fim && p[1] > .45 && Math.abs(dR(p)) < .05 ? 1 : 0, 0);
    if (Ca.fiosFrente) for (const x of cab.semear(r, Ca.fiosFrente, (p: any, _n: any, m: any) => {
      const d = Math.abs(dR(p));
      return m[0] > .462 && m[0] < .520 && p[1] > .5 && d < .20 ? liso(.20, .03, d) * liso(.462, .492, m[0]) : 0;
    }, 0)) rs.push({ ...x, fica: 1 });

    for (const x of rs) {
      const l = x.fica ? (dR(x.p) < 0 ? -1 : 1) : r() < .5 ? -1 : 1,
        tt = un(raso([1, 0, 0], x.n)),
        p0 = x.fica ? x.p : soma(x.p, tt, l * (.0005 + .011 * r()) - dR(x.p)),
        g = penteia(gs, p0, l),
        L = .08 + .24 * r(),
        q = Math.max(5, Math.round(NG * L / g.L)),
        f = porComprimento(g.c.slice(0, q + 1), 8).map((p, i) => {
          const t = i / 7, D = cab.dist(p), al = .0025 + .017 * t;
          return D < al || D > al + .012 ? soma(p, cab.fora(p), al - D) : p;
        });
      (fios as any).por(f, (t: any) => .0019 * (1 - .45 * t), x.n, r(), (t: any) => liso(-.06, .09, t) * (1 - .85 * t * t), mis(.62, 1.15, r()), .9, .25);
    }
  }
  // beira da frente: fios finos escapam da mecha que cai sobre a testa e quebram a borda

  if (Ca?.beira) for (const ladoB of Ca.beira.lados || [-1]) {
    const NB = 26,
      B = Ca.beira,
      bs = cab.semear(r, B.n, (p: any, _n: any, m: any) => {
        const d = dR(p) * ladoB;
        return p[2] > -.62 && p[1] > .40 && d > .0 && d < .34 && m[0] > .49 && m[0] < .62 ? 1 : 0;
      }, 0);

    for (const x of bs) {
      const g = penteia(gs, x.p, ladoB),
        L = B.L[0] + (B.L[1] - B.L[0]) * r(),
        q = Math.max(10, Math.round(NG * L / g.L)),
        c0 = porComprimento(g.c.slice(0, q + 1), NB),
        k0 = r(),
        foge = (B.foge[0] + (B.foge[1] - B.foge[0]) * k0 * k0),
        onde = .62 + .38 * r(),
        giro = (r() - .5) * .020;

      const f = c0.map((p, i) => {
        const t = i / (NB - 1), tg = un(men(c0[Math.min(NB - 1, i + 1)], c0[Math.max(0, i - 1)])), fo = cab.fora(p);
        let b = cz(tg, fo);
        if (ladoB < 0 ? b[1] > 0 : b[0] > 0) b = [-b[0], -b[1], -b[2]];
        b = un(b);
        let o = soma(p, b, (foge * liso(.12, onde, t) + giro * t * t) * mis(.22, 1, liso(.82, .44, p[1])));
        const D = cab.dist(o), alvoD = .012 + .040 * t;
        return D > alvoD + .02 || D < alvoD ? soma(o, fo, alvoD - D) : o;
      });

      if (f.some(orelha)) continue;
      const o7: any = (.45 + .45 * r()) * mis(1, .62, k0);
      (fios as any).por(f, (t: any) => (B.fio || .0013) * (1 - .65 * t), x.n, r(), (t: any) => o7 * liso(-.02, .12, t) * (1 - .55 * t * t), mis(.75, 1.15, r()), .9, .35);
    }
  }
  // têmpora: a linha do cabelo é feita de fios finos que seguem o penteado, ralos na beira e cheios para dentro

  if (Ca?.tempora) {
    const pt5 = cab.semear(r, Ca.fiosTempora ?? 900, (p: any, _n: any, m: any) => p[0] > .3 && p[2] > -.64 && p[2] < -.02 && p[1] > -.20 && p[1] < .56 && m[0] > .455 && m[0] < .86 && m[2] < .08 ? .02 + .98 * Math.pow(liso(.455, .64, m[0] + ruido1(p[1] * 17 + p[2] * 9, 6) * .030), 1.6) * liso(-.20, .10, p[1]) : 0, 0);

    for (const x of pt5) {
      const g = penteia(gsT, x.p, 0),
        den = liso(.455, .66, x.m[0]),
        L = (.10 + .34 * r() * r()) * (.55 + .75 * den),
        q = Math.max(4, Math.round(NG * L / g.L)),
        c0 = porComprimento(g.c.slice(0, q + 1), 7),
        b = cz(un(men(c0[1], c0[0])), x.n),
        desv = (r() - .5) * .34 * L,
        cai = .10 * r() * L * (1 - den * .6),
        f = c0.map((p, i) => {
          const t = i / 6;
          let o = soma(soma(p, b, desv * t * t), [0, -1, 0], cai * t * t);
          const min = .003 + .016 * t * r(), d = cab.dist(o);
          return d < min ? soma(o, cab.fora(o), min - d) : o;
        });

      if (f.some(orelha)) continue;
      const op5: any = mis(.34, .85, den) * (.7 + .3 * r());
      (fios as any).por(f, (t: any) => .00125 * (1 - .7 * t), x.n, r(), (t: any) => op5 * liso(-.05, .30, t) * (1 - .55 * t), mis(1.0, 1.35, r()), .9, .5);
    }
  }
  // fios rebeldes no contorno

  const reb = cab.semear(r, E.rebeldes ?? 170, (p: any, _n: any, m: any) => m[0] > .53 && !costeleta(p) ? 1 : 0, 0);
  for (const x of reb) {
    const m = medidas(x);
    m.alto = Ca ? .020 + (E.eriça || .075) * Math.pow(r(), 2.2) : E.longo ? .05 + .13 * r() : .035 + .085 * r();
    m.a *= Ca ? 1.05 : 1.7;
    m.l *= Ca ? .95 + .45 * r() : .6 + .5 * r();
    m.K *= E.longo ? .4 : 1;
    let a = acaba(cab, penteia(gs, x.p, lado(x.p)).c, m, E);
    for (let k = 0; k < 10; k++) {
      const b = a;
      a = b.map((p, i) => i < 2 || i === NG - 1 ? p : [0, 1, 2].map(j => (b[i - 1][j] + p[j] * 2 + b[i + 1][j]) / 4));
    }
    const c = porComprimento(a, E.longo ? 56 : 26), e = eixos(cab, c, x.n);
    if (c.some(orelha)) continue;
    (fios as any).por(c, (t: any) => (Ca ? .0018 : .0024) * (1 - .7 * t), (_p: any, i: any) => e.n[i], r(), (t: any) => .85 * liso(0, .1, t) * (1 - .35 * t), 1.1, 1, .9);
  }

  assenta(fitas, op.volume ?? E.volume ?? .5);
  {
    const k = op.redondo ?? E.redondo ?? 0;
    if (k) {
      const { n: N, b: B9, u: U9 } = fitas;
      for (let i = 0, q = N.length / 3; i < q; i++) {
        const X = U9[i * 4 + 2] * k, j = i * 3, v = un([N[j] + B9[i * 4] * X, N[j + 1] + B9[i * 4 + 1] * X, N[j + 2] + B9[i * 4 + 2] * X]);
        N[j] = v[0];
        N[j + 1] = v[1];
        N[j + 2] = v[2];
      }
    }
  }
  const marcas = op.guias ? gs.map(g => g.d.map((d: any) => soma(d, g.r))) : null;
  return { fitas, fios, mechas: nm, tufos: tufos.length, marcas };
}
