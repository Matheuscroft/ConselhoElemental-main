/**
 * Os frascos da prateleira, em vidro soprado e feitos por código: um desenho para cada tipo de produto. O líquido fica dentro, no nível
 * pedido (`encher`), e balança quando o frasco anda (`onda`). Cabem na mesma caixa das ferramentas e aparecem também no espelho vivo.
 */
import { BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, ShaderMaterial, SphereGeometry, SRGBColorSpace } from 'three';
import { Bancada, aro, bola, fio, haste, pedraLapidada, torno, tornoMacio, type Materiais, type P2 } from '@/components/reliquias/oficina';
import { VIDRO_V } from '@/components/foco/cena-comum';
import type { TipoDeFrasco } from '@/lib/espelho/ferramentas';

export interface FrascoVivo {
  grupo: Group; /** A altura do pé e a do topo, para assentar na prateleira. */ pe: number; topo: number;
  /** De 0 (vazio) a 1 (cheio). */ encher(nivel: number): void; /** A inclinação do líquido e o tempo. */ onda(x: number, z: number, t: number): void; /** Passou da validade: o líquido fica turvo. */ turvar(quanto: number): void; soltar(): void;
}

const DEITA = [Math.PI / 2, 0, 0] as const, VOLTA = Math.PI * 2, PE = -1.1;
type Emblema = 'onda' | 'flor' | 'sol' | 'gota' | 'folha' | 'lua' | 'estrela' | 'coroa';
interface Receita {
  /** O contorno do vidro, do meio do pé até a boca. */ vidro: readonly P2[]; /** 0 é redondo, 1 é quase um quadrado. */ quadra?: number; /** Quanto ele é mais fino de frente para trás. */ fundo?: number; lapidado?: boolean; bisnaga?: boolean;
  cor: string; /** O líquido: o escuro do miolo e o claro das beiras. */ tinta: readonly [string, string]; /** 1 é um creme, que não deixa a luz passar. */ creme?: number; /** Do chão do líquido até a marca de cheio. */ nivel: P2;
  rotulo?: { y: P2; meio: number; emblema: Emblema }; tampa: (b: Bancada) => void;
}

const bico = (b: Bancada, y: number, r = .2) => b.por('ouro', torno([[r, y - .04], [r + .06, y], [r + .06, y + .17], [r - .02, y + .22], [.08, y + .22]], 48)).por('ouro', haste(.05, .3, 20), { em: [0, y + .34, 0] }).por('latao', haste(.085, .1, 24), { em: [0, y + .3, 0] })
  .por('ouro', tornoMacio([[0, y + .47], [.16, y + .48], [.2, y + .55], [.15, y + .62], [0, y + .64]], 40, 20)).por('ouro', fio([[0, y + .55, 0], [-.22, y + .57, .1], [-.42, y + .54, .2], [-.47, y + .44, .22]], .045, 26, false, 12)).por('gema', pedraLapidada(.06, .05), { em: [0, y + .64, 0] });
const gotas = (b: Bancada, y: number, r = .2, aro1: 'ouro' | 'madeira' = 'ouro') => b.por(aro1, torno([[r, y - .04], [r + .05, y - .02], [r + .05, y + .26], [r, y + .3], [.1, y + .3]], 48)).por('ouro', aro(r + .05, .016, 48), { giro: DEITA, em: [0, y + .02, 0] }).por('ouro', aro(r + .05, .016, 48), { giro: DEITA, em: [0, y + .22, 0] })
  .por('fundo', tornoMacio([[.12, y + .28], [.13, y + .36], [.17, y + .56], [.14, y + .78], [0, y + .86]], 32, 24)).por('marfim', haste(.032, y - PE - .25, 14), { em: [0, (y + PE + .25) / 2, 0] });
const rolha = (b: Bancada, y: number, r: number) => b.por('madeira', haste(r, .3, 32, r * 1.16), { em: [0, y + .06, 0] }).por('ouro', aro(r + .05, .03, 48), { giro: DEITA, em: [0, y - .05, 0] }).por('ouro', bola(.07), { em: [0, y + .27, 0] });

const RECEITAS: Record<TipoDeFrasco, Receita> = {
  limpador: { vidro: [[0, PE], [.5, PE], [.6, PE + .09], [.62, -.3], [.58, .02], [.38, .2], [.22, .26], [.2, .34]], cor: '#bfe6ff', tinta: ['#0c4a78', '#6fd3f5'], nivel: [PE + .1, .02], rotulo: { y: [-.86, -.34], meio: .62, emblema: 'onda' }, tampa: b => { bico(b, .32); } },
  hidratante: { vidro: [[0, PE], [.68, PE], [.8, PE + .1], [.82, -.7], [.78, -.36], [.7, -.28], [.7, -.2]], cor: '#ffe9f2', tinta: ['#b4607c', '#ffd9e0'], creme: 1, nivel: [PE + .1, -.36], rotulo: { y: [-.94, -.52], meio: .55, emblema: 'flor' },
    tampa: b => { b.por('ouro', torno([[.7, -.26], [.77, -.24], [.79, -.18], [.79, -.02], [.72, .05], [.5, .08], [0, .1]], 72)).por('pedra', torno([[.52, .075], [.5, .11], [0, .145]], 56)).por('ouro', aro(.53, .026, 64), { giro: DEITA, em: [0, .09, 0] }).por('gema', pedraLapidada(.13, .16), { em: [0, .13, 0] }); for (let i = 0; i < 36; i++) { const a = i / 36 * VOLTA; b.por('latao', haste(.018, .13, 6), { em: [Math.cos(a) * .793, -.1, Math.sin(a) * .795] }); } } },
  protetor: { vidro: [[0, -.74], [.44, -.74], [.52, -.66], [.53, -.3], [.52, .3], [.5, .92]], bisnaga: true, cor: '#fff0cf', tinta: ['#b85c00', '#ffc24a'], creme: .6, nivel: [-.68, .8], rotulo: { y: [-.5, .12], meio: .62, emblema: 'sol' },
    tampa: b => { b.por('ouro', torno([[0, PE], [.43, PE], [.47, PE + .05], [.45, -.8], [.42, -.74], [0, -.74]], 56)); for (let i = 0; i < 28; i++) { const a = i / 28 * VOLTA; b.por('latao', haste(.016, .2, 6), { em: [Math.cos(a) * .468, -.93, Math.sin(a) * .468] }); } } },
  serum: { vidro: [[0, PE], [.4, PE], [.5, PE + .1], [.5, -.34], [.44, -.1], [.24, .06], [.2, .12], [.2, .22]], cor: '#ffca82', tinta: ['#7a2f06', '#ffae3d'], nivel: [PE + .1, -.14], rotulo: { y: [-.88, -.42], meio: .66, emblema: 'gota' }, tampa: b => { gotas(b, .2); } },
  shampoo: { vidro: [[0, PE], [.52, PE], [.6, PE + .08], [.6, .28], [.55, .5], [.34, .66], [.24, .7], [.24, .8]], quadra: .55, fundo: .72, cor: '#c9f2dc', tinta: ['#0c5a42', '#63dba6'], nivel: [PE + .09, .46], rotulo: { y: [-.72, .02], meio: .5, emblema: 'folha' },
    tampa: b => { b.por('ouro', torno([[.24, .72], [.34, .74], [.35, .8], [.33, 1.04], [.28, 1.1], [0, 1.12]], 56)).por('pedra', torno([[.26, 1.105], [.2, 1.15], [0, 1.17]], 48)).por('gema', pedraLapidada(.06, .06), { em: [0, 1.17, 0] }).por('latao', aro(.35, .02, 56), { giro: DEITA, em: [0, .86, 0] }); } },
  condicionador: { vidro: [[0, PE], [.42, PE], [.56, PE + .12], [.64, -.55], [.56, .1], [.36, .5], [.22, .64], [.22, .74]], cor: '#e6d9ff', tinta: ['#5d41a0', '#dcc8ff'], creme: .85, nivel: [PE + .1, .36], rotulo: { y: [-.82, -.24], meio: .56, emblema: 'lua' },
    tampa: b => { b.por('ouro', torno([[.22, .66], [.28, .68], [.28, .78], [.14, .84]], 48)).por('pedra', new SphereGeometry(.19, 32, 24), { em: [0, .98, 0] }).por('ouro', aro(.19, .018, 40), { giro: DEITA, em: [0, .98, 0] }).por('gema', pedraLapidada(.055, .07), { em: [0, 1.16, 0] }); } },
  pomada: { vidro: [[0, PE], [.72, PE], [.8, PE + .07], [.8, -.62], [.74, -.56], [.74, -.5]], cor: '#d6e2ff', tinta: ['#2c3f70', '#93acf0'], creme: .6, nivel: [PE + .08, -.6], rotulo: { y: [-.98, -.7], meio: .5, emblema: 'estrela' },
    tampa: b => { b.por('latao', torno([[.74, -.56], [.82, -.55], [.84, -.5], [.84, -.34], [.8, -.28], [0, -.24]], 72)).por('ouro', aro(.62, .022, 64), { giro: DEITA, em: [0, -.25, 0] }).por('ouro', aro(.84, .024, 72), { giro: DEITA, em: [0, -.42, 0] }).por('gema', pedraLapidada(.12, .1), { em: [0, -.235, 0] }); for (let i = 0; i < 8; i++) { const a = i / 8 * VOLTA; b.por('ouro', bola(.035), { em: [Math.cos(a) * .42, -.245, Math.sin(a) * .42] }); } } },
  'oleo-de-barba': { vidro: [[0, PE], [.36, PE], [.6, PE + .2], [.64, -.62], [.5, -.3], [.24, -.12], [.19, -.06], [.19, .06]], cor: '#f2d2a0', tinta: ['#4a2206', '#d98b2b'], nivel: [PE + .08, -.42], rotulo: { y: [-.88, -.5], meio: .5, emblema: 'coroa' }, tampa: b => { gotas(b, .04, .19, 'madeira'); } },
  unhas: { vidro: [[0, PE], [.44, PE], [.52, PE + .08], [.52, -.46], [.44, -.34], [.2, -.3], [.18, -.22]], quadra: .75, cor: '#ffd9e4', tinta: ['#7a0a30', '#f0507e'], creme: .35, nivel: [PE + .1, -.42],
    tampa: b => { b.por('ouro', torno([[.18, -.26], [.24, -.25], [.24, -.16], [.2, -.14]], 40)).por('pedra', tornoMacio([[.21, -.14], [.22, -.06], [.17, .4], [.14, .76], [.08, .84], [0, .85]], 40, 30)).por('ouro', aro(.2, .018, 40), { giro: DEITA, em: [0, .04, 0] }).por('ouro', bola(.05), { em: [0, .87, 0] }); } },
  maquiagem: { vidro: [[0, PE], [.42, PE], [.46, PE + .05], [.46, -.02], [.42, .06], [.24, .1], [.24, .16]], quadra: .3, cor: '#ffe6d2', tinta: ['#a86b45', '#f3c9a2'], creme: 1, nivel: [PE + .08, 0], rotulo: { y: [-.8, -.36], meio: .62, emblema: 'flor' },
    tampa: b => { b.por('ouro', torno([[.26, .1], [.44, .12], [.45, .16], [.45, .74], [.41, .8], [0, .82]], 56)).por('pedra', torno([[.455, .3], [.465, .32], [.465, .42], [.455, .44]], 56)).por('gema', pedraLapidada(.09, .08), { em: [0, .82, 0] }); } },
  perfume: { vidro: [[0, PE], [.56, PE], [.72, PE + .2], [.74, -.42], [.54, -.12], [.22, -.02], [.18, .04], [.18, .12]], lapidado: true, fundo: .74, cor: '#ffe2a8', tinta: ['#8a4204', '#ffc24d'], nivel: [PE + .1, -.24],
    tampa: b => { b.por('ouro', torno([[.18, .04], [.24, .06], [.24, .18], [.14, .24], [.12, .32]], 40)).por('ouro', aro(.24, .018, 40), { giro: DEITA, em: [0, .12, 0] }).por('gema', new SphereGeometry(.24, 10, 8), { em: [0, .52, 0], escala: [1, 1.12, 1] }).por('ouro', bola(.05), { em: [0, .81, 0] });
      b.por('ouro', fio([[.2, .13, 0], [.5, .26, .1], [.78, .14, .16], [.9, -.14, .16]], .026, 30, false, 10)).por('pedra', new SphereGeometry(.17, 24, 18), { em: [.92, -.3, .16] }).por('ouro', aro(.17, .014, 32), { giro: DEITA, em: [.92, -.3, .16] }); } },
  higiene: { vidro: [[0, PE], [.56, PE], [.64, PE + .08], [.64, -.36], [.54, -.14], [.26, -.02], [.2, .02], [.2, .1]], quadra: .85, fundo: .86, cor: '#d2f6ff', tinta: ['#0b5f66', '#7ff0e0'], nivel: [PE + .09, -.2], rotulo: { y: [-.9, -.44], meio: .5, emblema: 'gota' }, tampa: b => { bico(b, .08); } },
  outro: { vidro: [[0, PE], [.56, PE], [.68, PE + .12], [.7, -.42], [.6, -.02], [.4, .12], [.36, .2], [.42, .27]], cor: '#d9e6ff', tinta: ['#2a2f8a', '#8fa6ff'], nivel: [PE + .1, -.08], rotulo: { y: [-.86, -.36], meio: .55, emblema: 'estrela' }, tampa: b => { rolha(b, .28, .33); } },
};

/** Do redondo ao quadrado, sem mexer no gargalo; na bisnaga, o fundo achata até a costura. */
function moldar(g: BufferGeometry, r: Receita, encolhe = 0) {
  const p = g.getAttribute('position'), maior = Math.max(...r.vidro.map(([x]) => x)), n = 2 + (r.quadra ?? 0) * 6;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), z = p.getZ(i); const y = p.getY(i), raio = Math.hypot(x, z);
    if (r.quadra && raio > 1e-4) { const c = Math.abs(x / raio), s = Math.abs(z / raio), k = Math.min(1, Math.max(0, (raio - .26) / (maior * .8 - .26))), estica = 1 / Math.pow(Math.pow(c, n) + Math.pow(s, n), 1 / n); x *= 1 + (estica - 1) * k; z *= 1 + (estica - 1) * k; }
    if (r.fundo) { const k = Math.min(1, Math.max(0, (raio - .22) / (maior * .7 - .22))); z *= 1 + (r.fundo - 1) * k; }
    if (r.bisnaga) { const h = Math.min(1, Math.max(0, (y + .7) / 1.62)), k = h * h * (3 - 2 * h); z *= 1 - k * (.93 - encolhe); x *= 1 + k * .2; }
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals(); return g;
}
/** A emenda do torno divide a normal, senão aparece um risco no vidro. */
function semRisco(g: BufferGeometry) {
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), vistos = new Map<string, number[]>();
  for (let i = 0; i < p.count; i++) { const chave = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`, lista = vistos.get(chave); if (lista) lista.push(i); else vistos.set(chave, [i]); }
  for (const lista of vistos.values()) { if (lista.length < 2) continue; let x = 0, y = 0, z = 0; for (const i of lista) { x += n.getX(i); y += n.getY(i); z += n.getZ(i); } const l = Math.hypot(x, y, z) || 1; for (const i of lista) n.setXYZ(i, x / l, y / l, z / l); }
  return g;
}
const raioEm = (perfil: readonly P2[], y: number) => { for (let i = 1; i < perfil.length; i++) { const [r0, y0] = perfil[i - 1], [r1, y1] = perfil[i]; if (y1 > y0 && y >= y0 && y <= y1) return r0 + (r1 - r0) * (y - y0) / (y1 - y0); } return perfil[perfil.length - 1][0]; };

const LIQUIDO_V = `varying vec3 vP,vN,vV; void main(){ vP=position; vec4 m=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }`;
const LIQUIDO_F = `uniform vec3 uFundo,uClara; uniform float uNivel,uCreme,uT,uTurvo; uniform vec2 uOnda; varying vec3 vP,vN,vV;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
void main(){ float mexe=min(1.,length(uOnda)*5.); float alto=uNivel+dot(vP.xz,uOnda)+(1.-uCreme*.8)*mexe*.02*sin(vP.x*9.+uT*7.); if(vP.y>alto) discard;
 vec3 fundo=mix(uFundo,vec3(.13,.12,.09),uTurvo*.7), clara=mix(uClara,vec3(.42,.4,.32),uTurvo*.75); vec3 n=normalize(vN), v=normalize(vV), c;
 float prof=clamp((alto-vP.y)/1.1,0.,1.);
 if(!gl_FrontFacing){ float borda=smoothstep(.12,.62,length(vP.xz)); c=mix(mix(fundo,clara,.18+.45*uCreme),mix(clara,vec3(1.),.12),borda*.6+uCreme*.15); }
 else { float d=clamp(dot(n,v),0.,1.), f=pow(1.-d,2.2); float passa=pow(smoothstep(-.3,1.,dot(n,normalize(vec3(.66,-.3,.5)))),1.6); float luz=clamp(dot(n,normalize(vec3(-.6,.55,.6)))*.62+.38,0.,1.);
  vec3 claro=mix(fundo*.75,clara,clamp(.34*passa+.3*f+.1*(1.-prof)*(1.-prof),0.,1.)); vec3 massa=mix(fundo*.7,clara,clamp(.02+.9*luz*luz-.2*prof,0.,1.)); c=mix(claro,massa,uCreme);
  c+=mix(clara,vec3(1.),.5)*smoothstep(.035,.0,alto-vP.y)*.45; c+=vec3(1.,.95,.85)*pow(max(0.,dot(n,normalize(normalize(vec3(-.5,.6,.7))+v))),50.)*.3;
  for(int k=0;k<2;k++){ float e=k==0?6.:10.; vec2 q=vec2(atan(vP.x,vP.z)*e*.5,(vP.y-uT*(.05+.03*float(k)))*e); vec2 i=floor(q),g=fract(q)-.5; float a=h(i+float(k)*7.); if(a>.86){ float r=.12+.16*h(i+3.); float l=length(g-(vec2(h(i+5.),h(i+8.))-.5)*.4); c+=clara*(smoothstep(r,r*.7,l)-.7*smoothstep(r*.72,r*.4,l))*.5*(1.-uCreme)*(1.-uTurvo)*d; } } }
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;

/** O vidro do frasco: beiras acesas, a janela refletida, um risco de luz do lado e o fundo grosso. */
const CASCA_F = `uniform vec3 uCor; uniform float uForca,uPe; varying vec3 vN; varying vec3 vV; varying float vH;
float caixa(float x,float m,float b){ return smoothstep(b,0.,abs(x)-m); }
void main(){ vec3 n=normalize(vN); vec3 v=normalize(vV); n*=sign(dot(n,v)+1e-4); float d=clamp(dot(n,v),0.,1.), f=pow(1.-d,2.); vec3 r=reflect(-v,n);
 float janela=caixa(r.x+.62,.15,.05)*caixa(r.y-.4,.3,.06); janela*=1.-.7*caixa(r.x+.62,.01,.02); janela*=1.-.7*caixa(r.y-.42,.01,.02);
 float risco=caixa(n.x-.84,.03,.08)*smoothstep(-.7,.1,n.y)*smoothstep(.75,.2,n.y); float beira=smoothstep(.35,.95,f); float chao=smoothstep(.16,.0,vH-uPe)*(.35+.65*smoothstep(-.4,.9,n.x));
 vec3 borda=mix(uCor,vec3(.74,.86,1.),.45); vec3 c=borda*(f*.35+beira*.75)+vec3(1.,.95,.86)*janela*.8+borda*risco*.6+borda*chao*.4;
 float a=clamp(f*.3+beira*.42+janela*.5+risco*.32+chao*.22+.03,0.,.95); gl_FragColor=vec4(c/max(a,.25)*uForca*.62,a*uForca);
 #include <colorspace_fragment>
}`;

const PINTA: Record<Emblema, (c: CanvasRenderingContext2D) => void> = {
  onda: c => { for (const y of [-26, 0, 26]) { c.beginPath(); c.moveTo(-52, y); c.bezierCurveTo(-34, y - 26, -18, y - 26, 0, y); c.bezierCurveTo(18, y + 26, 34, y + 26, 52, y); c.stroke(); } },
  flor: c => { for (let i = 0; i < 6; i++) { c.save(); c.rotate(i / 6 * VOLTA); c.beginPath(); c.ellipse(0, -30, 13, 24, 0, 0, VOLTA); c.stroke(); c.restore(); } c.beginPath(); c.arc(0, 0, 8, 0, VOLTA); c.fill(); },
  sol: c => { c.beginPath(); c.arc(0, 0, 24, 0, VOLTA); c.stroke(); c.beginPath(); c.arc(0, 0, 9, 0, VOLTA); c.fill(); for (let i = 0; i < 12; i++) { const a = i / 12 * VOLTA, l = i % 2 ? 46 : 58; c.beginPath(); c.moveTo(Math.cos(a) * 34, Math.sin(a) * 34); c.lineTo(Math.cos(a) * l, Math.sin(a) * l); c.stroke(); } },
  gota: c => { c.beginPath(); c.moveTo(0, -56); c.bezierCurveTo(12, -24, 40, -4, 40, 20); c.arc(0, 20, 40, 0, Math.PI); c.bezierCurveTo(-40, -4, -12, -24, 0, -56); c.stroke(); c.beginPath(); c.arc(0, 20, 20, .4, 1.8); c.stroke(); },
  folha: c => { for (const lado of [1, -1]) { c.beginPath(); c.moveTo(0, 54); c.bezierCurveTo(lado * 62, 18, lado * 40, -34, 0, -58); c.stroke(); for (const y of [-14, 8, 28]) { c.beginPath(); c.moveTo(0, y + 10); c.lineTo(lado * (28 - Math.abs(y - 6) * .4), y - 10); c.stroke(); } } c.beginPath(); c.moveTo(0, 62); c.lineTo(0, -40); c.stroke(); },
  lua: c => { c.beginPath(); c.arc(0, 0, 46, .7, VOLTA - .7); c.arc(20, 0, 32, VOLTA - .98, .98, true); c.closePath(); c.fill(); c.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * VOLTA, r = i % 2 ? 4 : 14; c.lineTo(32 + Math.cos(a) * r, Math.sin(a) * r); } c.fill(); },
  estrela: c => { c.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * VOLTA - Math.PI / 2, r = i % 2 ? 15 : 58; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.beginPath(); c.arc(0, 0, 38, 0, VOLTA); c.stroke(); },
  coroa: c => { c.beginPath(); c.moveTo(-50, 34); c.lineTo(-54, -26); c.lineTo(-24, 4); c.lineTo(0, -46); c.lineTo(24, 4); c.lineTo(54, -26); c.lineTo(50, 34); c.closePath(); c.stroke(); for (const [x, y] of [[-54, -34], [0, -56], [54, -34]]) { c.beginPath(); c.arc(x, y, 6, 0, VOLTA); c.fill(); } },
};
/** O rótulo de pergaminho: filete duplo e o emblema do tipo. */
function papel(emblema: Emblema, proporcao: number) {
  const tela = document.createElement('canvas'), alto = 192, largo = Math.round(alto * proporcao); tela.width = largo; tela.height = alto; const c = tela.getContext('2d')!;
  const luz = c.createRadialGradient(largo / 2, alto / 2, 10, largo / 2, alto / 2, largo * .7); luz.addColorStop(0, '#f8ebcc'); luz.addColorStop(1, '#d9b877'); c.fillStyle = luz; c.fillRect(0, 0, largo, alto);
  c.strokeStyle = c.fillStyle = '#5b3a10'; c.lineWidth = 5; c.strokeRect(9, 9, largo - 18, alto - 18); c.lineWidth = 2; c.strokeRect(18, 18, largo - 36, alto - 36);
  for (const x of [26, largo - 26]) for (const y of [26, alto - 26]) { c.beginPath(); c.arc(x, y, 4, 0, VOLTA); c.fill(); }
  c.translate(largo / 2, alto / 2); c.lineWidth = 6; c.lineCap = c.lineJoin = 'round'; c.scale(.98, .98); PINTA[emblema](c);
  const t = new CanvasTexture(tela); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t;
}
/** Uma faixa que veste a frente do frasco. */
function faixa(r: Receita, [y0, y1]: P2, meio: number) {
  const colunas = 28, pos: number[] = [], uv: number[] = [], indice: number[] = [];
  for (let k = 0; k <= 6; k++) { const y = y0 + (y1 - y0) * k / 6, raio = raioEm(r.vidro, y); for (let i = 0; i <= colunas; i++) { const a = (i / colunas * 2 - 1) * meio; pos.push(Math.sin(a) * raio, y, Math.cos(a) * raio); uv.push(i / colunas, k / 6); } }
  for (let k = 0; k < 6; k++) for (let i = 0; i < colunas; i++) { const a = k * (colunas + 1) + i, b = a + colunas + 1; indice.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setIndex(indice); moldar(g, r);
  const p = g.getAttribute('position'), n = g.getAttribute('normal'); for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * .014, p.getY(i), p.getZ(i) + n.getZ(i) * .014);
  return g;
}

export function criarFrasco(tipo: TipoDeFrasco, materiais: Materiais): FrascoVivo {
  const r = RECEITAS[tipo], grupo = new Group(), usados: { dispose(): void }[] = [], lados = r.lapidado ? 8 : 72;
  const guardar = <T extends { dispose(): void }>(item: T): T => { usados.push(item); return item; };
  const b = new Bancada(); r.tampa(b); const metais = b.montar(materiais); grupo.add(metais);
  if (r.bisnaga) { const costura = guardar(new CylinderGeometry(.6, .6, .1, 40)); costura.scale(1, 1, .075); const malha = new Mesh(costura, materiais.ouro); malha.position.y = .95; grupo.add(malha); }

  // O líquido: o mesmo contorno, um pouco para dentro, com o chão de vidro grosso embaixo.
  const [chao, cheio] = r.nivel, dentro: P2[] = [[0, chao], [Math.max(.05, raioEm(r.vidro, chao + .02) * .88 - .02), chao]];
  for (let i = 1; i <= 18; i++) { const y = chao + .04 + (cheio + .16 - chao - .04) * i / 18; dentro.push([Math.max(.05, raioEm(r.vidro, y) * .93 - .015), y]); } dentro.push([0, cheio + .17]);
  const corpo = guardar(r.lapidado ? moldar(torno(dentro, lados), r, .02) : semRisco(moldar(torno(dentro, lados), r, .02)));
  const u = { uFundo: { value: new Color(r.tinta[0]) }, uClara: { value: new Color(r.tinta[1]) }, uNivel: { value: 0 }, uCreme: { value: r.creme ?? 0 }, uT: { value: 0 }, uTurvo: { value: 0 }, uOnda: { value: { x: 0, y: 0 } } };
  const liquido = new Mesh(corpo, guardar(new ShaderMaterial({ vertexShader: LIQUIDO_V, fragmentShader: LIQUIDO_F, uniforms: u, side: DoubleSide }))); grupo.add(liquido);

  const casca = guardar(r.lapidado ? moldar(torno(r.vidro, lados), r) : semRisco(moldar(r.bisnaga ? torno(r.vidro.flatMap(([x, y], i) => i < 3 ? [[x, y] as const] : Array.from({ length: 8 }, (_, k) => { const [x0, y0] = r.vidro[i - 1]; return [x0 + (x - x0) * (k + 1) / 8, y0 + (y - y0) * (k + 1) / 8] as const; })), lados) : tornoMacio(r.vidro.slice(1), lados, 44), r)));
  const vidro = (forca: number, ordem: number, lado: 0 | 1) => { const malha = new Mesh(casca, guardar(new ShaderMaterial({ vertexShader: VIDRO_V, fragmentShader: CASCA_F, uniforms: { uCor: { value: new Color(r.cor) }, uForca: { value: forca }, uPe: { value: r.vidro[0][1] } }, side: lado, transparent: true, depthWrite: false }))); malha.renderOrder = ordem; grupo.add(malha); };
  vidro(.5, 1, 1); vidro(1, 3, 0);

  if (r.rotulo) {
    const { y, meio, emblema } = r.rotulo, largura = 2 * meio * raioEm(r.vidro, (y[0] + y[1]) / 2), malha = new Mesh(guardar(faixa(r, y, meio)), guardar(new MeshStandardMaterial({ map: guardar(papel(emblema, largura / (y[1] - y[0]))), roughness: .74, metalness: 0, side: DoubleSide })));
    malha.renderOrder = 4; grupo.add(malha);
  }
  let topo = PE; metais.traverse(no => { if (no instanceof Mesh) { no.geometry.computeBoundingBox(); topo = Math.max(topo, no.geometry.boundingBox.max.y); } });
  const frasco: FrascoVivo = {
    grupo, pe: PE, topo: r.bisnaga ? 1 : topo,
    encher: nivel => { const v = Math.min(1, Math.max(0, nivel)); liquido.visible = v > .004; u.uNivel.value = chao + (cheio - chao) * v; },
    onda: (x, z, t) => { u.uOnda.value.x = x; u.uOnda.value.y = z; u.uT.value = t; },
    turvar: quanto => { u.uTurvo.value = quanto; },
    soltar: () => { metais.traverse(no => { if (no instanceof Mesh) (no.geometry as BufferGeometry).dispose(); }); usados.forEach(item => item.dispose()); },
  };
  frasco.encher(.72); return frasco;
}
