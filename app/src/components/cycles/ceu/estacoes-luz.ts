/** A luz da ilha das Estações: as cores de cada estação, de dia e de noite, e os desenhos do céu e do lago. As cores são lineares. */
import { NUVEM } from '@/components/arcadia/ceu';

type Tres = readonly [number, number, number];
interface Luz { alto: Tres; baixo: Tres; luz: Tres; nuvem: Tres; sombra: Tres; grama: Tres; clara: Tres; agua: Tres; reflexo: Tres; chave: Tres; cima: Tres; chao: Tres; /** Quanta luz vem do astro e quanta vem do céu. */ forca: number; difusa: number; /** Onde fica o astro, em alturas de palco, e o tamanho do Sol. */ x: number; y: number; sol: number }
export type Cor = 'alto' | 'baixo' | 'luz' | 'nuvem' | 'sombra' | 'grama' | 'clara' | 'agua' | 'reflexo' | 'chave' | 'cima' | 'chao';
export type Numero = 'forca' | 'difusa' | 'x' | 'y' | 'sol';

/** Na ordem do ano: manhã fresca, dia alto, fim de tarde e manhã clara de neve. */
export const DIAS: readonly Luz[] = [
  { alto: [.1, .24, .6], baixo: [.9, .56, .68], luz: [1, .84, .72], nuvem: [1, .86, .9], sombra: [.56, .45, .7], grama: [.09, .27, .05], clara: [.3, .52, .1], agua: [.03, .17, .3], reflexo: [.66, .66, .86], chave: [1, .9, .8], cima: [.7, .76, 1], chao: [.36, .42, .22], forca: 2.9, difusa: 1.45, x: -.37, y: .65, sol: .05 },
  { alto: [.02, .15, .5], baixo: [.3, .6, .92], luz: [1, .92, .66], nuvem: [.98, .99, 1], sombra: [.42, .6, .9], grama: [.055, .2, .035], clara: [.23, .43, .06], agua: [.01, .17, .32], reflexo: [.42, .75, .97], chave: [1, .94, .76], cima: [.56, .77, 1], chao: [.36, .42, .16], forca: 3.3, difusa: 1.3, x: -.36, y: .69, sol: .05 },
  { alto: [.09, .06, .24], baixo: [1, .42, .13], luz: [1, .62, .24], nuvem: [1, .6, .34], sombra: [.42, .19, .32], grama: [.17, .15, .035], clara: [.46, .33, .08], agua: [.05, .08, .17], reflexo: [.95, .52, .26], chave: [1, .7, .38], cima: [.68, .5, .74], chao: [.48, .27, .12], forca: 3.2, difusa: 1.2, x: -.35, y: .47, sol: .085 },
  { alto: [.12, .27, .56], baixo: [.72, .82, .94], luz: [1, .93, .82], nuvem: [.97, .98, 1], sombra: [.55, .66, .84], grama: [.14, .15, .1], clara: [.3, .3, .22], agua: [.05, .16, .3], reflexo: [.6, .8, .96], chave: [1, .92, .82], cima: [.62, .78, 1], chao: [.44, .54, .72], forca: 2.1, difusa: 1.25, x: -.36, y: .62, sol: .045 },
];
/** E de noite: lilás, azul profundo, ameixa e aurora. */
export const NOITES: readonly Luz[] = [
  { alto: [.012, .016, .075], baixo: [.12, .085, .25], luz: [.74, .8, 1], nuvem: [.3, .24, .46], sombra: [.07, .055, .17], grama: [.05, .16, .08], clara: [.16, .33, .14], agua: [.015, .06, .16], reflexo: [.34, .38, .7], chave: [.66, .74, 1], cima: [.38, .42, .92], chao: [.16, .18, .26], forca: 1.55, difusa: 1.2, x: -.36, y: .68, sol: .05 },
  { alto: [.005, .016, .065], baixo: [.035, .12, .27], luz: [.76, .85, 1], nuvem: [.13, .23, .42], sombra: [.03, .065, .17], grama: [.035, .14, .06], clara: [.13, .3, .1], agua: [.01, .07, .17], reflexo: [.26, .5, .78], chave: [.66, .8, 1], cima: [.32, .5, .98], chao: [.12, .2, .2], forca: 1.55, difusa: 1.2, x: -.36, y: .69, sol: .05 },
  { alto: [.014, .009, .055], baixo: [.17, .055, .13], luz: [1, .86, .7], nuvem: [.3, .15, .28], sombra: [.06, .03, .11], grama: [.1, .095, .045], clara: [.27, .22, .08], agua: [.02, .035, .11], reflexo: [.46, .34, .54], chave: [.78, .76, 1], cima: [.42, .38, .86], chao: [.24, .16, .18], forca: 1.5, difusa: 1.2, x: -.36, y: .67, sol: .05 },
  { alto: [.004, .012, .046], baixo: [.028, .085, .22], luz: [.7, .84, 1], nuvem: [.12, .2, .42], sombra: [.03, .06, .17], grama: [.14, .15, .1], clara: [.3, .3, .22], agua: [.02, .07, .16], reflexo: [.2, .42, .62], chave: [.62, .76, 1], cima: [.3, .46, .9], chao: [.16, .22, .42], forca: 1.75, difusa: 1.25, x: -.36, y: .68, sol: .05 },
];
/** O Sol na linha do horizonte: entra por cima das outras cores ao nascer e ao se pôr. */
export const POENTE = { alto: [.045, .05, .2], baixo: [1, .36, .12], luz: [1, .58, .24], nuvem: [1, .5, .36], sombra: [.3, .14, .32], reflexo: [.95, .48, .3], chave: [1, .66, .4], cima: [.55, .46, .82] } as const satisfies Partial<Record<Cor, Tres>>;

/**
 * O céu. `p.y` vai de 0 a 1 no palco e passa de 1 atrás do cabeçalho, onde o azul fecha para o nome da página se ler. De dia, o Sol com a coroa; de noite,
 * estrelas, a Via Láctea (ou a aurora, no inverno) e a Lua com a fase da data. Um desce enquanto o outro sobe.
 */
export const CEU_F = `uniform float uT,uLargo,uEscala,uPe,uDia,uAurora,uVolta,uLado,uLua,uRaio; uniform vec3 uAlto,uBaixo,uLuz,uNuvem,uSombra; uniform vec2 uSolEm,uLuaEm; varying vec2 vU; ${NUVEM}
float mancha(vec2 p,vec2 c,float r){ return smoothstep(r*1.15,r*.4,length(p-c)); }
void main(){ vec2 p=vec2((vU.x-.5)*uLargo,vU.y*uEscala), sol=uSolEm*vec2(uLargo,1.), lua=uLuaEm*vec2(uLargo,1.); float noite=1.-uDia, d=length(p-sol), m=length(p-lua)/.052, claro=.5-.5*cos(uVolta); vec3 c=mix(uBaixo,uAlto,smoothstep(.1,.98,p.y));
 if(noite>.01){
  for(int k=0;k<2;k++){ float fk=float(k); vec2 g=p*mix(46.,17.,fk)+fk*31.; vec2 i=floor(g); float n=h(i), f=h(i+5.); vec2 e=fract(g)-.5-(vec2(h(i+3.),h(i+8.))-.5)*.6; c+=mix(vec3(.7,.83,1.),vec3(1.,.88,.7),f)*step(mix(.86,.92,fk),n)*(exp(-dot(e,e)*mix(150.,520.,fk))*mix(.3+.7*f*f,1.,fk)+exp(-dot(e,e)*60.)*.1*fk)*(.6+.4*sin(uT*(1.+n*3.)+n*90.))*noite*smoothstep(.2,.55,p.y)*mix(1.,.4,smoothstep(.94,1.06,p.y)); }
  float faixa=exp(-pow((p.x*.6+p.y-.98)*2.9,2.)), po=fb(p*3.6+2.), pe=fb(p*13.+7.); c+=(mix(vec3(.05,.09,.27),vec3(.2,.17,.36),smoothstep(.45,.75,po))*smoothstep(.3,.75,po)+vec3(.5,.58,.8)*pow(pe,6.)*1.1)*faixa*noite*(1.-uAurora)*.62;
  if(uAurora>.01){ float base=.6+.09*sin(p.x*3.2+uT*.13)+.05*sin(p.x*7.5-uT*.21), alto=p.y-base, prega=fb(vec2(p.x*7.+fb(vec2(p.x*3.,uT*.06))*3.,uT*.09)); c+=mix(vec3(.05,.72,.4),vec3(.34,.2,.8),smoothstep(.02,.34,alto))*(.25+.95*prega)*smoothstep(-.035,.03,alto)*exp(-max(alto,0.)*4.2)*uAurora*.72; }
 }
 if(uDia>.01){ float q=d/uRaio, a=atan(p.y-sol.y,p.x-sol.x), fora=max(0.,q-.8), raios=.84+.16*sin(a*9.+uT*.2)*sin(a*5.-uT*.13); c+=uLuz*(exp(-fora*1.15)*.75+exp(-fora*.34)*.34*raios)*uDia; c=mix(c,mix(uLuz,vec3(1.,.99,.95),.78),smoothstep(1.1,.78,q)*uDia); }
 if(uLua>.01){ vec2 s=(p-lua)/.052; float r2=min(1.,dot(s,s)); vec3 n=vec3(s,sqrt(1.-r2)); float aceso=smoothstep(-.12,.05,dot(n,vec3(sin(uVolta)*uLado,0.,-cos(uVolta)))), disco=smoothstep(1.05,.97,m), fora=max(0.,m-1.);
  c+=vec3(.5,.64,1.)*(exp(-fora*1.3)*.3+exp(-fora*.36)*.16)*claro*uLua*(1.-disco); if(disco>.001) { vec2 o=s*uLado+(fb(s*4.+9.)-.5)*.3; float mar=mancha(o,vec2(-.32,.4),.3)+mancha(o,vec2(.22,.42),.2)+mancha(o,vec2(.42,.12),.24)+mancha(o,vec2(.76,.26),.11)+mancha(o,vec2(-.62,.12),.34)+mancha(o,vec2(-.26,-.3),.26)+mancha(o,vec2(.62,-.16),.16); c=mix(c,mix(vec3(1.,.97,.89),vec3(.56,.58,.64),min(1.,mar)*.78)*(aceso*1.02+.035)*(.78+.22*n.z),disco*uLua); } }
 vec2 v=vec2(p.x*2.5+uT*.014+4.,p.y*5.2); float nv=fb(v+fb(v*1.4)*.5), alem=fb(v+vec2(-.09,.13)+fb(v*1.4+vec2(-.09,.13))*.5), cheia=smoothstep(.47,.72,nv)*smoothstep(1.08,.6,p.y); c=mix(c,mix(uSombra,uNuvem,clamp(.5+(nv-alem)*4.,0.,1.))+uLuz*exp(-d*4.5)*.4*uDia,cheia*mix(.3,.74,uDia));
 c=mix(c,vec3(.0085,.0175,.05),smoothstep(.74,1.02,p.y)*mix(.45,.95,uDia));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 gl_FragColor*=smoothstep(0.,uPe,vU.y);
}`;

export const AGUA_V = 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
/** O lago: `uOnda` traz onde ele foi tocado e há quanto tempo. No inverno ele é gelo. */
export const AGUA_F = `uniform float uT,uDia; uniform vec4 uW; uniform vec3 uAgua,uReflexo,uOnda; varying vec3 vP; ${NUVEM}
void main(){ vec2 p=vP.xz; float o=length(p-uOnda.xy)-uOnda.z*.24, anel=sin(o*105.)*exp(-abs(o)*30.)*exp(-uOnda.z*1.9); p+=normalize(p-uOnda.xy+1e-4)*anel*.012*(1.-uW.w);
 float n=fb(p*vec2(7.,13.)+vec2(uT*.1,uT*.06)), m=fb(p*vec2(15.,30.)-vec2(uT*.13,0.)); vec3 c=mix(uAgua,uReflexo,smoothstep(.3,.85,n*.65+m*.4)*.55+.1); c+=mix(vec3(.6,.74,1.),vec3(1.,.96,.88),uDia)*pow(smoothstep(.62,.88,m*.7+n*.4),2.)*.8*(1.-uW.w); c+=uReflexo*anel*.8*(1.-uW.w);
 float risco=abs(fb(p*6.+3.)-.47); vec3 gelo=mix(vec3(.3,.48,.72),vec3(.66,.82,.96),fb(p*5.+9.))+smoothstep(.022,0.,risco)*.22; gelo=mix(gelo,vec3(.84,.91,1.),smoothstep(.5,.66,fb(p*9.+20.))*.7)*mix(.6,1.,uDia)+vec3(.5,.8,1.)*max(0.,anel)*.5; c=mix(c,gelo,uW.w); gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
