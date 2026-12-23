/**
 * A prateleira viva, em 3D e toda feita por código: um armário de boticário sem fim, com um nicho para cada produto. O frasco da
 * frente vem para perto e gira devagar; os vizinhos se viram para ele. Andar a prateleira faz o líquido balançar, abrir um pote
 * enche o frasco e acabar esvazia.
 */
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DirectionalLight, DoubleSide, Group, Mesh, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, PointLight, Points, Scene, ShaderMaterial, Shape, ShapeGeometry, WebGLRenderer, type IUniform } from 'three';
import { Bancada, aro, bloco, bola, criarMateriais, criarReflexo, fio, haste, pedraLapidada, placaDe, soltar, torno, tornoMacio, type P2 } from '@/components/reliquias/oficina';
import { FAISCA_V, POEIRA_V, PONTO_F, sorteados, type AmpulhetaEmCena, type FrascoEmCena } from '@/components/foco/cena-comum';
import { frascoDoTipo } from '@/lib/espelho/ferramentas';
import type { ElementId } from '@/types';
import { materiaisDoCuidado } from './ferramentas';
import { criarFrasco, type FrascoVivo } from './frascos';

/** A distância entre dois nichos, o chão da prateleira e quantos nichos existem de cada lado do que se vê. */
const PASSO = 2.5, CHAO = -1.1, LADOS = 2, VOLTA = Math.PI * 2, DEITA = [Math.PI / 2, 0, 0] as const;
/** Quanto da cena cabe no palco, e a altura para onde a câmera olha. */
const ALTURA = 3.24, LARGURA = 3.7, MEIO = .2;

const FUNDO_V = `varying vec2 vP; varying float vX; void main(){ vP=position.xy; vec4 m=modelMatrix*vec4(position,1.); vX=m.x; gl_Position=projectionMatrix*viewMatrix*m; }`;
/** O fundo do nicho: esmalte azul com um céu de estrelinhas de ouro e a luz de uma vela que acompanha quem está na frente. */
const FUNDO_F = `uniform float uT; varying vec2 vP; varying float vX; float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
void main(){ float perto=exp(-vX*vX*.5); vec2 q=(vP-vec2(0.,-.35))*vec2(1.15,.8); float r2=dot(q,q); vec3 c=mix(vec3(.004,.009,.03),vec3(.012,.03,.09),smoothstep(1.7,-1.4,vP.y)); float ouro=perto*exp(-r2*1.5); c+=vec3(.02,.055,.2)*exp(-r2*.8)*(1.-.9*ouro)*(.5+.5*perto); c+=vec3(.62,.27,.05)*ouro*ouro*.55;
 vec2 g=vP*3.2, i=floor(g), f=fract(g)-.5; float s=h(i); if(s>.55){ vec2 o=f-(vec2(h(i+3.),h(i+8.))-.5)*.5; float r=.03+.05*h(i+5.); float e=max(0.,1.-(abs(o.x)*8.+abs(o.y)*.9)/r*.16)+max(0.,1.-(abs(o.y)*8.+abs(o.x)*.9)/r*.16); c+=vec3(1.,.74,.36)*e*e*.07*(.6+.4*sin(uT*(.6+s)+s*40.))*(.35+.65*perto); }
 c*=smoothstep(1.32,.78,abs(vP.x))*.6+.4; gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
const PLANO_V = `varying vec2 vP; void main(){ vP=position.xy*2.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
/** A sombra e a cor que o frasco derrama na madeira. */
const CHAO_F = `uniform vec3 uC; uniform float uCheio; varying vec2 vP; void main(){ float d=length(vP); gl_FragColor=vec4(uC,exp(-d*d*2.6)*(1.-smoothstep(.75,1.,d))*uCheio);
 #include <colorspace_fragment>
}`;
const COR_NO_CHAO: Record<string, string> = { limpador: '#4fc3f0', hidratante: '#ffb9c8', protetor: '#ffc04a', serum: '#ff9a2e', shampoo: '#45d08e', condicionador: '#b79aff', pomada: '#7f9cf5', 'oleo-de-barba': '#d98b2b', unhas: '#ff4f82', maquiagem: '#f0bd90', perfume: '#ffb23d', higiene: '#5fe6da', outro: '#7f95ff' };

/** Um módulo do armário: a coluna da esquerda, a tábua e o ouro do arco. Devolve o painel, que tem o seu próprio azul. */
function modulo(b: Bancada): BufferGeometry {
  const largo = PASSO / 2, vao = .98, ombro = .52, topo = 2.5, pe = CHAO - .02;
  const painel = new Shape(); painel.moveTo(-largo, pe); painel.lineTo(-vao, pe); painel.lineTo(-vao, ombro); painel.absarc(0, ombro, vao, Math.PI, 0, true); painel.lineTo(vao, pe); painel.lineTo(largo, pe); painel.lineTo(largo, topo); painel.lineTo(-largo, topo); painel.closePath();
  const arco = (raio: number, z: number): [number, number, number][] => [[-raio, pe, z], [-raio, ombro * .4, z], ...Array.from({ length: 25 }, (_, i): [number, number, number] => { const a = Math.PI - i / 24 * Math.PI; return [Math.cos(a) * raio, ombro + Math.sin(a) * raio, z]; }), [raio, ombro * .4, z], [raio, pe, z]];
  b.por('ouro', fio(arco(vao, -.23), .034, 120, false, 10)).por('latao', fio(arco(vao + .1, -.235), .013, 120, false, 6));
  // A pedra do alto do arco, com dois ramos.
  b.por('latao', bloco(.26, .3, .1, .03), { em: [0, ombro + vao + .1, -.22] }).por('gema', pedraLapidada(.085, .07), { giro: DEITA, em: [0, ombro + vao + .1, -.165] });
  for (const lado of [1, -1]) { b.por('ouro', fio([[lado * .16, ombro + vao + .12, -.22], [lado * .42, ombro + vao + .2, -.22], [lado * .68, ombro + vao + .08, -.22], [lado * .74, ombro + vao - .1, -.22], [lado * .62, ombro + vao - .06, -.22]], .02, 40, false, 8)).por('ouro', bola(.035), { em: [lado * .62, ombro + vao - .06, -.22] }); }
  // A coluna torneada, com a fita de ouro.
  const x = -largo; b.por('pedra', tornoMacio([[.1, CHAO + .2], [.13, -.4], [.125, .2], [.1, .86]] as P2[], 32, 24), { em: [x, 0, -.1] });
  for (const y of [CHAO + .12, .92]) b.por('ouro', torno([[0, y - .12], [.16, y - .12], [.18, y - .07], [.13, y], [.18, y + .06], [.16, y + .1], [0, y + .1]], 32), { em: [x, 0, -.1] });
  const fita: [number, number, number][] = []; for (let i = 0; i <= 60; i++) { const h = i / 60, a = h * VOLTA * 2.2; fita.push([x + Math.cos(a) * .128, CHAO + .24 + h * 1.6, -.1 + Math.sin(a) * .128]); } b.por('ouro', fio(fita, .014, 100, false, 6));
  b.por('gema', pedraLapidada(.07, .13), { em: [x, 1.1, -.1] }).por('ouro', aro(.075, .014, 24), { giro: DEITA, em: [x, 1.04, -.1] });
  // A tábua, com a beirada de ouro e contas.
  b.por('madeira', bloco(PASSO, .16, 1.7, .012), { em: [0, CHAO - .08, .22] }).por('ouro', haste(.035, PASSO, 14), { giro: [0, 0, Math.PI / 2], em: [0, CHAO - .02, 1.07] }).por('latao', bloco(PASSO, .1, .05, .01), { em: [0, CHAO - .09, 1.07] }).por('ouro', haste(.026, PASSO, 14), { giro: [0, 0, Math.PI / 2], em: [0, CHAO - .16, 1.07] });
  for (let i = 0; i < 12; i++) b.por('ouro', bola(.027), { em: [-largo + (i + .5) * PASSO / 12, CHAO - .09, 1.1] });
  return placaDe(painel, .16, .02, 40).translate(0, 0, -.32);
}

interface Lugar { frasco: FrascoVivo; tipo: string; nivel: number; turvo: number; etiqueta: Group; sai: number }

/** Nulo quando o aparelho não tem WebGL: quem chama mostra o desenho simples. */
export function montarPrateleira(canvas: HTMLCanvasElement, elemento: ElementId): AmpulhetaEmCena | null {
  let renderer: WebGLRenderer;
  try { renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' }); } catch { return null; }
  renderer.setClearColor(0, 0);
  const cena = new Scene(), camera = new PerspectiveCamera(17, 1, .5, 80), materiais = materiaisDoCuidado(criarMateriais(elemento)), reflexo = criarReflexo(renderer, elemento), usados: { dispose(): void }[] = [materiais, reflexo], grupos: Group[] = [];
  cena.environment = reflexo.textura; cena.environmentIntensity = .9;
  const janela = new DirectionalLight('#ffe3b4', 1.6), lua = new DirectionalLight('#8fb2ff', .6), vela = new PointLight('#ffa54a', 6, 7, 1.6); janela.position.set(-4, 6, 7); lua.position.set(6, 2, 4); vela.position.set(0, .9, .9); cena.add(janela, lua, vela);
  const u = { uT: { value: 0 }, uPx: { value: 1 }, uOuro: { value: 0 }, uEnergia: { value: .6 }, uIdade: { value: 9 }, uForca: { value: 1 }, uC: { value: new Color('#ffbf6b') }, uD: { value: new Color('#fff4d2') } } satisfies Record<string, IUniform>;
  const pele = (vertexShader: string, fragmentShader: string, soma = false, uniforms: Record<string, IUniform> = u) => { const feita = new ShaderMaterial({ vertexShader, fragmentShader, uniforms, side: DoubleSide, transparent: soma, depthWrite: !soma, ...(soma ? { blending: AdditiveBlending } : {}) }); usados.push(feita); return feita; };

  // O armário: os mesmos módulos se repetem para os lados, seguindo quem olha.
  const b = new Bancada(), painel = modulo(b), azul = new MeshStandardMaterial({ color: '#0a1a44', roughness: .62, metalness: .1, emissive: '#050c22', envMapIntensity: .5 }), molde = b.montar(materiais); molde.add(new Mesh(painel, azul)); grupos.push(molde); usados.push(azul);
  const fundo = new PlaneGeometry(PASSO, 4.2), noFundo = pele(FUNDO_V, FUNDO_F), modulos: Group[] = []; usados.push(fundo);
  for (let i = -LADOS; i <= LADOS; i++) { const g = molde.clone(), atras = new Mesh(fundo, noFundo); atras.position.set(0, .5, -.95); g.add(atras); cena.add(g); modulos.push(g); }
  const chao = new PlaneGeometry(1, 1), cor = { uC: { value: new Color('#ffb23d') }, uCheio: { value: 0 } }, reflexoNoChao = new Mesh(chao, pele(PLANO_V, CHAO_F, true, cor)); reflexoNoChao.rotation.x = -Math.PI / 2; reflexoNoChao.position.set(.12, CHAO + .006, .52); reflexoNoChao.scale.set(2.1, 1.3, 1); reflexoNoChao.renderOrder = 1; cena.add(reflexoNoChao); usados.push(chao);
  const escuro = { uC: { value: new Color('#02040c') }, uCheio: { value: .72 } }, sombra = new ShaderMaterial({ vertexShader: PLANO_V, fragmentShader: CHAO_F, uniforms: escuro, transparent: true, depthWrite: false }); usados.push(sombra);

  const pontos = (quantos: number, semente: number, vertices: string) => { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(quantos * 3), 3)); g.setAttribute('aG', new BufferAttribute(sorteados(quantos, semente), 4)); const malha = new Points(g, pele(vertices, PONTO_F, true)); malha.frustumCulled = false; malha.renderOrder = 8; cena.add(malha); usados.push(g); return malha; };
  pontos(26, 71, POEIRA_V); const faiscas = pontos(70, 410, FAISCA_V); faiscas.position.set(0, -.2, .5);

  /** A etiqueta de quem está na lista de compras: um cartão com uma estrela, pendurado no gargalo. */
  const cartao = new Shape(); cartao.moveTo(-.13, -.36); cartao.lineTo(.13, -.36); cartao.lineTo(.13, -.02); cartao.lineTo(.06, .07); cartao.lineTo(-.06, .07); cartao.lineTo(-.13, -.02); cartao.closePath();
  const estrela = new Shape(); for (let i = 0; i < 8; i++) { const a = i / 8 * VOLTA + Math.PI / 2, r = i % 2 ? .028 : .095; estrela[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r - .19); } estrela.closePath();
  const daLista = new Bancada().por('liquido', placaDe(cartao, .02, .005, 4)).por('pedra', new ShapeGeometry(estrela), { em: [0, 0, .013] }).por('ouro', aro(.026, .01, 20), { em: [0, .02, .012] }).por('latao', fio([[0, .03, 0], [-.05, .16, -.06], [-.14, .26, -.16]], .008, 16, false, 6)).montar(materiais); grupos.push(daLista);

  const lugares = new Map<string, Lugar>();
  const por = (item: FrascoEmCena): Lugar => {
    const antes = lugares.get(item.id); if (antes && antes.tipo === item.tipo) return antes; if (antes) tirar(item.id, antes);
    const frasco = criarFrasco(frascoDoTipo(item.tipo), materiais), base = new Mesh(chao, sombra); base.rotation.x = -Math.PI / 2; base.position.set(.05, frasco.pe + .004, -.04); base.scale.set(2, 1.5, 1); base.renderOrder = 0;
    const etiqueta = daLista.clone(); etiqueta.position.set(.3, Math.min(.42, frasco.topo - .4), .42); frasco.grupo.add(etiqueta, base);
    const lugar: Lugar = { frasco, tipo: item.tipo, nivel: item.nivel, turvo: item.vencido ? 1 : 0, etiqueta, sai: 0 }; lugares.set(item.id, lugar); cena.add(frasco.grupo); return lugar;
  };
  const tirar = (id: string, lugar: Lugar) => { cena.remove(lugar.frasco.grupo); lugar.frasco.soltar(); lugares.delete(id); };

  let onde = NaN, veloz = 0, onda = 0, ondaV = 0, giraEm = 9;
  return {
    medir: (largura, alturaDaTela, densidade, palco) => {
      renderer.setPixelRatio(densidade); renderer.setSize(largura, alturaDaTela, false);
      const escala = Math.min(palco.altura / ALTURA, palco.largura / LARGURA), longe = alturaDaTela / escala / 2 / Math.tan(camera.fov * Math.PI / 360);
      camera.aspect = largura / alturaDaTela; camera.position.set(0, MEIO + longe * .13, longe); camera.near = Math.max(.5, longe - 9); camera.far = longe + 9; camera.lookAt(0, MEIO, 0);
      camera.setViewOffset(largura, alturaDaTela, largura / 2 - (palco.x + palco.largura / 2), alturaDaTela / 2 - (palco.y + palco.altura / 2), largura, alturaDaTela);
      u.uPx.value = alturaDaTela * densidade / (2 * Math.tan(camera.fov * Math.PI / 360));
    },
    virar: aoChegar => { giraEm = 0; aoChegar?.(); },
    rajada: quanto => { u.uIdade.value = 0; u.uForca.value = quanto; giraEm = 0; ondaV += 1.6; },
    desenhar: (dt, _giro, estado) => {
      const parada = dt === 0, lista = estado.prateleira?.frascos ?? [], alvo = estado.prateleira?.onde.current ?? 0, ir = (de: number, para: number, r: number) => parada ? para : de + (para - de) * (1 - Math.exp(-dt * r));
      if (Number.isNaN(onde) || parada) { onde = alvo; veloz = 0; }
      const antes = onde, velozAntes = veloz; onde = ir(onde, alvo, 9); if (dt) veloz = (onde - antes) / dt;
      // O líquido é um pêndulo empurrado pela aceleração da prateleira.
      if (dt) { ondaV += (veloz - velozAntes) * .5 - (onda * 95 + ondaV * 3.4) * dt; onda = Math.max(-.32, Math.min(.32, onda + ondaV * dt)); } else onda = ondaV = 0;
      u.uT.value += dt; u.uIdade.value += dt; giraEm += dt; const t = u.uT.value;
      const perto = Math.round(onde); modulos.forEach((g, i) => { g.position.x = (perto + i - LADOS - onde) * PASSO; });
      const vivos = new Set<string>();
      lista.forEach((item, i) => {
        const longe = i - onde; if (Math.abs(longe) > LADOS) return;
        const lugar = por(item), { grupo } = lugar.frasco, frente = Math.exp(-longe * longe * 3.2); vivos.add(item.id);
        lugar.nivel = ir(lugar.nivel, item.nivel, 1.9); lugar.turvo = ir(lugar.turvo, item.vencido ? 1 : 0, 2); lugar.frasco.encher(lugar.nivel); lugar.frasco.turvar(lugar.turvo); lugar.etiqueta.visible = item.naLista;
        const volta = giraEm < 1.5 ? (1 - Math.pow(1 - giraEm / 1.5, 3)) * VOLTA * frente : 0, vira = -Math.max(-1, Math.min(1, longe)) * .55 + (parada ? 0 : Math.sin(t * .6) * .3 * frente) + volta;
        grupo.position.set(longe * PASSO * .96, 0, .1 + frente * .42); grupo.rotation.y = vira; grupo.scale.setScalar(.9 + frente * .12); grupo.position.y = CHAO - CHAO * grupo.scale.y;
        // A onda vem do mundo: vista do frasco, ela gira junto com ele.
        lugar.frasco.onda(onda * Math.cos(vira), onda * Math.sin(vira), t); lugar.etiqueta.rotation.z = onda * 1.2 + (parada ? 0 : Math.sin(t * 1.3 + i) * .05);
        if (frente > .6) { cor.uC.value.set(item.vencido ? '#6d6a58' : COR_NO_CHAO[item.tipo] ?? '#7f95ff'); cor.uCheio.value = frente * .5 * Math.min(1, lugar.nivel * 2.5); }
      });
      if (!lista.length) cor.uCheio.value = 0;
      for (const [id, lugar] of lugares) if (!vivos.has(id)) { if (lista.some(item => item.id === id)) lugar.frasco.grupo.visible = false; else tirar(id, lugar); } else lugar.frasco.grupo.visible = true;
      vela.intensity = 6 + (parada ? 0 : Math.sin(t * 7) * .35 + Math.sin(t * 11.3) * .25); faiscas.visible = u.uIdade.value < 1.8;
      renderer.render(cena, camera);
    },
    soltar: () => { for (const [id, lugar] of [...lugares]) tirar(id, lugar); grupos.forEach(soltar); usados.forEach(item => item.dispose()); renderer.dispose(); renderer.forceContextLoss(); },
  };
}
