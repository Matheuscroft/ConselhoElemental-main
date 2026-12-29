/**
 * A estufa do Jardim, toda feita por código: um vaso para cada planta numa bancada, diante do vitral que segue a hora do aparelho. Quem pede
 * água hoje fica de folhas baixas e terra clara, com uma gota em cima. `rajada(1)` é o "Reguei": o regador passa, a terra escurece e as
 * folhas levantam. `rajada(2)` é a chuva de "Reguei todas".
 */
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, DirectionalLight, DoubleSide, Group, HemisphereLight, Mesh, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PointLight, Points, Scene, ShaderMaterial, WebGLRenderer, type IUniform, type Object3D,
} from 'three';
import { Bancada, aro, bloco, bola, criarMateriais, criarReflexo, fio, haste, soltar, tornoMacio, type P2 } from '@/components/reliquias/oficina';
import { sorteados, suave, type AmpulhetaEmCena, type VasoEmCena } from '@/components/foco/cena-comum';
import { CEU_V, NUVEM } from '@/components/arcadia/ceu';
import { Monte, VOLTA, folhagem, pintada, ruido, type Tufo } from '@/components/arcadia/ilha-pecas';
import { ceuDaHora } from '@/lib/arcadia/lugares';
import type { TipoDePlanta } from '@/lib/jardim/tipos';
import type { ElementId } from '@/types';
import { TERRA, brotoDe, plantaDe } from './plantas-3d';

const ALTURA = 2.72, LARGURA = 2.5, MEIO = 1.02, PASSO = 1.34, DEITA = [Math.PI / 2, 0, 0] as const;
const VASOS = [{ cor: '#b8623a', faixa: '#8f4526' }, { cor: '#27467f', faixa: '#d9a84a' }, { cor: '#d8cbb0', faixa: '#b58a45' }, { cor: '#2f6a58', faixa: '#d9a84a' }] as const;

const CEU_F = `uniform float uT,uDia,uTarde,uLargo; varying vec2 vU; ${NUVEM}
void main(){ vec2 p=vec2((vU.x-.5)*uLargo,vU.y); vec3 alto=mix(vec3(.006,.018,.075),vec3(.03,.13,.36),uDia), baixo=mix(vec3(.03,.1,.26),vec3(.27,.5,.72),uDia); alto=mix(alto,vec3(.07,.07,.24),uTarde*.7); baixo=mix(baixo,vec3(.9,.46,.26),uTarde*.75);
 vec3 c=mix(baixo,alto,smoothstep(.28,1.,p.y)); vec2 astro=vec2(uLargo*.24,.8); float d=length(p-astro); vec3 luz=mix(vec3(.72,.84,1.),vec3(1.,.86,.6),max(uDia,uTarde)); c+=luz*(smoothstep(.042,.034,d)*.9+exp(-d*d*30.)*.24);
 for(int k=0;k<2;k++){ vec2 g=p*(k==0?30.:62.)+float(k)*17.; vec2 i=floor(g), e=fract(g)-.5-(vec2(h(i+3.),h(i+8.))-.5)*.6; float n=h(i); c+=vec3(.8,.88,1.)*step(.9,n)*exp(-dot(e,e)*50.)*(.5+.5*sin(uT*(1.+n*3.)+n*90.))*(1.-uDia)*(1.-uTarde*.8)*smoothstep(.45,.7,p.y); }
 for(int k=0;k<3;k++){ float f=float(k), topo=.5-f*.085+(fb(vec2(p.x*(3.+f*2.)+f*9.,1.))-.5)*(.42-f*.06); vec3 mata=mix(mix(vec3(.03,.08,.17),vec3(.2,.42,.4),uDia),mix(vec3(.008,.03,.06),vec3(.06,.2,.15),uDia),f*.5); mata=mix(mata,mata+vec3(.2,.08,.03),uTarde*.6*(1.-f*.3)); c=mix(c,mata,smoothstep(topo+.03,topo-.03,p.y)); }
 float vidro=smoothstep(.35,.7,fb(vec2(p.x*2.+p.y*1.4,p.y*.6)*2.4+3.)); c+=luz*vidro*.035; gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
/** A água: o fio do regador (`uJorra`) e a chuva fina (`uChuva`). */
const AGUA_V = `attribute vec4 aG; uniform float uT,uPx,uJorra,uChuva; varying float vA; void main(){ vec3 p; if(uChuva>.01){ float k=fract(aG.x+uT*(.9+aG.w*.3)); p=vec3((aG.y/6.2831-.5)*4.6,2.75-k*2.2,(aG.z-.5)*1.5); vA=uChuva*(1.-smoothstep(.85,1.,k))*.8; } else { float k=fract(aG.x+uT*1.7); p=vec3(.02-.16*k+(aG.y/6.2831-.5)*(.1+.42*k),2.02-1.45*k*k-.1*k,.28-.2*k+(aG.z-.5)*(.06+.3*k)); vA=uJorra*(1.-smoothstep(.86,1.,k)); } vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=uPx*(.03+aG.w*.022)/-m.z; }`;
const AGUA_F = `varying float vA; void main(){ vec2 q=(gl_PointCoord-.5)*2.; q.x*=2.1; float d=length(q); gl_FragColor=vec4(.72,.9,1.,smoothstep(1.,.5,d)*vA); }`;
const VAGA_V = `attribute vec4 aG; uniform float uT,uPx,uDia; varying float vA; void main(){ vec3 p=vec3((aG.y/6.2831-.5)*3.6+sin(uT*.3+aG.x*9.)*.12,.35+aG.x*2.+sin(uT*.4+aG.y*5.)*.1,(aG.z-.5)*1.6-.2); vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; vA=pow(.5+.5*sin(uT*(.7+aG.w)+aG.y*11.),2.)*(1.-uDia*.6); gl_PointSize=uPx*.05/-m.z; }`;
const VAGA_F = `varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(1.,.84,.45,exp(-d*d*5.)*vA*.7); }`;

/** Um tipo sozinho, sem cenário: só para refazer as imagens de `public/jardim`. */
export interface RetratoDaPlanta { tipo: TipoDePlanta | 'broto' }
const numeroDe = (id: string) => { let n = 7; for (const letra of id) n = (n * 31 + letra.charCodeAt(0)) % 9973; return n; };
interface Vaso { no: Group; folhas: Mesh; pele: MeshStandardMaterial; terra: MeshStandardMaterial; sede: IUniform<number>; molha: number; gota: Mesh; dado: VasoEmCena; espera: number; cresce: number; pulo: number }

/** Nulo quando o aparelho não tem WebGL: quem chama mostra o desenho simples. */
export function montarEstufa(canvas: HTMLCanvasElement, elemento: ElementId, retrato?: RetratoDaPlanta): AmpulhetaEmCena | null {
  let renderer: WebGLRenderer;
  try { renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power', preserveDrawingBuffer: !!retrato }); } catch { return null; }
  renderer.setClearColor(0, 0); renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  const cena = new Scene(), camera = new PerspectiveCamera(20, 1, .5, 60), fila = new Group(), base = criarMateriais(elemento), reflexo = criarReflexo(renderer, elemento), usados: { dispose(): void }[] = [base, reflexo], grupos: Group[] = [];
  cena.environment = reflexo.textura; cena.environmentIntensity = .55; cena.add(fila);
  const u = { uT: { value: 0 }, uPx: { value: 1 }, uLargo: { value: 1 }, uDia: { value: 0 }, uTarde: { value: 0 }, uJorra: { value: 0 }, uChuva: { value: 0 } } satisfies Record<string, IUniform>;
  const malha = (g: BufferGeometry, m: MeshStandardMaterial | ShaderMaterial, dono: Object3D, sombra = true) => { const no = new Mesh(g, m); no.castShadow = no.receiveShadow = sombra; dono.add(no); return no; };
  const metais = (b: Bancada, dono: Object3D, sombra = true) => { const g = b.montar(base); g.traverse(no => { no.castShadow = no.receiveShadow = sombra; }); grupos.push(g); dono.add(g); return g; };
  const sol = new DirectionalLight('#fff0d0', 2), frente = new DirectionalLight('#ffe6c4', .9), ar = new HemisphereLight('#a9c6ff', '#4a3826', .9), lampiao = new PointLight('#ffb866', 3, 5, 1.6);
  sol.position.set(1.9, 3.6, 1.5); frente.position.set(-2.2, 2.4, 5); lampiao.position.set(-1.05, 2.05, .55); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.radius = 3; sol.shadow.bias = -.0008; sol.shadow.normalBias = .014; Object.assign(sol.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -1.4, near: .5, far: 9 }); cena.add(sol, frente, ar, lampiao);

  if (!retrato) {
    const pano = new PlaneGeometry(2, 2), ceu = new ShaderMaterial({ vertexShader: CEU_V, fragmentShader: CEU_F, uniforms: u, depthWrite: false }); usados.push(pano, ceu); const fundo = malha(pano, ceu, cena, false); fundo.frustumCulled = false; fundo.renderOrder = -10;
    // O vitral: arcos em ponta, com os vidros divididos por fios de latão.
    const vitral = new Bancada(), arco = (x: number, meio: number, alto: number, grosso: number) => { for (const l of [1, -1]) vitral.por('latao', fio([[x + l * meio, -1, 0], [x + l * meio, alto * .3, 0], [x + l * meio, alto * .55, 0], [x + l * meio * .78, alto * .8, 0], [x, alto, 0]], grosso, 34, false, 8)); };
    for (let i = -2; i <= 2; i++) { const x = i * 1.5; arco(x, .72, 2.95, .03); arco(x, .36, 2.3, .014); vitral.por('latao', fio([[x, -1, 0], [x, 2.95, 0]], .012, 4, false, 6)); for (const y of [.8, 1.45]) vitral.por('latao', fio([[x - .72, y, 0], [x + .72, y, 0]], .012, 4, false, 6)); vitral.por('gema', bola(.045), { em: [x, 2.3, .02] }).por('ouro', aro(.065, .012, 28), { em: [x, 2.3, .02] }); }
    metais(vitral, cena, false).position.set(0, 0, -1.7);
    // A bancada, com a beira de latão, e o lampião pendurado.
    const mesa = new Bancada(); mesa.por('madeira', bloco(9, .14, 1.9, .03), { em: [0, -.07, 0] }).por('latao', bloco(9, .03, .03, .008), { em: [0, -.03, .955] }).por('madeira', bloco(9, .9, .1, .02), { em: [0, -.6, .8] }); for (let i = -5; i <= 5; i++) mesa.por('ouro', bola(.022), { em: [i * .7, -.085, .955] });
    mesa.por('latao', fio([[-1.05, 3.4, -.1], [-1.05, 2.42, -.1]], .008, 4, false, 6)).por('ouro', tornoMacio([[.02, 2.42], [.05, 2.38], [.13, 2.32], [.15, 2.29], [.02, 2.3]], 28, 18), { em: [-1.05, 0, -.1] }).por('ouro', tornoMacio([[.02, 1.96], [.11, 1.97], [.13, 2.0], [.1, 2.02], [.02, 2.02]], 28, 14), { em: [-1.05, 0, -.1] }).por('luz', bola(.062), { em: [-1.05, 2.15, -.1], escala: [1, 1.3, 1] }); for (let i = 0; i < 6; i++) { const a = i / 6 * VOLTA; mesa.por('latao', haste(.007, .3, 6), { em: [-1.05 + Math.sin(a) * .115, 2.16, -.1 + Math.cos(a) * .115] }); }
    metais(mesa, cena);
    // Hera nos dois lados do vitral.
    const tufos: Tufo[] = []; for (const l of [1, -1]) for (let i = 0; i < 46; i++) { const f = i / 45; tufos.push({ em: [l * (1.5 + (ruido(i * .6, l + 4) - .5) * .5 * (1 - f * .5)), 3.05 - f * 2.5 - ruido(i * 3, 2) * .1, -1.52 + (i % 4) * .05], raio: [.17 - f * .07, .13, .1], folhas: 26, cor: '#0f3227', ponta: i % 5 ? '#3f8248' : '#7fb35c', tamanho: .045 }); }
    const hera = new MeshStandardMaterial({ vertexColors: true, roughness: .8, side: DoubleSide }), copa = folhagem(tufos); usados.push(hera, copa); malha(copa, hera, cena, false);
    const pontos = (quantos: number, semente: number, vertexShader: string, fragmentShader: string) => { const g = new BufferGeometry(), m = new ShaderMaterial({ vertexShader, fragmentShader, uniforms: u, transparent: true, depthWrite: false, blending: AdditiveBlending }); g.setAttribute('position', new BufferAttribute(new Float32Array(quantos * 3), 3)); g.setAttribute('aG', new BufferAttribute(sorteados(quantos, semente), 4)); usados.push(g, m); const no = new Points(g, m); no.frustumCulled = false; no.renderOrder = 8; cena.add(no); return no; };
    pontos(26, 11, VAGA_V, VAGA_F); pontos(170, 3, AGUA_V, AGUA_F);
  }

  // ---------- O regador ----------
  const regador = new Group(); { const b = new Bancada(); b.por('latao', tornoMacio([[0, -.17], [.2, -.17], [.215, -.14], [.205, .06], [.17, .13], [.13, .15], [.12, .15], [.1, .12]], 44, 30)).por('ouro', aro(.21, .011, 40), { giro: DEITA, em: [0, -.12, 0] }).por('ouro', aro(.198, .009, 40), { giro: DEITA, em: [0, .06, 0] }).por('latao', fio([[-.18, -.1, 0], [-.34, -.02, 0], [-.44, .12, 0], [-.54, .2, 0]], .026, 26, false, 12)).por('ouro', tornoMacio([[.025, 0], [.035, .03], [.075, .07], [.078, .08], [0, .088]], 26, 14), { giro: [0, 0, 1.02], em: [-.53, .19, 0] }).por('ouro', fio([[.19, -.08, 0], [.34, .0, 0], [.33, .18, 0], [.14, .24, 0], [-.03, .27, 0], [-.11, .14, 0]], .016, 34, false, 10)).por('gema', bola(.024), { em: [.02, -.03, .212] }); metais(b, regador); regador.visible = false; cena.add(regador); }

  // ---------- Os vasos ----------
  const corpos = VASOS.map(({ cor, faixa }) => { const m = new Monte(), liso: readonly P2[] = [[.0, 0], [.27, 0], [.29, .02], [.37, .42], [.38, .46], [.43, .47], [.44, .5], [.44, .6], [.425, .62], [.4, .61], [.385, .55], [.37, .5]]; m.por(pintada(tornoMacio(liso, 60, 52), cor, .07, .18)).por(pintada(aro(.336, .012, 60), faixa, .04), { giro: DEITA, em: [0, .25, 0] }).por(pintada(aro(.318, .008, 60), faixa, .04), { giro: DEITA, em: [0, .16, 0] }).por(pintada(tornoMacio([[0, .0], [.4, .0], [.46, .05], [.47, .065], [.44, .06], [.38, .025], [0, .025]], 60, 24), cor, .06, .1), { em: [0, -.002, 0] }); const g = m.fechar(); usados.push(g); return g; });
  const barro = new MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .04 }); usados.push(barro);
  const terraG = tornoMacio([[.39, 0], [.33, .014], [.2, .03], [0, .036]], 48, 22); { const p = terraG.getAttribute('position'); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, p.getY(i) + (ruido(x * 16 + 9, z * 16 + 9) - .5) * .05 + (ruido(x * 42 + 3, z * 42) - .5) * .02); } terraG.computeVertexNormals(); usados.push(terraG); }
  const gotaG = tornoMacio([[0, -.075], [.05, -.06], [.066, -.02], [.05, .03], [.02, .085], [0, .125]], 24, 24), aguaM = new MeshStandardMaterial({ color: '#59b4ff', emissive: '#1f6fd0', emissiveIntensity: .75, roughness: .12, metalness: .1 }); usados.push(gotaG, aguaM);
  const formas = new Map<string, BufferGeometry>(), seca = new Color('#94714f'), molhada = new Color('#2b1a10');
  const formaDe = (tipo: TipoDePlanta | 'broto', semente: number) => { const chave = `${tipo}:${semente}`; let g = formas.get(chave); if (!g) { g = tipo === 'broto' ? brotoDe() : plantaDe(tipo, semente); formas.set(chave, g); usados.push(g); } return g; };
  const plantar = (dado: VasoEmCena): Vaso => {
    const n = numeroDe(dado.id), no = new Group(), sede: IUniform<number> = { value: dado.sede ? 1 : 0 }, pele = new MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: 0, side: DoubleSide }), terra = new MeshStandardMaterial({ roughness: .95 });
    pele.customProgramCacheKey = () => 'folha-da-estufa';
    pele.onBeforeCompile = s => { s.uniforms.uSede = sede; s.uniforms.uT = u.uT; s.vertexShader = `attribute vec3 aMurcha,aNormalM; attribute float aVento; uniform float uSede,uT;\n${s.vertexShader}`.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(mix(normal,aNormalM,uSede));').replace('#include <begin_vertex>', 'vec3 transformed=mix(position,aMurcha,uSede); float sopro=sin(uT*.9+position.x*3.+position.z*2.)*.6+sin(uT*2.1+position.y*5.)*.25; transformed.x+=sopro*aVento*.016; transformed.z+=sopro*aVento*.009;');
      s.fragmentShader = `uniform float uSede;\n${s.fragmentShader}`.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.42,.5,.08)))*vec3(1.35,1.08,.52),uSede*.45*smoothstep(-.01,.04,diffuseColor.g-max(diffuseColor.r*.92,diffuseColor.b)));').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*(.07+.16*pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.));'); };
    // O vaso vem do tipo, para a cena e a foto da lista serem a mesma planta.
    malha(corpos[numeroDe(retrato?.tipo ?? (dado.broto ? 'broto' : dado.tipo)) % 4], barro, no); const chao = malha(terraG, terra, no); chao.position.y = TERRA - .02;
    const folhas = malha(formaDe(retrato ? retrato.tipo : dado.broto ? 'broto' : dado.tipo, dado.broto ? 0 : n % 3), pele, no); folhas.rotation.y = retrato ? .3 : (n % 7) * .1 - .3; folhas.visible = !dado.vazio;
    const gota = malha(gotaG, aguaM, no, false); fila.add(no);
    return { no, folhas, pele, terra, sede, molha: dado.molhada ? 1 : dado.sede ? 0 : .55, gota, dado, espera: 0, cresce: visto ? 0 : 1, pulo: 0 };
  };
  const tirar = (vaso: Vaso) => { fila.remove(vaso.no); vaso.pele.dispose(); vaso.terra.dispose(); };

  let tela = { largura: 1, altura: 1 }, nitidez = 1, leve = false, soma = 0, vezes = 0, ve = 0, derrama = 9, chove = 9; let visto = false; const vivos = new Map<string, Vaso>();
  if (retrato) { vivos.set('so', plantar({ id: retrato.tipo, tipo: 'folhagem', sede: false, molhada: false, vazio: false })); vivos.get('so')!.terra.color.set('#3d2719'); vivos.get('so')!.gota.visible = false; }
  return {
    medir: (largura, altura, densidade, palco) => {
      nitidez = densidade; tela = { largura, altura }; renderer.setPixelRatio(leve ? Math.min(1.4, densidade) : densidade); renderer.setSize(largura, altura, false);
      const escala = Math.min(palco.altura / ALTURA, palco.largura / LARGURA), longe = altura / escala / 2 / Math.tan(camera.fov * Math.PI / 360), alto = altura / escala; camera.aspect = largura / altura; camera.setViewOffset(largura, altura, largura / 2 - (palco.x + palco.largura / 2), altura / 2 - (palco.y + palco.altura / 2), largura, altura);
      // Sobrando altura, o que sobra vai para o vitral, não para baixo da bancada.
      const mira = MEIO + Math.max(0, alto - ALTURA) * .3; camera.position.set(0, mira + longe * .11, longe); camera.lookAt(0, mira, 0); u.uPx.value = altura * densidade / (2 * Math.tan(camera.fov * Math.PI / 360)); u.uLargo.value = largura / altura;
    },
    virar: aoChegar => { aoChegar?.(); },
    rajada: quanto => { if (quanto > 1) chove = 0; else derrama = 0; },
    desenhar: (dt, _giro, estado) => {
      const seco = dt === 0, ir = (de: number, para: number, r: number) => seco ? para : de + (para - de) * (1 - Math.exp(-dt * r)); u.uT.value += dt; derrama += dt; chove += dt; const t = u.uT.value, jardim = estado.estufa;
      if (!leve && dt && dt < .05) { soma += dt; if (++vezes === 60) { if (soma / vezes > 1 / 42) { leve = true; renderer.setPixelRatio(Math.min(1.4, nitidez)); renderer.setSize(tela.largura, tela.altura, false); } vezes = soma = 0; } }
      const { dia, crepusculo } = ceuDaHora(jardim?.hora ?? 11), claro = Math.max(dia, crepusculo * .8); u.uDia.value = dia; u.uTarde.value = crepusculo; sol.color.set('#a8c4ff').lerp(new Color('#ffeccb'), claro); sol.intensity = 1.5 + claro * 1.3; frente.intensity = .75 + claro * .35; ar.intensity = .75 + claro * .5; lampiao.intensity = (1 - dia * .8) * 3.4 * (seco ? 1 : 1 + Math.sin(t * 7) * Math.sin(t * 3.1) * .05);
      if (jardim) {
        ve = visto ? ir(ve, jardim.onde.current, 9) : jardim.onde.current; const perto = new Set<string>();
        jardim.vasos.forEach((dado, i) => {
          const d = i - ve; if (Math.abs(d) > 2.7) return; perto.add(dado.id); let vaso = vivos.get(dado.id);
          if (vaso && (vaso.dado.tipo !== dado.tipo || vaso.dado.broto !== dado.broto)) { tirar(vaso); vivos.delete(dado.id); vaso = undefined; }
          if (!vaso) { vaso = plantar(dado); vivos.set(dado.id, vaso); }
          if (vaso.dado !== dado) { if (vaso.dado.sede && dado.molhada && !seco) { vaso.espera = .75; vaso.pulo = 1; } vaso.folhas.visible = !dado.vazio; vaso.dado = dado; }
          vaso.espera = Math.max(0, vaso.espera - dt); const longe = Math.min(1, Math.abs(d)); if (!vaso.espera) { vaso.sede.value = ir(vaso.sede.value, dado.sede ? 1 : 0, 1.7); vaso.molha = ir(vaso.molha, dado.molhada ? 1 : dado.sede ? 0 : .55, 2.6); if (vaso.pulo > 0) vaso.pulo = Math.max(0, vaso.pulo - dt / 1.6); }
          vaso.cresce = ir(vaso.cresce, 1, 4); vaso.no.position.set(d * PASSO, 0, .12 - longe * .5); const respira = 1 + (vaso.pulo > 0 && !vaso.espera ? Math.sin((1 - vaso.pulo) * Math.PI * 3) * .035 * vaso.pulo : 0); vaso.no.scale.setScalar((1 - longe * .16) * (.4 + .6 * suave(vaso.cresce)) * respira); vaso.no.rotation.y = d * -.22;
          vaso.terra.color.copy(seca).lerp(molhada, vaso.molha); vaso.terra.roughness = 1 - vaso.molha * .45;
          const topo = vaso.dado.vazio || vaso.dado.broto ? .95 : ALTO[vaso.dado.tipo]; vaso.gota.visible = vaso.dado.sede && vaso.sede.value > .06; vaso.gota.position.set(.0, topo + (seco ? 0 : Math.sin(t * 1.6 + i) * .03), .2); vaso.gota.scale.setScalar(Math.min(1, vaso.sede.value * 1.2) * 1.05); vaso.gota.rotation.y = t * .8;
        });
        for (const [id, vaso] of vivos) if (!perto.has(id)) { tirar(vaso); vivos.delete(id); }
        visto = true;
      }
      // O regador entra pela direita, inclina, jorra e volta.
      const entra = suave(derrama / .5) * (1 - suave((derrama - 1.75) / .5)), inclina = suave((derrama - .3) / .4) * (1 - suave((derrama - 1.6) / .35)); regador.visible = entra > .001; regador.position.set(.66 + (1 - entra) * 1.6, 2.12 + (1 - entra) * .3, .3); regador.rotation.z = -.15 + inclina * .78; regador.rotation.y = .18;
      u.uJorra.value = suave((derrama - .55) / .15) * (1 - suave((derrama - 1.55) / .2)); u.uChuva.value = suave(chove / .3) * (1 - suave((chove - 1.7) / .7)); renderer.render(cena, camera);
    },
    soltar: () => { for (const vaso of vivos.values()) tirar(vaso); grupos.forEach(soltar); usados.forEach(item => item.dispose()); renderer.dispose(); renderer.forceContextLoss(); },
  };
}
/** Onde a gota flutua, logo acima de cada tipo. */
const ALTO: Record<TipoDePlanta, number> = { folhagem: 1.62, suculenta: 1.12, erva: 1.52, flor: 1.6, horta: 1.98, arvore: 1.82, outra: 1.92 };
