/**
 * O braseiro do treino em 3D, todo feito por código: tripé e cuia de latão, carvões que acendem por dentro e um fogo com
 * volume. O fogo cresce com as séries feitas e a faixa da borda esquenta em volta, na mesma conta. No descanso ele baixa
 * para a brasa e reacende até a próxima série (`fracao` é quanto do descanso já passou; 1 é sem descanso). Na pausa, brasa azul.
 */
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, CustomBlending, DirectionalLight, DoubleSide, Group, IcosahedronGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, OneFactor,
  OneMinusSrcAlphaFactor, PerspectiveCamera, PlaneGeometry, PointLight, Points, Quaternion, Scene, ShaderMaterial, Shape, ShapeGeometry, Vector3, WebGLRenderer, type IUniform,
} from 'three';
import { Bancada, aro, bola, criarMateriais, criarReflexo, fio, soltar, sorte, torno, tornoMacio } from '@/components/reliquias/oficina';
import { FAISCA_V, LUZ_F, LUZ_V, POEIRA_V, PONTO_F, RUIDO, sorteados, suave, type AmpulhetaEmCena } from '@/components/foco/cena-comum';
import type { ElementId } from '@/types';

const ALTURA = 4.75, LARGURA = 3.6, MEIO = .2;
/** A boca da cuia: altura e raio. */
const BOCA = -.12, RAIO = 1.3, CARVOES = 84;

/** Pedra escura com a brasa aparecendo nas rachas; `aC` é a sorte de cada carvão. */
const CARVAO_V = `attribute vec4 aC; varying vec3 vP,vN,vL; varying vec4 vC; ${RUIDO}
void main(){ vec3 p=position; float g=ruido(p*2.3+aC.x*40.)-.5; p+=normal*g*.8; vP=position*1.5+aC.x*31.; vC=aC; vec4 m=instanceMatrix*vec4(p,1.); vL=m.xyz; vN=normalize(normalMatrix*mat3(instanceMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*m; }`;
const CARVAO_F = `uniform float uT,uCalor,uPausa,uOuro; varying vec3 vP,vN,vL; varying vec4 vC; ${RUIDO}
void main(){ float r=length(vL.xz)/1.2, sopro=.75+.25*sin(uT*(1.1+vC.y)+vC.x*30.), quente=clamp(uCalor*(1.25-r*.5)*(.7+.5*vC.y),0.,1.3);
 float veia=1.-abs(ruido(vP*1.5)*2.-1.), miudo=ruido(vP*8.), fundo=smoothstep(.12,-.12,vL.y-(-.06+.2*(1.-r*r))); float racha=smoothstep(.86-.2*quente,1.02,veia*.95+miudo*.08)+fundo*.8*quente;
 float l=clamp(dot(normalize(vN),normalize(vec3(-.55,.75,.4)))*.5+.5,0.,1.); vec3 c=mix(vec3(.008,.007,.008),vec3(.06,.055,.06),l*l)*(.7+.5*miudo); c+=vec3(.05,.05,.055)*smoothstep(.55,.95,l)*smoothstep(.5,.8,miudo);
 float t=racha*quente*sopro; vec3 fogo=mix(vec3(.75,.07,.01),vec3(1.,.38,.06),smoothstep(.1,.6,t)); fogo=mix(fogo,vec3(1.,.8,.42),smoothstep(.6,1.1,t)); fogo=mix(fogo,vec3(.12,.34,1.)*(.5+t),uPausa*.85); fogo=mix(fogo,fogo*vec3(1.05,1.15,1.1)+vec3(.05,.05,0.),uOuro*.5);
 c+=fogo*t*1.35; c+=vec3(.55,.07,.008)*quente*quente*(.1+.16*sopro)*(1.-uPausa*.85); c+=vec3(.05,.12,.42)*uPausa*quente*.3; gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
/** O fogo é um volume: o plano só diz por onde olhar, e o raio soma o que atravessa. */
const FOGO_V = `varying vec3 vQ; void main(){ vec4 g=modelMatrix*vec4(position,1.); vQ=g.xyz; gl_Position=projectionMatrix*viewMatrix*g; }`;
const FOGO_F = `uniform float uT,uAlto,uLargo,uPausa,uOuro,uGiro,uPe; varying vec3 vQ; ${RUIDO}
float arde(vec3 p){ float y=p.y/uAlto; if(y<-.12||y>1.) return 0.; float yy=clamp(y,0.,1.); vec3 q=p; q.xz+=(vec2(ruido(vec3(p.xz*1.3,p.y*1.5-uT*2.1)),ruido(vec3(p.zx*1.3+9.,p.y*1.5-uT*2.1+5.)))-.5)*1.1*yy*uLargo;
 float r=length(q.xz)/uLargo, corpo=mix(1.,.94,smoothstep(0.,.1,yy))*pow(1.-yy,.8)*(1.+.35*yy); float lingua=ruido(vec3(q.x*2.9,q.y*1.9-uT*3.3,q.z*2.9))*.68+ruido(vec3(q.x*6.4,q.y*3.7-uT*5.6,q.z*6.4))*.32;
 return smoothstep(.0,.34,corpo-r-(lingua*1.25-.32)*(.3+.95*yy))*smoothstep(-.12,.03,y); }
void main(){ vec3 rd=normalize(vQ-cameraPosition); float c=cos(uGiro),s=sin(uGiro); mat2 m=mat2(c,-s,s,c); vec3 o=vQ-vec3(0.,uPe,0.); float meia=uLargo*1.15, passo=meia*2./16.; float solta=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
 vec3 luz=vec3(0.); float cobre=0.; for(int i=0;i<16;i++){ vec3 p=o+rd*(-meia+(float(i)+solta)*passo); p.xz=m*p.xz; float d=arde(p); if(d<=.002) continue; float y=clamp(p.y/uAlto,0.,1.);
  float quente=d*(1.15-y*.75); vec3 k=mix(vec3(.95,.13,.015),vec3(1.,.42,.05),smoothstep(.12,.5,quente)); k=mix(k,vec3(1.,.77,.27),smoothstep(.45,.85,quente)); k=mix(k,vec3(1.,.95,.72),smoothstep(.85,1.1,quente)); k=mix(k,vec3(.13,.4,1.)*(.6+quente),uPausa*.9); k=mix(k,k*vec3(1.05,1.08,.95)+vec3(.05,.07,.02),uOuro*.6);
  float a=(1.-cobre)*(1.-exp(-d*passo*3.4)); luz+=k*a; cobre+=a; if(cobre>.97) break; }
 if(cobre<.004) discard; luz*=1.12; gl_FragColor=vec4(luz,cobre*.86);
 #include <colorspace_fragment>
}`;
const PLANO_V = `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const HALO_F = `uniform float uBrilho,uPausa,uT; varying vec2 vU; void main(){ float d=length(vU-.5)*2.; float a=(exp(-d*d*6.)*.42+exp(-d*d*2.4)*.14)*(1.-smoothstep(.75,1.,d))*uBrilho*(.95+.05*sin(uT*8.)*sin(uT*5.3)); gl_FragColor=vec4(mix(vec3(1.,.5,.16),vec3(.25,.45,1.),uPausa*.85),a);
 #include <colorspace_fragment>
}`;
/** As janelas em forma de chama na cuia: o que arde lá dentro aparece por elas. */
const JANELA_F = `uniform float uT,uCalor,uPausa; varying vec2 vU; ${RUIDO} void main(){ float n=ruido(vec3(vU*5.,uT*.9)); vec3 c=mix(vec3(.8,.1,.01),vec3(1.,.62,.2),clamp(1.-vU.y*1.2+n*.6,0.,1.)); c=mix(c,vec3(.12,.3,.95),uPausa*.85); gl_FragColor=vec4(c*(.1+uCalor*(1.+.6*n)),1.);
 #include <colorspace_fragment>
}`;
/** A faixa da borda esquenta a partir da frente, dando a volta: é a conta das séries. */
const FAIXA_V = `varying float vA,vL; void main(){ vec3 p=position; vA=atan(p.x,p.z)/6.2831853; vec4 m=modelViewMatrix*vec4(p,1.); vL=dot(normalize(normalMatrix*normal),normalize(vec3(-.5,.75,.45)))*.5+.5; gl_Position=projectionMatrix*m; }`;
const FAIXA_F = `uniform float uT,uFeito,uPausa; varying float vA,vL; void main(){ float a=fract(vA+1.), d=uFeito-a; float acesa=smoothstep(-.004,.004,d)*step(.001,uFeito), ponta=exp(-d*d*900.)*step(.001,uFeito)*step(uFeito,.999); vec3 frio=vec3(.035,.03,.04)*(.5+.9*vL); vec3 k=mix(vec3(1.,.3,.04),vec3(1.,.66,.24),.5+.5*sin(uT*1.6+a*26.)); k=mix(k,vec3(.2,.42,1.),uPausa*.7); gl_FragColor=vec4(mix(frio,k*(.75+.35*vL),acesa)+vec3(1.,.8,.5)*ponta,1.);
 #include <colorspace_fragment>
}`;
/** Fagulhas que sobem do fogo e se perdem no ar. */
const FAGULHA_V = `attribute vec4 aG; uniform float uT,uPx,uBrilho,uPausa,uAlto,uPe; varying float vF; varying float vC;
void main(){ float t=fract(aG.x+uT*(.13+.17*aG.w)); float r=(.15+.6*aG.z)*(1.-t*.35), a=aG.y+t*3.+sin(uT*.7+aG.y)*.5; vec3 p=vec3(cos(a)*r+sin(uT*1.3+aG.x*30.)*.12*t,uPe+t*(uAlto+1.1),sin(a)*r);
 vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; vC=aG.w; vF=smoothstep(0.,.12,t)*pow(1.-t,1.3)*uBrilho*(1.-uPausa)*(.4+.6*aG.w); gl_PointSize=uPx*(.022+.034*aG.w)/-m.z; }`;

const formaDeChama = (t: number) => { const s = new Shape(); s.moveTo(0, .5 * t); s.bezierCurveTo(.06 * t, .22 * t, .27 * t, .1 * t, .24 * t, -.16 * t); s.bezierCurveTo(.21 * t, -.36 * t, .1 * t, -.42 * t, 0, -.42 * t); s.bezierCurveTo(-.1 * t, -.42 * t, -.23 * t, -.34 * t, -.24 * t, -.14 * t); s.bezierCurveTo(-.25 * t, .06 * t, -.08 * t, .16 * t, 0, .5 * t); return s; };

/** Raio da cuia, por fora, em cada altura: as janelas se apoiam nele. */
const CUIA: readonly (readonly [number, number])[] = [[0, -1.18], [.42, -1.16], [.78, -1.02], [1.05, -.78], [1.22, -.46], [1.3, -.12]];
const raioDaCuia = (y: number) => { for (let i = 1; i < CUIA.length; i++) if (y <= CUIA[i][1]) { const [a, b] = [CUIA[i - 1], CUIA[i]]; return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); } return RAIO; };

/** O tripé, a cuia, a borda e as argolas. */
function armacao(materiais: ReturnType<typeof criarMateriais>): Group {
  const b = new Bancada();
  b.por('latao', tornoMacio([...CUIA, [1.36, -.08], [1.36, .0], [1.26, .02], [1.2, -.06], [1.14, -.34], [.9, -.62], [.5, -.8], [0, -.86]], 72, 60));
  b.por('ouro', aro(1.345, .05, 96), { giro: [Math.PI / 2, 0, 0], em: [0, .03, 0] }).por('ouro', aro(1.335, .026, 96), { giro: [Math.PI / 2, 0, 0], em: [0, -.27, 0] });
  b.por('ouro', torno([[0, -1.36], [.09, -1.34], [.15, -1.26], [.11, -1.19], [.3, -1.17], [0, -1.12]], 28));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3 + 1 / 6) * Math.PI * 2, em = (r: number, y: number) => [Math.sin(a) * r, y, Math.cos(a) * r] as const;
    // A perna sai da borda, abraça a cuia e abre no chão, com o pé enrolado.
    b.por('latao', fio([em(1.37, -.16), em(1.4, -.5), em(1.16, -.98), em(.86, -1.36), em(.92, -1.72), em(1.22, -1.96), em(1.42, -1.9), em(1.4, -1.76), em(1.3, -1.8)], .066, 60, false, 12));
    b.por('ouro', bola(.105), { em: em(1.38, -.13) }).por('ouro', bola(.085), { em: em(1.3, -1.8) }).por('ouro', bola(.07), { em: em(.86, -1.36) });
    // Entre as pernas, a argola de carregar.
    const l = a + Math.PI / 3, fora = (r: number, y: number) => [Math.sin(l) * r, y, Math.cos(l) * r] as const;
    b.por('ouro', bola(.08), { em: fora(1.36, -.19) }).por('ouro', aro(.17, .028, 36), { giro: [0, l + Math.PI / 2, 0], em: fora(1.43, -.36) });
  }
  b.por('ouro', aro(.87, .03, 72), { giro: [Math.PI / 2, 0, 0], em: [0, -1.36, 0] });
  return b.montar(materiais);
}

/** Nulo quando o aparelho não tem WebGL: quem chama mostra o desenho simples. */
export function montarBraseiro(canvas: HTMLCanvasElement, elemento: ElementId): AmpulhetaEmCena | null {
  let renderer: WebGLRenderer;
  try { renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' }); } catch { return null; }
  renderer.setClearColor(0, 0);
  const cena = new Scene(), corpo = new Group(), camera = new PerspectiveCamera(22, 1, .5, 80);
  const materiais = criarMateriais(elemento), reflexo = criarReflexo(renderer, elemento), usados: { dispose(): void }[] = [materiais, reflexo];
  cena.environment = reflexo.textura; cena.environmentIntensity = .8; cena.add(corpo);
  const janela = new DirectionalLight('#ffe3b4', 1), fogo = new PointLight('#ff8a35', 9, 8, 1.6), baixo = new PointLight('#ff6a1c', 2, 4, 1.8); janela.position.set(-5, 7, 5); baixo.position.set(0, -1.75, .9); cena.add(janela); corpo.add(fogo, baixo);

  const u = {
    uT: { value: 0 }, uPx: { value: 1 }, uCalor: { value: 0 }, uBrilho: { value: 0 }, uAlto: { value: 1 }, uLargo: { value: .8 }, uPe: { value: BOCA + .08 }, uGiro: { value: 0 }, uFeito: { value: 0 }, uPausa: { value: 0 }, uOuro: { value: 0 }, uEnergia: { value: 1 }, uIdade: { value: 9 }, uForca: { value: 1 },
    uC: { value: new Color('#ff9a3c') }, uD: { value: new Color('#fff2c8') },
  } satisfies Record<string, IUniform>;
  const pele = (vertexShader: string, fragmentShader: string, soma = true) => { const feita = new ShaderMaterial({ vertexShader, fragmentShader, uniforms: u, side: DoubleSide, transparent: soma, depthWrite: !soma, ...(soma ? { blending: AdditiveBlending } : {}) }); usados.push(feita); return feita; };

  const moldura = armacao(materiais); corpo.add(moldura);
  const formaDaFaixa = torno([[1.3, -.25], [1.362, -.235], [1.385, -.13], [1.375, -.035], [1.33, -.03]], 120), faixa = new Mesh(formaDaFaixa, pele(FAIXA_V, FAIXA_F, false)); corpo.add(faixa); usados.push(formaDaFaixa);

  // Nove janelas em chama, deitadas na curva da cuia, com o filete de ouro em volta.
  const vista = pele(PLANO_V, JANELA_F, false), chamaFeita = formaDeChama(.44), contorno = chamaFeita.getPoints(9), JY = -.6, JR = raioDaCuia(JY), tomba = Math.atan2(raioDaCuia(JY + .18) - raioDaCuia(JY - .18), .36);
  const formaDaJanela = new ShapeGeometry(chamaFeita, 14), uv = formaDaJanela.getAttribute('uv'), pos = formaDaJanela.getAttribute('position'); for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / .24 + .5, pos.getY(i) / .44 + .45);
  const filete = fio(contorno.slice(0, -1).map(p => [p.x, p.y, 0] as const), .017, 72, true, 8); usados.push(formaDaJanela, filete);
  for (let i = 0; i < 9; i++) { const a = (i + .5) / 9 * Math.PI * 2, base = new Group(), folha = new Group(); base.rotation.y = a; folha.position.set(0, JY, JR + .035); folha.rotation.x = tomba; folha.add(new Mesh(formaDaJanela, vista), new Mesh(filete, materiais.ouro)); base.add(folha); corpo.add(base); }

  // O monte de carvão: mais alto no meio, cada pedra com a sua cara.
  const pedra = new IcosahedronGeometry(1, 2), brasas = new InstancedMesh(pedra, pele(CARVAO_V, CARVAO_F, false), CARVOES), sortes = new Float32Array(CARVOES * 4), m = new Matrix4(), q = new Quaternion(), eixo = new Vector3(), onde = new Vector3(), quanto = new Vector3();
  for (let i = 0; i < CARVOES; i++) {
    const r = Math.sqrt((i + .5) / CARVOES), a = i * 2.39996 + sorte(i) * .5, t = .15 + .1 * sorte(i + 40);
    onde.set(Math.sin(a) * r * 1.14, BOCA + .06 + .2 * (1 - r * r) + (sorte(i + 80) - .5) * .13, Math.cos(a) * r * 1.14); eixo.set(sorte(i + 1) - .5, sorte(i + 2) - .5, sorte(i + 3) - .5).normalize(); q.setFromAxisAngle(eixo, sorte(i + 4) * 6.28); quanto.set(t * (1 + .5 * sorte(i + 5)), t * (.7 + .4 * sorte(i + 6)), t);
    brasas.setMatrixAt(i, m.compose(onde, q, quanto)); for (let k = 0; k < 4; k++) sortes[i * 4 + k] = sorte(i * 4 + k + 500);
  }
  pedra.setAttribute('aC', new InstancedBufferAttribute(sortes, 4)); brasas.frustumCulled = false; corpo.add(brasas); usados.push(pedra, brasas);

  const inteira = new PlaneGeometry(1, 1), folha = new PlaneGeometry(1, 1); folha.translate(0, .42, 0); usados.push(inteira, folha);
  const pFogo = pele(FOGO_V, FOGO_F); pFogo.blending = CustomBlending; pFogo.blendSrc = OneFactor; pFogo.blendDst = OneMinusSrcAlphaFactor; pFogo.premultipliedAlpha = true;
  const labareda = new Mesh(folha, pFogo), halo = new Mesh(inteira, pele(PLANO_V, HALO_F)); labareda.renderOrder = 4; halo.renderOrder = 3; labareda.frustumCulled = false; cena.add(labareda, halo);

  const pontos = (quantos: number, semente: number, vertices: string, dono: Group | Scene, ordem: number) => {
    const forma = new BufferGeometry(); forma.setAttribute('position', new BufferAttribute(new Float32Array(quantos * 3), 3)); forma.setAttribute('aG', new BufferAttribute(sorteados(quantos, semente), 4));
    const malha = new Points(forma, pele(vertices, PONTO_F)); malha.frustumCulled = false; malha.renderOrder = ordem; dono.add(malha); usados.push(forma); return malha;
  };
  pontos(44, 31, FAGULHA_V, corpo, 5); pontos(40, 71, POEIRA_V, cena, 7); const faiscas = pontos(90, 140, FAISCA_V, cena, 8); faiscas.position.y = BOCA + .4;
  const chao = new Mesh(inteira, pele(LUZ_V, LUZ_F)); chao.rotation.x = -Math.PI / 2; chao.position.y = -1.98; chao.scale.set(8, 6, 1); cena.add(chao);

  let descanso = -1, pausa = 0, ouro = 0, forca = -1, golpe = 0;
  return {
    medir: (largura, alturaDaTela, densidade, palco) => {
      renderer.setPixelRatio(densidade); renderer.setSize(largura, alturaDaTela, false);
      const escala = Math.min(palco.altura / ALTURA, palco.largura / LARGURA), visto = alturaDaTela / escala, longe = visto / 2 / Math.tan(camera.fov * Math.PI / 360), sobe = .27;
      camera.aspect = largura / alturaDaTela; camera.position.set(0, MEIO + longe * Math.sin(sobe), longe * Math.cos(sobe)); camera.near = Math.max(.5, longe - 9); camera.far = longe + 9; camera.lookAt(0, MEIO, 0);
      camera.setViewOffset(largura, alturaDaTela, largura / 2 - (palco.x + palco.largura / 2), alturaDaTela / 2 - (palco.y + palco.altura / 2), largura, alturaDaTela);
      u.uPx.value = alturaDaTela * densidade / (2 * Math.tan(camera.fov * Math.PI / 360));
    },
    virar: aoChegar => aoChegar?.(),
    rajada: quanto => { u.uIdade.value = 0; u.uForca.value = quanto * 1.25; golpe = Math.min(1, golpe + quanto * .9); },
    desenhar: (dt, giro, estado) => {
      const parada = dt === 0, ir = (de: number, para: number, ritmo: number) => parada ? para : de + (para - de) * (1 - Math.exp(-dt * ritmo));
      const alvo = Math.min(1, Math.max(0, estado.fracao)), feito = estado.forca ?? 0;
      descanso = descanso < 0 ? alvo : ir(descanso, alvo, alvo < descanso ? 1.5 : 2.6); forca = forca < 0 ? feito : ir(forca, feito, 1.8);
      pausa = ir(pausa, estado.correndo ? 0 : 1, estado.correndo ? 4 : 2.4); ouro = ir(ouro, estado.cumprido ? 1 : 0, 1.6); golpe *= Math.exp(-dt * 1.7);
      u.uT.value += dt; u.uIdade.value += dt; const t = u.uT.value, tremor = parada ? 1 : 1 + Math.sin(t * 11.3) * .05 + Math.sin(t * 7.1 + 1.3) * .06;
      // No descanso a brasa vem primeiro; a labareda só volta no último terço.
      const brasa = .74 + .26 * suave(descanso), chama = .14 + .86 * suave((descanso - .55) / .45), vivo = 1 - pausa * .78;
      const cheio = (.62 + .38 * forca + .12 * ouro) * chama + golpe * .42, alto = Math.max(.12, 2.45 * cheio * (1 - pausa * .86)) * (1 + (tremor - 1) * .35), largo = (.66 + .5 * forca + .14 * golpe) * (.62 + .38 * chama) * (1 - pausa * .3);
      u.uCalor.value = (.72 + .4 * forca + .3 * golpe) * brasa * (1 - pausa * .2) * (parada ? 1 : 1 + Math.sin(t * 1.7) * .05); u.uAlto.value = alto; u.uLargo.value = largo; u.uFeito.value = forca; u.uPausa.value = pausa; u.uOuro.value = ouro; u.uGiro.value = giro;
      u.uBrilho.value = Math.min(1.5, (.35 + .75 * cheio) * vivo * tremor); u.uEnergia.value = (.4 + cheio) * vivo; faiscas.visible = u.uIdade.value < 1.8;
      const olha = Math.atan2(camera.position.x, camera.position.z); labareda.position.set(0, u.uPe.value, 0); labareda.scale.set(largo * 3.1, alto * 1.26, 1); labareda.rotation.y = olha; labareda.visible = alto > .13;
      halo.position.set(0, BOCA + .3 + alto * .34, 0); halo.scale.setScalar(3 + 2.2 * cheio); fogo.position.set(0, BOCA + .55 + alto * .3, 0); fogo.intensity = (3 + 11 * cheio) * vivo * tremor; baixo.intensity = (.15 + .4 * u.uCalor.value) * vivo;
      fogo.color.set(pausa > .5 ? '#5f8dff' : '#ff8a35'); baixo.color.set(pausa > .5 ? '#4f7dff' : '#ff6a1c');
      corpo.rotation.set(0, giro, 0); renderer.render(cena, camera);
    },
    soltar: () => { soltar(moldura); usados.forEach(item => item.dispose()); renderer.dispose(); renderer.forceContextLoss(); },
  };
}
