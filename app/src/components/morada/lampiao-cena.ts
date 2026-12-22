/**
 * O lampião da faxina em 3D, todo feito por código: uma casinha de latão com telhado azul, uma vela graduada e a chama.
 * A vela derrete com o tempo (cada anel de ouro é um quinto do previsto) e a chama cresce com o que já foi feito. Na pausa
 * a chama vira uma brasa azul; ao passar do previsto, a chama fica de ouro.
 */
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, DirectionalLight, DoubleSide, Group, LatheGeometry, Mesh, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, PointLight,
  Points, Scene, ShaderMaterial, Vector2, WebGLRenderer, type IUniform,
} from 'three';
import { Bancada, aro, bola, criarMateriais, criarReflexo, fio, haste, soltar, torno, tornoMacio, type P2 } from '@/components/reliquias/oficina';
import { FAISCA_V, LUZ_F, LUZ_V, POEIRA_V, PONTO_F, RUIDO, sorteados, suave, type AmpulhetaEmCena } from '@/components/foco/cena-comum';
import type { ElementId } from '@/types';

const ALTURA = 4.75, LARGURA = 3.1, TROCA = 1.3;
/** Onde a vela nasce, e a altura dela inteira e no fim. */
const PE = -1.2, INTEIRA = 1.06, TOCO = .2;
const LADOS = 6, RAIO = 1.04, vertice = (i: number, raio = RAIO) => [Math.sin(i / LADOS * Math.PI * 2) * raio, Math.cos(i / LADOS * Math.PI * 2) * raio] as const;

const VELA_V = `uniform float uAltura; varying vec3 vP; varying vec3 vN; varying vec3 vV; varying float vTopo; ${RUIDO}
void main(){ float h=uAltura; vec3 p=position; vTopo=smoothstep(.9,1.,p.y); p.y=p.y<=.5?p.y*2.*(h-.08):h+p.y-1.;
 float a=atan(p.x,p.z), q=h-p.y, fio=ruido(vec3(sin(a)*2.6,cos(a)*2.6,4.)), longo=.06+.62*pow(ruido(vec3(sin(a)*3.7,cos(a)*3.7,9.)),2.4);
 float gota=smoothstep(.42,.7,fio)*smoothstep(longo,longo*.72,q)*(1.-vTopo); p.xz*=1.+gota*.13+.02*ruido(vec3(p.x*3.,p.y*5.,p.z*3.));
 vP=p; vec4 m=modelViewMatrix*vec4(p,1.); vN=normalize(normalMatrix*normal); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }`;
const VELA_F = `uniform float uAltura,uChama,uOuro; uniform vec3 uLuz; varying vec3 vP; varying vec3 vN; varying vec3 vV; varying float vTopo;
void main(){ vec3 n=normalize(vN); float l=clamp(dot(n,normalize(vec3(-.55,.7,.5)))*.5+.5,0.,1.), f=pow(1.-clamp(dot(n,vV),0.,1.),2.); float q=uAltura-vP.y;
 vec3 c=mix(vec3(.075,.05,.035),vec3(.46,.36,.24),l); float brilho=exp(-max(q,0.)*2.6)*uChama; c+=uLuz*brilho*(.34+.2*f); c=mix(c,vec3(1.,.66,.3),vTopo*.5*min(uChama,1.));
 float passo=${((INTEIRA - TOCO) / 5).toFixed(4)}; float r=(vP.y-${TOCO.toFixed(3)})/passo; float perto=abs(fract(r+.5)-.5)*passo; float anel=smoothstep(.026,.017,perto)*step(.4,r)*step(r,4.6)*(1.-vTopo);
 c=mix(c,vec3(.5,.22,.03)*(.25+1.1*l*l)+uLuz*brilho*.1,anel*.95); c=mix(c,c*vec3(1.1,.95,.7),uOuro*.5); gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;

/** A chama é uma folha virada para quem olha: azul no pé, branca no miolo, laranja na borda. */
const PLANO_V = `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const CHAMA_F = `uniform float uT,uChama,uPausa,uOuro; varying vec2 vU; ${RUIDO}
void main(){ float y=vU.y*1.12-.04, x=(vU.x-.5)*2.; float viva=1.-uPausa*.8;
 x+=(ruido(vec3(y*2.2-uT*1.5,uT*.5,1.))-.5)*.62*pow(max(y,0.),1.4)*viva; x+=(ruido(vec3(y*5.-uT*3.4,2.,uT))-.5)*.2*max(y,0.)*viva;
 float yy=clamp(y,0.,1.); float w=.62*pow(yy,.42)*pow(1.-yy,.82)+.0001; float d=abs(x)/w; float dentro=smoothstep(1.,.5,d)*step(0.,y)*step(y,1.);
 float miolo=smoothstep(.72,.05,d)*smoothstep(.98,.3,y); float pe=smoothstep(.24,.0,y);
 vec3 c=mix(vec3(1.,.34,.05),vec3(1.,.66,.2),smoothstep(1.,.35,d)); c=mix(c,vec3(1.,.84,.46),miolo*.95); c=mix(c,vec3(.2,.42,1.),pe*.72); c*=1.-.45*smoothstep(.16,.02,abs(y-.1))*smoothstep(.3,0.,d);
 c=mix(c,vec3(.22,.5,1.)*(.55+.6*miolo),uPausa*.85); c=mix(c,c*vec3(1.05,1.02,.72)+vec3(.12,.08,0.),uOuro*.6);
 float a=dentro*(.78+.22*miolo)*smoothstep(0.,.06,y); gl_FragColor=vec4(c*a,a*.72);
 #include <colorspace_fragment>
}`;
const HALO_F = `uniform float uChama,uPausa,uT; varying vec2 vU; void main(){ float d=length(vU-.5)*2.; float a=(exp(-d*d*7.)*.5+exp(-d*d*2.6)*.16)*(1.-smoothstep(.75,1.,d))*uChama*(.94+.06*sin(uT*9.)*sin(uT*5.3)); gl_FragColor=vec4(mix(vec3(1.,.6,.22),vec3(.3,.5,1.),uPausa*.8),a);
 #include <colorspace_fragment>
}`;
const VIDRO_V = `varying vec2 vU; varying vec3 vN; varying vec3 vV; void main(){ vU=uv; vec4 m=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }`;
const VIDRO_F = `uniform float uChama; varying vec2 vU; varying vec3 vN; varying vec3 vV;
void main(){ vec3 n=normalize(vN); float frente=n.z>0.?1.:.35; float s=vU.x*.9+vU.y*.55+n.x*2.4; float faixa=smoothstep(.13,.1,abs(s-.62))+.55*smoothstep(.045,.03,abs(s-.86)); faixa*=smoothstep(0.,.2,vU.y)*smoothstep(1.,.75,vU.y);
 vec2 b=abs(vU-.5)*2.; float borda=smoothstep(.72,1.,max(b.x,b.y)); vec3 c=vec3(.72,.84,1.)*(faixa*.11+borda*.07)+vec3(1.,.62,.25)*borda*.22*uChama; c+=vec3(.5,.65,1.)*.028; c*=frente; gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
/** Fagulhas que sobem do pavio e saem pela chaminé. */
const FAGULHA_V = `attribute vec4 aG; uniform float uT,uPx,uChama,uPausa,uTopo; varying float vF; varying float vC;
void main(){ float t=fract(aG.x+uT*(.16+.16*aG.w)); float y=uTopo+.35+t*(2.9-uTopo); float r=(.05+.16*aG.z)*sin(t*3.1416)+.02; float a=aG.y+t*5.+sin(uT+aG.y); vec3 p=vec3(cos(a)*r,y,sin(a)*r);
 vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; vC=aG.w; vF=smoothstep(0.,.1,t)*(1.-t)*uChama*(1.-uPausa)*(.4+.6*aG.w); gl_PointSize=uPx*(.02+.028*aG.w)/-m.z; }`;

/** A casinha: base, seis colunas, arcos de janela, beiral, cumeeiras, chaminé e a argola. */
function armacao(materiais: ReturnType<typeof criarMateriais>): Group {
  const b = new Bancada();
  b.por('latao', torno([[0, -1.86], [1.3, -1.86], [1.36, -1.8], [1.36, -1.68], [1.24, -1.62], [1.2, -1.5], [1.1, -1.46], [1.1, -1.38], [0, -1.38]], LADOS));
  b.por('latao', torno([[.98, .98], [1.16, .98], [1.16, 1.1], [.98, 1.1]], LADOS));
  b.por('ouro', tornoMacio([[0, -1.37], [.5, -1.37], [.62, -1.33], [.68, -1.24], [.66, -1.23], [.56, -1.29], [.42, -1.28], [.4, -1.16], [.36, -1.16], [.34, -1.28], [0, -1.28]], 48));
  const coluna: P2[] = [[.09, -1.4], [.09, -1.32], [.05, -1.27], [.042, -.9], [.06, -.24], [.07, -.2], [.06, -.16], [.042, .5], [.05, .87], [.09, .92], [.09, 1]];
  const aresta = (raio: number, y: number, grossura: number) => { for (let i = 0; i < LADOS; i++) { const [x, z] = vertice(i, raio), [x2, z2] = vertice(i + 1, raio); b.por('ouro', fio([[x, y, z], [x2, y, z2]], grossura, 1, false, 8)); } };
  aresta(1.36, -1.74, .034); aresta(1.11, -1.42, .026); aresta(1.4, 1.08, .044); aresta(.4, 1.72, .03);
  for (let i = 0; i < LADOS; i++) {
    const [x, z] = vertice(i), [px, pz] = vertice(i, 1.2), [q, w] = vertice(i + 1);
    b.por('ouro', torno(coluna, 14), { em: [x, 0, z] }).por('ouro', bola(.12), { em: [px, -1.93, pz] }).por('ouro', bola(.075), { em: [vertice(i, 1.42)[0], 1.08, vertice(i, 1.42)[1]] });
    // O arco de cada janela, com a travessa: é por eles que o lampião parece uma casa.
    const em = (t: number, y: number) => [x + (q - x) * t, y, z + (w - z) * t] as const;
    b.por('ouro', fio([em(.05, .6), em(.12, .76), em(.3, .88), em(.5, .95), em(.7, .88), em(.88, .76), em(.95, .6)], .021, 24, false, 8)).por('ouro', fio([em(.05, .6), em(.95, .6)], .014, 1, false, 8));
    b.por('ouro', fio([em(.5, .6), em(.5, .95)], .013, 1, false, 6));
    // Cumeeira: do beiral até a chaminé, com a curva do telhado.
    b.por('ouro', fio([[...vertice(i, 1.4)].flatMap((v, k) => k ? [1.09, v] : [v]) as unknown as [number, number, number], [vertice(i, .98)[0], 1.27, vertice(i, .98)[1]], [vertice(i, .62)[0], 1.5, vertice(i, .62)[1]], [vertice(i, .4)[0], 1.73, vertice(i, .4)[1]]], .028, 14, false, 8));
    // As grades da chaminé.
    for (const meio of [0, .5]) { const [cx, cz] = vertice(i + meio, .27); b.por('ouro', haste(.026, .2, 8), { em: [cx, 1.83, cz] }); }
  }
  b.por('fundo', haste(.2, .2, 18), { em: [0, 1.83, 0] }).por('latao', torno([[0, 1.92], [.42, 1.92], [.43, 1.96], [.34, 2.02], [.2, 2.12], [.09, 2.18], [0, 2.18]], 40)).por('ouro', aro(.42, .024, 48), { giro: [Math.PI / 2, 0, 0], em: [0, 1.94, 0] });
  b.por('ouro', bola(.085), { em: [0, 2.22, 0] }).por('ouro', aro(.2, .034, 40), { em: [0, 2.45, 0] });
  return b.montar(materiais);
}

/** Nulo quando o aparelho não tem WebGL: quem chama mostra o desenho simples. */
export function montarLampiao(canvas: HTMLCanvasElement, elemento: ElementId): AmpulhetaEmCena | null {
  let renderer: WebGLRenderer;
  try { renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' }); } catch { return null; }
  renderer.setClearColor(0, 0);
  const cena = new Scene(), corpo = new Group(), camera = new PerspectiveCamera(22, 1, .5, 80);
  const materiais = criarMateriais(elemento), reflexo = criarReflexo(renderer, elemento), usados: { dispose(): void }[] = [materiais, reflexo];
  cena.environment = reflexo.textura; cena.environmentIntensity = .85; cena.add(corpo);
  const janela = new DirectionalLight('#ffe3b4', 1.1), fogo = new PointLight('#ffab52', 9, 7, 1.7); janela.position.set(-5, 7, 5); cena.add(janela); corpo.add(fogo);

  const u = {
    uT: { value: 0 }, uPx: { value: 1 }, uAltura: { value: INTEIRA }, uTopo: { value: PE + INTEIRA }, uChama: { value: 0 }, uPausa: { value: 0 }, uOuro: { value: 0 }, uEnergia: { value: 1 }, uIdade: { value: 9 }, uForca: { value: 1 },
    uLuz: { value: new Color('#ff8f36') }, uC: { value: new Color('#ffb45a') }, uD: { value: new Color('#fff2c8') },
  } satisfies Record<string, IUniform>;
  const pele = (vertexShader: string, fragmentShader: string, soma = true) => { const feita = new ShaderMaterial({ vertexShader, fragmentShader, uniforms: u, side: DoubleSide, transparent: soma, depthWrite: !soma, ...(soma ? { blending: AdditiveBlending } : {}) }); usados.push(feita); return feita; };

  const moldura = armacao(materiais); corpo.add(moldura);
  // O telhado é o mesmo azul da casa viva.
  const azul = new MeshStandardMaterial({ color: '#2b478c', metalness: .72, roughness: .42, side: DoubleSide }), telhado = new Mesh(torno([[1.4, 1.07], [1.16, 1.17], [.98, 1.26], [.78, 1.38], [.62, 1.49], [.48, 1.63], [.4, 1.73], [0, 1.74]], LADOS), azul);
  corpo.add(telhado); usados.push(azul, telhado.geometry);

  const perfil: Vector2[] = []; for (let i = 0; i <= 26; i++) perfil.push(new Vector2(.33, i / 26 * .5)); for (const [r, y] of [[.33, .945], [.322, .985], [.3, 1.005], [.27, .99], [.2, .955], [.1, .945], [.001, .943]] as const) perfil.push(new Vector2(r, y));
  const formaDaVela = new LatheGeometry(perfil, 56), vela = new Mesh(formaDaVela, pele(VELA_V, VELA_F, false)); vela.position.y = PE; vela.frustumCulled = false; corpo.add(vela); usados.push(formaDaVela);
  const formaDoPavio = haste(.016, .15, 8, .011), pavio = new Mesh(formaDoPavio, materiais.fundo); corpo.add(pavio); usados.push(formaDoPavio);

  const folha = new PlaneGeometry(1, 1); folha.translate(0, .5, 0); const inteira = new PlaneGeometry(1, 1); usados.push(folha, inteira);
  const pChama = pele(PLANO_V, CHAMA_F); pChama.premultipliedAlpha = true;
  const chama = new Mesh(folha, pChama), halo = new Mesh(inteira, pele(PLANO_V, HALO_F)); chama.renderOrder = 4; halo.renderOrder = 3; corpo.add(chama, halo);

  // Seis vidros planos; quem está atrás brilha menos.
  const vidro = pele(VIDRO_V, VIDRO_F), lado = RAIO * .92, altura = 2.3; const formaDoVidro = new PlaneGeometry(lado, altura); usados.push(formaDoVidro);
  for (let i = 0; i < LADOS; i++) { const a = (i + .5) / LADOS * Math.PI * 2, d = RAIO * Math.cos(Math.PI / LADOS), placa = new Mesh(formaDoVidro, vidro); placa.position.set(Math.sin(a) * d, -.22, Math.cos(a) * d); placa.rotation.y = a; placa.renderOrder = 6; corpo.add(placa); }

  const pontos = (quantos: number, semente: number, vertices: string, dono: Group | Scene, ordem: number) => {
    const forma = new BufferGeometry(); forma.setAttribute('position', new BufferAttribute(new Float32Array(quantos * 3), 3)); forma.setAttribute('aG', new BufferAttribute(sorteados(quantos, semente), 4));
    const malha = new Points(forma, pele(vertices, PONTO_F)); malha.frustumCulled = false; malha.renderOrder = ordem; dono.add(malha); usados.push(forma); return malha;
  };
  pontos(26, 31, FAGULHA_V, corpo, 5); pontos(48, 71, POEIRA_V, cena, 7); const faiscas = pontos(80, 140, FAISCA_V, cena, 8);
  const chao = new Mesh(inteira, pele(LUZ_V, LUZ_F)); chao.rotation.x = -Math.PI / 2; chao.position.y = -2.04; chao.scale.set(7, 5.4, 1); cena.add(chao);

  let fracao = -1, pausa = 0, ouro = 0, forca = 0, golpe = 0, troca = -1, chegou: (() => void) | undefined;
  return {
    medir: (largura, alturaDaTela, densidade, palco) => {
      renderer.setPixelRatio(densidade); renderer.setSize(largura, alturaDaTela, false);
      const escala = Math.min(palco.altura / ALTURA, palco.largura / LARGURA), visto = alturaDaTela / escala, longe = visto / 2 / Math.tan(camera.fov * Math.PI / 360);
      camera.aspect = largura / alturaDaTela; camera.position.set(0, .28 + longe * Math.sin(.1), longe * Math.cos(.1)); camera.near = Math.max(.5, longe - 9); camera.far = longe + 9; camera.lookAt(0, .28, 0);
      camera.setViewOffset(largura, alturaDaTela, largura / 2 - (palco.x + palco.largura / 2), alturaDaTela / 2 - (palco.y + palco.altura / 2), largura, alturaDaTela);
      u.uPx.value = alturaDaTela * densidade / (2 * Math.tan(camera.fov * Math.PI / 360));
    },
    virar: aoChegar => { troca = 0; chegou = aoChegar; },
    rajada: quanto => { u.uIdade.value = 0; u.uForca.value = quanto; golpe = Math.min(1, golpe + quanto * .7); },
    desenhar: (dt, giro, estado) => {
      const parada = dt === 0, ir = (de: number, para: number, ritmo: number) => parada ? para : de + (para - de) * (1 - Math.exp(-dt * ritmo));
      const alvo = Math.min(1, Math.max(0, estado.fracao));
      fracao = fracao < 0 || parada || Math.abs(alvo - fracao) > .5 ? alvo : ir(fracao, alvo, 2.2);
      pausa = ir(pausa, estado.correndo ? 0 : 1, estado.correndo ? 5 : 2.6); ouro = ir(ouro, estado.cumprido ? 1 : 0, 1.6); forca = ir(forca, estado.forca ?? 0, 2.4); golpe *= Math.exp(-dt * 2.2);
      // Trocar de vela: a chama apaga, a cera cresce de novo e o pavio pega fogo.
      let acesa = 1, resta = 1 - fracao;
      if (troca >= 0) { troca = parada ? 1 : Math.min(1, troca + dt / TROCA); acesa = 1 - suave(troca / .22) + suave((troca - .72) / .28) * 1.25 - suave((troca - .9) / .1) * .25; resta = 1 - fracao * suave((troca - .2) / .5); if (troca < .72 && troca + dt / TROCA >= .72) { u.uIdade.value = 0; u.uForca.value = .7; } if (troca >= 1) { troca = -1; fracao = alvo; resta = 1 - fracao; acesa = 1; chegou?.(); chegou = undefined; } }
      const h = TOCO + (INTEIRA - TOCO) * resta, t = u.uT.value, tremor = parada ? 1 : 1 + Math.sin(t * 11.3) * .05 + Math.sin(t * 7.1 + 1.3) * .06 + Math.sin(t * 23.7) * .025;
      const tamanho = acesa * (.7 + .36 * forca + .16 * ouro + .22 * golpe) * (1 - pausa * .62);
      u.uT.value += dt; u.uIdade.value += dt; u.uAltura.value = h; u.uTopo.value = PE + h; u.uPausa.value = pausa; u.uOuro.value = ouro; u.uChama.value = Math.max(0, acesa * (1 - pausa * .72) * (.8 + .3 * forca)) * tremor; u.uEnergia.value = (.5 + .9 * forca) * (1 - pausa * .75) * acesa; faiscas.visible = u.uIdade.value < 1.8;
      const base = PE + h - .055; pavio.position.set(0, base + .06, 0); chama.position.set(0, base + .07, 0); chama.scale.set(.98 * tamanho, 1.42 * tamanho * tremor, 1); chama.rotation.y = halo.rotation.y = -giro;
      halo.position.set(0, base + .42 * tamanho, 0); halo.scale.setScalar(2.2 + 1.5 * forca + .6 * golpe); fogo.position.set(0, base + .5 * tamanho, 0); fogo.intensity = (4 + 6 * forca + 4 * golpe) * acesa * (1 - pausa * .86) * tremor;
      fogo.color.set(pausa > .5 ? '#6f9bff' : '#ffab52');
      corpo.rotation.set(0, giro + .3, Math.sin(t * .9) * .012 + Math.sin(t * 9) * golpe * .02); corpo.position.y = parada ? 0 : Math.sin(t * .7) * .025;
      renderer.render(cena, camera);
    },
    soltar: () => { soltar(moldura); usados.forEach(item => item.dispose()); renderer.dispose(); renderer.forceContextLoss(); },
  };
}
