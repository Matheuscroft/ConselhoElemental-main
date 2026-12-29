 

import * as T from 'three';
// Luz: principal com sombra, duas de recorte e um ambiente macio guardado em 4 harmônicos por cor.

export const RUIDO = `
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float ruido(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }`;
/* O corpo se mexe por uma conta de posição: o peito enche, a cabeça vira no pescoço, e cabelo, óculos e roupa vão junto.
   uVida = [respiro, virar, inclinar, tombar]; uVidaS é a pose em que a sombra foi feita: a sombra anda colada na pele sem ser refeita. */

export const VIDA = `uniform vec4 uVida; uniform vec2 uCorpo;
vec3 vivoG(vec3 p,vec3 a){ vec3 s=sin(a),c=cos(a); p.xy=vec2(p.x*c.z-p.y*s.z,p.x*s.z+p.y*c.z); p.yz=vec2(p.y*c.y-p.z*s.y,p.y*s.y+p.z*c.y); p.xz=vec2(p.x*c.x+p.z*s.x,p.z*c.x-p.x*s.x); return p; }
float vivoK(float y){ return smoothstep(-1.75,-.84,y); }
vec3 vivoP(vec3 p,vec4 v){ float f=(1.-smoothstep(-2.5,-1.28,p.y))*smoothstep(-6.2,-3.4,p.y); vec3 q=p+v.x*f*vec3(p.x*.013,.024,.036*smoothstep(-1.25,-.1,p.z)); const vec3 c=vec3(0.,-1.02,-.80); q=vivoG(q-c,v.yzw*vivoK(p.y))+c; /* altura: a mudança entra aos poucos entre o pescoço e o ombro */ float t=clamp((-1.0-p.y)/1.2,0.,1.),l=mix(1.,uCorpo.y,t*t*(3.-2.*t)); if(p.y<-1.){ float d=-1.-p.y,e=p.y>-2.2?d+(uCorpo.x-1.)*d*d/2.4:1.2+(uCorpo.x-1.)*.6+(d-1.2)*uCorpo.x; q.y+=d-e; q.x*=l; q.z=(q.z+.85)*l-.85; } return q; }
vec3 vivo(vec3 p){ return vivoP(p,uVida); }
vec3 vivoN(vec3 n,float y){ n=vivoG(n,uVida.yzw*vivoK(y)); float t=clamp((-1.0-y)/1.2,0.,1.); return normalize(n*vec3(1.,mix(1.,uCorpo.y/uCorpo.x,t),1.)); }`;

export const LUZ_V = `${VIDA}
uniform highp sampler2D tBanho; uniform mat4 uSombraM; uniform vec4 uVidaS; uniform float uBaseBanho;
vec3 sombraDe(vec3 p){ return (uSombraM*vec4(vivoP(p,uVidaS),1.)).xyz; }
vec4 banho(int i){ i+=int(uBaseBanho); return texelFetch(tBanho,ivec2(i%512,i/512),0); }`;

export const LUZ_F = `
#ifndef NBUSCA
#define NBUSCA 9
#endif
#ifndef SEMENTE
#define SEMENTE gl_FragCoord.xy
#endif
uniform vec3 uKey,uKeyC,uRec,uRecC,uRec2,uRec2C; uniform vec4 uAmbR,uAmbG,uAmbB; uniform highp sampler2DShadow tSombra; uniform sampler2D tSombraZ; uniform float uSombraPx;
const vec2 DISCO[16]=vec2[16](vec2(-.94,-.4),vec2(.95,-.3),vec2(-.09,-.93),vec2(.34,.29),vec2(-.88,.42),vec2(-.62,-.68),vec2(-.38,.28),vec2(.77,.6),vec2(.44,-.87),vec2(.54,-.37),vec2(-.26,-.42),vec2(.79,.19),vec2(-.24,.93),vec2(-.61,.75),vec2(.2,.79),vec2(.14,-.14));
vec3 ambiente(vec4 b){ return max(vec3(dot(b,uAmbR),dot(b,uAmbG),dot(b,uAmbB)),0.); }
/* sombra macia: raio cresce com a distância até quem tapa a luz */
float sombraPele(vec3 s,float folga){ if(max(abs(s.x-.5),abs(s.y-.5))>.49) return 1.; float a=ign(SEMENTE)*6.2832,c=cos(a),n=sin(a); mat2 m=mat2(c,n,-n,c); float q=0.,d=0.; for(int i=0;i<NBUSCA;i++){ float z=textureLod(tSombraZ,s.xy+m*DISCO[i]*21.*uSombraPx,0.).r; float e=s.z-folga-z; if(e>0.){ q+=1.; d+=e; } } if(q<.5) return 1.; float raio=clamp(d/q*230.,5.5,20.), entra=smoothstep(0.,2.6,q*9./float(NBUSCA)); float t=0.; for(int i=0;i<8;i++) t+=texture(tSombra,vec3(s.xy+m*DISCO[i]*raio*uSombraPx,s.z-folga)); if(t<.01) return 0.; if(t>7.99&&q>float(NBUSCA)-.5) return 1.; /* só na penumbra vale a pena colher mais */ mat2 m2=mat2(m[0]*.42-m[1]*.55,m[0]*.55+m[1]*.42); for(int i=8;i<16;i++) t+=texture(tSombra,vec3(s.xy+m*DISCO[i]*raio*uSombraPx,s.z-folga)); for(int i=0;i<16;i++) t+=texture(tSombra,vec3(s.xy+m2*DISCO[i]*raio*uSombraPx,s.z-folga)); return mix(1.,t/32.,entra); }
/* no cabelo a luz atravessa um pouco: some com a espessura */
float sombraFio(vec3 s,float k){ if(max(abs(s.x-.5),abs(s.y-.5))>.49) return 1.; float a=ign(SEMENTE)*6.2832,c=cos(a),n=sin(a); mat2 m=mat2(c,n,-n,c); float t=0.; for(int i=0;i<5;i++){ float z=textureLod(tSombraZ,s.xy+m*DISCO[i*3]*5.*uSombraPx,0.).r; t+=exp(-k*max(0.,s.z-z-.0012)); } return t/5.; }
float GGX(float nh,float a){ float a2=a*a,d=nh*nh*(a2-1.)+1.; return a2/(3.14159*d*d); }
float Vis(float nl,float nv,float a){ float k=a*.5; return .25/((nl*(1.-k)+k)*(nv*(1.-k)+k)); }
/* tom de filme: ombro macio, preto levemente petróleo */
uniform float uExpo,uNeutro;
vec3 filme(vec3 c){ vec3 a=c*(c*2.51+.03),b=c*(c*2.43+.59)+.14; c=clamp(a/b,0.,1.); return mix(c,c*c*(3.-2.*c),.12); }
/* cor a cor, o pé da curva quase eleva ao quadrado a razão entre vermelho e verde: a sombra da pele e o cabelo castanho ficavam vermelhos. Pela luz inteira o tom se mantém; nos claros fica a curva por cor, que abre para o branco */
vec3 tom(vec3 c){ c=max(c,vec3(0.))*uExpo; vec3 p=filme(c); float L=dot(c,vec3(.30,.59,.11)),l=filme(vec3(L)).r; vec3 q=c*(l/max(L,1e-5)); float m=max(q.r,max(q.g,q.b)); if(m>.98) q=mix(vec3(l),q,clamp((.98-l)/max(m-l,1e-4),0.,1.)); return mix(p,q,uNeutro*mix(1.,.45,smoothstep(.05,.55,l))); }
vec3 tela(vec3 c){ c=tom(c); c=mix(vec3(dot(c,vec3(.25,.6,.15))),c,.90); return mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c)); }
vec3 sai(vec3 c){ return tela(c)+(ign(SEMENTE+7.)-.5)/255.; }`;
/* corpo inteiro: fora do mapa fino da cabeça e do peito vale um segundo mapa, que cobre da cabeça ao chão */

export const SOMBRA_LONGE = `uniform highp sampler2DShadow tSombra2; uniform sampler2D tSombraZ2;
float sombraLonge(vec3 s,float inc){ if(max(abs(s.x-.5),abs(s.y-.5))>.495) return 1.; float fo=.0009+.0016*inc,a=ign(SEMENTE)*6.2832,c=cos(a),n=sin(a); mat2 m=mat2(c,n,-n,c); float q=0.,d=0.; for(int i=0;i<8;i++){ float z=textureLod(tSombraZ2,s.xy+m*DISCO[i]*9./2048.,0.).r,e=s.z-fo-z; if(e>0.){ q+=1.; d+=e; } } if(q<.5) return 1.; float r=clamp(d/q*150.,1.6,12.)/2048.,t=0.; for(int i=0;i<12;i++) t+=texture(tSombra2,vec3(s.xy+m*DISCO[i]*r,s.z-fo)); return t/12.; }
float sombraDoCorpo(vec3 s,vec3 s2,float folga,float inc){ float b=smoothstep(.42,.48,max(abs(s.x-.5),abs(s.y-.5))); return b<=0.?sombraPele(s,folga):b>=1.?sombraLonge(s2,inc):mix(sombraPele(s,folga),sombraLonge(s2,inc),b); }`;

const Y0 = .282095, Y1 = .488603;
/** Soma de clarões largos → 4 harmônicos por cor. Cada um: [direção, cor, largura 0..1]. */

export function ambienteEmHarmonicos(cl: any, alvo: any) {
  const q = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
  for (const [d, cor, larg] of cl) {
    const t = Math.hypot(...d) || 1, I0 = 4 * Math.PI, I1 = I0 * (1 - larg) * .75;
    for (let k = 0; k < 3; k++) {
      q[k][0] += cor[k] * Y0 * I0;
      q[k][1] += cor[k] * Y1 * d[1] / t * I1;
      q[k][2] += cor[k] * Y1 * d[2] / t * I1;
      q[k][3] += cor[k] * Y1 * d[0] / t * I1;
    }
  }
  alvo[0].set(...q[0]);
  alvo[1].set(...q[1]);
  alvo[2].set(...q[2]);
}

export function esferaDeFibonacci(n: any) {
  return Array.from({ length: n }, (_, i) => {
    const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), a = i * 2.399963;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  });
}

export const uniformesDeLuz = () => ({
  uKey: { value: new T.Vector3() },
  uKeyC: { value: new T.Color() },
  uRec: { value: new T.Vector3() },
  uRecC: { value: new T.Color() },
  uRec2: { value: new T.Vector3() },
  uRec2C: { value: new T.Color() },
  uAmbR: { value: new T.Vector4() },
  uAmbG: { value: new T.Vector4() },
  uAmbB: { value: new T.Vector4() },
  tSombra: { value: null },
  tSombraZ: { value: null },
  uSombraPx: { value: 1 / 2048 },
  uSombraM: { value: new T.Matrix4() },
  uSombraM2: { value: new T.Matrix4() },
  tSombra2: { value: null },
  tSombraZ2: { value: null },
  uVida: { value: new T.Vector4(0, 0, 0, 0) },
  uCorpo: { value: new T.Vector2(1, 1) },
  uVidaS: { value: new T.Vector4(0, 0, 0, 0) },
  tBanho: { value: null },
  uBaseBanho: { value: 0 },
  uExpo: { value: 1 },
  uNeutro: { value: 1 }
});
