/**
 * O corpo humano da Enfermaria em 3D: pele, olhos, cabelo curto e roupa de exame, com as marcas de cada situação na própria
 * pele. Cada situação tem cor e forma: cheio, pontos, listras e contorno. Parte ausente some e deixa um traço de luz; prótese
 * vira metal. Nada aqui diagnostica: só mostra o que foi registrado.
 */
import {
  Box3, BufferAttribute, BufferGeometry, Color, CustomBlending, DoubleSide, Group, LineBasicMaterial, LineLoop, LineSegments, MathUtils, Mesh, PerspectiveCamera, Points, Raycaster, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderer,
  OneFactor, OneMinusSrcAlphaFactor, type IUniform,
} from 'three';
import { RUIDO } from '@/components/foco/cena-comum';
import { chaveDoLocal, type Local } from '@/lib/enfermaria/corpo';
import { lerCorpo, lerMalha, pertence, type CorpoDaMalha, type CorpoId, type Malha } from '@/lib/enfermaria/malha';
import type { SituacaoDoProblema } from '@/lib/enfermaria/tipos';
import { COR_DA_SITUACAO } from './comum';

/** `parte` aproxima da parte dada em `focar`. */
export type Enquadre = 'corpo' | 'rosto' | 'parte';
export interface MarcasDoCorpo { situacoes: ReadonlyMap<string, SituacaoDoProblema>; proteses: ReadonlySet<string>; ausentes: ReadonlySet<string>; /** Onde o problema começa: ganha um ponto de luz. O que só é afetado fica sem ponto. */ origens: ReadonlySet<string> }
export interface CorpoEmCena {
  medir: (largura: number, altura: number, dpr: number) => void;
  desenhar: (dt: number, giro: number, enquadre: Enquadre) => void;
  marcar: (marcas: MarcasDoCorpo) => void;
  escolher: (chaves: readonly string[]) => void;
  focar: (chaves: readonly string[]) => void;
  vestir: (corpo: CorpoId, pele: string) => Promise<void>;
  /** A parte sob o ponto do canvas, em pixels. */
  tocar: (x: number, y: number) => Local | null;
  soltar: () => void;
}

const SITUACOES: readonly SituacaoDoProblema[] = ['ativo', 'investigando', 'recuperacao', 'acompanhando'];

const COSTAS = new Set<string>(['coluna-cervical', 'coluna-toracica', 'coluna-lombar', 'costas', 'gluteos']);

const CORPO_V = `attribute vec4 aMarca; attribute vec3 aEstado; attribute vec4 aTom; attribute vec2 aMais; uniform float uRespira;
varying vec3 vP,vN,vV; varying vec4 vMarca,vTom; varying vec3 vEstado; varying vec2 vMais;
void main(){ vec3 p=position; float peito=exp(-pow((p.y-12.1)/1.5,2.))*smoothstep(2.3,1.2,abs(p.x)); p+=normal*vec3(.35,.2,1.)*peito*uRespira*.07; p.y+=smoothstep(10.,13.,p.y)*uRespira*.025;
 vP=position; vN=normalMatrix*normal; vMarca=aMarca; vEstado=aEstado; vTom=aTom; vMais=aMais; vec4 m=modelViewMatrix*vec4(p,1.); vV=-m.xyz; gl_Position=projectionMatrix*m; }`;
/** aTom: sombra, lábio, unha, cabelo. aMais: calção, faixa. aEstado: escolhida, prótese, ausente. */
const CORPO_F = `uniform vec3 uPele,uOlhoE,uOlhoD,uCores[4],uLuz; uniform float uT,uFaixa,uVarre,uPerto; varying vec3 vP,vN,vV; varying vec4 vMarca,vTom; varying vec3 vEstado; varying vec2 vMais; ${RUIDO}
float luzDe(vec3 n,vec3 l){ return max(dot(n,l),0.); }
void main(){ if(vEstado.z>.5) discard; vec3 V=normalize(vV), N=normalize(vN); bool corte=!gl_FrontFacing; if(corte) N=normalize(V+vec3(0.,.25,0.));
 float poro=ruido(vP*34.)*.5+ruido(vP*90.)*.5, mancha=ruido(vP*2.3), manchinha=ruido(vP*9.); vec3 Nf=normalize(N+(vec3(ruido(vP*70.),ruido(vP*70.+31.),ruido(vP*70.+67.))-.5)*.1*(.4+.6*uPerto));
 float ao=clamp(vTom.x*1.12,0.,1.); vec3 pele=uPele*(.9+.16*mancha)*(.96+.08*poro); pele=mix(pele,pele*vec3(1.05,.93,.91),smoothstep(.4,.85,manchinha)*.3);
 vec3 olho=vP.x>0.?uOlhoE:uOlhoD, d=vP-olho; float lado=sign(vP.x), eOlho=step(.99,vMais.x)*step(.99,vMais.y);
 // Rosto: faces e nariz mais corados, sobrancelha e a sombra das pálpebras.
 float corado=exp(-dot(d-vec3(lado*.12,-.42,.1),d-vec3(lado*.12,-.42,.1))*9.)+exp(-dot(vP-vec3(0.,olho.y-.34,olho.z+.5),vP-vec3(0.,olho.y-.34,olho.z+.5))*16.); pele=mix(pele,pele*vec3(1.08,.86,.83),clamp(corado,0.,1.)*.45);
 float bx=d.x*lado, arco=.235+.05*sin(clamp((bx+.24)/.62,0.,1.)*3.1416)-.05*smoothstep(.1,.4,bx), fio=ruido(vec3(vP.x*22.+vP.y*40.*lado,vP.y*26.,3.));
 float cenho=smoothstep(.066,.03,abs(d.y-arco)*(1.+.7*smoothstep(.1,.4,bx))+.007*(1.-fio))*smoothstep(-.27,-.18,bx)*smoothstep(.42,.24,bx)*step(0.,d.z);
 float grao=ruido(vP*11.)*.45+ruido(vP*26.)*.35+ruido(vP*55.)*.2; float cabelo=smoothstep(.43,.62,vTom.w+(grao-.5)*.2), fios=ruido(vP*vec3(46.,20.,46.))*.6+ruido(vP*80.)*.4; vec3 corCabelo=mix(vec3(.036,.027,.025),uPele*.2,.25);
 pele=mix(pele,mix(pele*.42,corCabelo,.78+.22*fios),cabelo*(.9+.08*fios)); pele=mix(pele,corCabelo,cenho*.92*(.85+.15*fio));
 pele=mix(pele,uPele*vec3(.86,.5,.5),smoothstep(.12,.75,vTom.y)*.62*(1.-eOlho)); pele=mix(pele,uPele*vec3(1.08,.96,.95)+.05,smoothstep(.3,.8,vTom.z)*.55*(1.-eOlho));
 float dentroCalcao=smoothstep(.5,.503,vMais.x), dentroFaixa=smoothstep(.5,.503,vMais.y)*uFaixa, roupa=max(dentroCalcao,dentroFaixa)*(1.-eOlho); float barra=max(dentroCalcao*smoothstep(.553,.547,vMais.x),dentroFaixa*smoothstep(.543,.537,vMais.y));
 float trama=.86+.14*sin(vP.y*120.)*sin(atan(vP.x,vP.z)*150.); vec3 pano=mix(vec3(.052,.077,.12),vec3(.078,.112,.165),barra)*trama*(.85+.3*mancha);
 vec3 L=normalize(vec3(-.55,.62,.72)), L2=normalize(vec3(.85,.15,.45)), Lc=normalize(vec3(.75,.35,-.75)), Lc2=normalize(vec3(-.85,.25,-.6));
 float nl=dot(Nf,L), abre=clamp((nl+.32)/1.32,0.,1.); abre*=abre; vec3 difusa=mix(vec3(abre),vec3(pow(abre,.82),abre,pow(abre,1.06)),.85); vec3 sombra=pow(vec3(ao),vec3(1.25,1.6,1.7));
 vec3 H=normalize(L+V), H2=normalize(L2+V); float f=pow(1.-max(dot(N,V),0.),4.), nh=luzDe(Nf,H); float oleoso=.82+.22*poro; float brilho=(pow(nh,16.)*.12+pow(nh,60.)*.07)*oleoso*(1.-cenho*.8)+pow(luzDe(Nf,H2),30.)*.05;
 vec3 base=mix(pele,pano,roupa); vec3 ceu=mix(vec3(.12,.1,.1),vec3(.34,.4,.52),N.y*.5+.5);
 vec3 c=base*(difusa*vec3(1.34,1.31,1.27)*mix(sombra,vec3(1.),.25)+ceu*sombra*.8+vec3(.2,.27,.4)*luzDe(Nf,L2)*sombra); c+=mix(vec3(1.,.95,.88)*brilho*(1.-cabelo*.75),vec3(.1)*pow(nh,8.),roupa)*sombra;
 c+=(uLuz*.55*pow(luzDe(N,Lc),1.5)+vec3(.34,.5,.75)*.5*pow(luzDe(N,Lc2),1.5))*(.25+f)*ao*mix(1.,.6,roupa);
 if(eOlho>.5){ float r=length(d.xy)/max(length(d),.001), frente=step(0.,d.z); float iris=smoothstep(.53,.49,r)*frente, menina=smoothstep(.23,.19,r)*frente; vec3 bola=mix(vec3(.66,.63,.61),vec3(.62,.42,.38),smoothstep(.5,1.,r)*.6); vec3 cor=mix(vec3(.2,.105,.05),vec3(.36,.2,.09),ruido(vec3(atan(d.y,d.x)*7.,r*8.,1.))); cor*=.4+.8*smoothstep(.53,.34,r);
  c=mix(mix(bola,cor,iris),vec3(.012),menina)*(.2+.85*abre)*mix(.45,1.,ao)*(.55+.45*smoothstep(.16,-.02,d.y)); c+=vec3(1.)*pow(luzDe(N,normalize(H+vec3(-.06,.12,0.))),240.)*.9; }
 // Prótese: metal escovado, com um aro de luz no encaixe.
 float metal=smoothstep(.47,.53,vEstado.y); if(metal>0.){ float esc=.9+.1*ruido(vec3(vP.x*4.,vP.y*70.,vP.z*4.)); vec3 R=reflect(-V,N); float cel=smoothstep(-.2,.9,R.y)*.55+pow(max(dot(R,L),0.),14.)*1.1+pow(max(dot(R,L2),0.),10.)*.35; vec3 aco=vec3(.42,.47,.54)*(.18+cel)*esc*mix(.5,1.,ao)+f*vec3(.3,.4,.55); aco+=uLuz*exp(-pow((vEstado.y-.56)/.035,2.))*.9; float anel=smoothstep(.86,1.,sin(vP.y*5.5)); aco*=1.-anel*.35; c=mix(c,aco,metal); }
 if(corte){ c=pele*(.55+.4*nl); }
 // As marcas: a pele continua por baixo; a forma diz a situação mesmo sem a cor.
 float onda=.5+.5*sin(uT*2.2); vec2 tela=gl_FragCoord.xy/uPerto; vec2 malha2=vec2(vP.y*3.4,(abs(N.x)>.75?vP.z:vP.x)*3.4);
 for(int i=0;i<4;i++){ float w=vMarca[i]; if(w<.02) continue; float dentro=smoothstep(.34,.62,w), beira=exp(-pow((w-.5)/.13,2.)), forma; vec3 k=uCores[i];
  if(i==0) forma=dentro*(.62+.14*onda); else if(i==1){ vec2 g=fract(malha2)-.5; forma=dentro*(.2+.72*smoothstep(.3,.22,length(g))); } else if(i==2) forma=dentro*(.2+.62*smoothstep(.06,-.06,abs(fract((malha2.x+malha2.y)*.62)-.5)-.24)); else forma=dentro*.1+beira*.95;
  vec3 pintado=k*(.32+.78*abre+.3*ceu)*mix(.5,1.,ao)+k*brilho; c=mix(c,pintado,forma); c+=k*(beira*.16+dentro*.05)*(.7+.3*onda); }
 float esc=vEstado.x; if(esc>.02){ float beira=exp(-pow((esc-.5)/.14,2.)), dentro=smoothstep(.35,.65,esc); c=mix(c,c*vec3(1.16,1.06,.86)+uLuz*.1,dentro); c+=uLuz*(beira*(.65+.25*onda)+dentro*f*.7); }
 float v=(vP.y-uVarre)/.16; c+=uLuz*(exp(-v*v)*.85+.2*exp(-max(-v,0.)*.16)*step(v,0.)*step(-.5,uVarre))*step(uVarre,17.5);
 c=c/(1.+max(max(c.r,c.g),c.b)*.16)*1.1; gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
/** O que falta: só um contorno de luz, em traços. */
const FALTA_F = `uniform vec3 uLuz; uniform float uT; varying vec3 vP,vN,vV; varying vec4 vMarca,vTom; varying vec3 vEstado; varying vec2 vMais;
void main(){ if(vEstado.z<.5) discard; float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.6), traco=smoothstep(.35,.5,fract(vP.y*2.6)); float a=f*(.18+.5*traco); gl_FragColor=vec4(mix(vec3(.5,.62,.8),uLuz,.25)*a,a*.35);
 #include <colorspace_fragment>
}`;
const PONTO_V = `attribute vec3 aCor; attribute vec3 aFora; uniform float uTam; varying vec3 vCor; varying float vVe;
void main(){ vec4 m=modelViewMatrix*vec4(position+aFora*.12,1.); vVe=smoothstep(-.05,.35,dot(normalize(normalMatrix*aFora),normalize(-m.xyz))); vCor=aCor; gl_PointSize=uTam; m.z+=.5; gl_Position=projectionMatrix*m; }`;
const PONTO_F = `uniform float uT; varying vec3 vCor; varying float vVe;
void main(){ float r=length(gl_PointCoord-.5)*2., pulso=fract(uT*.45); float miolo=smoothstep(.27,.21,r), claro=smoothstep(.36,.3,r)*(1.-miolo), anel=exp(-pow((r-mix(.34,.95,pulso))/.06,2.))*(1.-pulso); float a=max(max(miolo,claro),anel*.8)*vVe; if(a<.01) discard; gl_FragColor=vec4(mix(vCor,vec3(1.),claro*(1.-miolo)*.85),a);
 #include <colorspace_fragment>
}`;

const guardados = new Map<string, Promise<ArrayBuffer>>();
/** Cada arquivo desce uma vez por visita. */
function baixar(nome: string): Promise<ArrayBuffer> {
  let vem = guardados.get(nome);
  if (!vem) { vem = fetch(`/enfermaria/${nome}.bin`).then(r => { if (!r.ok) throw new Error(`Corpo: ${r.status}`); return r.arrayBuffer(); }); guardados.set(nome, vem); vem.catch(() => guardados.delete(nome)); }
  return vem;
}

export async function montarCorpo(canvas: HTMLCanvasElement, corpo: CorpoId, pele: string, parada: boolean): Promise<CorpoEmCena | null> {
  let renderer: WebGLRenderer;
  try { renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { return null; }
  let malha: Malha, atual: CorpoDaMalha;
  try { malha = lerMalha(await baixar('malha')); atual = lerCorpo(await baixar(corpo), malha.vertices); } catch (erro) { renderer.dispose(); renderer.forceContextLoss(); throw erro; }
  renderer.setClearColor(0, 0);

  const luz = new Color('#f2c777'), cena = new Scene(), camera = new PerspectiveCamera(20, 1, 1, 200), girador = new Group();
  const u: Record<string, IUniform> = {
    uPele: { value: new Color(pele) }, uOlhoE: { value: new Vector3() }, uOlhoD: { value: new Vector3() }, uCores: { value: SITUACOES.map(s => new Color(COR_DA_SITUACAO[s])) }, uLuz: { value: luz },
    uT: { value: 0 }, uFaixa: { value: 1 }, uVarre: { value: parada ? 99 : -1 }, uPerto: { value: 1 }, uRespira: { value: 0 }, uTam: { value: 26 },
  };
  const geo = new BufferGeometry(), n = malha.vertices, tom = new Uint8Array(n * 4), mais = new Uint8Array(n * 2), marca = new Float32Array(n * 4), estado = new Float32Array(n * 3);
  geo.setIndex(new BufferAttribute(malha.indices, 1));
  for (let i = 0; i < n; i++) { tom[i * 4 + 1] = malha.labio[i]; tom[i * 4 + 2] = malha.unha[i]; tom[i * 4 + 3] = malha.cabelo[i]; mais[i * 2] = malha.calcao[i]; mais[i * 2 + 1] = malha.faixa[i]; }
  geo.setAttribute('aTom', new BufferAttribute(tom, 4, true)); geo.setAttribute('aMais', new BufferAttribute(mais, 2, true)); geo.setAttribute('aMarca', new BufferAttribute(marca, 4)); geo.setAttribute('aEstado', new BufferAttribute(estado, 3));
  const pintura = new ShaderMaterial({ uniforms: u, vertexShader: CORPO_V, fragmentShader: CORPO_F, side: DoubleSide });
  const falta = new ShaderMaterial({ uniforms: u, vertexShader: CORPO_V, fragmentShader: FALTA_F, transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor });
  const figura = new Mesh(geo, pintura), sombraDoQueFalta = new Mesh(geo, falta); sombraDoQueFalta.visible = false; sombraDoQueFalta.renderOrder = 2;
  const pontosGeo = new BufferGeometry(), pontosMat = new ShaderMaterial({ uniforms: u, vertexShader: PONTO_V, fragmentShader: PONTO_F, transparent: true, depthWrite: false }), pontos = new Points(pontosGeo, pontosMat); pontos.frustumCulled = false; pontos.renderOrder = 3;
  girador.add(figura, sombraDoQueFalta, pontos); cena.add(girador);

  // O homem vitruviano: o círculo e o quadrado ao fundo, e o prato graduado no chão.
  const fio = new LineBasicMaterial({ color: luz, transparent: true, opacity: .2, depthWrite: false }), chao = new LineBasicMaterial({ color: luz, transparent: true, opacity: .42, depthWrite: false });
  const linha = (pts: number[], mat: LineBasicMaterial, fechada = true) => { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pts), 3)); const l = fechada ? new LineLoop(g, mat) : new LineSegments(g, mat); l.renderOrder = -1; return l; };
  const volta = (raio: number, y: number, deitada: boolean, z = 0) => Array.from({ length: 128 }, (_, i) => { const a = i / 128 * Math.PI * 2; return deitada ? [Math.sin(a) * raio, y, Math.cos(a) * raio] : [Math.sin(a) * raio, y + Math.cos(a) * raio, z]; }).flat();
  const fundo = new Group(), prato = new Group(); fundo.add(linha(volta(7.1, 8.6, false, -5), fio), linha([-5.4, -.2, -5, 5.4, -.2, -5, 5.4, 17.3, -5, -5.4, 17.3, -5], fio)); cena.add(fundo);
  prato.add(linha(volta(3.1, 0, true), chao), linha(volta(3.45, 0, true), fio), linha(Array.from({ length: 72 }, (_, i) => { const a = i / 72 * Math.PI * 2, r = i % 6 ? 3.24 : 3.1; return [Math.sin(a) * r, 0, Math.cos(a) * r, Math.sin(a) * 3.45, 0, Math.cos(a) * 3.45]; }).flat(), chao, false)); girador.add(prato);

  const atualizarCorpo = (c: CorpoDaMalha, id: CorpoId) => {
    atual = c; geo.setAttribute('position', new BufferAttribute(c.posicoes, 3)); geo.computeVertexNormals(); geo.computeBoundingSphere();
    for (let i = 0; i < n; i++) tom[i * 4] = c.sombra[i];
    geo.attributes.aTom.needsUpdate = true; (u.uOlhoE.value as Vector3).fromArray(c.olhos[0]); (u.uOlhoD.value as Vector3).fromArray(c.olhos[1]); u.uFaixa.value = id === 'masculino' ? 0 : 1;
  };
  atualizarCorpo(atual, corpo);

  let marcas: MarcasDoCorpo = { situacoes: new Map(), proteses: new Set(), ausentes: new Set(), origens: new Set() }, escolhida = '', brilhoAlvo = 0, brilho = 0, pesoEscolhida = new Float32Array(n), focadas: ReadonlySet<string> = new Set();
  const foco = { meio: new Vector3(), raio: 0 };
  const olhar = { x: 0, y: 0, longe: 0, alto: 0, pronto: false };
  /** O ponto da pele que mais representa a parte: o mais próximo do meio dela, na camada de fora. */
  const pontosDasMarcas = () => {
    const pos = geo.attributes.position, nor = geo.attributes.normal, p: number[] = [], cor: number[] = [], fora: number[] = [];
    malha.locais.forEach((local, k) => {
      const situacao = marcas.situacoes.get(chaveDoLocal(local)); if (!situacao || !marcas.origens.has(chaveDoLocal(local)) || marcas.ausentes.has(chaveDoLocal(local))) return;
      // Olhos e ouvidos são dois: cada um ganha o seu ponto. No resto sem lado, o ponto fica no meio do corpo.
      const aosPares = local.parte === 'olhos' || local.parte === 'ouvidos', costas = COSTAS.has(local.parte), v = new Vector3();
      for (const lado of aosPares ? [-1, 1] : [0]) {
        const meio = new Vector3(), serve = (i: number) => malha.parteDe[i] === k && (!lado || pos.getX(i) * lado > 0); let quantos = 0;
        for (let i = 0; i < n; i++) if (serve(i)) { meio.add(v.fromBufferAttribute(pos, i)); quantos++; }
        meio.divideScalar(quantos || 1); if (!lado && !local.lado) meio.x = 0; meio.z += costas ? -2 : 2;
        let melhor = 0, dist = Infinity; for (let i = 0; i < n; i++) if (serve(i)) { v.fromBufferAttribute(pos, i).sub(meio); const d = v.x * v.x * 5 + v.y * v.y * 2 + v.z * v.z; if (d < dist) { dist = d; melhor = i; } }
        p.push(pos.getX(melhor), pos.getY(melhor), pos.getZ(melhor)); fora.push(nor.getX(melhor), nor.getY(melhor), nor.getZ(melhor)); new Color(COR_DA_SITUACAO[situacao]).toArray(cor, cor.length);
      }
    });
    pontosGeo.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); pontosGeo.setAttribute('aCor', new BufferAttribute(new Float32Array(cor), 3)); pontosGeo.setAttribute('aFora', new BufferAttribute(new Float32Array(fora), 3)); pontos.visible = p.length > 0;
  };
  const pintar = () => {
    SITUACOES.forEach((s, k) => { const peso = pertence(malha, new Set([...marcas.situacoes].filter(([, qual]) => qual === s).map(([chave]) => chave)), 3); for (let i = 0; i < n; i++) marca[i * 4 + k] = peso[i]; });
    const metal = pertence(malha, marcas.proteses, 2), some = pertence(malha, marcas.ausentes, 2); for (let i = 0; i < n; i++) { estado[i * 3 + 1] = metal[i]; estado[i * 3 + 2] = some[i]; }
    geo.attributes.aMarca.needsUpdate = true; geo.attributes.aEstado.needsUpdate = true; sombraDoQueFalta.visible = marcas.ausentes.size > 0; pontosDasMarcas();
  };
  const acender = () => { for (let i = 0; i < n; i++) estado[i * 3] = pesoEscolhida[i] * brilho; geo.attributes.aEstado.needsUpdate = true; };
  let pedidoDeCorpo = 0, proporcao = 1, alturaPx = 1; const raio = new Raycaster(), mira = new Vector2();

  const medirFoco = () => {
    const pos = geo.attributes.position, v = new Vector3(), caixa = new Box3(); for (let i = 0; i < n; i++) if (focadas.has(chaveDoLocal(malha.locais[malha.parteDe[i]]))) caixa.expandByPoint(v.fromBufferAttribute(pos, i));
    if (caixa.isEmpty()) foco.raio = 0; else { caixa.getCenter(foco.meio); foco.raio = caixa.getSize(v).length() / 2; }
  };
  /** Leva a câmera ao quadro pedido: `quanto` é a fração do caminho neste quadro. */
  const enquadrar = (enquadre: Enquadre, quanto: number) => {
    const meioFov = Math.tan(MathUtils.degToRad(camera.fov / 2)), olhoY = atual.olhos[0][1], topo = olhoY + 1.45, tudo = Math.max((topo + .9) / 2 / meioFov, 3.75 / meioFov / proporcao), g = girador.rotation.y;
    const naParte = enquadre === 'parte' && foco.raio > 0, rosto = enquadre === 'rosto';
    // Um pouco para o lado do meio do corpo: a parte fica no quadro com o corpo em volta, e não solta num canto.
    const x = naParte ? (foco.meio.x * Math.cos(g) + foco.meio.z * Math.sin(g)) * .72 : 0, y = naParte ? foco.meio.y : rosto ? olhoY - .1 : topo / 2 - .1;
    const longe = naParte ? Math.max(foco.raio * 1.2, 1.75) / meioFov / Math.min(1, proporcao) : rosto ? 1.5 / meioFov / Math.min(1, proporcao * 1.1) : tudo, alto = naParte || rosto ? 0 : 1.4, q = olhar.pronto ? quanto : 1;
    // A primeira vista é sempre o corpo inteiro; a parte vem se aproximando dele.
    if (!olhar.pronto && quanto < 1) { olhar.x = 0; olhar.y = topo / 2 - .1; olhar.longe = tudo; olhar.alto = 1.4; } else { olhar.x += (x - olhar.x) * q; olhar.y += (y - olhar.y) * q; olhar.longe += (longe - olhar.longe) * q; olhar.alto += (alto - olhar.alto) * q; }
    olhar.pronto = true; camera.position.set(olhar.x, olhar.y + olhar.alto, olhar.longe); camera.lookAt(olhar.x, olhar.y, 0); camera.updateMatrixWorld();
    const perto = MathUtils.clamp((tudo / olhar.longe - 1) / 3, 0, 1); u.uPerto.value = 1 + perto * 3; fio.opacity = .2 * (1 - perto); u.uTam.value = Math.min(30, alturaPx / 440 * 24) * (1 + perto * .5);
  };
  return {
    medir(largura, altura, dpr) { renderer.setPixelRatio(dpr); renderer.setSize(largura, altura, false); proporcao = largura / altura; alturaPx = altura * dpr; camera.aspect = proporcao; camera.updateProjectionMatrix(); },
    desenhar(dt, giro, enquadre) {
      const novo = dt ? MathUtils.damp(brilho, brilhoAlvo, 9, dt) : brilhoAlvo; if (Math.abs(novo - brilho) > .002 || (novo !== brilho && novo === brilhoAlvo)) { brilho = novo; acender(); }
      u.uT.value += dt; u.uRespira.value = dt ? Math.sin(u.uT.value * 1.35) : 0; if (u.uVarre.value < 18) u.uVarre.value += dt * 9; if (!dt) u.uVarre.value = 99;
      girador.rotation.y = giro; enquadrar(enquadre, dt ? 1 - Math.exp(-dt * 4.5) : 1); renderer.render(cena, camera);
    },
    marcar(novas) { marcas = novas; pintar(); },
    escolher(chaves) { const chave = chaves.join(); if (chave === escolhida) return; escolhida = chave; if (chave) { pesoEscolhida = pertence(malha, new Set(chaves), 3); brilho = parada ? 1 : .15; acender(); } brilhoAlvo = chave ? 1 : 0; },
    focar(chaves) { focadas = new Set(chaves); medirFoco(); },
    async vestir(id, tomDePele) {
      (u.uPele.value as Color).set(tomDePele); const meu = ++pedidoDeCorpo, bytes = await baixar(id); if (meu !== pedidoDeCorpo) return;
      atualizarCorpo(lerCorpo(bytes, n), id); medirFoco(); pontosDasMarcas();
    },
    tocar(x, y) {
      const { width, height } = canvas.getBoundingClientRect(); mira.set(x / width * 2 - 1, 1 - y / height * 2); girador.updateMatrixWorld(true); raio.setFromCamera(mira, camera);
      for (const { face } of raio.intersectObject(figura, false)) { if (!face) continue; const local = malha.locais[malha.parteDe[[face.a, face.b, face.c].find((v, _, t) => t.filter(o => malha.parteDe[o] === malha.parteDe[v]).length > 1) ?? face.a]]; if (!marcas.ausentes.has(chaveDoLocal(local))) return local; }
      return null;
    },
    soltar() { cena.traverse(o => { if (o instanceof Mesh || o instanceof LineLoop || o instanceof LineSegments) o.geometry.dispose(); }); [pintura, falta, pontosMat, fio, chao].forEach(m => m.dispose()); pontosGeo.dispose(); renderer.dispose(); renderer.forceContextLoss(); },
  };
}
