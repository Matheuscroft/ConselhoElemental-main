/**
 * O relógio de tinta do Ateliê em 3D, todo feito por código: um tinteiro de vidro em cima, uma pena de ouro que pinga e o
 * vidro graduado que enche. Cada camada de cor é um bloco do tempo; na sessão, a cor do Fogo leva um veio da área que divide
 * os pontos. Na pausa a torneira fecha e a gota fica presa na ponta da pena.
 */
import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DirectionalLight, DoubleSide, FrontSide, Group, LatheGeometry, Mesh, Path, PerspectiveCamera,
  PlaneGeometry, PointLight, Points, RingGeometry, Scene, ShaderMaterial, Shape, SphereGeometry, Vector2, Vector3, WebGLRenderer, type IUniform, type Side,
} from 'three';
import { Bancada, aro, bola, criarMateriais, criarReflexo, fio, haste, pedraLapidada, placaDe, soltar, torno, tornoMacio, type P2 } from '@/components/reliquias/oficina';
import { FAISCA_V, LUZ_F, LUZ_V, POEIRA_V, PONTO_F, RUIDO, VIDRO_F, VIDRO_V, sorteados, suave, type AmpulhetaEmCena } from '@/components/foco/cena-comum';
import { TINTA_DO_ELEMENTO, type Tinta } from '@/lib/atelie/tintas';
import type { ElementId } from '@/types';

const ALTURA = 4.9, LARGURA = 3.2, MEIO = .2, TROCA = 1.5, CORES = 10;
/** O vidro de baixo: raio, fundo e altura da tinta quando cheio. */
const RAIO = .8, FUNDO = -1.6, CHEIO = 1.6;
/** A ponta da pena, de onde a gota cai. */
const PONTA = .33;

/** Em repouso ela fica um pouco de lado, para a coluna de trás não passar no meio do vidro. */
const TRES_QUARTOS = .36;

/** O tinteiro: raio por altura, na mesma curva para o vidro e para a tinta. */
const TINTEIRO: P2[] = new CatmullRomCurve3([[.1, .8], [.13, .86], [.34, .96], [.72, 1.14], [.95, 1.4], [1, 1.68], [.9, 1.94], [.74, 2.08]].map(([r, y]) => new Vector3(r, y, 0)), false, 'centripetal').getPoints(64).map(p => [p.x, p.y] as const);
const PAREDE = .045, TOPO_DA_TINTA = 1.86, VOLUME: number[] = [0];
const raioEm = (y: number) => { let i = 1; while (i < TINTEIRO.length - 1 && TINTEIRO[i][1] < y) i++; const [r0, y0] = TINTEIRO[i - 1], [r1, y1] = TINTEIRO[i]; return Math.max(.02, r0 + (r1 - r0) * Math.min(1, Math.max(0, (y - y0) / (y1 - y0 || 1))) - PAREDE); };
const PE = TINTEIRO[0][1] + .02, PASSOS = 48, alturaDe = (i: number) => PE + (TOPO_DA_TINTA - PE) * i / PASSOS;
for (let i = 1; i <= PASSOS; i++) VOLUME.push(VOLUME[i - 1] + raioEm((alturaDe(i) + alturaDe(i - 1)) / 2) ** 2);
/** A altura da tinta no tinteiro para o que resta: ele afunila, então o nível cai mais depressa no fim. */
const nivelDoTinteiro = (resta: number) => { const alvo = VOLUME[PASSOS] * resta; let i = 1; while (i < PASSOS && VOLUME[i] < alvo) i++; return alturaDe(i - 1 + Math.min(1, (alvo - VOLUME[i - 1]) / (VOLUME[i] - VOLUME[i - 1]))); };

const TINTA_COMUM = `uniform vec3 uCores[${CORES}]; uniform float uFins[${CORES}]; uniform int uQuantas; uniform vec3 uVeio; uniform float uParte,uT0,uT1,uNivel,uPe,uT,uOuro,uBatida; ${RUIDO}
vec3 camada(float t){ vec3 c=uCores[0]; for(int i=1;i<${CORES};i++){ if(i>=uQuantas) break; c=mix(c,uCores[i],smoothstep(-.012,.012,t-uFins[i-1])); } return c; }
float corrente(vec3 p){ float g=p.y*1.7+uT*.12, s=sin(g), o=cos(g); vec3 q=vec3(o*p.x-s*p.z,p.y*.9-uT*.035,s*p.x+o*p.z); float w=ruido(q*1.7+uT*.04); return nuvem(q*1.9+vec3(w*2.,w*1.1,-w*1.7)); }
vec3 misturar(float t,float n){ vec3 c=camada(clamp(t+(n-.5)*.09*step(1.5,float(uQuantas)),0.,1.)); float corte=.5+(.5-uParte)*.4; return mix(c,uVeio,smoothstep(-.05,.075,n-corte)*step(.001,uParte)); }`;
const TINTA_V = `uniform float uNivel,uRaio; varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vec3 p=position; if(p.y>uNivel){ p.y=uNivel; p.xz=normalize(p.xz+vec2(1e-5,0.))*uRaio; }
 vP=p; vec4 m=modelViewMatrix*vec4(p,1.); vN=normalize(normalMatrix*normal); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }`;
const TINTA_F = `${TINTA_COMUM} varying vec3 vP; varying vec3 vN; varying vec3 vV;
void main(){ vec3 n=normalize(vN); n*=sign(dot(n,vV)+1e-4); float l=clamp(dot(n,normalize(vec3(-.55,.6,.55)))*.5+.5,0.,1.), f=pow(1.-clamp(dot(n,vV),0.,1.),2.4); float m=corrente(vP*1.25);
 float t=mix(uT0,uT1,clamp((vP.y-uPe)/max(uNivel-uPe,.001),0.,1.)); vec3 c=misturar(t,m); vec3 viva=c;
 c*=.16+.74*l*l; c*=.6+.8*smoothstep(.3,.72,m); c+=viva*viva*f*.7; c+=viva*viva*smoothstep(.6,.8,m)*.4;
 float q=uNivel-vP.y, r=length(vP.xz), funda=uBatida*.75; c+=viva*1.1*smoothstep(funda+.04,funda*.3,q)*exp(-uBatida*1.7)*smoothstep(.75,.1,r+(m-.5))*step(.0001,uT1);
 c+=viva*smoothstep(.05,0.,q)*.55; vec3 gr=vP*34.; float h=h31(floor(gr)); c+=mix(vec3(1.),vec3(1.,.8,.4),uOuro)*step(.972-uOuro*.03,h)*smoothstep(.42,.08,length(fract(gr)-.5))*(.35+uOuro)*pow(.5+.5*sin(uT*(1.+h*3.)+h*900.),4.);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
/** A superfície: ondas em anel a cada gota. */
const FACE_V = `uniform float uRaio,uNivel,uBatida,uOnda,uT; varying vec3 vP; varying float vA; varying vec3 vN; varying vec3 vV;
void main(){ float r=length(position.xy); vec2 d=position.xy/max(r,.001); float forca=uOnda*exp(-uBatida*2.4)*exp(-r*1.6)*smoothstep(uBatida*2.6+.1,uBatida*2.6-.25,r); float a=r*24.-uBatida*20.; vA=sin(a)*forca; float inclina=cos(a)*forca*.9+sin(r*6.+uT*1.4)*.03;
 vec3 p=vec3(position.x*uRaio,uNivel+vA*.035,position.y*uRaio); vP=p; vec4 m=modelViewMatrix*vec4(p,1.); vN=normalize(normalMatrix*vec3(-d.x*inclina,1.,-d.y*inclina)); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }`;
const FACE_F = `${TINTA_COMUM} varying vec3 vP; varying float vA; varying vec3 vN; varying vec3 vV;
void main(){ float m=corrente(vP*1.25); vec3 c=misturar(uT1,m), n=normalize(vN); float b=pow(max(dot(n,normalize(normalize(vec3(-.4,.75,.35))+vV)),0.),40.); c=c*(.7+.7*smoothstep(.3,.7,m))+c*vA*1.3+vec3(1.,.95,.88)*b*.55; c=mix(c,vec3(1.,.74,.3),uOuro*.3); gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
const GOTA_V = `varying vec3 vN; varying vec3 vV; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }`;
const GOTA_F = `uniform vec3 uCor; varying vec3 vN; varying vec3 vV; void main(){ vec3 n=normalize(vN); float f=pow(1.-clamp(dot(n,vV),0.,1.),1.6), b=pow(max(dot(n,normalize(vec3(-.5,.75,.6))),0.),24.); gl_FragColor=vec4(uCor*(.55+1.1*f)+b*.9,1.);
 #include <colorspace_fragment>
}`;
/** Os respingos de cada gota que chega. */
const RESPINGO_V = `attribute vec4 aG; uniform float uBatida,uNivelDeBaixo,uPx,uOnda; varying float vF; varying float vC;
void main(){ float t=uBatida*(1.5+aG.w*.5), sai=.12+.3*aG.x; vec3 p=vec3(cos(aG.y)*sai*t,uNivelDeBaixo+t*(.75+.55*aG.z)-t*t*1.5,sin(aG.y)*sai*t); vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; vC=.2; vF=step(uNivelDeBaixo-.01,p.y)*smoothstep(0.,.04,uBatida)*uOnda; gl_PointSize=uPx*(.028+.03*aG.w)/-m.z; }`;

/** A pena: ombros largos, ponta fina, o respiro e o corte. Três delas, uma para cada lado que se vê. */
function pena(): Shape {
  const s = new Shape(); s.moveTo(0, 0); s.bezierCurveTo(.03, .1, .15, .19, .165, .33); s.bezierCurveTo(.17, .42, .12, .46, .11, .54); s.lineTo(-.11, .54); s.bezierCurveTo(-.12, .46, -.17, .42, -.165, .33); s.bezierCurveTo(-.15, .19, -.03, .1, 0, 0);
  const corte = new Path(); corte.moveTo(-.006, .07); corte.lineTo(-.006, .235); corte.absarc(0, .27, .036, -Math.PI / 2 - .17, -Math.PI / 2 + .17 - Math.PI * 2, true); corte.lineTo(.006, .07); corte.closePath(); s.holes.push(corte);
  return s;
}

function armacao(materiais: ReturnType<typeof criarMateriais>): Group {
  const b = new Bancada(), deitado = [Math.PI / 2, 0, 0] as const, volta = (i: number, raio: number) => { const a = Math.PI + i / 3 * Math.PI * 2; return [Math.sin(a) * raio, Math.cos(a) * raio] as const; };
  b.por('latao', torno([[0, -2.02], [1.22, -2.02], [1.33, -1.98], [1.35, -1.9], [1.27, -1.83], [1.1, -1.79], [1.02, -1.7], [.96, -1.66], [0, -1.65]], 80));
  b.por('ouro', aro(1.34, .03, 88), { giro: deitado, em: [0, -1.94, 0] }).por('ouro', aro(.99, .024, 72), { giro: deitado, em: [0, -1.69, 0] }).por('ouro', aro(RAIO + .02, .042, 64), { giro: deitado, em: [0, -1.62, 0] }).por('ouro', aro(RAIO + .01, .034, 64), { giro: deitado, em: [0, .14, 0] });
  for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; b.por('ouro', bola(.024), { em: [Math.sin(a) * 1.17, -1.795, Math.cos(a) * 1.17] }); }
  const coluna: P2[] = [[.1, -1.8], [.1, -1.74], [.055, -1.68], [.04, -1.3], [.05, -.55], [.036, -.46], [.07, -.38], [.07, -.32], [.036, -.24], [.05, -.14], [.038, .8], [.055, 1.32], [.095, 1.4], [.095, 1.48]];
  for (let i = 0; i < 3; i++) {
    const [x, z] = volta(i, 1.18), [px, pz] = volta(i, 1.06), [gx, gz] = volta(i, 1.2);
    b.por('ouro', tornoMacio(coluna, 18, 90), { em: [x, 0, z] }).por('ouro', bola(.12), { em: [px, -2.09, pz] }).por('gema', pedraLapidada(.1, .2, 6), { em: [gx, 1.56, gz] });
    // As marcas do vidro, uma a cada quinto do tempo.
    for (let marca = 1; marca < 5; marca++) { const y = FUNDO + CHEIO * marca / 5, meio = (i + .5) / 3 * Math.PI * 2 + Math.PI - TRES_QUARTOS, abre = .2; b.por('ouro', fio([-1, -.5, 0, .5, 1].map(p => { const a = meio + p * abre; return [Math.sin(a) * (RAIO + .012), y, Math.cos(a) * (RAIO + .012)] as const; }), .011, 14, false, 6)); }
    const a = Math.PI + (i + .5) / 3 * Math.PI * 2, nib = placaDe(pena(), .026, .006, 14); nib.translate(0, PONTA, .052); nib.rotateY(a - TRES_QUARTOS); b.por('ouro', nib);
  }
  b.por('ouro', aro(1.14, .055, 88), { giro: deitado, em: [0, 1.48, 0] }).por('ouro', aro(1.01, .026, 72), { giro: deitado, em: [0, 1.5, 0] });
  b.por('fundo', torno([[.006, PONTA + .05], [.05, PONTA + .22], [.075, .82]], 20)).por('latao', torno([[.1, .76], [.18, .78], [.2, .82], [.2, .88], [.15, .93], [.1, .94]], 36)).por('ouro', aro(.2, .018, 40), { giro: deitado, em: [0, .85, 0] });
  b.por('latao', torno([[0, 2.06], [.76, 2.06], [.83, 2.09], [.83, 2.15], [.72, 2.21], [.4, 2.29], [.16, 2.35], [.08, 2.4], [0, 2.4]], 72)).por('ouro', aro(.82, .026, 72), { giro: deitado, em: [0, 2.12, 0] }).por('ouro', aro(.42, .016, 48), { giro: deitado, em: [0, 2.29, 0] });
  b.por('ouro', bola(.07), { em: [0, 2.42, 0] }).por('gema', pedraLapidada(.095, .24, 6), { em: [0, 2.55, 0] });
  return b.montar(materiais);
}

/** A torneira do lado do bico: em pé, aberta; deitada, fechada. */
function torneira(materiais: ReturnType<typeof criarMateriais>): Group {
  const b = new Bancada();
  b.por('ouro', haste(.026, .2, 12), { giro: [0, 0, Math.PI / 2], em: [.1, 0, 0] }).por('ouro', haste(.03, .3, 12), { em: [.2, 0, 0] }).por('ouro', bola(.05), { em: [.2, .15, 0] }).por('ouro', bola(.05), { em: [.2, -.15, 0] });
  return b.montar(materiais);
}

/** Nulo quando o aparelho não tem WebGL: quem chama mostra o desenho simples. */
export function montarClepsidra(canvas: HTMLCanvasElement, elemento: ElementId): AmpulhetaEmCena | null {
  let renderer: WebGLRenderer;
  try { renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' }); } catch { return null; }
  renderer.setClearColor(0, 0);
  const cena = new Scene(), corpo = new Group(), camera = new PerspectiveCamera(22, 1, .5, 80);
  const materiais = criarMateriais(elemento), reflexo = criarReflexo(renderer, elemento), usados: { dispose(): void }[] = [materiais, reflexo];
  cena.environment = reflexo.textura; cena.environmentIntensity = .95; cena.add(corpo);
  const janela = new DirectionalLight('#ffe3b4', 1.4), dentro = new PointLight(TINTA_DO_ELEMENTO[elemento], 5, 5); janela.position.set(-5, 7, 5); cena.add(janela); corpo.add(dentro);

  const u = {
    uT: { value: 0 }, uPx: { value: 1 }, uOuro: { value: 0 }, uEnergia: { value: 1 }, uIdade: { value: 9 }, uForca: { value: 1 }, uBatida: { value: 9 }, uNivelDeBaixo: { value: FUNDO }, uCor: { value: new Color() },
    uC: { value: new Color(TINTA_DO_ELEMENTO[elemento]) }, uD: { value: new Color('#fff2d8') },
  } satisfies Record<string, IUniform>;
  const pele = (vertexShader: string, fragmentShader: string, uniforms: Record<string, IUniform> = u, soma = false) => { const feita = new ShaderMaterial({ vertexShader, fragmentShader, uniforms, side: DoubleSide, transparent: soma, depthWrite: !soma, ...(soma ? { blending: AdditiveBlending } : {}) }); usados.push(feita); return feita; };

  const moldura = armacao(materiais), chave = torneira(materiais); chave.position.set(.1, .85, .1); chave.rotation.y = -.5 - TRES_QUARTOS; corpo.add(moldura, chave);

  /** Um corpo de tinta: a parede que para no nível e a superfície. */
  const face = new RingGeometry(.0001, 1, 64, 26); usados.push(face);
  const tinta = (perfil: readonly P2[], pe: number, onda: number) => {
    const proprios = { uCores: { value: Array.from({ length: CORES }, () => new Color()) }, uFins: { value: Array.from({ length: CORES }, () => 1) }, uQuantas: { value: 1 }, uVeio: { value: new Color() }, uParte: { value: 0 }, uT0: { value: 0 }, uT1: { value: 1 }, uNivel: { value: pe }, uRaio: { value: .1 }, uPe: { value: pe }, uOnda: { value: onda } };
    const uniforms = { ...u, ...proprios, ...(onda ? {} : { uBatida: { value: 9 } }) }, forma = new LatheGeometry(perfil.map(([r, y]) => new Vector2(r, y)), 64), grupo = new Group();
    grupo.add(new Mesh(forma, pele(TINTA_V, TINTA_F, uniforms)), new Mesh(face, pele(FACE_V, FACE_F, uniforms))); grupo.children.forEach(no => { no.frustumCulled = false; }); corpo.add(grupo); usados.push(forma);
    return {
      grupo, u: proprios,
      pintar: (tintas: readonly Tinta[], veio?: { cor: string; parte: number }) => {
        proprios.uQuantas.value = Math.max(1, Math.min(CORES, tintas.length)); proprios.uParte.value = veio?.parte ?? 0; if (veio) proprios.uVeio.value.set(veio.cor);
        for (let i = 0; i < CORES; i++) { const t = tintas[Math.min(i, tintas.length - 1)]; proprios.uCores.value[i].set(t?.cor ?? TINTA_DO_ELEMENTO[elemento]); proprios.uFins.value[i] = t?.ate ?? 1; }
      },
    };
  };
  const dentroDoVidro = RAIO - .05, baixo = tinta([[.001, FUNDO - .02], [dentroDoVidro * .9, FUNDO - .02], [dentroDoVidro, FUNDO + .02], ...Array.from({ length: 24 }, (_, i) => [dentroDoVidro, FUNDO + .06 + (CHEIO + .02) * i / 23] as const)], FUNDO, 1);
  const cima = tinta(Array.from({ length: PASSOS + 1 }, (_, i) => [raioEm(alturaDe(i)), alturaDe(i)] as const), PE, 0);

  const jarro = new LatheGeometry([[.001, FUNDO - .04], [RAIO * .92, FUNDO - .04], [RAIO, FUNDO + .03], [RAIO, -.8], [RAIO, .1], [RAIO + .015, .16]].map(([r, y]) => new Vector2(r, y)), 72), tinteiro = new LatheGeometry(TINTEIRO.map(([r, y]) => new Vector2(r, y)), 72); usados.push(jarro, tinteiro);
  for (const [side, forca, ordem] of [[BackSide, .5, 4], [FrontSide, 1, 6]] as readonly [Side, number, number][]) {
    const vidro = new ShaderMaterial({ vertexShader: VIDRO_V, fragmentShader: VIDRO_F, uniforms: { uCor: { value: new Color('#8fb2f0') }, uForca: { value: forca * .62 } }, side, transparent: true, depthWrite: false, premultipliedAlpha: true }); usados.push(vidro);
    for (const forma of [jarro, tinteiro]) { const malha = new Mesh(forma, vidro); malha.renderOrder = ordem; corpo.add(malha); }
  }

  const formaDaGota = new SphereGeometry(.062, 20, 16), gota = new Mesh(formaDaGota, pele(GOTA_V, GOTA_F)); usados.push(formaDaGota); corpo.add(gota);
  const pontos = (quantos: number, semente: number, vertices: string, dono: Group | Scene, ordem: number) => {
    const forma = new BufferGeometry(); forma.setAttribute('position', new BufferAttribute(new Float32Array(quantos * 3), 3)); forma.setAttribute('aG', new BufferAttribute(sorteados(quantos, semente), 4));
    const malha = new Points(forma, pele(vertices, PONTO_F, { ...u, uOnda: baixo.u.uOnda }, true)); malha.frustumCulled = false; malha.renderOrder = ordem; dono.add(malha); usados.push(forma); return malha;
  };
  const respingos = pontos(12, 19, RESPINGO_V, corpo, 5), faiscas = pontos(90, 140, FAISCA_V, cena, 8); pontos(52, 71, POEIRA_V, cena, 7);
  const plano = new PlaneGeometry(1, 1), chao = new Mesh(plano, pele(LUZ_V, LUZ_F, u, true)); usados.push(plano); chao.rotation.x = -Math.PI / 2; chao.position.y = -2.2; chao.scale.set(6.6, 5, 1); cena.add(chao);

  let fracao = -1, pausa = 0, ouro = 0, fase = 0, troca = -1, tinha = 0, tintas: readonly Tinta[] | undefined, veio: { cor: string; parte: number } | undefined, chegou: (() => void) | undefined;
  const corEm = (t: number) => { const lista = tintas ?? []; return (lista.find(item => t < item.ate) ?? lista[lista.length - 1])?.cor ?? TINTA_DO_ELEMENTO[elemento]; };
  return {
    medir: (largura, altura, densidade, palco) => {
      renderer.setPixelRatio(densidade); renderer.setSize(largura, altura, false);
      const escala = Math.min(palco.altura / ALTURA, palco.largura / LARGURA), visto = altura / escala, longe = visto / 2 / Math.tan(camera.fov * Math.PI / 360);
      camera.aspect = largura / altura; camera.position.set(0, MEIO + longe * Math.sin(.13), longe * Math.cos(.13)); camera.near = Math.max(.5, longe - 9); camera.far = longe + 9; camera.lookAt(0, MEIO, 0);
      camera.setViewOffset(largura, altura, largura / 2 - (palco.x + palco.largura / 2), altura / 2 - (palco.y + palco.altura / 2), largura, altura);
      u.uPx.value = altura * densidade / (2 * Math.tan(camera.fov * Math.PI / 360));
    },
    virar: aoChegar => { troca = 0; tinha = Math.max(0, fracao); chegou = aoChegar; },
    rajada: quanto => { u.uIdade.value = 0; u.uForca.value = quanto; u.uBatida.value = 0; },
    desenhar: (dt, giro, estado) => {
      const parada = dt === 0, ir = (de: number, para: number, ritmo: number) => parada ? para : de + (para - de) * (1 - Math.exp(-dt * ritmo));
      if (estado.tintas && (estado.tintas !== tintas || estado.veio !== veio)) { tintas = estado.tintas; veio = estado.veio; cima.pintar(tintas, veio); if (troca < 0 || parada) baixo.pintar(tintas, veio); }
      const alvo = Math.min(1, Math.max(0, estado.fracao));
      if (troca < 0 || parada) fracao = fracao < 0 || parada || Math.abs(alvo - fracao) > .5 ? alvo : ir(fracao, alvo, 2.2);
      pausa = ir(pausa, estado.correndo ? 0 : 1, 5); ouro = ir(ouro, estado.cumprido ? 1 : 0, 1.4);
      // Trocar de frasco: o de baixo escoa, o de cima enche com a cor nova.
      let embaixo = Math.max(0, fracao), resta = 1 - embaixo;
      if (troca >= 0 && !parada) {
        troca = Math.min(1, troca + dt / TROCA); embaixo = tinha * (1 - suave(troca / .55)); resta = (1 - alvo) * suave((troca - .15) / .85); fracao = alvo;
        if (troca >= 1) { troca = -1; embaixo = alvo; resta = 1 - alvo; if (tintas) baixo.pintar(tintas, veio); chegou?.(); chegou = undefined; }
      }
      const nivel = FUNDO + CHEIO * embaixo, noTinteiro = nivelDoTinteiro(resta), pinga = resta > .002 && troca < 0;
      u.uT.value += dt; u.uIdade.value += dt; u.uBatida.value += dt; u.uOuro.value = ouro; u.uEnergia.value = (1 - pausa * .6) * (.8 + ouro * .8); faiscas.visible = u.uIdade.value < 1.8; faiscas.position.y = nivel; u.uNivelDeBaixo.value = nivel;
      baixo.grupo.visible = embaixo > .001; baixo.u.uNivel.value = nivel; baixo.u.uRaio.value = dentroDoVidro; baixo.u.uT1.value = embaixo;
      cima.grupo.visible = resta > .002; cima.u.uNivel.value = noTinteiro; cima.u.uRaio.value = raioEm(noTinteiro); cima.u.uT0.value = fracao;
      // A gota: cresce na ponta da pena, cai e faz onda. Na pausa ela espera, presa.
      const distancia = Math.max(.05, PONTA - nivel), queda = Math.sqrt(distancia / 5.2), ciclo = .5 + queda;
      if (pinga && !parada) { const antes = fase; if (estado.correndo || fase > .5) fase += dt; else fase = Math.min(.5, fase + dt); if (antes < ciclo && fase >= ciclo) { u.uBatida.value = 0; fase = 0; } }
      const crescendo = Math.min(1, fase / .5), caiu = Math.max(0, fase - .5), y = PONTA - .03 - caiu * caiu * 5.2; gota.visible = pinga && (parada || fase > .02); respingos.visible = u.uBatida.value < 1.2 && embaixo > .004;
      const cheia = parada ? .9 : crescendo; gota.position.y = parada ? PONTA - .04 : y; gota.scale.set(.3 + .7 * cheia, (.35 + .65 * cheia) * (1 + (caiu ? .25 : .3 * cheia) + pausa * .06 * Math.sin(u.uT.value * 2.4)), .3 + .7 * cheia);
      const cor = corEm(embaixo); u.uCor.value.set(cor); u.uC.value.lerp(u.uCor.value, parada ? 1 : 1 - Math.exp(-dt * 3)); dentro.color.copy(u.uC.value); dentro.intensity = 3 + 4 * embaixo + 3 * ouro; dentro.position.y = FUNDO + CHEIO * embaixo * .6;
      chave.rotation.x = pausa * Math.PI / 2; corpo.rotation.set(0, giro + TRES_QUARTOS, 0); corpo.position.y = parada ? 0 : Math.sin(u.uT.value * .7) * .02;
      renderer.render(cena, camera);
    },
    soltar: () => { soltar(moldura); soltar(chave); usados.forEach(item => item.dispose()); renderer.dispose(); renderer.forceContextLoss(); },
  };
}
