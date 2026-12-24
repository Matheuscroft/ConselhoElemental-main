/**
 * A cena da entrada com vida, em WebGL puro, sem biblioteca: a galáxia gira com o miolo mais rápido que a beira; o mago
 * respira, pisca e olha; os quatro cristais flutuam, correm por dentro e acendem a capa dele pelo relevo. As imagens são
 * as mesmas da cena parada, e os lugares vêm medidos da tela: ela entra por cima da parada sem nada sair do lugar. Sem
 * WebGL, a cena parada continua.
 */
import { CHEGADA_S, CRISTAIS, DISCO, horaDoAltar, luzDaChegada, NO_COLO, VOLTA_S } from '@/lib/sanctuary/altar';
import type { ElementId } from '@/types';

/** Onde a pintura caiu na tela: a caixa e a figura em pixels de CSS, `u` o tamanho de uma unidade, e os cristais em unidades. */
export interface MedidaDoAltar {
  readonly largura: number; readonly altura: number;
  readonly x: number; readonly y: number; readonly u: number;
  readonly cristais: ReadonlyArray<{ readonly x: number; readonly y: number }>;
}
export interface AltarVivo {
  tamanho(medida: MedidaDoAltar): void;
  /** O elemento em destaque, ou nenhum. */
  foco(elemento: ElementId | null): void;
  /** Um toque num cristal: abre um anel de luz ali. */
  tocar(elemento: ElementId): void;
  /** Para onde a mão levou a cena, de -1 a 1. */
  olhar(x: number, y: number): void;
  /** Liga ou descansa o laço. */
  correr(ligado: boolean): void;
  desmontar(): void;
}
export interface ImagensDoAltar { readonly galaxia: TexImageSource; readonly mago: TexImageSource; readonly cristais: TexImageSource; readonly relevo: TexImageSource }
export interface OpcoesDoAltar {
  /** Começa no escuro e acende um a um; sem isto a cena já chega acesa. */
  readonly chegada: boolean;
  /** O cristal escolhido vem para entre as mãos; sem isto ele só cresce onde está. */
  readonly aoColo: boolean;
  readonly aoPerder: () => void;
}

/** A luz de cada elemento. */
const COR: Readonly<Record<ElementId, readonly [number, number, number]>> = { terra: [0.36, 0.95, 0.38], ar: [1, 0.88, 0.68], agua: [0.3, 0.74, 1], fogo: [1, 0.44, 0.14] };
/** O vaivém de cada cristal, em segundos: os mesmos `--passo` da folha. */
const PASSO: Readonly<Record<ElementId, number>> = { terra: 3, fogo: 3.6, ar: 4, agua: 4.5 };

const RUIDO = 'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture2D(N,(i+f+.5)/64.).r;}';
const CENA_V = 'attribute vec2 a;uniform vec2 S;uniform vec3 O;varying vec2 v;void main(){v=(vec2(a.x*.5+.5,.5-a.y*.5)*S-O.xy)/O.z;gl_Position=vec4(a,0.,1.);}';
const giro = (DISCO.giro * Math.PI) / 180;
const CENA_F = `
precision highp float;
varying vec2 v;
uniform sampler2D G,W,R,N;
uniform float T,H,L,F;
uniform vec2 D,P[4];
uniform vec3 K[4],C,Y;
uniform vec4 Z,E;
const vec3 noite=vec3(.0275,.0431,.0706);
${RUIDO}
vec3 ceu(vec2 q,float a){float s=sin(a),c=cos(a);return texture2D(G,vec2(c*q.x+s*q.y,c*q.y-s*q.x)/${(DISCO.raio * 2).toFixed(1)}+.5).rgb;}
void main(){
  // O toque: um anel que abre e entorta a cena por onde passa.
  vec2 dt=v-Z.xy;float rt=length(dt),anel=Z.w*(1.-Z.z)*exp(-pow((rt-30.-Z.z*340.)/(14.+36.*Z.z),2.));
  vec2 p=v-dt/max(rt,1.)*anel*11.;

  // A galáxia: um disco deitado. Duas fases do mesmo giro se alternam, e o miolo corre sem nunca se enrolar.
  vec2 d=p-vec2(${DISCO.x.toFixed(1)},${DISCO.y.toFixed(1)})+D*14.;
  d=vec2(d.x*${Math.cos(giro).toFixed(5)}+d.y*${Math.sin(giro).toFixed(5)},d.y*${Math.cos(giro).toFixed(5)}-d.x*${Math.sin(giro).toFixed(5)});d.y/=${DISCO.achata};
  float r=length(d)/${DISCO.raio.toFixed(1)};vec3 g=vec3(0.);
  if(r<1.){
    float k=.42/(.25+r*2.6),f1=fract(T/22.),f2=fract(f1+.5);
    g=max(mix(ceu(d,H+k*(f1-.5)),ceu(d,H+k*(f2-.5)),abs(f1*2.-1.))-noite,0.);
    g*=1.+.10*sin(T*.62)*smoothstep(.55,0.,r);
    g=mix(g,dot(g,vec3(.35,.4,.25))*(C*1.35+.12),F*.62)*(1.+F*.10);
  }
  vec2 ks=p/46.;vec4 e4=texture2D(N,(floor(ks)+.5)/64.);
  g+=vec3(.85,.91,1.)*step(.80,e4.z)*smoothstep(.055,0.,length(fract(ks)-.5-(e4.xy-.5)*.7))*pow(.5+.5*sin(T*(.5+e4.w*1.9)+e4.x*40.),2.)*(.9-.5*smoothstep(.9,.3,r))*smoothstep(960.,760.,p.y);

  // O mago: o peito enche, a cabeça acompanha a mão com o rosto à frente, a ponta do chapéu balança.
  vec2 w=p-vec2(0.,70.);float ar=sin(T*1.05),cab=smoothstep(640.,500.,w.y),b=exp(-dot((w-vec2(513.,390.))/vec2(150.,170.),(w-vec2(513.,390.))/vec2(150.,170.)));
  w.y+=ar*2.6*smoothstep(980.,560.,w.y);
  w.x-=(w.x-512.)*ar*.0045*smoothstep(520.,680.,w.y)*smoothstep(980.,760.,w.y);
  w-=vec2(D.x*(3.+cab*(5.+10.*b))+sin(T*.47)*cab*(1.2+1.4*b),D.y*(1.5+cab*(2.+6.*b)));
  float ponta=max(0.,(250.-w.y)/230.);w.x+=sin(T*.9+.6)*ponta*ponta*8.;
  // O sorriso: a sobrancelha sobe por dentro, o bigode levanta nas pontas e a bochecha acompanha.
  float ox=abs(w.x-513.25);vec2 s1=vec2(ox-20.,w.y-324.)/vec2(26.,15.),s2=vec2(ox-60.,w.y-450.)/vec2(33.,20.),s3=vec2(ox-62.,w.y-404.)/vec2(32.,25.);
  w.y+=E.w*(6.*exp(-dot(s1,s1))+6.*exp(-dot(s2,s2))+2.6*exp(-dot(s3,s3)));
  // Os olhos: a íris anda dentro da abertura, e a pele da pálpebra desce sobre ela.
  if(ox>24.&&ox<78.&&w.y>322.&&w.y<378.){
    float s=clamp((ox-26.3)/48.,0.,1.),a=pow(s,.85),q=pow(s,1.15),U=357.-4.5*s-56.*a*(1.-a),B=357.-4.5*s+21.*q*(1.-q),J=mix(U,B-.5,E.z),I=U-7.;
    if(w.y>I&&w.y<J)w.y=I+(w.y-I)*(U-I)/(J-I);
    else if(w.y>=J)w-=E.xy*smoothstep(0.,4.,w.y-U)*smoothstep(0.,4.,B-w.y)*smoothstep(0.,.16,s)*smoothstep(1.,.84,s);
  }
  vec2 t=w/vec2(1024.,992.);
  vec4 m=texture2D(W,t)*step(0.,t.x)*step(t.x,1.)*step(0.,t.y)*step(t.y,1.);
  vec3 c=vec3(0.);
  if(m.a>.004){
    vec3 e=texture2D(R,t).rgb,no=vec3(e.xy*2.-1.,0.);no.z=sqrt(max(.08,1.-dot(no.xy,no.xy)));
    // A luz de cada cristal bate no relevo: o pano só brilha onde olha para ela.
    vec3 jo=vec3(0.);
    for(int i=0;i<4;i++){vec3 l=vec3(P[i]-v,120.);float q=dot(l,l),x=max(0.,dot(no,l)/sqrt(q));jo+=K[i]*(x+.6*x*x*x*x)/(1.+q/30000.);}
    float lu=dot(m.rgb,vec3(.35,.45,.2));
    c=m.rgb*(L*.97+jo*(1.3-1.05*L))+jo*(m.a*.012+lu*.34)*(1.15-.9*L);
    // O chapéu guarda um pedaço do céu: a nebulosa passa e as estrelas piscam.
    float ch=e.b*m.a;
    if(ch>.02){
      vec3 ne=max(texture2D(G,vec2(.5)+(w-vec2(512.,250.))*mat2(.8,.6,-.6,.8)/1500.+vec2(sin(T*.05),cos(T*.043))*.16).rgb-noite,0.);
      vec2 kc=w/vec2(30.,30.);vec4 ec=texture2D(N,(floor(kc)+.5)/64.);
      float es=step(.70,ec.z)*smoothstep(.13,0.,length(fract(kc)-.5-(ec.xy-.5)*.6))*pow(.5+.5*sin(T*(.9+ec.w*2.2)+ec.x*40.),3.);
      c+=ch*L*(ne*.15*(.6+.4*sin(T*.4))+vec3(.86,.93,1.)*es*.9);
    }
    // As runas e o broche pulsam do centro para as mãos, na cor do elemento escolhido.
    float ci=smoothstep(.10,.42,min(m.g,m.b)-m.r)*smoothstep(620.,690.,w.y),pw=.5+.5*sin(T*1.9-abs(w.x-512.)*.014);
    c=mix(c,lu*C*(2.2-.6*C.b),ci*F*.85);c+=ci*(m.rgb*(1.-F)+lu*C*(1.9-.9*C.b)*F)*(.62*pw*pw)*max(L,.25);
  }
  // Sem luz ele é a própria noite: não há recorte, há alguém que a luz vai achando.
  c+=noite*m.a*max(0.,1.-L*1.6)+(noite+g*L)*(1.-m.a);
  c+=Y*anel*.55+Y*Z.w*(1.-Z.z)*(1.-Z.z)*exp(-rt*rt/9000.)*.45;
  c+=(texture2D(N,gl_FragCoord.xy/64.).g-.5)/170.;
  gl_FragColor=vec4(c,1.);
}`;

/** Um cristal: o quadro dele na tira, o que corre por dentro, o brilho que passa nas facetas e o halo. */
const CRISTAL_V = `
precision highp float;
attribute vec3 a;
uniform vec2 S;uniform vec3 O,K[4];uniform vec4 Q[4];
varying vec2 l;varying vec3 k;varying vec2 i;
void main(){
  int j=int(a.z);vec4 q=Q[j];l=a.xy*210.;k=K[j];i=vec2(a.z,q.w);
  vec2 p=((q.xy+l*q.z)*O.z+O.xy)/S;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);
}`;
const CRISTAL_F = `
precision highp float;
varying vec2 l;varying vec3 k;varying vec2 i;
uniform sampler2D A,N;uniform float T;
${RUIDO}
vec4 quadro(vec2 u){return texture2D(A,vec2((clamp(u.x,.004,.996)+i.x)*.25,u.y));}
void main(){
  vec2 q=l/vec2(178.,222.5),u=clamp(q+.5,0.,1.);float acesa=min(1.,i.y*2.);vec4 s=quadro(u);
  float h=max(0.,1.-length(l/vec2(205.,200.)));vec3 c=k*h*h*(.40+.10*sin(T*1.7+i.x*2.1));float al=0.;
  if(abs(q.x)<.5&&abs(q.y)<.5){
    float dentro=smoothstep(.47,.20,length(q*vec2(1.12,1.))),ritmo=.22;vec2 fl;
    if(i.x<.5)fl=vec2(n(u*7.+T*.13)-.5,n(u*7.+9.-T*.11)-.5)*.04;
    else if(i.x<1.5){fl=vec2(-q.y,q.x)*.13;ritmo=.26;}
    else if(i.x<2.5){fl=vec2(-q.y,q.x*.8)*.11+vec2(sin(u.y*9.+T*1.1),0.)*.022;ritmo=.22;}
    else{fl=vec2((n(vec2(u.x*6.,u.y*5.+T*1.1))-.5)*.10,-.15);ritmo=.62;}
    float f1=fract(T*ritmo),f2=fract(f1+.5);
    vec3 m=mix(quadro(u-fl*(f1-.5)*dentro).rgb,quadro(u-fl*(f2-.5)*dentro).rgb,abs(f1*2.-1.));
    m=mix(s.rgb,m,dentro);al=s.a*acesa;
    float lu=dot(m,vec3(.35,.45,.2)),x=q.x*.8+q.y*.6-(fract(T*.13+i.x*.29)*4.2-1.6);
    // Mais luz levanta a sombra e poupa o que já é claro: o cristal acende sem estourar. O do ar, quase branco, levanta bem menos.
    float sobe=max(0.,i.y-1.)*(abs(i.x-1.)<.5?.12:.75);
    m*=(min(1.,.5+.5*i.y)+sobe*(1.-lu))*(1.+(.10+.10*dentro)*sin(T*1.35+i.x*1.9));
    m+=(k*.2+.5)*exp(-x*x*260.)*(.10+lu*(1.-lu*.6))*s.a*min(1.,i.y)+k*lu*(1.-lu)*sobe*.93;
    c=c*(1.-s.a*.82)+m*acesa;
  }
  gl_FragColor=vec4(c,al);
}`;

/** As faíscas: brasas que sobem, gotas em volta, vaga-lumes, fios de vento, e a luz que vai das mãos ao cristal escolhido. */
const FAISCA_V = `
precision highp float;
attribute vec4 s;
uniform float T,F,X;uniform vec2 S;uniform vec3 O,C,K[4];uniform vec4 Q[4];
varying vec4 c;
vec2 curva(vec2 a,vec2 b,vec2 d,float t){return mix(mix(a,b,t),mix(b,d,t),t);}
void main(){
  float t=fract(T*(.10+s.z*.11)+s.y),som=sin(3.1416*t),px=2.+s.w*2.4,forca;vec2 p;vec3 cor;
  if(s.x<.5){vec4 q=Q[0];float a=6.283*s.y+T*(.16+.2*s.z);p=q.xy+q.z*(vec2(cos(a)*1.05,sin(a*1.3+s.w*6.)*.95)*(70.+60.*s.w));cor=vec3(.66,1.,.42);forca=K[0].g*(.25+.75*pow(.5+.5*sin(T*(1.1+s.z)+s.w*30.),2.));}
  else if(s.x<1.5){vec4 q=Q[1];float a=6.283*s.y+T*(1.3+.8*s.z);p=q.xy+q.z*(vec2(cos(a),sin(a)*.24-cos(a)*.10)*(85.+50.*s.w)+vec2(0.,(s.w-.5)*150.));cor=vec3(1.,.93,.80);forca=K[1].r*(.32+.32*sin(a));px*=.8;}
  else if(s.x<2.5){vec4 q=Q[2];float a=6.283*s.y+T*(.45+.4*s.z);p=q.xy+q.z*(vec2(cos(a),sin(a)*.34)*(88.+46.*s.w)+vec2(0.,30.*sin(a*.5+s.z*6.)));cor=vec3(.60,.90,1.);forca=K[2].b*(.42+.42*sin(a+T*.6));px*=.95;}
  else if(s.x<3.5){vec4 q=Q[3];p=q.xy+q.z*vec2((s.z-.5)*78.+sin(t*6.+s.w*6.28)*15.,34.-t*(150.+110.*s.w));cor=mix(vec3(1.,.74,.32),vec3(1.,.28,.07),t);forca=K[3].r*1.15*pow(1.-t,1.2)*min(1.,t*9.)*(.6+.4*sin(T*9.+s.y*40.));}
  else{
    // Das duas mãos para o cristal que está entre elas; em repouso, um fio fraco de cada cristal até o broche.
    float lado=s.w<.5?-1.:1.;int j=int(floor(s.w*3.999));vec4 q=Q[j];t=fract(T*(.22+.12*s.z)+s.y);som=sin(3.1416*t);
    vec2 mao=vec2(512.+lado*(268.+34.*sin(s.z*40.)),812.+30.*cos(s.z*31.)),alvo=vec2(512.,${NO_COLO.y}.);
    vec2 fio=curva(q.xy,mix(q.xy,vec2(512.,766.),.5)+vec2(0.,46.),vec2(512.,766.),t),feixe=curva(mao,mix(mao,alvo,.45)+vec2(0.,(s.y-.5)*230.),alvo,t);
    p=mix(fio,feixe,step(.02,F))+vec2(sin(t*19.+s.z*6.),cos(t*15.+s.z*9.))*4.;
    cor=mix(K[j]*.8+.15,C*.9+.2,step(.02,F));forca=som*mix(.42*step(.5,s.z),F*1.05,step(.02,F));px=1.8+s.z*2.;
  }
  c=vec4(cor,forca);p=(p*O.z+O.xy)/S;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);gl_PointSize=px*X;
}`;
const FAISCA_F = 'precision mediump float;varying vec4 c;void main(){float d=1.-min(1.,length(gl_PointCoord-.5)*2.);gl_FragColor=vec4(c.rgb*max(0.,c.a)*(d*d*.75+pow(d,5.)*.9),0.);}';
const FAISCAS: ReadonlyArray<readonly [tipo: number, quantas: number]> = [[0, 16], [1, 18], [2, 16], [3, 30], [4, 44]];

/** Traz as imagens da cena enquanto a pessoa ainda está nas perguntas: quando ela chega aqui, tudo acende sem espera. */
export function aquecerAltar(): void {
  for (const [nome, tipo] of [['galaxia-v1.avif', 'avif'], ['mago-v1.avif', 'avif'], ['cristais-v1.avif', 'avif'], ['relevo-v1.webp', 'webp']]) {
    const href = `/sanctuary/altar/${nome}`;
    if (document.head.querySelector(`link[href="${href}"]`)) continue;
    document.head.append(Object.assign(document.createElement('link'), { rel: 'preload', as: 'image', type: `image/${tipo}`, href }));
  }
}

/** Um sorteio que dá sempre o mesmo céu. */
function sorteio(semente: number) {
  let e = semente >>> 0;
  return () => { e = (e + 0x6d2b79f5) >>> 0; let t = Math.imul(e ^ (e >>> 15), 1 | e); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296; };
}

function programa(gl: WebGLRenderingContext, vertice: string, fragmento: string): WebGLProgram | null {
  const p = gl.createProgram();
  for (const [tipo, fonte] of [[gl.VERTEX_SHADER, vertice], [gl.FRAGMENT_SHADER, fragmento]] as const) {
    const s = gl.createShader(tipo);
    if (!s) return null;
    gl.shaderSource(s, fonte); gl.compileShader(s); gl.attachShader(p, s); gl.deleteShader(s);
  }
  gl.linkProgram(p);
  if (gl.getProgramParameter(p, gl.LINK_STATUS)) return p;
  if (import.meta.env?.DEV) console.warn('altar', gl.getProgramInfoLog(p), ...(gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)));
  return null;
}

/** Um valor que corre para o alvo com peso e um fio de balanço, como coisa que flutua. */
function mola(valor: number, forca = 62, freio = 13) {
  let passo = 0;
  return {
    valor,
    rumo(alvo: number, dt: number) { for (let falta = dt; falta > 0; falta -= 0.012) { const h = Math.min(falta, 0.012); passo += ((alvo - this.valor) * forca - passo * freio) * h; this.valor += passo * h; } },
  };
}

const PISCADA_S = 0.26;
/** A pálpebra ao longo de uma piscada: fecha depressa e abre mais devagar. */
const palpebra = (t: number): number => (t < 0 || t > PISCADA_S ? 0 : t < 0.08 ? t / 0.08 : t < 0.11 ? 1 : 1 - (t - 0.11) / (PISCADA_S - 0.11));

/** Monta a cena no `canvas` dado. Devolve `null` quando o aparelho não desenha, e quem chamou fica com a cena parada. */
export function montarAltar(tela: HTMLCanvasElement, imagens: ImagensDoAltar, { chegada, aoColo, aoPerder }: OpcoesDoAltar): AltarVivo | null {
  const pedido: WebGLContextAttributes = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true };
  const gl2 = tela.getContext('webgl2', pedido);
  const gl = (gl2 ?? tela.getContext('webgl', pedido)) as WebGLRenderingContext | null;
  if (!gl) return null;
  const cena = programa(gl, CENA_V, CENA_F), cristal = programa(gl, CRISTAL_V, CRISTAL_F), faisca = programa(gl, FAISCA_V, FAISCA_F);
  if (!cena || !cristal || !faisca) return null;

  const textura = (unidade: number, fonte: TexImageSource | Uint8Array, detalhe: boolean) => {
    gl.activeTexture(gl.TEXTURE0 + unidade); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    const solta = fonte instanceof Uint8Array;
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !solta);
    if (solta) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 64, 64, 0, gl.RGBA, gl.UNSIGNED_BYTE, fonte);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fonte);
    const beira = solta ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, beira); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, beira);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const longe = detalhe && gl2 !== null;
    if (longe) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, longe ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  };
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  const sorte = sorteio(20_261_224), ruido = new Uint8Array(64 * 64 * 4).map(() => Math.floor(sorte() * 256));
  textura(0, imagens.galaxia, false); textura(1, imagens.mago, true); textura(2, imagens.relevo, false); textura(3, ruido, false); textura(4, imagens.cristais, true);

  const guardar = (dados: Float32Array) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, dados, gl.STATIC_DRAW); return b; };
  const sementes = new Float32Array(FAISCAS.flatMap(([tipo, quantas]) => Array.from({ length: quantas }, () => [tipo, sorte(), sorte(), sorte()]).flat()));
  const quadro = guardar(new Float32Array([-1, -1, 3, -1, -1, 3])), pontos = guardar(sementes);
  const quinas = guardar(new Float32Array(CRISTAIS.flatMap((_, i) => [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].flatMap(([x, y]) => [x, y, i]))));
  const U = (p: WebGLProgram, nomes: string) => Object.fromEntries([...nomes].map((n) => [n, gl.getUniformLocation(p, n)])) as Record<string, WebGLUniformLocation | null>;
  const uc = U(cena, 'GWRNTHLFDPKCEYZSO'), ug = U(cristal, 'ANTSOKQ'), uf = U(faisca, 'TFXSOCKQ');
  const ac = gl.getAttribLocation(cena, 'a'), ag = gl.getAttribLocation(cristal, 'a'), af = gl.getAttribLocation(faisca, 's');
  gl.useProgram(cena); gl.uniform1i(uc.G, 0); gl.uniform1i(uc.W, 1); gl.uniform1i(uc.R, 2); gl.uniform1i(uc.N, 3);
  gl.useProgram(cristal); gl.uniform1i(ug.A, 4); gl.uniform1i(ug.N, 3);
  gl.disable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let onde: MedidaDoAltar | null = null, densidade = 1, folga = 1, vivo = true, ligado = false, pedidoDeQuadro = 0, anterior = 0, lentos = 0, contados = 0;
  let tempo = horaDoAltar(), partida = 0, chegou = chegada ? 0 : CHEGADA_S, luz = chegada ? 0 : 1, focado: ElementId | null = null, fechado = chegada ? 1 : 0;
  const pedras = CRISTAIS.map(() => ({ dx: mola(0), dy: mola(0), escala: mola(1), luz: mola(chegada ? 0 : 1, 90, 17) }));
  const Q = new Float32Array(16), P = new Float32Array(8), K = new Float32Array(12), tom = [...COR.ar] as [number, number, number];
  const olho = [0, 0], mira = [0, 0], vista = [0, 0], desvio = { x: 0, y: 0, ate: 0 }, salto = { x: 0, y: 0, ate: 0 };
  const sorriso = mola(chegada ? 0 : 0.55, 40, 11);
  let foco01 = 0, pisca = tempo + 1.6, alegre = 0;
  const eco = { x: 0, y: 0, idade: 1, cor: COR.ar };

  const medir = () => {
    if (!onde) return;
    // O mago tem 1024 de largura: mais ponto que isso não mostra mais nada.
    densidade = Math.min(globalThis.devicePixelRatio || 1, 2, Math.max(1, 1.15 / onde.u)) * folga;
    const l = Math.max(1, Math.round(onde.largura * densidade)), a = Math.max(1, Math.round(onde.altura * densidade));
    if (tela.width !== l || tela.height !== a) { tela.width = l; tela.height = a; }
  };

  const desenhar = () => {
    if (!onde) return;
    const { largura, altura, x, y, u, cristais } = onde, dx = olho[0], dy = olho[1];
    CRISTAIS.forEach((id, i) => {
      const p = pedras[i], lugar = cristais[i], boia = -Math.cos((Math.PI * tempo) / PASSO[id]) * 7.1 * p.escala.valor;
      const chama = id === 'fogo' ? 0.93 + 0.1 * Math.sin(tempo * 7.3) * Math.sin(tempo * 4.1) + 0.05 * Math.sin(tempo * 17) : 1, l = Math.max(0, p.luz.valor) * chama;
      const cx = lugar.x + p.dx.valor + dx * 15, cy = lugar.y + p.dy.valor + boia + dy * 9;
      Q.set([cx, cy, p.escala.valor, l], i * 4); P.set([cx, cy], i * 2); K.set(COR[id].map((v) => v * l), i * 3);
    });
    gl.viewport(0, 0, tela.width, tela.height);
    gl.useProgram(cena); gl.disable(gl.BLEND);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadro); gl.enableVertexAttribArray(ac); gl.vertexAttribPointer(ac, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(uc.S, largura, altura); gl.uniform3f(uc.O, x, y, u);
    gl.uniform1f(uc.T, tempo); gl.uniform1f(uc.H, (tempo % VOLTA_S) / VOLTA_S * Math.PI * 2); gl.uniform1f(uc.L, luz); gl.uniform1f(uc.F, foco01); gl.uniform2f(uc.D, dx, dy);
    gl.uniform2fv(uc.P, P); gl.uniform3fv(uc.K, K); gl.uniform3f(uc.C, tom[0], tom[1], tom[2]); gl.uniform4f(uc.E, vista[0], vista[1], fechado, sorriso.valor);
    gl.uniform4f(uc.Z, eco.x, eco.y, eco.idade, eco.idade < 1 ? 1 : 0); gl.uniform3f(uc.Y, eco.cor[0], eco.cor[1], eco.cor[2]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND);
    gl.useProgram(cristal); gl.bindBuffer(gl.ARRAY_BUFFER, quinas); gl.enableVertexAttribArray(ag); gl.vertexAttribPointer(ag, 3, gl.FLOAT, false, 0, 0);
    gl.uniform2f(ug.S, largura, altura); gl.uniform3f(ug.O, x, y, u); gl.uniform1f(ug.T, tempo); gl.uniform4fv(ug.Q, Q); gl.uniform3fv(ug.K, K);
    // O maior por último: é ele que está mais perto.
    [0, 1, 2, 3].sort((a, b) => pedras[a].escala.valor - pedras[b].escala.valor).forEach((i) => gl.drawArrays(gl.TRIANGLES, i * 6, 6));
    gl.useProgram(faisca); gl.bindBuffer(gl.ARRAY_BUFFER, pontos); gl.enableVertexAttribArray(af); gl.vertexAttribPointer(af, 4, gl.FLOAT, false, 0, 0);
    gl.uniform2f(uf.S, largura, altura); gl.uniform3f(uf.O, x, y, u); gl.uniform1f(uf.T, tempo); gl.uniform1f(uf.F, aoColo ? foco01 : 0); gl.uniform1f(uf.X, densidade * Math.max(0.8, u / 0.46));
    gl.uniform3f(uf.C, tom[0], tom[1], tom[2]); gl.uniform4fv(uf.Q, Q); gl.uniform3fv(uf.K, K);
    gl.drawArrays(gl.POINTS, 0, sementes.length / 4);
  };

  const rumo = (de: number, para: number, meia: number, dt: number) => para + (de - para) * Math.pow(0.5, dt / meia);
  const passo = (agora: number) => {
    pedidoDeQuadro = 0;
    if (!vivo || !ligado) return;
    // O relógio é o da parede, o mesmo da cena parada: a galáxia continua de onde a outra tela a deixou. Ele volta a zero de
    // hora em hora, então o que estava marcado para daqui a pouco (piscar, olhar, sorrir) anda junto com o pulo.
    if (!anterior) { const pulo = horaDoAltar() - tempo; partida = agora; tempo += pulo; pisca += pulo; alegre += pulo; salto.ate += pulo; desvio.ate += pulo; }
    const bruto = anterior ? agora - anterior : 16, dt = Math.min(bruto, 60) / 1000;
    tempo += (agora - (anterior || partida)) / 1000; anterior = agora;
    // Aparelho que não acompanha ganha uma tela um pouco menor, uma vez ou duas; ninguém vê, e o dedo agradece.
    if (bruto < 200 && chegou >= CHEGADA_S) { contados += 1; if (bruto > 26) lentos += 1; if (contados >= 90) { if (lentos > 45 && folga > 0.6) { folga *= 0.8; medir(); } contados = 0; lentos = 0; } }

    const chegando = chegou < CHEGADA_S;
    if (chegando) chegou += dt;
    const c = luzDaChegada(chegou);
    luz = chegando ? c.lugar : rumo(luz, focado ? 0.7 : 1, 0.16, dt);
    foco01 = rumo(foco01, focado ? 1 : 0, 0.15, dt); if (foco01 < 0.004) foco01 = 0;
    if (focado) COR[focado].forEach((v, i) => { tom[i] = rumo(tom[i], v, 0.09, dt); });
    CRISTAIS.forEach((id, i) => {
      const p = pedras[i], meu = id === focado, lugar = onde?.cristais[i] ?? NO_COLO, vem = meu && aoColo;
      p.dx.rumo(vem ? NO_COLO.x - lugar.x : focado && aoColo ? (lugar.x - 512) * 0.07 : 0, dt); p.dy.rumo(vem ? NO_COLO.y - lugar.y : focado && aoColo ? -14 : 0, dt);
      p.escala.rumo(meu ? (aoColo ? NO_COLO.escala : 1.3) : focado ? 0.84 : 1, dt);
      if (chegando) p.luz.valor = c.cristais[i]; else p.luz.rumo(meu ? 1.75 : focado ? 0.5 : 1, dt);
    });

    olho[0] = rumo(olho[0], mira[0], 0.13, dt); olho[1] = rumo(olho[1], mira[1], 0.13, dt);
    // O olhar: segue a mão, salta para o cristal escolhido e volta para quem está na frente dele.
    if (tempo > salto.ate) { salto.x = (sorte() - 0.5) * 1.1; salto.y = (sorte() - 0.5) * 0.5; salto.ate = tempo + 0.7 + sorte() * 2.2; }
    const vendo = tempo < desvio.ate, ax = vendo ? desvio.x : olho[0] * 4 + salto.x, ay = vendo ? desvio.y : olho[1] * 1.4 + salto.y;
    vista[0] = rumo(vista[0], ax, 0.035, dt); vista[1] = rumo(vista[1], ay, 0.035, dt);
    if (tempo > pisca + PISCADA_S) pisca = tempo + (sorte() < 0.16 ? 0.12 : 2.4 + sorte() * 3.4);
    fechado = Math.max(1 - c.olhos, chegando ? 0 : palpebra(tempo - pisca));
    // Ele sorri para quem chega e para quem escolhe, e depois guarda só um resto do sorriso.
    if (chegando) alegre = tempo + 1.6;
    sorriso.rumo(c.olhos * (tempo < alegre ? 1 : 0.55), dt);
    if (eco.idade < 1) eco.idade = Math.min(1, eco.idade + dt / 0.95);
    desenhar();
    pedidoDeQuadro = requestAnimationFrame(passo);
  };

  const perdeu = (evento: Event) => { evento.preventDefault(); ligado = false; aoPerder(); };
  tela.addEventListener('webglcontextlost', perdeu);

  return {
    tamanho(medida) { onde = medida; medir(); if (medida.largura > 0 && medida.altura > 0) desenhar(); },
    foco(elemento) {
      if (elemento === focado) return;
      focado = elemento;
      if (!elemento) return;
      chegou = Math.max(chegou, CHEGADA_S);
      const lugar = onde?.cristais[CRISTAIS.indexOf(elemento)];
      if (lugar) { desvio.x = Math.max(-1, Math.min(1, (lugar.x - 513) / 300)) * 4.6; desvio.y = Math.max(-1, Math.min(1, (lugar.y - 420) / 260)) * 1.6; desvio.ate = tempo + 0.85; pisca = tempo; }
      alegre = tempo + 2.2;
    },
    tocar(elemento) { const lugar = onde?.cristais[CRISTAIS.indexOf(elemento)]; if (lugar) { eco.x = lugar.x; eco.y = lugar.y; eco.idade = 0; eco.cor = COR[elemento]; } },
    olhar(x, y) { mira[0] = x; mira[1] = y; },
    correr(sim) {
      if (ligado === sim || !vivo) return;
      ligado = sim; anterior = 0; contados = 0; lentos = 0;
      if (sim && !pedidoDeQuadro) pedidoDeQuadro = requestAnimationFrame(passo);
    },
    desmontar() {
      vivo = false; ligado = false; cancelAnimationFrame(pedidoDeQuadro);
      tela.removeEventListener('webglcontextlost', perdeu);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
