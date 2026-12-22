/**
 * O relógio de incenso em 3D, todo feito por código: uma bandeja de latão com cinza e, sobre ela, o desenho do chakra num
 * traço só de incenso. A brasa anda pelo traço com o tempo, a pétala que ela fecha se acende e a fumaça sobe. Na pausa a
 * brasa adormece; no fim, o centro fica aceso.
 */
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CircleGeometry, Color, DirectionalLight, DoubleSide, Group, Mesh, PerspectiveCamera, PlaneGeometry, PointLight, Points, Scene, ShaderMaterial, Shape,
  ShapeGeometry, Vector2, WebGLRenderer, type IUniform,
} from 'three';
import { Bancada, aro, bola, criarMateriais, criarReflexo, pedraLapidada, placaDe, soltar, torno } from '@/components/reliquias/oficina';
import { FAISCA_V, LUZ_F, LUZ_V, POEIRA_V, PONTO_F, RUIDO, sorteados, type AmpulhetaEmCena } from '@/components/foco/cena-comum';
import { chakraPorId, type ChakraId } from '@/lib/chakras/chakras';
import { emPassos, trilhaDe } from './trilha';

const ALTURA = 3.4, LARGURA = 3.62, MEIO = .12, INCLINA = .58, ESCALA = 1.24 / 50, CINZA = .03, PASSOS = 900, LADOS = 7;

const TRILHA_V = `attribute float aS; attribute vec3 aLado; uniform float uFrente,uT; varying float vS; varying vec3 vP; varying vec3 vN; ${RUIDO}
void main(){ float queimou=smoothstep(uFrente+.0015,uFrente-.004,aS), g=ruido(position*26.)*.6+ruido(position*60.)*.4; float r=.029*(1.-queimou*.3)*(.72+.56*g); vec3 l=aLado; l.y*=mix(1.05,.5,queimou);
 vec3 p=position+l*r; vS=aS; vP=p; vN=normalize(normalMatrix*aLado); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`;
const TRILHA_F = `uniform vec3 uCor; uniform float uFrente,uT,uBrasa,uOuro; varying float vS; varying vec3 vP; varying vec3 vN; ${RUIDO}
void main(){ float l=clamp(dot(normalize(vN),normalize(vec3(-.5,.75,.45)))*.5+.5,0.,1.), g=ruido(vP*70.); vec3 po=uCor*(.26+.85*l*l)*(.7+.6*g); vec3 cinza=vec3(.62,.6,.58)*(.2+.75*l)*(.65+.6*g);
 float d=uFrente-vS, queimou=smoothstep(-.0015,.003,d); vec3 c=mix(po,cinza,queimou);
 float quente=exp(-pow(max(d,0.)/.006,1.2))*step(-.0015,d), morna=exp(-max(d,0.)/.035)*queimou*smoothstep(.45,.75,ruido(vP*38.+uT*.35)); float pulsa=.8+.2*sin(uT*2.1)+.15*sin(uT*5.3);
 c+=(vec3(1.,.32,.05)*quente*2.4+vec3(1.,.72,.3)*quente*quente*1.8)*uBrasa*pulsa+vec3(1.,.2,.03)*morna*.9*uBrasa; c+=mix(uCor,vec3(1.,.8,.45),.4)*uOuro*(.25+.25*sin(uT*1.6-vS*40.)); gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
/** A cinza: areia clara e fina, riscada em volta, com o clarão da brasa. */
const CINZA_V = `varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const CINZA_F = `uniform vec3 uCor; uniform vec2 uOnde; uniform float uT,uBrasa,uOuro,uFeito; varying vec3 vP; ${RUIDO}
void main(){ vec2 p=vP.xy; float r=length(p); float g=ruido(vec3(p*9.,1.))*.5+ruido(vec3(p*46.,2.))*.3+ruido(vec3(p*110.,5.))*.2; float sulco=.5+.5*sin(r*74.+ruido(vec3(p*4.,3.))*1.6); sulco=mix(.5,sulco,smoothstep(1.17,1.21,r));
 vec3 c=vec3(.15,.155,.19)*(.55+.75*g)*(.75+.5*sulco); c*=.75+.35*dot(normalize(vec2(-.6,.8)),p/1.4); c*=1.-smoothstep(1.22,1.42,r)*.75;
 float d=length(p-uOnde); c+=vec3(1.,.42,.12)*(.32*exp(-d*d*26.)+.09*exp(-d*3.4))*uBrasa*(.9+.1*sin(uT*3.1)); c+=uCor*(.05+.1*uFeito)*exp(-r*r*1.7); c+=mix(uCor,vec3(1.,.8,.45),.35)*uOuro*(1.1*exp(-r*r*20.)+.2*exp(-r*r*1.8)); gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
const PETALA_V = `attribute float aFim; varying float vFim; varying vec3 vP; void main(){ vFim=aFim; vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const PETALA_F = `uniform vec3 uCor; uniform float uFrente,uT,uEnergia,uOuro; varying float vFim; varying vec3 vP; ${RUIDO}
void main(){ float acesa=smoothstep(vFim-.002,vFim+.02,uFrente+uOuro*.03), r=length(vP.xy); float m=ruido(vec3(vP.xy*5.,uT*.18))*.6+ruido(vec3(vP.xy*13.,uT*.1))*.4; vec3 c=mix(uCor*uCor*1.15,vec3(1.,.95,.86),.3*smoothstep(.95,.2,r)+.12*m);
 float luz=(.26+.6*m+.3*uOuro)*(.85+.15*sin(uT*1.1+vFim*30.)); float chegou=exp(-pow((uFrente-vFim-.012)/.012,2.)); gl_FragColor=vec4(c,(acesa*luz*(.55+.45*uEnergia)+chegou*.35*uEnergia)*.95);
 #include <colorspace_fragment>
}`;
/** A fumaça: fitas de frente para a câmera que saem da brasa, ondulam e se desfazem. */
const FUMACA_V = `uniform float uT,uSopro,uSemente; uniform vec3 uBase; varying vec2 vU; varying float vTorce; ${RUIDO}
void main(){ float h=uv.y, t=uT*.34; vU=uv; float a=(ruido(vec3(uSemente,h*2.1-t*1.5,t*.5))-.5), b=(ruido(vec3(uSemente+9.,h*4.6-t*2.6,t*.7))-.5); float abre=pow(h,1.25);
 vec4 m=modelViewMatrix*vec4(uBase+vec3(0.,h*(2.1+.5*uSopro),0.),1.); vTorce=cos(h*7.-uT*.9+uSemente*2.); float larga=.02+abre*(.1+.24*abs(vTorce)); m.x+=(a*.95+b*.35)*abre+(uv.x-.5)*2.*larga; gl_Position=projectionMatrix*m; }`;
const FUMACA_F = `uniform float uT,uSopro,uSemente; uniform vec3 uTom; varying vec2 vU; varying float vTorce; ${RUIDO}
void main(){ float x=vU.x*2.-1., h=vU.y; float fio=exp(-pow((x-vTorce*.55)*3.2,2.))+.6*exp(-pow((x+vTorce*.6)*4.4,2.))+.22*(1.-x*x); float n=ruido(vec3(x*1.6+uSemente,h*6.-uT*.75,uT*.12)); float some=smoothstep(0.,.05,h)*pow(1.-h,1.35)*(1.-smoothstep(.8,1.,abs(x)));
 float a=fio*some*(.35+.85*n)*.4*uSopro; gl_FragColor=vec4(mix(vec3(1.,.62,.34),uTom,smoothstep(0.,.13,h)),a);
 #include <colorspace_fragment>
}`;

function bandeja(materiais: ReturnType<typeof criarMateriais>): Group {
  const b = new Bancada(), deitado = [Math.PI / 2, 0, 0] as const;
  b.por('latao', torno([[0, -.74], [.86, -.74], [.96, -.71], [.98, -.66], [1.12, -.62], [1.34, -.52], [1.47, -.36], [1.52, -.16], [1.54, .02], [1.6, .07], [1.63, .1], [1.63, .13], [1.55, .14], [1.5, .12], [1.45, .04], [1.4, -.01], [0, -.012]], 112));
  b.por('ouro', aro(1.61, .034, 120), { giro: deitado, em: [0, .12, 0] }).por('ouro', aro(1.455, .017, 112), { giro: deitado, em: [0, .07, 0] }).por('ouro', aro(1.535, .02, 112), { giro: deitado, em: [0, .0, 0] }).por('ouro', aro(.98, .03, 80), { giro: deitado, em: [0, -.68, 0] });
  // O lótus em volta: duas voltas de pétalas de ouro em pé na parede da bandeja.
  const folha = (alto: number, largo: number) => { const p = new Shape(); p.moveTo(-largo * .5, 0); p.bezierCurveTo(-largo * 1.15, alto * .45, -largo * .5, alto * .8, 0, alto); p.bezierCurveTo(largo * .5, alto * .8, largo * 1.15, alto * .45, largo * .5, 0); p.closePath(); return p; };
  const PETALAS_DA_BORDA = 20, frente = folha(.44, .19), atras = folha(.5, .15);
  for (let i = 0; i < PETALAS_DA_BORDA * 2; i++) { const a = i / PETALAS_DA_BORDA / 2 * Math.PI * 2, par = i % 2 === 0, g = placaDe(par ? frente : atras, .03, .012, 10); g.rotateX(.2); g.translate(0, par ? -.53 : -.5, par ? 1.48 : 1.455); g.rotateY(a); b.por(par ? 'ouro' : 'latao', g); }
  for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * Math.PI * 2; b.por('gema', pedraLapidada(.055, .09, 6), { em: [Math.sin(a) * 1.6, .17, Math.cos(a) * 1.6] }); }
  for (let i = 0; i < 48; i++) if (i % 8 !== 4) { const a = i / 48 * Math.PI * 2; b.por('ouro', bola(.019), { em: [Math.sin(a) * 1.53, .145, Math.cos(a) * 1.53] }); }
  for (let i = 0; i < 3; i++) { const a = Math.PI + (i + .5) / 3 * Math.PI * 2; b.por('ouro', bola(.14), { em: [Math.sin(a) * .9, -.84, Math.cos(a) * .9] }).por('latao', bola(.085), { em: [Math.sin(a) * .94, -.97, Math.cos(a) * .94] }); }
  return b.montar(materiais);
}

/** Nulo quando o aparelho não tem WebGL: quem chama mostra o desenho simples. */
export function montarIncenso(canvas: HTMLCanvasElement, chakra: ChakraId): AmpulhetaEmCena | null {
  let renderer: WebGLRenderer;
  try { renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' }); } catch { return null; }
  renderer.setClearColor(0, 0);
  const cor = new Color(chakraPorId(chakra)!.cor), cena = new Scene(), corpo = new Group(), camera = new PerspectiveCamera(22, 1, .5, 80);
  const materiais = criarMateriais('agua'), reflexo = criarReflexo(renderer, 'agua'), usados: { dispose(): void }[] = [materiais, reflexo];
  const gema = materiais.gema as unknown as { color: Color; emissive: Color; emissiveIntensity: number }; gema.color.copy(cor); gema.emissive.copy(cor); gema.emissiveIntensity = .25;
  cena.environment = reflexo.textura; cena.environmentIntensity = .85; cena.add(corpo);
  const janela = new DirectionalLight('#ffe3b4', 1.2), clarao = new PointLight('#ff8a3c', 2, 3); janela.position.set(-5, 7, 5); cena.add(janela); corpo.add(clarao);

  const u = {
    uT: { value: 0 }, uPx: { value: 1 }, uOuro: { value: 0 }, uEnergia: { value: 1 }, uIdade: { value: 9 }, uForca: { value: 1 }, uFrente: { value: 0 }, uBrasa: { value: 1 }, uFeito: { value: 0 }, uOnde: { value: new Vector2() }, uSopro: { value: 1 },
    uCor: { value: cor }, uC: { value: cor.clone() }, uD: { value: new Color('#fff2d8') }, uTom: { value: new Color('#c3cfe6').lerp(cor, .22) },
  } satisfies Record<string, IUniform>;
  const pele = (vertexShader: string, fragmentShader: string, uniforms: Record<string, IUniform> = u, soma = false) => { const feita = new ShaderMaterial({ vertexShader, fragmentShader, uniforms, side: DoubleSide, transparent: soma, depthWrite: !soma, ...(soma ? { blending: AdditiveBlending } : {}) }); usados.push(feita); return feita; };
  const moldura = bandeja(materiais); corpo.add(moldura);

  const disco = new CircleGeometry(1.46, 96), cinza = new Mesh(disco, pele(CINZA_V, CINZA_F)); cinza.rotation.x = -Math.PI / 2; cinza.position.y = CINZA - .02; usados.push(disco); corpo.add(cinza);
  // No desenho o y cresce para baixo; na bandeja, para perto de quem olha.
  const trilha = trilhaDe(chakra), passos = emPassos(trilha, PASSOS).map(([x, y]) => [x * ESCALA, y * ESCALA] as const);
  const posicoes: number[] = [], lados: number[] = [], partes: number[] = [], indices: number[] = [];
  passos.forEach(([x, z], i) => {
    const [ax, az] = passos[Math.max(0, i - 1)], [bx, bz] = passos[Math.min(PASSOS, i + 1)], c = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / c, nz = (bx - ax) / c;
    for (let k = 0; k < LADOS; k++) { const a = Math.PI * k / (LADOS - 1); posicoes.push(x, CINZA - .008, z); lados.push(nx * Math.cos(a) * 1.15, Math.sin(a), nz * Math.cos(a) * 1.15); partes.push(i / PASSOS); if (i && k) { const n = i * LADOS + k; indices.push(n - LADOS - 1, n - LADOS, n - 1, n - 1, n - LADOS, n); } }
  });
  const cordao = new BufferGeometry(); cordao.setAttribute('position', new BufferAttribute(new Float32Array(posicoes), 3)); cordao.setAttribute('aLado', new BufferAttribute(new Float32Array(lados), 3)); cordao.setAttribute('aS', new BufferAttribute(new Float32Array(partes), 1)); cordao.setIndex(indices);
  const incenso = new Mesh(cordao, pele(TRILHA_V, TRILHA_F)); incenso.frustumCulled = false; usados.push(cordao); corpo.add(incenso);

  const luzDasPetalas = pele(PETALA_V, PETALA_F, u, true);
  for (const { contorno, fim } of trilha.petalas) {
    const forma = new ShapeGeometry(new Shape(contorno.map(([x, y]) => new Vector2(x * ESCALA, -y * ESCALA)))); forma.setAttribute('aFim', new BufferAttribute(new Float32Array(forma.attributes.position.count).fill(fim), 1));
    const malha = new Mesh(forma, luzDasPetalas); malha.rotation.x = -Math.PI / 2; malha.position.y = CINZA + .001; malha.renderOrder = 2; usados.push(forma); corpo.add(malha);
  }

  const fita = new PlaneGeometry(1, 1, 6, 56); usados.push(fita); const base = { value: cinza.position.clone() };
  for (const semente of [1.7, 5.3, 8.9]) { const malha = new Mesh(fita, pele(FUMACA_V, FUMACA_F, { ...u, uSemente: { value: semente }, uBase: base }, true)); malha.frustumCulled = false; malha.renderOrder = 6; corpo.add(malha); }

  const pontos = (quantos: number, semente: number, vertices: string, ordem: number) => {
    const forma = new BufferGeometry(); forma.setAttribute('position', new BufferAttribute(new Float32Array(quantos * 3), 3)); forma.setAttribute('aG', new BufferAttribute(sorteados(quantos, semente), 4));
    const malha = new Points(forma, pele(vertices, PONTO_F, u, true)); malha.frustumCulled = false; malha.renderOrder = ordem; cena.add(malha); usados.push(forma); return malha;
  };
  const faiscas = pontos(80, 140, FAISCA_V, 8); pontos(46, 71, POEIRA_V, 7);
  const plano = new PlaneGeometry(1, 1), chao = new Mesh(plano, pele(LUZ_V, LUZ_F, u, true)); usados.push(plano); chao.rotation.x = -Math.PI / 2; chao.position.y = -1.05; chao.scale.set(6.4, 6, 1); cena.add(chao);

  let fracao = -1, pausa = 0, ouro = 0;
  return {
    medir: (largura, altura, densidade, palco) => {
      renderer.setPixelRatio(densidade); renderer.setSize(largura, altura, false);
      const escala = Math.min(palco.altura / ALTURA, palco.largura / LARGURA), visto = altura / escala, longe = visto / 2 / Math.tan(camera.fov * Math.PI / 360);
      camera.aspect = largura / altura; camera.position.set(0, MEIO + longe * Math.sin(INCLINA), longe * Math.cos(INCLINA)); camera.near = Math.max(.5, longe - 9); camera.far = longe + 9; camera.lookAt(0, MEIO, 0);
      camera.setViewOffset(largura, altura, largura / 2 - (palco.x + palco.largura / 2), altura / 2 - (palco.y + palco.altura / 2), largura, altura);
      u.uPx.value = altura * densidade / (2 * Math.tan(camera.fov * Math.PI / 360));
    },
    virar: aoChegar => { aoChegar?.(); },
    rajada: quanto => { u.uIdade.value = 0; u.uForca.value = quanto * .8; },
    desenhar: (dt, giro, estado) => {
      const parada = dt === 0, ir = (de: number, para: number, ritmo: number) => parada ? para : de + (para - de) * (1 - Math.exp(-dt * ritmo)), alvo = Math.min(1, Math.max(0, estado.fracao));
      fracao = fracao < 0 || parada || alvo < fracao - .02 ? alvo : ir(fracao, alvo, 2.4); ouro = ir(ouro, estado.cumprido ? 1 : 0, 1.1); pausa = ir(pausa, estado.correndo ? 0 : 1, estado.correndo ? 3 : 1.4);
      const i = fracao * PASSOS, k = Math.min(PASSOS - 1, Math.floor(i)), [ax, az] = passos[k], [bx, bz] = passos[k + 1], x = ax + (bx - ax) * (i - k), z = az + (bz - az) * (i - k), acesa = estado.cumprido ? 1 - ouro : 1;
      u.uT.value += dt; u.uIdade.value += dt; u.uFrente.value = fracao; u.uFeito.value = fracao; u.uOuro.value = ouro; u.uBrasa.value = (1 - pausa * .72) * acesa; u.uSopro.value = (1 - pausa * .8) * (.35 + .65 * acesa); u.uEnergia.value = (1 - pausa * .5) * (.7 + .8 * ouro);
      u.uOnde.value.set(x, -z); base.value.set(x, CINZA + .03, z); clarao.position.set(x, .22, z); clarao.intensity = 1.5 * u.uBrasa.value * (.9 + .1 * Math.sin(u.uT.value * 3.1)); faiscas.visible = u.uIdade.value < 1.8; faiscas.position.set(0, .1, 0);
      corpo.rotation.y = giro * .8; corpo.position.y = parada ? 0 : Math.sin(u.uT.value * .6) * .015;
      renderer.render(cena, camera);
    },
    soltar: () => { soltar(moldura); usados.forEach(item => item.dispose()); renderer.dispose(); renderer.forceContextLoss(); },
  };
}
