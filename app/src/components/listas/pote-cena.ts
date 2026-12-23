/**
 * O pote de estrelas dos Desejos, todo feito por código: cada desejo aberto é uma estrela dentro do vidro, do tamanho e da cor de quanto se
 * quer (ouro, azul ou lilás). Um desejo novo cai do céu para dentro do pote; tocada, a estrela vem para a frente; o que se comprou, ganhou ou
 * deixou de querer sobe de volta para o céu. O gato olha.
 */
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, DirectionalLight, DoubleSide, Group, HemisphereLight, Mesh, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, PointLight, Points, Scene, ShaderMaterial, Shape, Vector3, WebGLRenderer,
  type IUniform, type Material, type Object3D,
} from 'three';
import { Bancada, aro, bloco, bola, criarMateriais, criarReflexo, fio, placaDe, soltar, sorte, torno, tornoMacio, type P2 } from '@/components/reliquias/oficina';
import { FAISCA_V, PONTO_F, VIDRO_V, sorteados, suave, type AmpulhetaEmCena, type PoteEmCena } from '@/components/foco/cena-comum';
import { CEU_V, NUVEM } from '@/components/arcadia/ceu';
import { criarGato } from '@/components/arcadia/gato';
import { Monte, VOLTA, folhagem, pintada, type Tufo } from '@/components/arcadia/ilha-pecas';
import type { ElementId } from '@/types';

const ALTURA = 2.86, LARGURA = 3, MEIO = 1.16, DEITA = [Math.PI / 2, 0, 0] as const, CABEM = 26;
/** Um dia, médio e muito: a cor, a cor da luz e o tamanho. */
const QUERER = [{ cor: '#b79cf0', luz: '#8f6cf0', porte: .2 }, { cor: '#a9d4ff', luz: '#4f9dff', porte: .26 }, { cor: '#ffd06a', luz: '#ffa22e', porte: .34 }] as const;

const CEU_F = `uniform float uT,uLargo; varying vec2 vU; ${NUVEM}
void main(){ vec2 p=vec2((vU.x-.5)*uLargo,vU.y); vec3 c=mix(vec3(.035,.09,.28),vec3(.006,.016,.065),smoothstep(.15,.95,p.y));
 float via=dot(p-vec2(-.1,.7),normalize(vec2(.55,1.))), po=fb(p*5.+2.); c+=mix(vec3(.14,.2,.55),vec3(.45,.3,.6),po)*exp(-via*via*26.)*po*po*1.1;
 for(int k=0;k<3;k++){ float f=k==0?26.:k==1?54.:96.; vec2 g=p*f+float(k)*17.; vec2 i=floor(g), e=fract(g)-.5-(vec2(h(i+3.),h(i+8.))-.5)*.6; float n=h(i); c+=mix(vec3(.72,.84,1.),vec3(1.,.88,.66),h(i+5.))*step(k==0?.93:.88,n)*exp(-dot(e,e)*(k==0?60.:40.))*(.5+.5*sin(uT*(1.+n*3.)+n*90.))*(k==0?1.:.55)*smoothstep(.2,.5,p.y); }
 vec2 lua=vec2(-uLargo*.34,.82); float d=length(p-lua), r=.062; float disco=smoothstep(r,r*.94,d)*smoothstep(r*.8,r*.92,length(p-lua-vec2(.03,.014))); c+=vec3(1.,.9,.7)*(disco*1.1+exp(-d*d*70.)*.22);
 float ciclo=uT/7.+.4, ele=floor(ciclo), rasga=fract(ciclo)*7.; vec2 de=vec2((h(vec2(ele,2.))-.1)*uLargo*.6,.8+h(vec2(ele,5.))*.18), rumo=normalize(vec2(-1.,-.5)), v=p-de; float anda=dot(v,rumo), lado=abs(dot(v,vec2(-rumo.y,rumo.x))), ponta=rasga*.7; c+=vec3(.85,.93,1.)*smoothstep(.0035,.0,lado)*smoothstep(ponta-.2,ponta,anda)*step(anda,ponta)*smoothstep(.9,.3,rasga);
 for(int k=0;k<3;k++){ float f=float(k), topo=.36-f*.075+(rd(vec2(p.x*(2.2+f*1.6)+f*9.,1.))-.5)*(.2-f*.04)+(rd(vec2(p.x*9.+f*5.,4.))-.5)*.035; c=mix(c,mix(vec3(.05,.1,.28),vec3(.008,.02,.07),f*.5),smoothstep(topo+.006,topo-.006,p.y)); }
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
const HALO_V = `uniform float uRaio; varying vec2 vU; void main(){ vU=uv; vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.); float porte=length(modelMatrix[0].xyz); m.xy+=(uv-.5)*uRaio*porte; gl_Position=projectionMatrix*m; }`;
const HALO_F = `uniform vec3 uCor; uniform float uForca; varying vec2 vU; void main(){ float d=length(vU*2.-1.); gl_FragColor=vec4(uCor,(exp(-d*d*6.)-.0025)*uForca*smoothstep(1.,.7,d)); }`;

/** O vidro do pote: some no meio, clareia na borda e leva um reflexo comprido de cada lado. */
const VIDRO_DO_POTE = `uniform vec3 uCor; uniform float uForca; varying vec3 vN,vV; void main(){ vec3 n=normalize(vN), v=normalize(vV); float r=1.-abs(dot(n,v)); float borda=pow(r,3.2), risco=smoothstep(.05,.0,abs(n.x+.62))*.5+smoothstep(.025,.0,abs(n.x+.76))*.3+smoothstep(.03,.0,abs(n.x-.8))*.22; risco*=smoothstep(.6,.2,abs(n.y)); gl_FragColor=vec4(mix(uCor,vec3(1.),risco*.6),(borda*.55+risco*.42+.018)*uForca); }`;

/** A estrela de cinco pontas, gordinha e de pontas redondas. */
function estrela(): BufferGeometry {
  const s = new Shape(), ponto = (i: number, r: number): [number, number] => { const a = i / 10 * VOLTA; return [Math.sin(a) * r, Math.cos(a) * r]; };
  for (let i = 0; i < 5; i++) { const antes = ponto(i * 2 - .32, .42), ponta = ponto(i * 2, .56), depois = ponto(i * 2 + .32, .42), vale = ponto(i * 2 + 1, .25); if (i === 0) s.moveTo(...antes); else s.lineTo(...antes); s.quadraticCurveTo(...ponta, ...depois); s.lineTo(...vale); }
  s.closePath(); const g = placaDe(s, .3, .1, 8); g.computeBoundingBox(); const { min, max } = g.boundingBox!; g.translate(0, 0, -(min.z + max.z) / 2); return g;
}
/** Onde cada estrela flutua: uma espiral que enche o pote de baixo para cima. */
function lugarNoPote(i: number, quantas: number): [number, number, number] { const t = quantas < 2 ? .42 : (i + .5) / quantas, a = i * 2.39996, r = (.2 + .34 * Math.sqrt(sorte(i + 5))) * (quantas < 3 ? .6 : 1); return [Math.sin(a) * r, .42 + t * 1.12 * Math.min(1, .55 + quantas * .05), Math.cos(a) * r]; }

interface Estrela { no: Group; corpo: Mesh; halo: Mesh; querer: number; casa: Vector3; em: Vector3; chega: number; espera: number; sai: number; semente: number; perto: number }

/** Nulo quando o aparelho não tem WebGL: quem chama mostra o desenho simples. */
export function montarPote(canvas: HTMLCanvasElement, elemento: ElementId): AmpulhetaEmCena | null {
  let renderer: WebGLRenderer;
  try { renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' }); } catch { return null; }
  renderer.setClearColor(0, 0);
  const cena = new Scene(), camera = new PerspectiveCamera(20, 1, .5, 60), mesa = new Group(), pote = new Group(), base = criarMateriais(elemento), reflexo = criarReflexo(renderer, elemento), usados: { dispose(): void }[] = [base, reflexo], grupos: Group[] = [];
  cena.environment = reflexo.textura; cena.environmentIntensity = .5; cena.add(mesa); mesa.add(pote);
  const u = { uT: { value: 0 }, uPx: { value: 1 }, uLargo: { value: 1 }, uIdade: { value: 9 }, uForca: { value: 1 }, uC: { value: new Color('#ffbf6b') }, uD: { value: new Color('#fff4d2') } } satisfies Record<string, IUniform>;
  const malha = (g: BufferGeometry, m: Material, dono: Object3D, ordem = 0) => { const no = new Mesh(g, m); no.renderOrder = ordem; dono.add(no); usados.push(g); return no; };
  const metais = (b: Bancada, dono: Object3D) => { const g = b.montar(base); grupos.push(g); dono.add(g); return g; };
  const tinta = new MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0, side: DoubleSide }); usados.push(tinta);
  const ceu = new ShaderMaterial({ vertexShader: CEU_V, fragmentShader: CEU_F, uniforms: u, depthWrite: false }); usados.push(ceu); malha(new PlaneGeometry(2, 2), ceu, cena, -10).frustumCulled = false;
  const lua = new DirectionalLight('#b9ccff', 1.7), frente = new DirectionalLight('#ffe2b8', 1.1), ar = new HemisphereLight('#7f9cf0', '#3a2a1c', .8), dentro = new PointLight('#ffc36b', 2, 4, 1.5); lua.position.set(-4, 4, 2); frente.position.set(2, 3, 6); dentro.position.set(0, .9, 0); cena.add(lua, frente, ar); mesa.add(dentro);

  // ---------- O parapeito, com hera e um livro ----------
  const parapeito = new Bancada(), verde = new Monte(), tufos: Tufo[] = [];
  parapeito.por('madeira', bloco(6.4, .16, 1.5, .03), { em: [0, -.08, 0] }).por('ouro', bloco(6.4, .024, .02, .006), { em: [0, -.03, .755] }).por('madeira', bloco(6.2, .5, .1, .02), { em: [0, -.4, .55] });
  for (let i = 0; i < 9; i++) tufos.push({ em: [-1.72 + sorte(i) * .5, .06 + sorte(i + 9) * .22, -.1 + sorte(i + 19) * .5], raio: [.13, .12, .13], folhas: 130, cor: '#1d4a3a', ponta: '#6fa95c', tamanho: .045 });
  for (let i = 0; i < 6; i++) tufos.push({ em: [-1.66 + sorte(i + 40) * .4, -.1 - i * .09, .74 + sorte(i + 50) * .06], raio: [.1, .1, .05], folhas: 80, cor: '#1d4a3a', ponta: '#7db468', tamanho: .042 });
  verde.por(pintada(tornoMacio([[0, 0], [.2, 0], [.24, .1], [.29, .26], [.27, .27], [.22, .24], [0, .24]], 32, 16), '#b4633a', .1, .2), { em: [-1.46, 0, .1] });
  metais(parapeito, mesa); malha(folhagem(tufos), tinta, mesa); malha(verde.fechar(), tinta, mesa);

  // ---------- O pote ----------
  const perfil: readonly P2[] = [[.02, .03], [.62, .035], [.74, .1], [.79, .3], [.79, 1.2], [.74, 1.42], [.56, 1.58], [.5, 1.64], [.5, 1.78], [.53, 1.8]], vidroG = tornoMacio(perfil, 72, 48);
  const vidro = (forca: number, side: 0 | 1) => { const m = new ShaderMaterial({ vertexShader: VIDRO_V, fragmentShader: VIDRO_DO_POTE, uniforms: { uCor: { value: new Color('#9cc4ff') }, uForca: { value: forca } }, transparent: true, depthWrite: false, side }); usados.push(m); return m; };
  malha(vidroG, vidro(.55, 1), pote, 1); malha(vidroG, vidro(1.05, 0), pote, 6);
  const joia = new Bancada(); joia.por('ouro', aro(.53, .026, 64), { giro: DEITA, em: [0, 1.8, 0] }).por('ouro', aro(.51, .016, 64), { giro: DEITA, em: [0, 1.66, 0] }).por('ouro', torno([[.6, .0], [.8, .0], [.82, .03], [.8, .07], [.76, .09], [.74, .06]], 64)).por('ouro', fio([[.5, 1.66, .1], [.66, 1.52, .22], [.68, 1.29, .44]], .008, 16, false, 6));
  const tampa = new Group(), rolha = new Bancada(); rolha.por('ouro', torno([[0, .14], [.5, .14], [.56, .1], [.57, .03], [.55, 0], [0, 0]], 64)).por('ouro', torno([[0, .3], [.05, .3], [.07, .25], [.04, .2], [.12, .15], [0, .14]], 32)).por('gema', bola(.075), { em: [0, .36, 0] }); metais(rolha, tampa); tampa.position.set(0, 1.8, 0); pote.add(tampa);
  const formaG = estrela(); usados.push(formaG); metais(joia, pote);
  // A etiqueta, uma estrelinha de ouro pendurada.
  { const brilho = new MeshStandardMaterial({ color: '#e0a13c', emissive: '#8a5312', emissiveIntensity: .6, roughness: .4, metalness: .35 }); usados.push(brilho); const no = new Mesh(formaG, brilho); no.scale.setScalar(.2); no.position.set(.68, 1.2, .44); no.rotation.set(0, .9, .1); pote.add(no); }
  // A areia de estrelas no fundo: um montinho escuro que cintila em ouro, azul e lilás.
  { const m = new MeshStandardMaterial({ color: '#1b2f7a', emissive: '#0c1a52', emissiveIntensity: .5, roughness: .95 }); usados.push(m);
    m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = `varying vec3 vAreia;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAreia=position;'); s.fragmentShader = `varying vec3 vAreia; uniform float uT; ${NUVEM}\n${s.fragmentShader}`.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      diffuseColor.rgb*=.7+.6*rd(vAreia.xz*9.); for(int k=0;k<2;k++){ vec2 g=vAreia.xz*(k==0?13.:23.)+float(k)*7.; vec2 i=floor(g), e=fract(g)-.5-(vec2(h(i+2.),h(i+6.))-.5)*.5; float n=h(i); vec3 tom=mix(vec3(1.,.78,.36),mix(vec3(.5,.74,1.),vec3(.78,.6,1.),step(.75,n)),step(.45,n)); totalEmissiveRadiance+=tom*exp(-dot(e,e)*(k==0?90.:60.))*step(.58,h(i+9.))*smoothstep(.19,.24,vAreia.y)*(.35+1.25*pow(.5+.5*sin(uT*(.8+n*2.)+n*60.),3.)); }`); };
    const monte = tornoMacio([[0, .06], [.6, .065], [.7, .12], [.72, .2], [.55, .25], [.3, .31], [.1, .33], [0, .33]], 72, 30), p = monte.getAttribute('position'); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i); if (y > .16) p.setY(i, y + (Math.sin(x * 7 + 1) * Math.cos(z * 6) * .03 + Math.sin(x * 15 + z * 11) * .01) * Math.min(1, (.74 - Math.hypot(x, z)) * 5)); } monte.computeVertexNormals(); malha(monte, m, pote, 0); }

  // ---------- O gato ----------
  const gato = criarGato(tinta, usados); gato.no.scale.setScalar(2.9); gato.no.position.set(1.3, .22, .5); gato.no.rotation.set(-.08, -.62, 0); mesa.add(gato.no);

  // ---------- As estrelas ----------
  const peles = QUERER.map(({ cor, luz }) => { const m = new MeshStandardMaterial({ color: cor, emissive: luz, emissiveIntensity: .75, roughness: .32, metalness: .1 }), h = new ShaderMaterial({ vertexShader: HALO_V, fragmentShader: HALO_F, uniforms: { uCor: { value: new Color(luz) }, uForca: { value: .55 }, uRaio: { value: 3 } }, transparent: true, depthWrite: false, blending: AdditiveBlending }); usados.push(m, h); return { m, h }; });
  const haloG = new PlaneGeometry(1, 1); usados.push(haloG);
  const ceuDoPote = new Group(); pote.add(ceuDoPote);
  const vagas = new BufferGeometry(); vagas.setAttribute('position', new BufferAttribute(new Float32Array(46 * 3), 3)); vagas.setAttribute('aG', new BufferAttribute(sorteados(46, 21), 4)); const poeira = new ShaderMaterial({ vertexShader: `attribute vec4 aG; uniform float uT,uPx; varying float vF; varying float vC; void main(){ float r=sqrt(aG.x)*.68, a=aG.y+uT*.06*(.5+aG.w); vec3 p=vec3(cos(a)*r,.2+mod(aG.z*1.3+uT*.03*(.4+aG.w),1.3),sin(a)*r); vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; vC=aG.w; vF=.55*(.5+.5*sin(uT*(1.+aG.w)+aG.y*9.)); gl_PointSize=uPx*(.012+.022*aG.w)/-m.z; }`, fragmentShader: PONTO_F, uniforms: u, transparent: true, depthWrite: false, blending: AdditiveBlending }); usados.push(vagas, poeira); { const no = new Points(vagas, poeira); no.renderOrder = 3; no.frustumCulled = false; pote.add(no); }
  const estouro = new BufferGeometry(); estouro.setAttribute('position', new BufferAttribute(new Float32Array(70 * 3), 3)); estouro.setAttribute('aG', new BufferAttribute(sorteados(70, 5), 4)); const brilhos = new ShaderMaterial({ vertexShader: FAISCA_V, fragmentShader: PONTO_F, uniforms: u, transparent: true, depthWrite: false, blending: AdditiveBlending }); usados.push(estouro, brilhos); const faiscas = new Points(estouro, brilhos); faiscas.position.set(0, 1.9, 0); faiscas.scale.setScalar(.6); faiscas.renderOrder = 8; faiscas.frustumCulled = false; pote.add(faiscas);

  let tela = { largura: 1, altura: 1, palco: { x: 0, y: 0, largura: 1, altura: 1 } }, nitidez = 1, leve = false, soma = 0, vezes = 0, abre = 0, olha = 0, cresce = 1.3, visto: PoteEmCena | null = null; const vivas = new Map<string, Estrela>(), ponto = new Vector3();
  const arrumar = (estado: PoteEmCena, seco: boolean) => {
    const mostra = estado.estrelas.slice(0, CABEM), ids = new Set(mostra.map(item => item.id));
    mostra.forEach((item, i) => {
      const lugar = lugarNoPote(i, mostra.length); let ela = vivas.get(item.id);
      if (!ela) {
        const no = new Group(), corpo = new Mesh(formaG, peles[item.querer].m), halo = new Mesh(haloG, peles[item.querer].h); corpo.renderOrder = 2; halo.renderOrder = 4; halo.frustumCulled = false; no.add(corpo, halo); ceuDoPote.add(no);
        ela = { no, corpo, halo, querer: item.querer, casa: new Vector3(), em: new Vector3(...lugar), chega: seco ? 1 : 0, espera: visto ? 0 : .15 + i * .05, sai: 0, semente: i * 7.3 + 1, perto: 0 }; vivas.set(item.id, ela);
      }
      ela.casa.set(...lugar); ela.sai = 0; if (ela.querer !== item.querer) { ela.querer = item.querer; ela.corpo.material = peles[item.querer].m; ela.halo.material = peles[item.querer].h; } if (seco) ela.em.copy(ela.casa);
    });
    for (const [id, ela] of vivas) if (!ids.has(id) && !ela.sai) { if (seco) { ceuDoPote.remove(ela.no); vivas.delete(id); } else { ela.sai = .001; olha = 1; } }
  };
  return {
    medir: (largura, altura, densidade, palco) => {
      nitidez = densidade; tela = { largura, altura, palco }; renderer.setPixelRatio(leve ? Math.min(1.4, densidade) : densidade); renderer.setSize(largura, altura, false);
      const escala = Math.min(palco.altura / ALTURA, palco.largura / LARGURA), longe = altura / escala / 2 / Math.tan(camera.fov * Math.PI / 360); camera.aspect = largura / altura; camera.setViewOffset(largura, altura, largura / 2 - (palco.x + palco.largura / 2), altura / 2 - (palco.y + palco.altura / 2), largura, altura);
      camera.position.set(0, MEIO + longe * .1, longe); camera.lookAt(0, MEIO, 0); u.uPx.value = altura * densidade / (2 * Math.tan(camera.fov * Math.PI / 360)); u.uLargo.value = largura / altura;
    },
    virar: aoChegar => { aoChegar?.(); },
    rajada: quanto => { u.uForca.value = quanto; u.uIdade.value = 0; olha = 1; },
    desenhar: (dt, giro, estado) => {
      const dela = estado.pote; if (!dela) return; const seco = dt === 0, ir = (de: number, para: number, r: number) => seco ? para : de + (para - de) * (1 - Math.exp(-dt * r)); u.uT.value += dt; u.uIdade.value += dt; const t = u.uT.value;
      if (dela !== visto) { arrumar(dela, seco); visto = dela; }
      if (!leve && dt && dt < .05) { soma += dt; if (++vezes === 60) { if (soma / vezes > 1 / 42) { leve = true; renderer.setPixelRatio(Math.min(1.4, nitidez)); renderer.setSize(tela.largura, tela.altura, false); } vezes = soma = 0; } }
      pote.rotation.y = giro; let passando = false, brilho = 0; cresce = ir(cresce, 1 + .42 * Math.max(0, 1 - (vivas.size - 1) / 9), 3);
      for (const [id, ela] of vivas) {
        if (ela.chega < 1) { passando = true; if (seco) ela.chega = 1; else if (ela.espera > 0) ela.espera -= dt; else ela.chega = Math.min(1, ela.chega + dt / 1.15); }
        if (ela.sai) { passando = true; ela.sai += dt / 1.3; if (ela.sai >= 1) { ceuDoPote.remove(ela.no); vivas.delete(id); continue; } }
        const escolhida = dela.escolhida === id; ela.perto = ir(ela.perto, escolhida ? 1 : 0, 4); ela.em.lerp(ela.casa, seco ? 1 : 1 - Math.exp(-dt * 2.4));
        // A escolhida vem para o vidro da frente, onde quer que o pote esteja.
        const boia = seco ? 0 : 1, s = ela.semente, porte = QUERER[ela.querer].porte * cresce * (1 + ela.perto * .55); ponto.set(Math.sin(-pote.rotation.y) * .3, .95, Math.cos(-pote.rotation.y) * .3).lerp(ela.em, 1 - suave(ela.perto));
        let x = ponto.x + Math.sin(t * .5 + s) * .035 * boia, y = ponto.y + Math.sin(t * .8 + s * 2) * .045 * boia, z = ponto.z + Math.cos(t * .45 + s) * .035 * boia;
        if (ela.chega < 1) { const k = ela.chega, entra = suave(k / .62), desce = suave((k - .5) / .5), c = Math.cos(-pote.rotation.y), q = Math.sin(-pote.rotation.y), fx = -1.7 * (1 - entra); x = x * desce + fx * c; z = z * desce - fx * q; y = y * desce + (1 - desce) * (2.05 + (1 - entra) * .9 + Math.sin(entra * Math.PI) * .2); }
        if (ela.sai) { const k = ela.sai, sobe = suave(k / .4), voa = Math.max(0, k - .3) / .7; x *= 1 - sobe; z *= 1 - sobe; y += (2 - y) * sobe + voa * voa * 2.2; x += Math.sin(voa * 5) * .18 * voa; }
        ela.no.position.set(x, y, z); ela.no.scale.setScalar(porte * Math.max(.0001, suave(ela.chega * 5)) * (1 - suave((ela.sai - .8) / .2))); ela.corpo.rotation.set(Math.sin(t * .6 + s) * .16 * boia, -pote.rotation.y + Math.sin(t * .4 + s * 3) * .4 * boia * (1 - ela.perto) + ela.chega * VOLTA * (ela.chega < 1 ? 1 : 0) + ela.sai * 9, Math.sin(t * .5 + s * 5) * .2); brilho += [.18, .3, .5][ela.querer];
      }
      abre = ir(abre, passando ? 1 : 0, passando ? 9 : 4); tampa.position.set(abre * .72, 1.8 + abre * .3, 0); tampa.rotation.z = -abre * .75;
      peles.forEach(({ m, h }, i) => { const pulsa = seco ? 1 : 1 + Math.sin(t * (1.1 + i * .3) + i) * .1; m.emissiveIntensity = [.55, .6, .62][i] * pulsa; h.uniforms.uForca.value = [.4, .5, .6][i] * pulsa; }); dentro.intensity = ir(dentro.intensity, Math.min(4.5, .5 + brilho * 1.2), 2);
      olha = Math.max(0, olha - dt / 2.4); gato.mover(t, vivas.size ? 0 : 1, suave(olha * 1.5) * 1.6, seco); mesa.rotation.y = giro * .06; faiscas.visible = u.uIdade.value < 1.8; renderer.render(cena, camera);
      for (const [id, ela] of vivas) { ponto.setFromMatrixPosition(ela.no.matrixWorld).project(camera); dela.lugares.current[id] = { x: (ponto.x + 1) / 2 * tela.largura - tela.palco.x, y: (1 - ponto.y) / 2 * tela.altura - tela.palco.y }; }
    },
    soltar: () => { grupos.forEach(soltar); usados.forEach(item => item.dispose()); renderer.dispose(); renderer.forceContextLoss(); },
  };
}
