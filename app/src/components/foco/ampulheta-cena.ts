/**
 * A ampulheta do foco em 3D, toda feita por código. A areia é a matéria do elemento: brasa, água, poeira de estrelas ou
 * ouro em pó. O tempo manda no nível; na pausa os grãos ficam suspensos no ar; ao concluir, ela vira.
 */
import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide, FrontSide, Group, LatheGeometry, Mesh, PerspectiveCamera,
  PlaneGeometry, PointLight, Points, Scene, ShaderMaterial, Vector2, WebGLRenderer, type IUniform,
} from 'three';
import { AURA } from '@/lib/design/palette';
import { AREIA, BOJO, areiaDeBaixo, areiaDeCima, raioDaAreia, raioDoVidro, volumeAte, type Trecho } from '@/lib/foco/ampulheta';
import type { ElementId } from '@/types';
import { Bancada, aro, bola, criarMateriais, criarReflexo, fio, pedraLapidada, soltar, torno, tornoMacio, sorte, type P2 } from '@/components/reliquias/oficina';

export interface EstadoDaAmpulheta { fracao: number; correndo: boolean; cumprido: boolean; /** Quanto do gesto de concluir já foi segurado, 0 a 1. */ segurar: number }
export interface Palco { x: number; y: number; largura: number; altura: number }
export interface AmpulhetaEmCena {
  /** O canvas ocupa a tela; `palco` diz onde, dentro dele, a ampulheta fica. */
  medir(largura: number, altura: number, densidade: number, palco: Palco): void;
  virar(aoChegar?: () => void): void;
  rajada(forca: number): void;
  /** Avança `dt` segundos. Com 0, só desenha o estado pedido, sem movimento. */
  desenhar(dt: number, giro: number, estado: EstadoDaAmpulheta): void;
  soltar(): void;
}

const ALTURA = 4.15, LARGURA = 3.15, VIRADA = 1.25;
const MATERIA: Record<ElementId, { cores: readonly [string, string, string, string]; n: number; queda: number; espalha: number; gira: number; nucleo: number }> = {
  fogo: { cores: ['#3a0703', '#c93a08', '#ffa23c', '#fff0b8'], n: 0, queda: 1.5, espalha: .075, gira: 2, nucleo: .5 },
  agua: { cores: ['#04263f', '#1577ad', '#7fd8fb', '#f2ffff'], n: 1, queda: 1.9, espalha: .03, gira: 0, nucleo: .85 },
  ar: { cores: ['#1d1448', '#7a5fd0', '#dccbff', '#ffffff'], n: 2, queda: 1.05, espalha: .11, gira: 11, nucleo: .3 },
  terra: { cores: ['#3a2708', '#a8761f', '#f2cf6c', '#fffbe2'], n: 3, queda: 1.8, espalha: .045, gira: 0, nucleo: .62 },
};
const LADOS = 56, PONTA = 12, PAREDE = 26, LINHAS = PONTA * 2 + PAREDE;

const RUIDO = `float h31(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float ruido(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+1.),f.x),f.y),f.z); }
float nuvem(vec3 p){ return ruido(p)*.55+ruido(p*2.1+7.)*.3+ruido(p*4.3+3.)*.15; }`;

const AREIA_V = `attribute float aTopo; uniform float uT; uniform float uAnda; varying vec3 vP; varying vec3 vN; varying vec3 vV; varying float vTopo;
void main(){ vec3 p=position; vTopo=aTopo;
#if ELEMENTO == 1
 float r=length(p.xz); p.y+=aTopo*(sin(r*26.-uT*7.)*.014*exp(-r*2.6)*uAnda+sin(p.x*5.+uT*1.3)*.008*smoothstep(.1,.5,r));
#endif
 vP=p; vec4 m=modelViewMatrix*vec4(p,1.); vN=normalize(normalMatrix*normal); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }`;
const AREIA_F = `uniform vec3 uA,uB,uC,uD; uniform float uT; uniform float uOuro; varying vec3 vP; varying vec3 vN; varying vec3 vV; varying float vTopo;
${RUIDO}
void main(){ vec3 n=normalize(vN); float l=clamp(dot(n,normalize(vec3(-.55,.7,.5)))*.5+.5,0.,1.), f=pow(1.-clamp(dot(n,vV),0.,1.),2.2); vec3 c; float brilho=1.;
#if ELEMENTO == 0
 float b=nuvem(vP*3.4+vec3(0.,-uT*.1,uT*.05)); float v=smoothstep(.42,.72,b); c=mix(uA,uB,smoothstep(.22,.6,b)); c=mix(c,uC,v*.9); c+=uD*pow(v,5.)*.35; c*=.82+.28*sin(uT*.9+b*9.); c+=uB*f*.5; brilho=1.2;
#elif ELEMENTO == 1
 float fundo=smoothstep(-.1,.9,l); float q=sin(vP.x*9.+uT*.8+sin(vP.y*7.-uT*.6)*1.4)+sin(vP.z*8.-uT*.7+sin(vP.y*9.+uT*.5)); float teia=pow(1.-abs(sin(q*1.4)),5.);
 c=mix(uA,uB,fundo*.85); c+=uC*teia*.2*(.4+l); c+=uC*f*.55; c=mix(c,uC,vTopo*.42); brilho=.35;
#elif ELEMENTO == 2
 float g=uT*.1+vP.y*1.9, s=sin(g), o=cos(g); vec3 q=vec3(o*vP.x-s*vP.z,vP.y*1.3,s*vP.x+o*vP.z); float b=nuvem(q*2.7); float v=smoothstep(.38,.78,b);
 c=mix(uA,uB,smoothstep(.18,.66,b)); c=mix(c,uC,v*.8); c+=uC*f*.3; c*=.8+.4*l; brilho=1.9;
#else
 float b=nuvem(vP*vec3(5.,9.,5.)); c=mix(uA,uB,.25+l*.9); c=mix(c,uC,pow(l,2.2)*.85); c*=.74+.5*b; c+=uC*f*.22; vec3 gv=vP*26.; c=mix(c,vec3(.12,.5,.16),step(.955,h31(floor(gv)+5.))*smoothstep(.46,.3,length(fract(gv)-.5))*.6); brilho=1.5;
#endif
 vec3 gr=vP*44., cel=floor(gr); float h=h31(cel); float ponto=smoothstep(.42,.08,length(fract(gr)-.5)); c+=uD*step(.962,h)*ponto*brilho*pow(.5+.5*sin(uT*(1.4+h*40.-38.)+h*900.),5.);
 c*=.9+.2*h31(floor(vP*95.)); c=mix(c,vec3(1.,.62,.2)*(.07+dot(c,vec3(.3,.45,.25))*1.5)+c*.12,uOuro*.85);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;

const VIDRO_V = `varying vec3 vN; varying vec3 vV; varying float vH; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-m.xyz); vH=position.y; gl_Position=projectionMatrix*m; }`;
const VIDRO_F = `uniform vec3 uCor; uniform float uForca; varying vec3 vN; varying vec3 vV; varying float vH;
float caixa(float x,float m,float b){ return smoothstep(b,0.,abs(x)-m); }
void main(){ vec3 n=normalize(vN); n*=sign(dot(n,vV)+1e-4); float f=pow(1.-clamp(dot(n,vV),0.,1.),2.4); vec3 r=reflect(-vV,n);
 float janela=caixa(r.x+.6,.17,.04)*caixa(r.y-.42,.26,.05); janela*=1.-.75*caixa(r.x+.6,.008,.02); janela*=1.-.75*caixa(r.y-.42,.008,.02);
 float fita=caixa(n.x-.8,.02,.07)*caixa(n.y,.3,.4)*uForca; float borda=smoothstep(.55,1.,f);
 vec3 c=mix(vec3(.62,.75,1.),uCor,.4)*(f*.5+borda*.5)+vec3(1.,.95,.86)*janela*.62+vec3(.7,.82,1.)*fita*.34; c*=uForca;
 float a=clamp(f*.26+janela*.4+fita*.16,0.,.9)*uForca; gl_FragColor=vec4(c,a);
 #include <colorspace_fragment>
}`;

const GRAO_V = `attribute vec4 aG; uniform float uT,uQ,uPausa,uChao,uFluxo,uPx; varying float vF; varying float vC;
void main(){ float t=fract(aG.x+uQ*(.85+.3*aG.w)); float y=-.03+(uChao+.05)*pow(t,QUEDA); float r=.01+aG.z*(.014+t*ESPALHA); float a=aG.y+t*GIRA;
 r+=uPausa*aG.z*.12*(.25+t); r=min(r,.028+.62*-y); vec3 p=vec3(cos(a)*r,y+uPausa*sin(uT*1.1+aG.y*7.)*.022,sin(a)*r);
 float chega=smoothstep(.93,1.,t); p.xz*=1.+chega*2.6; p.y+=chega*(1.-chega)*.34*aG.w;
 vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; vF=uFluxo*(1.-chega)*(.5+.5*aG.w)*(1.+uPausa*(.5*sin(uT*2.1+aG.y*9.))); vC=aG.w; gl_PointSize=uPx*(.018+.024*aG.w)*(1.+uPausa*.35)/-m.z; }`;
const PONTO_F = `uniform vec3 uC,uD; varying float vF; varying float vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=exp(-d*d*3.4)*(1.-smoothstep(.8,1.,d)); gl_FragColor=vec4(mix(uC,uD,vC*vC*.6)*.85,a*vF);
 #include <colorspace_fragment>
}`;
const FIO_V = `varying vec2 vU; varying vec3 vN; void main(){ vU=uv; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const FIO_F = `uniform vec3 uB,uC,uD; uniform float uQ,uPausa,uFluxo; varying vec2 vU; varying vec3 vN; ${RUIDO}
void main(){ float n=ruido(vec3(vU.x*9.,vU.y*26.+uQ*34.,0.)); float a=uFluxo*(1.-uPausa)*NUCLEO*(.55+.6*n)*smoothstep(0.,.5,abs(vN.z)); gl_FragColor=vec4(mix(uB,uC,.35+n*.6),a);
 #include <colorspace_fragment>
}`;
const POEIRA_V = `attribute vec4 aG; uniform float uT,uPx,uOuro,uEnergia; varying float vF; varying float vC;
void main(){ float s=.5+aG.w; vec3 p=vec3(cos(aG.y+uT*.05*s)*(1.5+aG.z*2.4),mod(aG.x*7.+uT*.09*s*uEnergia,7.)-3.5,sin(aG.y+uT*.05*s)*(1.2+aG.z*1.2)); p.x+=sin(uT*.4*s+aG.x*30.)*.12;
 vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; vC=aG.w; vF=(.12+.5*aG.w)*(.55+.45*sin(uT*(.7+aG.w)+aG.y*12.))*smoothstep(3.5,2.2,abs(p.y))*(1.+uOuro*.8); gl_PointSize=uPx*(.02+.05*aG.w*aG.w)/-m.z; }`;
const FAISCA_V = `attribute vec4 aG; uniform float uIdade,uForca,uPx; varying float vF; varying float vC;
void main(){ float i=clamp(uIdade/(.8+aG.w*.9),0.,1.); float s=aG.z*2.-1., q=sqrt(1.-s*s); vec3 d=vec3(cos(aG.y)*q,s,sin(aG.y)*q); vec3 p=d*(.5+(1.-pow(1.-i,3.))*1.9*uForca*(.5+aG.x)); p.y-=i*i*.5;
 vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; vC=aG.w; vF=(1.-i)*smoothstep(0.,.06,i); gl_PointSize=uPx*(.03+.05*aG.w)*(1.-i*.6)/-m.z; }`;
const LUZ_V = `varying vec2 vP; void main(){ vP=position.xy*2.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const LUZ_F = `uniform vec3 uC; uniform float uEnergia; varying vec2 vP; void main(){ float d=length(vP); gl_FragColor=vec4(uC,exp(-d*d*4.)*(1.-smoothstep(.7,1.,d))*.2*uEnergia); }`;

/** Um corpo de areia que muda de forma: superfície, parede e superfície, num torno só. */
class Corpo {
  readonly forma = new BufferGeometry();
  private readonly pos = new BufferAttribute(new Float32Array(LINHAS * (LADOS + 1) * 3), 3);
  private readonly normal = new BufferAttribute(new Float32Array(LINHAS * (LADOS + 1) * 3), 3);
  private chave = '';
  constructor() {
    const topo = new Float32Array(LINHAS * (LADOS + 1)), indices: number[] = [];
    for (let l = 0; l < LINHAS; l++) for (let a = 0; a <= LADOS; a++) {
      topo[l * (LADOS + 1) + a] = l < PONTA || l >= PONTA + PAREDE ? 1 : 0;
      if (l === LINHAS - 1 || a === LADOS || l === PONTA - 1 || l === PONTA + PAREDE - 1) continue;
      const i = l * (LADOS + 1) + a, j = i + LADOS + 1; indices.push(i, j, i + 1, i + 1, j, j + 1);
    }
    this.forma.setAttribute('position', this.pos); this.forma.setAttribute('normal', this.normal); this.forma.setAttribute('aTopo', new BufferAttribute(topo, 1)); this.forma.setIndex(indices);
  }
  /** `a` e `b` são as bordas, `ca` e `cb` a altura do centro em cada ponta. `lado` é 1 em cima e -1 embaixo. */
  moldar(a: number, b: number, ca: number, cb: number, lado: 1 | -1, raio?: number) {
    const chave = [a, b, ca, cb, lado, raio ?? 0].map(v => v.toFixed(4)).join(); if (chave === this.chave) return; this.chave = chave;
    const perfil: [number, number][] = [], curva = (t: number) => (Math.sqrt(t * t + .012) - .1095) / .8965, ra = raio ?? raioDaAreia(a), rb = raioDaAreia(b);
    for (let i = 0; i < PONTA; i++) { const t = i / (PONTA - 1); perfil.push([ra * t, ca + (a - ca) * curva(t)]); }
    for (let i = 0; i < PAREDE; i++) { const t = i / (PAREDE - 1), h = a + (b - a) * t; perfil.push([raio ?? raioDaAreia(h), h]); }
    for (let i = 0; i < PONTA; i++) { const t = 1 - i / (PONTA - 1); perfil.push([(raio ?? rb) * t, cb + (b - cb) * curva(t)]); }
    for (let l = 0; l < LINHAS; l++) {
      const inicio = l < PONTA ? 0 : l < PONTA + PAREDE ? PONTA : PONTA + PAREDE, fim = l < PONTA ? PONTA - 1 : l < PONTA + PAREDE ? PONTA + PAREDE - 1 : LINHAS - 1;
      const p = perfil[Math.max(inicio, l - 1)], q = perfil[Math.min(fim, l + 1)], dr = q[0] - p[0], dh = q[1] - p[1], m = Math.hypot(dr, dh) || 1, [r, h] = perfil[l];
      for (let s = 0; s <= LADOS; s++) { const g = s / LADOS * Math.PI * 2, x = Math.sin(g), z = Math.cos(g), i = l * (LADOS + 1) + s; this.pos.setXYZ(i, x * r, h * lado, z * r); this.normal.setXYZ(i, x * dh / m, -dr / m * lado, z * dh / m); }
    }
    this.pos.needsUpdate = this.normal.needsUpdate = true; this.forma.computeBoundingSphere();
  }
}

/** A armação de ouro e bronze: duas tampas, três colunas torneadas e o colar do gargalo. Igual de cabeça para baixo. */
function armacao(materiais: ReturnType<typeof criarMateriais>): Group {
  const b = new Bancada();
  const tampa: P2[] = [[0, 1.5], [.8, 1.5], [.9, 1.52], [1.16, 1.55], [1.27, 1.59], [1.29, 1.64], [1.25, 1.69], [1.12, 1.72], [1.04, 1.76], [.74, 1.79], [.3, 1.8], [0, 1.8]];
  for (const lado of [1, -1] as const) {
    const pose = lado === 1 ? {} : { giro: [Math.PI, 0, 0] as const };
    b.por('latao', torno(tampa, 72), pose).por('ouro', aro(1.28, .03, 80), { giro: [Math.PI / 2, 0, 0], em: [0, 1.635 * lado, 0] }).por('ouro', aro(.81, .042, 64), { giro: [Math.PI / 2, 0, 0], em: [0, 1.492 * lado, 0] });
    b.por('ouro', aro(1.02, .016, 64), { giro: [Math.PI / 2, 0, 0], em: [0, 1.762 * lado, 0] });
    for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2; b.por('ouro', bola(.027), { em: [Math.sin(a) * 1.17, 1.712 * lado, Math.cos(a) * 1.17] }); }
    for (let i = 0; i < 3; i++) { const a = (i + .5) / 3 * Math.PI * 2; b.por('ouro', bola(.1), { em: [Math.sin(a) * .92, 1.84 * lado, Math.cos(a) * .92], escala: 1 }); }
  }
  const meia: P2[] = [[.085, .07], [.05, .1], [.036, .2], [.03, .6], [.046, 1.02], [.034, 1.08], [.062, 1.16], [.062, 1.2], [.036, 1.28], [.05, 1.42], [.085, 1.5], [.085, 1.56]];
  const coluna: P2[] = [...[...meia].reverse().map(([r, h]) => [r, -h] as const), ...meia];
  for (let i = 0; i < 3; i++) {
    const a = Math.PI + i / 3 * Math.PI * 2, x = Math.sin(a) * 1.08, z = Math.cos(a) * 1.08;
    b.por('ouro', tornoMacio(coluna, 18, 90), { em: [x, 0, z] }).por('gema', pedraLapidada(.1, .22, 6), { em: [x * 1.02, 0, z * 1.02] });
    b.por('ouro', fio([[Math.sin(a) * .09, 0, Math.cos(a) * .09], [Math.sin(a) * .5, .05, Math.cos(a) * .5], [x * .94, 0, z * .94]], .012, 16, false, 6));
  }
  b.por('ouro', aro(.082, .026, 32), { giro: [Math.PI / 2, 0, 0] });
  return b.montar(materiais);
}

const sorteados = (quantos: number, semente: number) => { const dados = new Float32Array(quantos * 4); for (let i = 0; i < quantos; i++) { dados[i * 4] = sorte(i + semente); dados[i * 4 + 1] = sorte(i + semente + 911) * Math.PI * 2; dados[i * 4 + 2] = sorte(i + semente + 1777); dados[i * 4 + 3] = sorte(i + semente + 2551); } return dados; };
const suave = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
const ateVolume = (alvo: number) => { let de = 0, ate = BOJO; for (let i = 0; i < 22; i++) { const m = (de + ate) / 2; if (volumeAte(m) < alvo) de = m; else ate = m; } return (de + ate) / 2; };

/** Nulo quando o aparelho não tem WebGL: quem chama mostra o desenho simples. */
export function montarAmpulheta(canvas: HTMLCanvasElement, elemento: ElementId): AmpulhetaEmCena | null {
  let renderer: WebGLRenderer;
  try { renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' }); } catch { return null; }
  renderer.setClearColor(0, 0);
  const cena = new Scene(), corpo = new Group(), camera = new PerspectiveCamera(22, 1, .5, 80), materia = MATERIA[elemento], liquido = elemento === 'agua';
  const materiais = criarMateriais(elemento), reflexo = criarReflexo(renderer, elemento), usados: { dispose(): void }[] = [materiais, reflexo];
  cena.environment = reflexo.textura; cena.environmentIntensity = .95; cena.add(corpo);
  const quente = new DirectionalLight('#ffe3b4', 1.5), dentro = new PointLight(AURA[elemento], 7, 5); quente.position.set(-5, 7, 5); dentro.position.set(0, -.75, 0); cena.add(quente); corpo.add(dentro);

  const [a, b, c, d] = materia.cores.map(cor => new Color(cor));
  const u = { uT: { value: 0 }, uQ: { value: 0 }, uPausa: { value: 0 }, uFluxo: { value: 1 }, uAnda: { value: 1 }, uChao: { value: -BOJO }, uPx: { value: 1 }, uOuro: { value: 0 }, uEnergia: { value: 1 }, uIdade: { value: 9 }, uForca: { value: 1 }, uA: { value: a }, uB: { value: b }, uC: { value: c }, uD: { value: d } } satisfies Record<string, IUniform>;
  const numero = (v: number) => v.toFixed(3);
  const defines = { ELEMENTO: materia.n, QUEDA: numero(materia.queda), ESPALHA: numero(materia.espalha), GIRA: numero(materia.gira), NUCLEO: numero(materia.nucleo) };
  const pele = (vertexShader: string, fragmentShader: string, soma: boolean) => { const feita = new ShaderMaterial({ vertexShader, fragmentShader, defines, uniforms: u, side: DoubleSide, transparent: soma, depthWrite: !soma, ...(soma ? { blending: AdditiveBlending } : {}) }); usados.push(feita); return feita; };

  const moldura = armacao(materiais); corpo.add(moldura);
  const grossa = pele(AREIA_V, AREIA_F, false), cima = new Corpo(), baixo = new Corpo(), malhaDeCima = new Mesh(cima.forma, grossa), malhaDeBaixo = new Mesh(baixo.forma, grossa);
  corpo.add(malhaDeCima, malhaDeBaixo); usados.push(cima.forma, baixo.forma);

  const perfil: Vector2[] = []; for (let i = -48; i <= 48; i++) { const h = BOJO * i / 48; perfil.push(new Vector2(raioDoVidro(Math.abs(h)), h)); }
  const formaDoVidro = new LatheGeometry(perfil, 72); usados.push(formaDoVidro);
  for (const [side, forca, ordem] of [[BackSide, .5, 4], [FrontSide, 1, 6]] as const) {
    const vidro = new ShaderMaterial({ vertexShader: VIDRO_V, fragmentShader: VIDRO_F, uniforms: { uCor: { value: new Color(AURA[elemento]) }, uForca: { value: forca } }, side, transparent: true, depthWrite: false, premultipliedAlpha: true }); usados.push(vidro);
    const malha = new Mesh(formaDoVidro, vidro); malha.renderOrder = ordem; corpo.add(malha);
  }

  const pontos = (quantos: number, semente: number, vertice: string, dono: Group | Scene, ordem: number) => {
    const forma = new BufferGeometry(); forma.setAttribute('position', new BufferAttribute(new Float32Array(quantos * 3), 3)); forma.setAttribute('aG', new BufferAttribute(sorteados(quantos, semente), 4));
    const malha = new Points(forma, pele(vertice, PONTO_F, true)); malha.frustumCulled = false; malha.renderOrder = ordem; dono.add(malha); usados.push(forma); return malha;
  };
  pontos(liquido ? 130 : 340, 3, GRAO_V, corpo, 5); pontos(64, 71, POEIRA_V, cena, 7); const faiscas = pontos(90, 140, FAISCA_V, cena, 8);
  const formaDoFio = new CylinderGeometry(liquido ? .019 : .013, liquido ? .015 : .02, 1, 10, 1, true); formaDoFio.translate(0, -.5, 0); usados.push(formaDoFio);
  const fioDeAreia = new Mesh(formaDoFio, pele(FIO_V, FIO_F, true)); fioDeAreia.renderOrder = 5; corpo.add(fioDeAreia);
  const formaDaLuz = new PlaneGeometry(1, 1), chao = new Mesh(formaDaLuz, pele(LUZ_V, LUZ_F, true)); usados.push(formaDaLuz); chao.rotation.x = -Math.PI / 2; chao.position.y = -1.96; chao.scale.set(6.4, 5, 1); cena.add(chao);

  let fracao = -1, pausa = 0, ouro = 0, inclina = 0, balanco = 0, virada = -1, chegou: (() => void) | undefined;
  const pousar = (f: number) => {
    const t1 = areiaDeCima(f, liquido), t2 = areiaDeBaixo(f, liquido);
    malhaDeCima.visible = !!t1; malhaDeBaixo.visible = !!t2;
    if (t1) cima.moldar(t1.de, t1.ate, t1.de, t1.centro, 1);
    if (t2) baixo.moldar(t2.de, t2.ate, t2.centro, t2.ate, -1, t2.raio);
    u.uChao.value = -(t2?.centro ?? BOJO); u.uFluxo.value = t1 ? 1 : 0; fioDeAreia.scale.y = -u.uChao.value;
  };
  /** Virando, a areia que estava na tampa escorrega até o gargalo: o volume é o mesmo, só muda de lugar. */
  const escorregar = (t: number) => {
    const cheio = areiaDeBaixo(1, liquido) as Trecho, fim = areiaDeCima(0, liquido) as Trecho, p = suave((t - .3) / .62), antes = (volumeAte(BOJO) - AREIA) * (1 - p), de = ateVolume(antes), ate = ateVolume(antes + AREIA);
    malhaDeCima.visible = false; malhaDeBaixo.visible = true; u.uFluxo.value = 0;
    baixo.moldar(de, ate, de + (cheio.centro - cheio.de) * (1 - suave(t / .4)), ate + (fim.centro - fim.ate) * suave((t - .7) / .3), -1);
  };

  return {
    medir: (largura, altura, densidade, palco) => {
      renderer.setPixelRatio(densidade); renderer.setSize(largura, altura, false);
      const escala = Math.min(palco.altura / ALTURA, palco.largura / LARGURA), visto = altura / escala, longe = visto / 2 / Math.tan(camera.fov * Math.PI / 360);
      camera.aspect = largura / altura; camera.position.set(0, longe * Math.sin(.13), longe * Math.cos(.13)); camera.near = Math.max(.5, longe - 9); camera.far = longe + 9; camera.lookAt(0, 0, 0);
      camera.setViewOffset(largura, altura, largura / 2 - (palco.x + palco.largura / 2), altura / 2 - (palco.y + palco.altura / 2), largura, altura);
      u.uPx.value = altura * densidade / (2 * Math.tan(camera.fov * Math.PI / 360));
    },
    virar: aoChegar => { virada = 0; chegou = aoChegar; },
    rajada: forca => { u.uIdade.value = 0; u.uForca.value = forca; balanco = Math.min(1, balanco + forca * .5); },
    desenhar: (dt, giro, estado) => {
      const parada = dt === 0, ir = (de: number, para: number, ritmo: number) => parada ? para : de + (para - de) * (1 - Math.exp(-dt * ritmo));
      const alvo = Math.min(1, Math.max(0, estado.fracao));
      fracao = fracao < 0 || parada || Math.abs(alvo - fracao) > .5 ? alvo : ir(fracao, alvo, 2.2);
      pausa = ir(pausa, estado.correndo ? 0 : 1, estado.correndo ? 5 : 2.6); ouro = ir(ouro, estado.cumprido ? 1 : 0, 1.6); inclina = ir(inclina, estado.segurar, 12); balanco *= Math.exp(-dt * 2.4);
      const anda = 1 - pausa;
      u.uT.value += dt; u.uQ.value += dt * .62 * anda; u.uPausa.value = pausa; u.uAnda.value = anda; u.uOuro.value = ouro; u.uEnergia.value = .55 + .45 * anda; u.uIdade.value += dt; faiscas.visible = u.uIdade.value < 1.8;
      dentro.intensity = (3 + 2.5 * anda) * (1 + inclina * .9);
      let volta = 0;
      if (virada >= 0) {
        virada = parada ? 1 : Math.min(1, virada + dt / VIRADA);
        // Parte devagar, passa um pouco do ponto e assenta.
        const x = virada, e = x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; volta = Math.PI * (e + Math.sin(Math.PI * Math.max(0, (x - .62) / .38)) * .035);
        if (virada >= 1) { virada = -1; volta = 0; fracao = alvo; chegou?.(); chegou = undefined; pousar(fracao); } else escorregar(virada);
      } else pousar(fracao);
      corpo.rotation.set(0, giro, volta + inclina * .3 + Math.sin(u.uT.value * 13) * balanco * .035 + Math.sin(u.uT.value * 31) * inclina * .006);
      corpo.position.y = parada ? 0 : Math.sin(u.uT.value * .7) * .035 + Math.sin(Math.PI * Math.max(0, virada)) * .1; corpo.scale.setScalar(1 - Math.sin(Math.PI * Math.max(0, virada)) * .26);
      renderer.render(cena, camera);
    },
    soltar: () => { soltar(moldura); usados.forEach(item => item.dispose()); renderer.dispose(); renderer.forceContextLoss(); },
  };
}
