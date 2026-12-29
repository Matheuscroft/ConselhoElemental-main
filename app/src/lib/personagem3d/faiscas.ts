import * as T from 'three';
import { dado } from './base';
import { LUZ_F, RUIDO } from './luz';

const N = 96;
/** A ordem dos jeitos de se mexer no desenho: brasa, gota, folha, vento e areia do tempo. */
export const JEITO = { fogo: 0, agua: 1, terra: 2, ar: 3, tempo: 4 } as const;

/**
 * O que sobe do portal em cada elemento: brasas que tremem, gotas que sobem devagar, folhas que caem de lado, riscos de
 * vento em volta da pessoa e grãos dourados em espiral. Um só desenho para todos; `uFaisca` diz o jeito e a força.
 */
export function faiscas(u: any) {
  const rnd = dado(97), s = new Float32Array(N * 4), g = new T.BufferGeometry();
  for (let i = 0; i < s.length; i++) s[i] = rnd();
  g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(N * 3), 3));
  g.setAttribute('aSorte', new T.Float32BufferAttribute(s, 4));
  const p = new T.Points(g, new T.ShaderMaterial({
    uniforms: { uT: u.uT, uPortal: u.uPortal, uTela: u.uTela, uClima: u.uClima, uFaisca: u.uFaisca, uElo: u.uElo, uExpo: u.uExpo, uNeutro: u.uNeutro },
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute vec4 aSorte; uniform float uT,uClima,uPortal; uniform vec2 uTela,uFaisca; varying float vA,vF,vS,vD; varying vec2 vR;
    void main(){ vec4 s=aSorte; float m=uFaisca.x,t=uT,q,a=6.2832*s.x,tam=.16; vec3 p; vF=1.; vec2 ei=vec2(1.,0.);
      if(m<.5){ q=fract(t*(.07+.09*s.y)+s.z); p=vec3((s.x-.5)*15.+sin(t*1.3+s.w*30.)*.5*q,q*21.,-7.+s.w*12.); vF=.55+.45*sin(t*(7.+9.*s.y)+s.z*40.); tam=.10+.13*s.y; }
      else if(m<1.5){ q=fract(t*(.035+.03*s.y)+s.z); p=vec3((s.x-.5)*15.+sin(t*.6+s.w*20.)*.35,q*20.,-7.+s.w*12.); tam=.16+.22*s.y*s.y; }
      else if(m<2.5){ q=fract(t*(.035+.025*s.y)+s.z); float b=sin(t*1.1+s.w*20.); p=vec3((s.x-.5)*16.+b*1.1,21.*(1.-q),-7.+s.w*12.); a=b*1.1+s.x*6.; ei=vec2(cos(a),sin(a)); tam=.30+.20*s.y; vF=.6+.4*abs(cos(t*1.4+s.z*9.)); }
      else if(m<3.5){ q=fract(t*(.05+.03*s.y)+s.z); a+=q*7.; float r=5.2+3.2*s.w; p=vec3(cos(a)*r,1.5+19.*s.y+sin(a*2.)*.7,-1.+sin(a)*r*.8); ei=normalize(vec2(-sin(a)*r+.001,cos(a*2.)*1.4)); tam=.85*(.4+.6*s.w); }
      else { q=fract(t*(.028+.02*s.y)+s.z); a+=q*11.; float r=mix(7.4,3.6,q)*(.82+.36*s.w); p=vec3(cos(a)*r,q*20.,-1.+sin(a)*r*.8); vF=.45+.55*pow(.5+.5*sin(t*2.3+s.x*50.),2.); tam=.13+.15*s.y; }
      /* nenhuma passa na frente do rosto e do peito */ if(p.z>-2.&&abs(p.x)<3.6) p.x=(p.x<0.?-1.:1.)*(3.6+.4*abs(p.x));
      vS=m; vD=s.w; vR=ei; vA=smoothstep(0.,.12,q)*smoothstep(1.,.72,q)*uClima*uPortal*uFaisca.y;
      vec4 w=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*w; float k=length(modelMatrix[1].xyz);
      gl_PointSize=max(1.5,tam*k*projectionMatrix[1][1]*uTela.y/gl_Position.w); }`,
    fragmentShader: `precision highp float; uniform vec3 uElo; varying float vA,vF,vS,vD; varying vec2 vR; ${RUIDO} ${LUZ_F}
    void main(){ vec2 q=gl_PointCoord*2.-1.; q.y=-q.y; vec2 r=vec2(dot(q,vR),dot(q,vec2(-vR.y,vR.x))); float d=length(q),f; vec3 c=uElo;
      if(vS<.5){ f=exp(-d*d*5.)+.8*exp(-d*d*26.); c=mix(vec3(1.,.22,.04),vec3(1.,.72,.30),exp(-d*d*9.)); }
      else if(vS<1.5){ float a=smoothstep(.95,.80,d)*smoothstep(.45,.85,d); f=.34*a+.10*smoothstep(1.,.2,d)+1.1*exp(-pow(length(q-vec2(-.32,.36))/.17,2.)); c=mix(uElo,vec3(.8,.95,1.),.45); }
      else if(vS<2.5){ float x=r.x*.5+.5,l=.42*sin(3.14159*clamp(x,0.,1.))*(1.-.35*x); f=smoothstep(l,l-.12,abs(r.y))*step(abs(r.x),1.)*(.55+.45*smoothstep(.02,.08,abs(r.y))); c=mix(vec3(.30,.55,.16),vec3(.75,.62,.22),fract(vD*7.)); f*=.6; }
      else if(vS<3.5){ f=exp(-pow(r.y/.055,2.))*pow(max(0.,1.-abs(r.x)),1.4)*.55; c=mix(uElo,vec3(1.),.4); }
      else { vec2 a=abs(r); f=exp(-d*d*16.)+.55*exp(-(a.x*a.y*160.+d*3.4)); c=mix(vec3(1.,.80,.42),uElo,step(.62,fract(vD*9.))); }
      gl_FragColor=vec4(tela(c*f*.55)*min(1.,f*2.)*vA*vF,1.); }`,
  }));
  p.frustumCulled = false;
  p.renderOrder = 4;
  return p;
}
