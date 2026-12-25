/**
 * As cenas do ritual em WebGL puro, sem biblioteca nem imagem: vela, água, terra, ar, Lua, estrelas e o fecho. Uma vira a outra aos
 * poucos, o toque abre uma onda e a respiração guiada move todas. Cada cena é um
 * programa pequeno, montado quando precisa: juntas num só, travam a placa de vídeo de um aparelho simples. Desenha em poucos pontos e a
 * 30 quadros, para não esquentar.
 */
import type { CenaId } from '@/lib/altar/cena';

/** A cor da luz que cada cena leva para o fecho. */
const LUZ: Readonly<Record<CenaId, readonly [number, number, number]>> = { vela: [1, .52, .18], agua: [.3, .7, 1], terra: [.45, .9, .4], ar: [1, .88, .66], lua: [.8, .86, 1], estrelas: [.75, .6, 1], fecho: [1, .85, .55] };
const PONTOS = 260_000, QUADRO = 1000 / 31, TROCA = 1.8;

const VERTICE = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const BASE = `
precision highp float;
uniform vec2 R;uniform float T,M,B,C,F,S;uniform vec3 Z;uniform vec4 L[5];
#define PI 3.14159265
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}`;
const ESTRELAS = `
float estrelas(vec2 p,float g){vec2 q=p*g,i=floor(q);float r=h(i);vec2 c=vec2(h(i+7.1),h(i+3.7))*.7+.15;float d=length(fract(q)-c);return step(.8,r)*exp(-d*d*(260.-180.*step(.97,r)))*(.55+.45*sin(T*(.6+r*2.)+r*40.));}`;
const FAISCAS = `
// Pontos de luz que sobem (brasas) ou passeiam (vaga-lumes).
float faiscas(vec2 p,float g,float sobe,float raro){vec2 q=p*g;q.y-=T*sobe;q.x+=sin(q.y*.9+T*.3)*.3;vec2 i=floor(q);float r=h(i+11.);vec2 c=.5+.3*vec2(sin(T*(.4+r)+r*30.),cos(T*(.5+r*.7)+r*17.));float d=length(fract(q)-c);return step(raro,r)*exp(-d*d*150.)*(.5+.5*sin(T*(1.+r*2.)+r*60.));}`;
const CEU = `
vec3 ceu(vec2 p){
  float a=T*.012;vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*(p-vec2(0.,.12));
  float w=fbm(q*2.+3.),v=fbm(q*3.+w*2.+T*.012);
  vec3 c=vec3(.01,.01,.026)+mix(vec3(.1,.05,.22),vec3(.05,.13,.27),w)*smoothstep(.3,.85,v)*(.85+.4*B)+vec3(.45,.27,.5)*pow(v,5.)*1.3;
  c+=vec3(.95,.93,1.)*(estrelas(q,9.)+.75*estrelas(q+5.,17.)+.5*estrelas(q+9.,29.));
  return c+vec3(.6,.5,.95)*(.05+.06*B)*exp(-dot(q,q)*8.);
}`;
const MAIN = `
void main(){
  vec2 p=(gl_FragCoord.xy-.5*R)/min(R.x,R.y*.62)-vec2(0.,.17);
  // O toque: um anel que abre e entorta de leve o que passa.
  vec2 dt=p-Z.xy;float rt=length(dt),an=Z.z<0.?0.:exp(-pow((rt-Z.z*.42)*(11.-Z.z*2.),2.))*exp(-Z.z*1.7);p-=dt/max(rt,.001)*an*.018;
  vec3 c=cena(p)+vec3(1.,.9,.7)*an*.09;
  vec2 u=gl_FragCoord.xy/R;c*=.72+.28*smoothstep(0.,.35,u.x*(1.-u.x)*4.);
  // Na troca, a cena nova entra por manchas, por cima da anterior.
  float m=M>=1.?1.:smoothstep(0.,1.,clamp(M*1.6-.6*fbm(p*2.6+9.),0.,1.));
  gl_FragColor=vec4(pow(max(c,0.),vec3(.86))+(h(gl_FragCoord.xy+fract(T))-.5)/160.,m);
}`;
const CENAS: Readonly<Record<CenaId, string>> = {
  vela: `${FAISCAS}
vec3 cena(vec2 p){
  float sopro=1.+B*.16,tr=n(vec2(T*2.3,1.))-.5,luz=C*(.9+.2*n(vec2(T*3.1,7.)))*sopro;
  float r=length(p-vec2(0.,.06));
  vec3 c=vec3(.022,.018,.028)+vec3(1.,.42,.12)*luz*(.2*exp(-r*2.6)+.17*exp(-r*7.));
  // A parede atrás, que a luz revela.
  c*=.8+.5*fbm(p*3.+4.);
  // O corpo da vela, com a cera que acende por dentro.
  float topo=-.07+.008*sin(p.x*40.),w=.072;
  float corpo=smoothstep(w,w-.006,abs(p.x))*smoothstep(topo+.004,topo-.004,p.y);
  float lado=sqrt(max(0.,1.-pow(p.x/w,2.)));
  vec3 cera=mix(vec3(.13,.1,.1),vec3(.42,.33,.27),lado)*(.35+.65*C)+vec3(1.,.5,.2)*luz*exp((p.y-topo)*7.)*.95*lado;
  c=mix(c,cera,corpo);
  float pavio=smoothstep(.0045,.002,abs(p.x-.1*max(0.,p.y+.06)*tr))*step(topo-.006,p.y)*step(p.y,-.028);
  c=mix(c,vec3(.05,.03,.03)+vec3(1.,.35,.08)*(C+.5*(1.-C)*step(0.,.6+sin(T*3.)))*smoothstep(-.05,-.03,p.y),pavio);
  // A chama: larga embaixo, fina em cima, com o miolo claro e a base azul.
  float alt=.25*sopro*max(C,.001),y=(p.y+.045)/alt;
  vec2 q=vec2(p.x-(.06*tr+.015*sin(T*5.+y*3.))*y*y*.9,y);
  float larg=.046*sopro*sqrt(max(0.,y))*pow(max(0.,1.-y),.85)*2.3+.0001;
  float d=abs(q.x)/larg,chama=step(0.,y)*step(y,1.)*smoothstep(1.05,.55,d)*step(.02,C);
  vec3 fogo=mix(vec3(1.,.36,.05),vec3(1.,.93,.66),smoothstep(1.,.2,d)*smoothstep(1.05,.3,y));
  fogo=mix(vec3(.16,.28,.95),fogo,smoothstep(.0,.26,y+.12*(1.-d)));
  c=mix(c,fogo*1.12,chama*(.55+.45*smoothstep(0.,.2,y)));
  c+=vec3(1.,.55,.2)*luz*.32*exp(-pow(length((p-vec2(0.,.055))*vec2(1.5,.85))*8.,2.));
  c+=vec3(1.,.5,.15)*C*faiscas(p,7.,.55,.86)*smoothstep(-.1,.3,p.y)*.8;
  // Apagada: a fumaça sobe e se desfaz.
  float f=(1.-C)*step(-.03,p.y),x=p.x-.05*sin(p.y*9.-T*1.1)*smoothstep(-.03,.4,p.y)-.05*(fbm(vec2(p.y*4.-T*.5,2.))-.45)*p.y*5.;
  c+=vec3(.5,.52,.6)*f*exp(-pow(x/(.008+.075*max(0.,p.y+.03)),2.))*(.5-.6*p.y)*step(p.y,.8)*.75;
  return c;
}`,
  agua: `
float onda(vec2 p,vec2 c,float t){float r=length(p-c);return t<0.?0.:sin(r*62.-t*9.)*exp(-pow((r-t*.17)*9.,2.))*exp(-t*.55);}
float alto(vec2 p){
  float a=.55*fbm(p*vec2(3.,4.6)+vec2(T*.11,T*.07))+.35*fbm(p*5.2-vec2(T*.09,-T*.12))+B*.05*sin(length(p)*20.-T*2.);
  float ciclo=mod(T,5.2);a+=.17*onda(p,vec2(0.,.1),ciclo)+.1*onda(p,vec2(-.22,-.35),mod(T+2.7,6.7))+.3*onda(p,Z.xy,Z.z);return a;
}
vec3 cena(vec2 p){
  float e=.006,a=alto(p);vec2 g=vec2(alto(p+vec2(e,0.))-a,alto(p+vec2(0.,e))-a)/e;
  vec3 nn=normalize(vec3(-g*.28,1.));
  vec3 fundo=mix(vec3(.004,.03,.07),vec3(.012,.13,.2),fbm(p*2.+g*.05+vec2(0.,T*.02)));
  // A Lua de cima, partida pelas ondas.
  vec2 rf=p-vec2(0.,.16)+nn.xy*.55;float lua=exp(-dot(rf,rf)*60.)+.32*exp(-dot(rf,rf)*9.);
  float cau=pow(1.-abs(2.*fbm(p*6.+g*.12+T*.1)-1.),7.);
  vec3 c=fundo+vec3(.08,.3,.42)*pow(max(0.,1.-nn.z)*3.2,1.4)+vec3(.1,.42,.5)*cau*.22+vec3(.72,.88,1.)*lua*.75;
  return c+vec3(.75,.92,1.)*pow(max(0.,dot(nn,normalize(vec3(.25,.55,.8)))),70.)*.35;
}`,
  terra: `${ESTRELAS}${FAISCAS}
float serra(float x,float k){return .55*n(vec2(x*2.1+k*9.,k))+.28*n(vec2(x*5.+k*5.,k+3.))+.1*n(vec2(x*14.,k+8.));}
vec3 cena(vec2 p){
  float y=p.y;vec3 c=mix(vec3(.07,.1,.09),vec3(.012,.022,.04),smoothstep(-.1,.75,y));
  c+=vec3(.95,.72,.36)*.26*exp(-pow((y-.06)*4.2,2.))*(.7+.3*n(vec2(p.x*2.,T*.05)))*(1.+B*.4);
  c+=vec3(.9,.95,1.)*estrelas(p,15.)*smoothstep(.1,.5,y)*.7;
  for(int i=0;i<4;i++){float k=float(i),topo=.2-k*.125+(serra(p.x+T*.0025*(k+1.),k+1.)-.5)*(.36-.05*k);
    float m=smoothstep(topo+.004,topo-.004,y);
    vec3 morro=mix(vec3(.085,.135,.11),vec3(.012,.032,.022),k/3.)+vec3(.35,.3,.16)*.16*exp(-(topo-y)*16.)*(1.-k*.25);
    float mata=.72+.56*fbm(vec2(p.x*(26.+k*9.),y*34.)+k*5.);c=mix(c,morro*mata+vec3(.2,.26,.2)*.2*exp(-abs(y-topo+.16)*9.)*fbm(vec2(p.x*3.+T*.03,y*6.+k)),m);}
  // O capim da frente, que se mexe com o ar.
  float cap=-.38+.1*n(vec2(p.x*46.+sin(T*.8+p.x*5.)*(.5+B)*.8*(y+.5)*4.,3.))+.05*n(vec2(p.x*9.,1.));
  c=mix(c,vec3(.006,.014,.01),smoothstep(cap+.006,cap-.006,y));
  float vaga=faiscas(p+.3,5.,.03,.72)+.7*faiscas(p*1.7,5.,-.02,.78);
  return c+vec3(.85,1.,.4)*vaga*smoothstep(.22,-.02,y)*1.15;
}`,
  ar: `${FAISCAS}
vec3 cena(vec2 p){
  vec2 q=p*vec2(1.5,2.3);q.x-=T*.045;float w=fbm(q+vec2(0.,T*.02)),v=fbm(q*1.7+vec2(w*2.2-T*.07,w*1.3)),u=fbm(q*3.1+vec2(v*1.8-T*.12,-v));
  float alt=smoothstep(-.9,.9,p.y);vec3 ceu=mix(vec3(.2,.17,.24),vec3(.028,.05,.11),alt);
  float nuvem=smoothstep(.36,.82,v*.75+u*.32+B*.05);
  vec3 c=mix(ceu,mix(vec3(.2,.23,.34),vec3(.95,.8,.62),smoothstep(.35,.9,v+.25*p.y))*(.42+.45*u),nuvem*.72);
  c+=vec3(1.,.86,.6)*(.2+.09*B)*exp(-dot(p-vec2(0.,.14),p-vec2(0.,.14))*7.);
  // Os fios de vento.
  for(int i=0;i<4;i++){float k=float(i),x=p.x+T*(.05+.015*k),yy=.32-k*.2+.07*sin(x*3.2+k*2.1+T*.2)+.03*sin(x*8.+k*4.)+B*.02*k;
    float fio=exp(-pow((p.y-yy)*330.,2.))*smoothstep(.45,.75,n(vec2(x*1.7+k*7.,k)));c+=vec3(1.,.93,.8)*fio*.36;}
  return c+vec3(1.,.95,.85)*faiscas(p*vec2(1.,1.3)+vec2(-T*.05,0.),6.,.05,.84)*.4;
}`,
  lua: `${ESTRELAS}
vec3 cena(vec2 p){
  vec2 q=p-vec2(0.,.12);float r=length(q),R0=.19;
  vec3 c=mix(vec3(.03,.04,.085),vec3(.008,.011,.028),smoothstep(-.6,.8,p.y));
  c+=vec3(.9,.94,1.)*(estrelas(p,13.)+.6*estrelas(p+3.,23.))*smoothstep(R0,R0+.12,r);
  float cheia=.5-.5*cos(F*2.*PI);
  c+=vec3(.55,.66,1.)*(.06+.22*cheia)*exp(-max(0.,r-R0)*(7.-B*1.4));
  if(r<R0){vec2 s=q/R0;float z=sqrt(max(0.,1.-dot(s,s)));vec3 nn=vec3(s,z);float a=F*2.*PI;
    float luz=smoothstep(-.04,.16,dot(nn,vec3(sin(a),0.,-cos(a))));
    vec2 m=s/(.6+z*.55);float mar=smoothstep(.44,.64,fbm(m*1.9+5.)),cr=fbm(m*7.+2.),fino=n(m*30.);
    vec3 solo=mix(vec3(.93,.92,.88),vec3(.5,.52,.57),mar*.8)*(.72+.36*cr+.08*fino);
    c=mix(c,solo*(luz*(.55+.5*z)+.035),smoothstep(R0,R0-.004,r));}
  float nv=fbm(p*vec2(2.,5.)+vec2(T*.03,0.));c=mix(c,vec3(.13,.16,.25)*(.6+1.5*cheia*exp(-r*3.)),smoothstep(.5,.85,nv)*.6*smoothstep(.55,.0,abs(p.y+.02)));
  return c;
}`,
  estrelas: `${ESTRELAS}${CEU}
vec3 cena(vec2 p){return ceu(p);}`,
  fecho: `${ESTRELAS}${CEU}
// As luzes por onde o ritual passou vêm de fora, rodam e viram uma só.
vec3 cena(vec2 p){
  vec3 c=ceu(p)*.55,soma=vec3(0.);vec2 q=p-vec2(0.,.12);float k=smoothstep(.4,5.5,S),raio=mix(.42,.0,k*k*(3.-2.*k)),qt=0.;
  for(int i=0;i<5;i++){if(L[i].w<.5)continue;float f=float(i)*1.2566+S*(.5+1.1*k);vec2 o=raio*vec2(cos(f),sin(f));float d=length(q-o);
    c+=L[i].rgb*(.0035/(d*d+.0018))*(.5-.32*k)+L[i].rgb*.16*exp(-d*9.);soma+=L[i].rgb;qt+=1.;}
  vec3 uma=mix(soma/max(qt,1.),vec3(1.,.74,.4),.68);float r=length(q),j=smoothstep(4.6,6.2,S);
  float an=S-5.2;c+=uma*j*(.0022/(r*r+.0022)*1.05+.34*exp(-r*5.)*(1.+.2*sin(T*.9)));
  return c+uma*.5*step(0.,an)*exp(-pow((r-an*.28)*13.,2.))*exp(-an*.9);
}`,
};

export interface CenaViva {
  ir(cena: CenaId, apagada?: boolean): void;
  /** De -1 (vazio) a 1 (cheio): a respiração guiada. */
  sopro(valor: number): void;
  tocar(x: number, y: number): void;
  desmontar(): void;
}
export interface OpcoesDaCena { readonly luzes: readonly CenaId[]; /** De 0 (nova) a 1. */ readonly lua: number; /** Quem pediu menos movimento vê um quadro parado de cada cena. */ readonly parado: boolean; readonly aoPerder: () => void }
interface Programa { id: WebGLProgram; u?: Record<string, WebGLUniformLocation | null>; falhou?: boolean }

/** Devolve nada quando o aparelho não tem WebGL: a tela fica com o fundo de cor da folha de estilo. */
export function montarCena(tela: HTMLCanvasElement, { luzes, lua, parado, aoPerder }: OpcoesDaCena): CenaViva | null {
  const gl = tela.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power', preserveDrawingBuffer: parado });
  if (!gl) return null;
  const paralelo = gl.getExtension('KHR_parallel_shader_compile'), prontas = new Map<CenaId, Programa>();
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  const cores = new Float32Array(Array.from({ length: 5 }, (_, i) => luzes[i] ? [...LUZ[luzes[i]], 1] : [0, 0, 0, 0]).flat());
  const montar = (cena: CenaId): Programa => {
    const feita = prontas.get(cena); if (feita) return feita;
    const id = gl.createProgram(); for (const [tipo, fonte] of [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, BASE + CENAS[cena] + MAIN]] as const) { const peca = gl.createShader(tipo)!; gl.shaderSource(peca, fonte); gl.compileShader(peca); gl.attachShader(id, peca); }
    gl.bindAttribLocation(id, 0, 'a'); gl.linkProgram(id); const nova: Programa = { id }; prontas.set(cena, nova); return nova;
  };
  /** Sem esperar: enquanto o aparelho monta a cena nova, a anterior continua. */
  const pronta = (cena: CenaId) => {
    const p = montar(cena); if (p.u || p.falhou) return !!p.u;
    if (paralelo && !gl.getProgramParameter(p.id, paralelo.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(p.id, gl.LINK_STATUS)) { p.falhou = true; if (import.meta.env.DEV) console.error(cena, gl.getAttachedShaders(p.id)?.map(peca => gl.getShaderInfoLog(peca)).join('\n')); return false; }
    gl.useProgram(p.id); p.u = Object.fromEntries(['R', 'T', 'M', 'B', 'C', 'F', 'S', 'Z', 'L'].map(nome => [nome, gl.getUniformLocation(p.id, nome)])); gl.uniform1f(p.u.F, lua); gl.uniform4fv(p.u.L, cores); return true;
  };

  let de: CenaId | null = null, para: CenaId | null = null, troca = 1, chama = 0, alvo = 1, ar = 0, arAlvo = 0, dedo = [0, 0, -1], naCena = 0, tempo = 7, antes = 0, quadro = 0, vivo = true;
  const depois: CenaId[] = [...new Set<CenaId>([...luzes, 'fecho'])];
  const medir = () => { const { clientWidth: w, clientHeight: a } = tela, k = Math.min(1, Math.sqrt(PONTOS / Math.max(1, w * a))); tela.width = Math.max(1, Math.round(w * k)); tela.height = Math.max(1, Math.round(a * k)); gl.viewport(0, 0, tela.width, tela.height); };
  const desenhar = (cena: CenaId, mistura: number, idade: number) => {
    const { id, u } = montar(cena); if (!u) return;
    gl.useProgram(id); gl.uniform2f(u.R, tela.width, tela.height); gl.uniform1f(u.T, tempo); gl.uniform1f(u.M, mistura); gl.uniform1f(u.B, ar); gl.uniform1f(u.C, chama); gl.uniform1f(u.S, idade); gl.uniform3f(u.Z, dedo[0], dedo[1], dedo[2]); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const pintar = () => { gl.disable(gl.BLEND); if (de && troca < 1) { desenhar(de, 1, 20); gl.enable(gl.BLEND); } if (para) desenhar(para, troca, naCena); };
  const passo = (agora: number) => {
    quadro = requestAnimationFrame(passo);
    if (agora - antes < QUADRO) return;
    const dt = Math.min(.1, (agora - antes) / 1000); antes = agora; tempo += dt;
    if (para && pronta(para)) { naCena += dt; troca = Math.min(1, troca + dt / TROCA); chama += (alvo - chama) * Math.min(1, dt * (alvo > chama ? 1.6 : 4)); if (troca === 1 && depois.length && paralelo) montar(depois.shift()!); }
    ar += (arAlvo - ar) * Math.min(1, dt * 1.1);
    if (dedo[2] >= 0) dedo[2] = dedo[2] > 6 ? -1 : dedo[2] + dt;
    pintar();
  };
  /** Com menos movimento, um quadro só, assim que a cena fica pronta. */
  const parada = () => { quadro = 0; if (!vivo || !para) return; if (pronta(para)) { chama = alvo; pintar(); } else if (!montar(para).falhou) quadro = requestAnimationFrame(parada); };
  const parar = () => { cancelAnimationFrame(quadro); quadro = 0; };
  const correr = () => { if (!vivo || quadro || document.hidden) return; if (parado) { quadro = requestAnimationFrame(parada); return; } antes = performance.now(); quadro = requestAnimationFrame(passo); };
  const aoTrocarDeAba = () => { if (document.hidden) parar(); else correr(); };
  const perdeu = (evento: Event) => { evento.preventDefault(); parar(); vivo = false; aoPerder(); };
  const observador = new ResizeObserver(() => { medir(); pintar(); });
  medir(); observador.observe(tela); document.addEventListener('visibilitychange', aoTrocarDeAba); tela.addEventListener('webglcontextlost', perdeu);
  return {
    ir(cena, apagada = false) {
      alvo = apagada ? 0 : 1;
      // A vela acende ao chegar; se já vinha acesa de outro passo, segue como está.
      if (cena !== para) { de = para; para = cena; troca = !de || parado ? 1 : 0; naCena = parado ? 20 : 0; if (cena === 'vela') chama = apagada ? 1 : 0; montar(cena); }
      correr();
    },
    sopro(valor) { arAlvo = valor; },
    tocar(x, y) { const caixa = tela.getBoundingClientRect(), lado = Math.min(caixa.width, caixa.height * .62); dedo = [(x - caixa.left - caixa.width / 2) / lado, (caixa.height / 2 - (y - caixa.top)) / lado - .17, 0]; },
    desmontar() { vivo = false; parar(); observador.disconnect(); document.removeEventListener('visibilitychange', aoTrocarDeAba); tela.removeEventListener('webglcontextlost', perdeu); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
