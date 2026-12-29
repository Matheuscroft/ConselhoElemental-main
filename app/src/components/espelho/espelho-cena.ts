/**
 * O espelho de mão vivo, em 3D e todo feito por código. O vidro é outro lugar, uma sala de velas; a ferramenta do próximo cuidado
 * (`objeto`) flutua na frente da moldura. Conforme os dias passam (`fracao`), as contas da moldura acendem e o vidro embaça, com o número de dias escrito
 * a dedo (`escrito`). Do outro lado do vidro está o rosto do personagem: quem limpa o vidro se vê. O dedo limpa o vidro, que volta a embaçar; `rajada` é o "Fiz": a ferramenta passa pelo vidro e tudo fica nítido.
 */
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, DirectionalLight, DoubleSide, Group, HalfFloatType, InstancedBufferAttribute, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, PerspectiveCamera, PlaneGeometry,
  PointLight, Points, Scene, ShaderMaterial, Shape, ShapeGeometry, SphereGeometry, Vector2, WebGLRenderer, WebGLRenderTarget, type IUniform, type Object3D,
} from 'three';
import { Bancada, aro, bola, criarMateriais, criarReflexo, fio, haste, pedraLapidada, placaDe, soltar, tornoMacio, type P2 } from '@/components/reliquias/oficina';
import { FAISCA_V, POEIRA_V, PONTO_F, sorteados, suave, type AmpulhetaEmCena } from '@/components/foco/cena-comum';
import { FERRAMENTAS, type FerramentaId } from '@/lib/espelho/ferramentas';
import type { ElementId } from '@/types';
import { criarFerramenta, materiaisDoCuidado, type Ferramenta } from './ferramentas';
import { criarRosto, type RostoEmCena, type RostoPronto } from './rosto-vivo';
import { VIDRO, escreverNoVidro } from './vidro';

const VOLTA = Math.PI * 2, { rx: RX, ry: RY, altura: ALTURA, largura: LARGURA, meio: MEIO } = VIDRO, CONTAS = 28;
const DEITA = [Math.PI / 2, 0, 0] as const, /** Onde a ferramenta descansa, na frente da moldura. */ LADO = { x: 1.42, y: -1.12 };

const PLANO_V = `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const HALO_F = `uniform float uCheio; varying vec2 vU; void main(){ float d=length((vU-.5)*vec2(2.2,2.)); float a=(exp(-d*d*4.)*.2+exp(-d*d*1.8)*.09)*(1.-smoothstep(.7,1.,d)); gl_FragColor=vec4(mix(vec3(.36,.56,1.),vec3(1.,.72,.36),uCheio*.8),a*(.7+.5*uCheio));
 #include <colorspace_fragment>
}`;
/** A sala do outro lado do vidro: noite azul, uma janela de luar e velas fora de foco, que andam ao contrário do espelho. */
const SALA_F = `uniform float uT,uLado,uClaro; varying vec2 vU;
float h(float n){ return fract(sin(n*127.1)*43758.5453); }
void main(){ vec2 p=(vU-.5)*vec2(3.4,4.2); vec3 c=mix(vec3(.012,.026,.075),vec3(.04,.085,.2),smoothstep(-2.,1.8,p.y)); c+=vec3(.1,.2,.46)*exp(-dot(p-vec2(-.5+uLado*.5,.75),p-vec2(-.5+uLado*.5,.75))*.65)*.42; c+=vec3(.42,.2,.06)*exp(-pow(p.y+2.1,2.)*1.4)*.8;
 for(int i=0;i<15;i++){ float n=float(i), z=.45+h(n+3.)*.8; vec2 q=vec2((h(n)-.5)*4.4+uLado*z*1.5,-1.75+h(n+7.)*(n<9.?1.:3.4)); float r=.1+.19*h(n+11.), d=length(p-q); float a=smoothstep(r,r*.86,d)*(.55+.45*smoothstep(r*.5,r,d)); float pisca=.75+.25*sin(uT*(1.+h(n+2.)*2.)+n*4.); c+=mix(vec3(1.,.58,.2),vec3(.5,.72,1.),step(.76,h(n+5.)))*a*pisca*(.16+.3*h(n+9.)); }
 c*=.82+uClaro*.4; gl_FragColor=vec4(c,1.); }`;
/** O vidro: a sala refletida, a névoa que cobre das beiras para o meio (a escrita a dedo a clareia, mas o rosto atrás dela segue turvo), gotas que dobram a luz e o biselado. */
const VIDRO_V = `varying vec2 vP; varying vec3 vN,vV; void main(){ vP=position.xy; vec4 m=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*vec3(0.,0.,1.)); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }`;
const VIDRO_FRAG = `uniform sampler2D uSala,uMarca; uniform float uT,uNevoa,uBrilho,uCheio; uniform vec2 uR; varying vec2 vP; varying vec3 vN,vV;
float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float rd(vec2 x){ vec2 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y); }
float nuvem(vec2 p){ return rd(p)*.5+rd(p*2.1+7.)*.3+rd(p*4.3+3.)*.2; }
vec3 gotas(vec2 p,float t,float quanto){ vec3 s=vec3(0.); for(int k=0;k<2;k++){ float e=k==0?7.:13.; vec2 q=p*e+float(k)*19.; vec2 i=floor(q),f=fract(q)-.5; float n=h2(i+float(k)*3.); if(n>=quanto) continue; vec2 c=(vec2(h2(i+1.7),h2(i+5.1))-.5)*.55; vec2 d=f-c; d.y*=.86; float r=.1+.2*h2(i+9.); float m=smoothstep(r,r*.55,length(d)); s.xy+=d/r*m; s.z=max(s.z,m); } return s; }
vec3 corre(vec2 p,float t,float quanto){ vec3 s=vec3(0.); for(int k=0;k<5;k++){ float n=float(k); if(h2(vec2(n,4.))>quanto) continue; float v=.045+.05*h2(vec2(n,8.)); float y=1.5-mod(t*v+h2(vec2(n,2.))*3.4,3.4); float x=(h2(vec2(n,6.))-.5)*1.7+sin(p.y*5.+n*3.)*.025; vec2 d=vec2(p.x-x,p.y-y); float g=smoothstep(.052,.02,length(d*vec2(1.,.78))); float rasto=smoothstep(.026,.006,abs(d.x))*step(0.,d.y)*smoothstep(1.1,0.,d.y); s.xy+=d/.05*g; s.z=max(s.z,max(g,rasto*.8)); } return s; }
void main(){ vec2 e=vP/uR; float r=length(e); vec2 uv=vP/vec2(3.4,4.2)+.5; float bisel=smoothstep(.87,.985,r); vec2 fora=normalize(vP+1e-4);
 vec4 marca=texture2D(uMarca,vP/(uR*2.)+.5); float limpo=smoothstep(.08,.85,marca.r), tinta=marca.g;
 float base=smoothstep(0.,.95,uNevoa*1.5-(1.-r)*.82+(nuvem(vP*1.6+uT*.015)-.5)*.5*(1.-uNevoa*.4)); float n=base*(.62+.38*uNevoa); n*=1.-limpo; float turvo=n; n*=1.-tinta*.93;
 vec3 g=gotas(vP,uT,max(0.,uNevoa-.22)*.45)*(1.-limpo)*(1.-tinta), c=corre(vP,uT,uNevoa*.95-.2)*(1.-tinta*.5); float gota=1.-max(g.z*.85,c.z*.9); n*=gota; turvo*=gota;
 vec2 dobra=(g.xy*g.z+c.xy*step(.01,c.z))*-.05+fora*bisel*-.05; vec2 p=uv+dobra; vec3 s; float lod=turvo*4.;
 if(lod<.35) s=texture2D(uSala,p).rgb; else { s=vec3(0.); float a=h2(gl_FragCoord.xy)*6.28; for(int i=0;i<9;i++){ float f=(float(i)+.5)/9.; a+=2.39996; s+=textureLod(uSala,p+vec2(cos(a),sin(a))*sqrt(f)*turvo*.036,lod*.62).rgb; } s/=9.; }
 s*=1.-.42*tinta*base; vec3 bafo=mix(vec3(.34,.46,.72),vec3(.66,.58,.56),uCheio*.35)*(.45+.75*nuvem(vP*2.2+vec2(4.,uT*.03))+.3*smoothstep(-1.4,1.4,vP.y)); vec3 k=mix(s,s*.86+bafo*.33,n*.95);
 float beira=tinta*(1.-smoothstep(.2,.95,marca.g))*4.; k+=vec3(.7,.82,1.)*beira*.09*base; k+=vec3(.85,.93,1.)*(pow(g.z,3.)*smoothstep(.35,.0,length(g.xy+vec2(.35,-.4)))*.7+c.z*.05);
 vec3 nn=normalize(vN); float inc=clamp(nn.x*2.2,-1.,1.); float faixa=smoothstep(.2,.0,abs(vP.x*.78+vP.y*.46-.62+inc*2.4))+.55*smoothstep(.06,.0,abs(vP.x*.78+vP.y*.46-.26+inc*2.4)); k+=vec3(.72,.85,1.)*faixa*(.1+.05*n)*(1.-n*.4);
 k+=mix(vec3(.5,.68,1.),vec3(1.,.8,.46),smoothstep(-.5,.7,fora.x*-.6+fora.y))*bisel*(.12+.34*pow(max(0.,dot(fora,normalize(vec2(-.6,.8)))),3.)); k+=vec3(1.,.93,.78)*uBrilho*(.5+.5*smoothstep(1.,.2,r)); k*=1.-.45*smoothstep(.955,1.,r);
 gl_FragColor=vec4(k,1.);
 #include <colorspace_fragment>
}`;
const CONTA_V = `attribute float aI; uniform float uFeito; varying float vA; varying vec3 vN,vV; void main(){ float n=uFeito*${CONTAS}.; vA=clamp(n-aI,0.,1.); vec4 m=modelViewMatrix*instanceMatrix*vec4(position,1.); vN=normalize(normalMatrix*mat3(instanceMatrix)*normal); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }`;
const CONTA_F = `uniform float uT,uCheio; varying float vA; varying vec3 vN,vV; void main(){ vec3 n=normalize(vN); float f=clamp(dot(n,vV),0.,1.), l=pow(max(0.,dot(n,normalize(normalize(vec3(-.5,.8,.6))+vV))),40.); vec3 apagada=mix(vec3(.1,.16,.3),vec3(.3,.42,.68),pow(1.-f,2.))+l*.7; vec3 acesa=mix(vec3(1.,.5,.12),vec3(1.,.94,.74),pow(f,1.6))*(1.15+.18*sin(uT*2.4)*uCheio); gl_FragColor=vec4(mix(apagada,acesa,vA),1.);
 #include <colorspace_fragment>
}`;
const BRASA_V = `attribute float aI; uniform float uFeito,uPx; varying float vA; void main(){ vA=clamp(uFeito*${CONTAS}.-aI,0.,1.); vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=uPx*.42/-m.z; }`;
const BRASA_F = `varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(1.,.56,.18),exp(-d*d*6.)*(1.-smoothstep(.75,1.,d))*.24*vA); }`;

/** Um perfil [para fora, para a frente] que corre em volta do oval, com a mesma largura em toda a volta. */
function moldura(perfil: readonly P2[], rx: number, ry: number, lados = 144): BufferGeometry {
  const n = perfil.length, pos: number[] = [], uv: number[] = [], indice: number[] = [];
  for (let i = 0; i <= lados; i++) { const a = i / lados * VOLTA, c = Math.cos(a), s = Math.sin(a), l = Math.hypot(ry * c, rx * s), nx = ry * c / l, ny = rx * s / l; perfil.forEach(([r, z], k) => { pos.push(c * rx + nx * r, s * ry + ny * r, z); uv.push(i / lados * 10, k / (n - 1)); }); }
  for (let i = 0; i < lados; i++) for (let k = 0; k < n - 1; k++) { const a = i * n + k, b = a + n; indice.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setIndex(indice); g.computeVertexNormals();
  // A emenda da volta divide a normal, senão aparece um risco.
  const nn = g.getAttribute('normal'); for (let k = 0; k < n; k++) { const b = lados * n + k, x = nn.getX(k) + nn.getX(b), y = nn.getY(k) + nn.getY(b), z = nn.getZ(k) + nn.getZ(b), l = Math.hypot(x, y, z) || 1; nn.setXYZ(k, x / l, y / l, z / l); nn.setXYZ(b, x / l, y / l, z / l); }
  return g;
}
/** Uma folha de ouro com a nervura no meio, apontando para +y. */
function folha(longo: number, largo: number) {
  const s = new Shape(); s.moveTo(0, 0); s.bezierCurveTo(largo * .9, longo * .15, largo * .8, longo * .62, 0, longo); s.bezierCurveTo(-largo * .8, longo * .62, -largo * .9, longo * .15, 0, 0);
  const g = placaDe(s, .03, .012, 14), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const h = p.getY(i) / longo; p.setZ(i, p.getZ(i) + Math.sin(h * Math.PI) * longo * .16 - Math.abs(p.getX(i)) * .5); } g.computeVertexNormals(); return g;
}
const noOval = (a: number, fora: number) => { const c = Math.cos(a), s = Math.sin(a), l = Math.hypot(RY * c, RX * s); return { x: c * RX + RY * c / l * fora, y: s * RY + RX * s / l * fora, giro: Math.atan2(RX * s, RY * c) }; };

/** Quem se olha (`chegada`) surge no vidro quando ficar pronto; até lá, só a sala. Nulo quando o aparelho não tem WebGL: quem chama mostra o desenho simples. */
export function montarEspelho(canvas: HTMLCanvasElement, elemento: ElementId, chegada: Promise<RostoPronto | null>): AmpulhetaEmCena | null {
  let renderer: WebGLRenderer;
  try { renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' }); } catch { return null; }
  renderer.setClearColor(0, 0);
  const cena = new Scene(), pendulo = new Group(), corpo = new Group(), camera = new PerspectiveCamera(15, 1, .5, 80);
  const materiais = materiaisDoCuidado(criarMateriais(elemento)), reflexo = criarReflexo(renderer, elemento), usados: { dispose(): void }[] = [materiais, reflexo], grupos: Group[] = [];
  cena.environment = reflexo.textura; cena.environmentIntensity = 1; cena.add(pendulo); pendulo.position.y = -3.4; corpo.position.y = 3.4; pendulo.add(corpo);
  const janela = new DirectionalLight('#ffe3b4', 1.7), lua = new DirectionalLight('#8fb2ff', 1.1), calor = new PointLight('#ffa550', 0, 8, 1.5); janela.position.set(-5, 7, 6); lua.position.set(7, 2, 3); calor.position.set(0, .4, 1.6); cena.add(janela, lua); corpo.add(calor);
  const u = { uT: { value: 0 }, uPx: { value: 1 }, uFeito: { value: 0 }, uCheio: { value: 0 }, uNevoa: { value: 0 }, uBrilho: { value: 0 }, uLado: { value: 0 }, uClaro: { value: 0 }, uR: { value: new Vector2(RX, RY) }, uSala: { value: null as unknown }, uMarca: { value: null as unknown },
    uOuro: { value: 0 }, uEnergia: { value: .7 }, uIdade: { value: 9 }, uForca: { value: 1 }, uC: { value: new Color('#ffbf6b') }, uD: { value: new Color('#fff4d2') } } satisfies Record<string, IUniform>;
  const pele = (vertexShader: string, fragmentShader: string, soma = false) => { const feita = new ShaderMaterial({ vertexShader, fragmentShader, uniforms: u, side: DoubleSide, transparent: soma, depthWrite: !soma, ...(soma ? { blending: AdditiveBlending } : {}) }); usados.push(feita); return feita; };
  const montar = (b: Bancada, dono: Object3D) => { const g = b.montar(materiais); grupos.push(g); dono.add(g); return g; };

  // A moldura: um cordão por fora, o canal azul das contas e um aro polido junto do vidro.
  const b = new Bancada();
  b.por('ouro', moldura([[.02, .0], [0, .07], [.03, .115], [.075, .1], [.09, .05]], RX, RY)).por('fundo', moldura([[.085, .05], [.24, .05]], RX, RY));
  b.por('ouro', moldura([[.235, .05], [.25, .12], [.3, .16], [.36, .13], [.4, .04], [.38, -.07], [.3, -.13], [.1, -.15], [-.05, -.14]], RX, RY));
  const cordao: [number, number, number][] = []; for (let i = 0; i < 360; i++) { const a = i / 360 * VOLTA, o = noOval(a, .4 + Math.cos(a * 60) * .022); cordao.push([o.x, o.y, Math.sin(a * 60) * .024 + .02]); } b.por('latao', fio(cordao, .026, 720, true, 6));
  // Ramos de folhas que sobem dos dois lados até a coroa.
  for (const lado of [1, -1]) {
    for (let i = 0; i < 15; i++) { const a = -Math.PI / 2 + lado * (.34 + i * .172), o = noOval(a, .4), t = .36 + Math.sin(i / 14 * Math.PI) * .07; b.por(i % 2 ? 'latao' : 'ouro', folha(t, .12), { giro: [0, 0, o.giro - Math.PI / 2 + lado * (i % 2 ? 1.22 : .66)], em: [o.x, o.y, i % 2 ? .06 : 0] }); }
    const volta: [number, number, number][] = []; for (let i = 0; i <= 26; i++) { const k = i / 26, a = k * 4.4, r = .26 * (1 - k * .78); volta.push([lado * (.5 - Math.cos(a) * r * 1.1 + k * -.03), RY + .5 + Math.sin(a) * r - .02, .05]); } b.por('ouro', fio(volta, .036, 60, false, 10)).por('ouro', bola(.06), { em: volta[26] });
  }
  // A coroa: a estrela de quatro pontas e a gema.
  const estrela = new Shape(); for (let i = 0; i < 8; i++) { const a = i / 8 * VOLTA + Math.PI / 2, r = i % 2 ? .105 : i % 4 ? .3 : .42; estrela[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } estrela.closePath();
  b.por('latao', placaDe(estrela, .09, .035, 2), { em: [0, RY + .66, .06] }).por('gema', pedraLapidada(.12, .13), { giro: DEITA, em: [0, RY + .66, .11] });
  for (const lado of [1, -1]) b.por('ouro', folha(.36, .1), { giro: [0, 0, lado * -.95], em: [lado * .08, RY + .42, .06] });
  // O cabo: colar de folhas, nós torneados, esmalte azul e a ponta.
  const pe = -RY - .4;
  b.por('ouro', tornoMacio([[.1, 0], [.24, -.05], [.3, -.16], [.2, -.3], [.13, -.38]].map(([r, y]) => [r, y + pe] as const).reverse(), 40, 24)).por('ouro', aro(.17, .04, 40), { giro: DEITA, em: [0, pe - .42, 0] });
  b.por('pedra', tornoMacio([[.12, -1.62], [.17, -1.3], [.165, -.85], [.13, -.44]].map(([r, y]) => [r, y + pe] as const), 40, 30));
  for (let k = 0; k < 2; k++) { const fita: [number, number, number][] = []; for (let i = 0; i <= 60; i++) { const h = i / 60, a = h * VOLTA * 1.6 + k * Math.PI; const r = .135 + Math.sin(h * Math.PI) * .042; fita.push([Math.cos(a) * r, pe - .46 - h * 1.14, Math.sin(a) * r]); } b.por('ouro', fio(fita, .017, 90, false, 8)); }
  b.por('ouro', tornoMacio([[0, -2.02], [.09, -1.98], [.17, -1.86], [.13, -1.74], [.2, -1.68], [.13, -1.6]].map(([r, y]) => [r, y + pe] as const), 40, 26)).por('gema', pedraLapidada(.09, .16), { giro: [Math.PI, 0, 0], em: [0, pe - 2.04, 0] });
  for (const lado of [1, -1]) b.por('latao', folha(.42, .13), { giro: [0, 0, lado * -1.12], em: [lado * .1, pe - .04, .1] });
  // As costas: um sol de raios com a lua no meio, que passa quando ele gira.
  const fundo = new Shape(); fundo.absellipse(0, 0, RX + .12, RY + .12, 0, VOLTA, false, 0); b.por('pedra', new ShapeGeometry(fundo, 60), { giro: [0, Math.PI, 0], em: [0, 0, -.12] });
  for (let i = 0; i < 48; i++) { const a = i / 48 * VOLTA, r0 = .4, x1 = Math.cos(a) * (RX - (i % 2 ? .12 : .02)), y1 = Math.sin(a) * (RY - (i % 2 ? .16 : .03)), x0 = Math.cos(a) * r0, y0 = Math.sin(a) * r0, longo = Math.hypot(x1 - x0, y1 - y0); b.por(i % 2 ? 'latao' : 'ouro', haste(.012, longo, 6), { giro: [0, 0, Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2], em: [(x0 + x1) / 2, (y0 + y1) / 2, -.13] }); }
  const lune = new Shape(); lune.absarc(0, 0, .3, .5, VOLTA - .5, false); lune.absarc(.13, 0, .215, VOLTA - .72, .72, true); lune.closePath(); b.por('latao', placaDe(lune, .05, .02, 24), { giro: [0, Math.PI, 0], em: [0, 0, -.15] }).por('ouro', aro(.38, .026, 64), { em: [0, 0, -.13] });
  montar(b, corpo);

  // As contas do canal: acendem uma a uma, a partir do pé, em volta.
  const conta = new SphereGeometry(.062, 20, 14), contas = new InstancedMesh(conta, pele(CONTA_V, CONTA_F), CONTAS), m4 = new Matrix4(), ordem = new Float32Array(CONTAS), brilhos = new Float32Array(CONTAS * 3);
  for (let i = 0; i < CONTAS; i++) { const o = noOval(-Math.PI / 2 - (i + .5) / CONTAS * VOLTA, .163); m4.makeTranslation(o.x, o.y, .085); contas.setMatrixAt(i, m4); ordem[i] = i; brilhos.set([o.x, o.y, .16], i * 3); }
  conta.setAttribute('aI', new InstancedBufferAttribute(ordem, 1)); contas.frustumCulled = false; corpo.add(contas); usados.push(conta, contas);
  const brasas = new BufferGeometry(); brasas.setAttribute('position', new BufferAttribute(brilhos, 3)); brasas.setAttribute('aI', new BufferAttribute(ordem, 1)); const luzes = new Points(brasas, pele(BRASA_V, BRASA_F, true)); luzes.renderOrder = 5; luzes.frustumCulled = false; corpo.add(luzes); usados.push(brasas);

  // Do outro lado do vidro: a sala e a ferramenta, desenhadas numa tela própria.
  const sala = new Scene(), olho = new PerspectiveCamera(24, 3.4 / 4.2, .5, 40), tela = new WebGLRenderTarget(448, 552, { samples: 4, type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter }), parede = new PlaneGeometry(2, 2);
  usados.push(tela, parede); u.uSala.value = tela.texture; sala.environment = reflexo.textura; sala.environmentIntensity = 1.05; olho.position.z = 9.9;
  const fundoDaSala = new Mesh(parede, pele(`varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,.9999,1.); }`, SALA_F)); fundoDaSala.frustumCulled = false; fundoDaSala.renderOrder = -5; (fundoDaSala.material as ShaderMaterial).depthWrite = false; sala.add(fundoDaSala);
  const vela = new DirectionalLight('#ffd9a0', 2.4), luar = new DirectionalLight('#86a8ff', 1.5), mesa = new Group(); vela.position.set(-4, 5, 6); luar.position.set(6, 1, 2); sala.add(vela, luar, mesa);
  // O rosto enche o oval e a ferramenta sai do vidro: flutua na frente da moldura, embaixo, à direita. No "Fiz", é ela que passa pelo vidro.
  // Se rosto nenhum vier, a ferramenta volta para dentro do vidro.
  const olhar = { x: 0, y: 0 }; let rosto: RostoEmCena | null = null, comRosto = true, solto = false; cena.add(mesa);
  const depois = chegada.then(pronto => {
    if (solto) return;
    if (!pronto) { comRosto = false; mesa.position.set(0, 0, 0); mesa.rotation.z = 0; mesa.scale.setScalar(1); sala.add(mesa); return; }
    rosto = criarRosto(pronto); rosto.grupo.scale.setScalar(1.1); rosto.grupo.position.set(0, -.24 + (770 - pronto.medidas.queixo) * .0023, -1.6); sala.add(rosto.grupo);
  });
  let atual: FerramentaId | null = null, ferramenta: Ferramenta | null = null;
  const por = (id: FerramentaId) => { if (id === atual) return; if (ferramenta) { mesa.remove(ferramenta.grupo); soltar(ferramenta.grupo); ferramenta.soltar?.(); } atual = id; ferramenta = criarFerramenta(id, materiais); mesa.add(ferramenta.grupo); };

  // A marca do dedo: vermelho é vidro limpo, verde é o que está escrito.
  const papel = document.createElement('canvas'); papel.width = 256; papel.height = 312; const tinta = papel.getContext('2d', { willReadFrequently: false })!, marca = new CanvasTexture(papel); usados.push(marca); u.uMarca.value = marca;
  const letras = document.createElement('canvas'); letras.width = 256; letras.height = 312; let escrita = '\0', suja = true, limpou = 0;
  const limpo = document.createElement('canvas'); limpo.width = 128; limpo.height = 156; const mao = limpo.getContext('2d')!;
  const passar = (x: number, y: number, r: number, de?: { x: number; y: number }) => { const X = (v: number) => (v / RX / 2 + .5) * 128, Y = (v: number) => (.5 - v / RY / 2) * 156; mao.lineCap = 'round'; mao.strokeStyle = 'rgba(255,0,0,.55)'; for (const k of [1.25, .9]) { mao.lineWidth = r / RX * 64 * 2 * k; mao.beginPath(); mao.moveTo(X(de?.x ?? x), Y(de?.y ?? y)); mao.lineTo(X(x) + .01, Y(y)); mao.stroke(); } suja = true; limpou = 1; };
  const forma = new Shape(); forma.absellipse(0, 0, RX + .02, RY + .02, 0, VOLTA, false, 0); const vidro = new ShapeGeometry(forma, 72), face = new Mesh(vidro, pele(VIDRO_V, VIDRO_FRAG)); face.position.z = .02; corpo.add(face); usados.push(vidro);

  const plano = new PlaneGeometry(1, 1), halo = new Mesh(plano, pele(PLANO_V, HALO_F, true)); halo.position.set(0, .1, -1.6); halo.scale.set(6.4, 7.6, 1); halo.renderOrder = -1; cena.add(halo); usados.push(plano);
  const pontos = (quantos: number, semente: number, vertices: string, qual: number) => { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(quantos * 3), 3)); g.setAttribute('aG', new BufferAttribute(sorteados(quantos, semente), 4)); const malha = new Points(g, pele(vertices, PONTO_F, true)); malha.frustumCulled = false; malha.renderOrder = qual; cena.add(malha); usados.push(g); return malha; };
  pontos(32, 61, POEIRA_V, 7); const faiscas = pontos(90, 340, FAISCA_V, 8);

  let nevoa = -1, feito = -1, cheio = 0, giraDe = 0, gira = 1, pedido: FerramentaId | null = null, passada = 9, gesto = 0, dedo: { x: number; y: number } | null = null, quadros = 0, ultimo = 0;
  /** O caminho da mão no "Fiz": três passadas largas, de cima para baixo. */
  const caminho = (k: number) => { const a = Math.min(.9999, k) * 3, i = Math.floor(a), f = suave(a - i); return { x: (i % 2 ? 1 - 2 * f : 2 * f - 1) * RX * .86, y: RY * (.68 - i * .62) - f * .3 }; };
  return {
    depois,
    medir: (largura, alturaDaTela, densidade, palco) => {
      renderer.setPixelRatio(densidade); renderer.setSize(largura, alturaDaTela, false);
      const escala = Math.min(palco.altura / ALTURA, palco.largura / LARGURA), longe = alturaDaTela / escala / 2 / Math.tan(camera.fov * Math.PI / 360);
      camera.aspect = largura / alturaDaTela; camera.position.set(0, MEIO, longe); camera.near = Math.max(.5, longe - 9); camera.far = longe + 9; camera.lookAt(0, MEIO, 0);
      camera.setViewOffset(largura, alturaDaTela, largura / 2 - (palco.x + palco.largura / 2), alturaDaTela / 2 - (palco.y + palco.altura / 2), largura, alturaDaTela);
      u.uPx.value = alturaDaTela * densidade / (2 * Math.tan(camera.fov * Math.PI / 360));
    },
    virar: aoChegar => { gesto = 1; if (atual && gira >= 1) { pedido = atual; gira = 0; giraDe = ultimo < 0 ? -1 : 1; } aoChegar?.(); },
    rajada: quanto => { u.uIdade.value = -.75; u.uForca.value = quanto; passada = 0; gesto = 1.6; },
    desenhar: (dt, giro, estado) => {
      ultimo = giro; const parada = dt === 0, ir = (de: number, para: number, r: number) => parada ? para : de + (para - de) * (1 - Math.exp(-dt * r)), alvo = Math.min(1, Math.max(0, estado.fracao)), bafo = estado.nevoa ?? alvo;
      const quer = FERRAMENTAS.find(id => id === estado.objeto) ?? 'pente';
      if (!atual || parada) { por(quer); pedido = null; gira = 1; } else if (quer !== (pedido ?? atual)) { pedido = quer; if (gira >= 1) { gira = 0; giraDe = giro < 0 ? -1 : 1; } }
      if (gira < 1) { gira = Math.min(1, gira + dt / .95); if (gira > .42 && pedido) { por(pedido); pedido = null; mao.clearRect(0, 0, 128, 156); suja = true; } }
      // Se ele está girando para outro cuidado, a mão espera ele chegar, com o vidro embaçado.
      const espera = gira < .92 && passada < .02; if (espera) { passada = 0; u.uIdade.value = -.75; nevoa = Math.max(nevoa, .8); } else passada += dt / .85;
      if (!espera && passada < 1.15) { const a = caminho(Math.max(0, passada - dt / .85)), c = caminho(passada); passar(c.x, c.y, .36, a); }
      nevoa = nevoa < 0 ? bafo : ir(nevoa, passada < 1.1 ? Math.max(nevoa * .98, bafo) : bafo, passada < 4 ? 3.2 : 1.4); feito = feito < 0 ? 0 : ir(feito, alvo, 2.2); if (parada) { feito = alvo; nevoa = bafo; }
      cheio = ir(cheio, alvo >= 1 ? 1 : 0, 1.8); u.uT.value += dt; u.uIdade.value += dt; const t = u.uT.value;
      // O dedo, em medidas do vidro; solto, o vidro embaça de novo.
      const toque = estado.toque?.current ?? null; if (toque) { passar(toque.x, toque.y, .2, dedo ?? undefined); dedo = { ...toque }; } else dedo = null;
      quadros++; if (limpou > 0 && !toque && passada > 1.2 && quadros % 3 === 0) { mao.globalCompositeOperation = 'destination-out'; mao.fillStyle = 'rgba(0,0,0,.035)'; mao.fillRect(0, 0, 128, 156); mao.globalCompositeOperation = 'source-over'; limpou -= dt * 3 / 6; suja = true; if (limpou <= 0) mao.clearRect(0, 0, 128, 156); }
      const texto = estado.escrito ?? ''; if (texto !== escrita && gira > .42) { escrita = texto; escreverNoVidro(letras, texto); suja = true; }
      if (suja) { tinta.globalCompositeOperation = 'source-over'; tinta.fillStyle = '#000'; tinta.fillRect(0, 0, 256, 312); tinta.globalCompositeOperation = 'lighter'; tinta.drawImage(letras, 0, 0); tinta.drawImage(limpo, 0, 0, 256, 312); marca.needsUpdate = true; suja = false; }
      gesto = Math.max(0, gesto - dt / 1.6);
      if (ferramenta) { const f = Math.min(1, gesto * 1.6); ferramenta.mover?.(t, f); ferramenta.grupo.rotation.y = Math.sin(t * .55) * .34 + giro * .9; ferramenta.grupo.rotation.x = Math.sin(t * .43 + 1) * .07; ferramenta.grupo.position.y = Math.sin(t * .8) * .05 + (comRosto ? 0 : .02); ferramenta.grupo.scale.setScalar(comRosto ? 1 : .84 + .05 * f); }
      if (comRosto) {
        const vai = parada || espera ? 0 : suave(Math.min(1, passada / .16)) * (1 - suave(Math.min(1, Math.max(0, (passada - .98) / .5)))), c = caminho(Math.min(1, Math.max(0, passada))), troca = gira < 1 ? Math.abs(gira - .42) < .3 ? .35 + Math.abs(gira - .42) / .3 * .65 : 1 : 1;
        mesa.position.set(LADO.x + (c.x - LADO.x) * vai, LADO.y + (c.y - LADO.y) * vai, 1.15 - .35 * vai); mesa.rotation.z = -.2 + vai * (.35 + c.x * -.3); mesa.scale.setScalar(.52 * troca * (1 + .12 * vai));
        olhar.x = toque ? toque.x / RX * 1.2 : vai > .3 ? c.x / RX * .7 : giro * .8; olhar.y = toque ? -toque.y / RY : vai > .3 ? -c.y / RY * .6 : 0; rosto?.mover(dt, olhar);
      }
      const brilho = passada > .85 ? Math.exp(-(passada - .85) * 3.2) : 0; u.uBrilho.value = parada ? 0 : brilho * .5; u.uNevoa.value = nevoa; u.uFeito.value = feito; u.uCheio.value = cheio; u.uClaro.value = 1 - nevoa; calor.intensity = 3.2 * cheio + 2 * brilho; faiscas.visible = u.uIdade.value > 0 && u.uIdade.value < 1.8;
      const volta = giraDe * suave(gira) * VOLTA; corpo.rotation.y = giro + (gira < 1 ? volta : 0) - .1; corpo.rotation.x = -.05 + (parada ? 0 : Math.sin(t * .7) * .018); pendulo.rotation.z = -.045 + (parada ? 0 : Math.sin(t * .9) * .012); u.uLado.value = Math.sin(corpo.rotation.y) * .9;
      renderer.setRenderTarget(tela); renderer.render(sala, olho); renderer.setRenderTarget(null); renderer.render(cena, camera);
    },
    soltar: () => { solto = true; rosto?.soltar(); grupos.forEach(soltar); if (ferramenta) { soltar(ferramenta.grupo); ferramenta.soltar?.(); } usados.forEach(item => item.dispose()); renderer.dispose(); renderer.forceContextLoss(); },
  };
}
