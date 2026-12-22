/**
 * O relógio de bolso do turno em 3D, todo feito por código. Fora de turno a tampa gravada fica fechada; ao entrar ele ganha
 * corda e abre. Os ponteiros mostram a hora de verdade, o volante bate na janela e o arco acende com as horas do dia
 * (`fracao`, feito sobre previsto). Na pausa ele para na hora em que a pessoa parou (`hora`). `forca` 1 é em turno.
 */
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, DirectionalLight, DoubleSide, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Path, PerspectiveCamera, PlaneGeometry, PointLight, Points,
  RingGeometry, Scene, ShaderMaterial, Shape, ShapeGeometry, SRGBColorSpace, WebGLRenderer, type IUniform, type Object3D,
} from 'three';
import { Bancada, aro, bola, criarMateriais, criarReflexo, fio, formaDeChama, haste, pedraLapidada, placaDe, soltar, torno, tornoMacio, type P2 } from '@/components/reliquias/oficina';
import { FAISCA_V, POEIRA_V, PONTO_F, sorteados, type AmpulhetaEmCena } from '@/components/foco/cena-comum';
import type { ElementId } from '@/types';

const ALTURA = 4.55, LARGURA = 4.6, MEIO = .42, VOLTA = Math.PI * 2, TERCO = VOLTA / 3;
/** Mostrador, a janela do volante e a dobradiça da tampa. */
const FACE = 1.12, JANELA = { y: -.5, r: .29 }, DOBRA = -1.38, ABERTA = 2.06;
const DEITA = [Math.PI / 2, 0, 0] as const;

const PLANO_V = `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const HALO_F = `uniform float uLuz,uPausa; varying vec2 vU; void main(){ float d=length(vU-.5)*2.; float a=(exp(-d*d*5.)*.26+exp(-d*d*2.2)*.1)*(1.-smoothstep(.75,1.,d))*uLuz; gl_FragColor=vec4(mix(vec3(1.,.46,.13),vec3(.25,.45,1.),uPausa*.9),a);
 #include <colorspace_fragment>
}`;
/** O vidro só soma luz: a borda, o reflexo da janela e uma faixa fina. Assim o azul do esmalte continua azul. */
const CRISTAL_V = `varying vec3 vN,vV; varying vec2 vP; void main(){ vP=position.xy; vec4 m=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }`;
const CRISTAL_F = `varying vec3 vN,vV; varying vec2 vP; void main(){ vec3 n=normalize(vN); n*=sign(dot(n,vV)+1e-4); float f=pow(1.-clamp(dot(n,vV),0.,1.),3.); vec2 p=vP/1.12; float r=length(p); float lua=smoothstep(.93,.86,r)*smoothstep(.0,.09,length(p-vec2(.26,-.3))-1.02)*smoothstep(1.15,.35,abs(p.x*.75+p.y*.65-.1)+.35*step(0.,-p.y));
 vec3 c=vec3(1.,.93,.8)*f*.55+vec3(.75,.86,1.)*lua*(.1+.12*clamp(-p.x*.5+p.y*.6,0.,1.)); gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
/** A reserva do dia: 24 traços em três quartos de volta, em volta da janela. */
const RESERVA_V = `varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const RESERVA_F = `uniform float uT,uFeito,uPausa,uOuro,uLuz; varying vec2 vP; void main(){ float a=fract(atan(-vP.x,-vP.y)/6.2831853+1.); float v=(a-.125)/.75; if(v<0.||v>1.) discard; float q=v*24., c=abs(fract(q)-.5); if(c>.33) discard;
 float aceso=step(floor(q)+.5,uFeito*24.+.0001), ponta=aceso*step(uFeito*24.,floor(q)+1.5)*(.5+.5*sin(uT*2.6));
 vec3 k=mix(vec3(1.,.42,.08),vec3(1.,.74,.32),v); k=mix(k,vec3(.24,.46,1.),uPausa*.8); k=mix(k,vec3(1.,.82,.4),uOuro); vec3 cor=mix(vec3(.12,.085,.05),k*(1.+.5*ponta),aceso*uLuz); gl_FragColor=vec4(cor,1.);
 #include <colorspace_fragment>
}`;

/** Engrenagem de dentes retos, vazada em raios. */
function engrenagem(raio: number, dentes: number, raios = 5, grossura = .035) {
  const s = new Shape(), dente = raio * .09;
  for (let i = 0; i < dentes; i++) for (const [k, r] of [[0, raio - dente], [.28, raio - dente], [.42, raio], [.72, raio], [.86, raio - dente]] as const) {
    const a = (i + k) / dentes * VOLTA, x = Math.cos(a) * r, y = Math.sin(a) * r;
    if (i === 0 && k === 0) s.moveTo(x, y); else s.lineTo(x, y);
  }
  s.closePath();
  for (let i = 0; i < raios; i++) {
    const de = (i + .14) / raios * VOLTA, ate = (i + .86) / raios * VOLTA, furo = new Path();
    furo.absarc(0, 0, raio * .74, de, ate, false); furo.absarc(0, 0, raio * .3, ate - .12, de + .12, true); furo.closePath(); s.holes.push(furo);
  }
  return placaDe(s, grossura, .006, 6);
}
/** Um ponteiro de folha com o olho vazado, apontando para as 12. */
function ponteiro(longo: number, largo: number, olho: number) {
  const s = new Shape(); s.moveTo(-largo * .35, -.16); s.lineTo(largo * .35, -.16); s.lineTo(largo * .3, longo * .52); s.quadraticCurveTo(largo * 1.5, longo * .66, 0, longo); s.quadraticCurveTo(-largo * 1.5, longo * .66, -largo * .3, longo * .52); s.closePath();
  const furo = new Path(); furo.absarc(0, longo * .67, olho, 0, VOLTA, true); s.holes.push(furo);
  return placaDe(s, .026, .008, 10);
}

/** A chama da tampa, com uma língua do lado. */
function labareda(t: number) {
  const s = new Shape(), p = (x: number, y: number) => [x * t, y * t] as const, curva = (a: readonly [number, number], b: readonly [number, number], c: readonly [number, number]) => { s.bezierCurveTo(...a, ...b, ...c); };
  s.moveTo(0, -.47 * t); curva(p(.22, -.47), p(.35, -.3), p(.33, -.1)); curva(p(.31, .06), p(.23, .13), p(.26, .3)); curva(p(.15, .24), p(.1, .14), p(.1, .04)); curva(p(.07, .22), p(.03, .38), p(-.1, .54)); curva(p(-.07, .32), p(-.17, .2), p(-.25, .06)); curva(p(-.36, -.12), p(-.32, -.47), p(0, -.47));
  return s;
}

/** O esmalte azul com o guilhochê e os números de ouro: uma tela para a cor e outra que diz o que é metal. */
function mostrador() {
  const L = 1024, M = L / 2, esc = M / FACE;
  const pintar = (metal: boolean) => {
    const tela = document.createElement('canvas'); tela.width = tela.height = L; const c = tela.getContext('2d')!;
    if (metal) { c.fillStyle = 'rgb(0,60,0)'; c.fillRect(0, 0, L, L); } else { const g = c.createRadialGradient(M * .8, M * .7, 40, M, M, M); g.addColorStop(0, '#1c3568'); g.addColorStop(.6, '#0e1d40'); g.addColorStop(1, '#070e22'); c.fillStyle = g; c.fillRect(0, 0, L, L); }
    if (!metal) {
      c.lineWidth = 1.3;
      for (let i = 0; i < 48; i++) { c.strokeStyle = i % 2 ? 'rgba(140,180,255,.13)' : 'rgba(2,6,18,.4)'; c.beginPath(); for (let k = 0; k <= 180; k++) { const a = k / 180 * VOLTA, r = (.05 + i * .0118 + Math.sin(a * 24 + i * .5) * .011) * esc; c[k ? 'lineTo' : 'moveTo'](M + Math.cos(a) * r, M + Math.sin(a) * r); } c.stroke(); }
    }
    // No mapa de metal, verde é aspereza e azul é metal.
    const ouro = metal ? 'rgb(0,82,255)' : '#f1c56d'; c.strokeStyle = c.fillStyle = ouro;
    for (const [r, w] of [[1.085, 5], [1.0, 2.5], [.735, 2.5]] as const) { c.lineWidth = w; c.beginPath(); c.arc(M, M, r * esc, 0, VOLTA); c.stroke(); }
    for (let i = 0; i < 60; i++) { const a = i / 60 * VOLTA, cinco = i % 5 === 0; c.lineWidth = cinco ? 7 : 2.5; c.beginPath(); c.moveTo(M + Math.sin(a) * (cinco ? 1.005 : 1.02) * esc, M - Math.cos(a) * (cinco ? 1.005 : 1.02) * esc); c.lineTo(M + Math.sin(a) * 1.075 * esc, M - Math.cos(a) * 1.075 * esc); c.stroke(); }
    c.font = '600 96px Cinzel, "Times New Roman", serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((nome, i) => { const a = i / 12 * VOLTA, baixo = i > 3 && i < 9; c.save(); c.translate(M + Math.sin(a) * .87 * esc, M - Math.cos(a) * .87 * esc); c.rotate(a + (baixo ? Math.PI : 0)); c.scale(nome.length > 3 ? .68 : .8, 1); c.fillText(nome, 0, 5); c.restore(); });
    const textura = new CanvasTexture(tela); textura.anisotropy = 4; if (!metal) textura.colorSpace = SRGBColorSpace; return textura;
  };
  return { cor: pintar(false), metal: pintar(true) };
}

/** Nulo quando o aparelho não tem WebGL: quem chama mostra o desenho simples. */
export function montarRelogioDeBolso(canvas: HTMLCanvasElement, elemento: ElementId): AmpulhetaEmCena | null {
  let renderer: WebGLRenderer;
  try { renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' }); } catch { return null; }
  renderer.setClearColor(0, 0);
  const cena = new Scene(), pendulo = new Group(), corpo = new Group(), camera = new PerspectiveCamera(15, 1, .5, 80);
  const materiais = criarMateriais(elemento), reflexo = criarReflexo(renderer, elemento), usados: { dispose(): void }[] = [materiais, reflexo], grupos: Group[] = [];
  cena.environment = reflexo.textura; cena.environmentIntensity = .95; cena.add(pendulo); pendulo.position.y = 3.7; corpo.position.y = -3.7; pendulo.add(corpo);
  const janela = new DirectionalLight('#ffe3b4', 1.5), brasa = new PointLight('#ff9a4a', 3, 7, 1.6); janela.position.set(-5, 7, 6); brasa.position.set(-.9, -1.9, 1.7); cena.add(janela); corpo.add(brasa);
  // Um fio de luz da direita, que entra na tampa aberta.
  const porta = new DirectionalLight('#ffd9a0', 2.6); porta.position.set(9, 1.5, .5); cena.add(porta);
  const u = { uT: { value: 0 }, uPx: { value: 1 }, uFeito: { value: 0 }, uPausa: { value: 0 }, uOuro: { value: 0 }, uLuz: { value: 1 }, uEnergia: { value: .8 }, uIdade: { value: 9 }, uForca: { value: 1 }, uC: { value: new Color('#ffb35c') }, uD: { value: new Color('#fff2c8') } } satisfies Record<string, IUniform>;
  const pele = (vertexShader: string, fragmentShader: string, soma = true) => { const feita = new ShaderMaterial({ vertexShader, fragmentShader, uniforms: u, side: DoubleSide, transparent: soma, depthWrite: !soma, ...(soma ? { blending: AdditiveBlending } : {}) }); usados.push(feita); return feita; };
  const claro = new MeshStandardMaterial({ color: '#ffdc94', metalness: .75, roughness: .34, emissive: '#8a5a1c', emissiveIntensity: .55 }); usados.push(claro);
  /** Ouro limpo, para o que precisa ser lido de longe: ponteiros e rodas. */
  const clarear = (g: Group) => g.traverse(no => { if (no instanceof Mesh && no.material === materiais.ouro) no.material = claro; });
  const montar = (b: Bancada, dono: Object3D) => { const g = b.montar(materiais); grupos.push(g); dono.add(g); return g; };
  const roda = (perfil: readonly P2[], lados = 96) => torno(perfil, lados);

  // A caixa: cintura serrilhada como borda de moeda, dois aros polidos, e o fundo aberto por um vidro.
  const caixa = new Bancada(), serrilha = new Shape();
  for (let i = 0; i <= 288; i++) { const a = i / 288 * VOLTA, r = i % 2 ? 1.365 : 1.342; serrilha[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const oco = new Path(); oco.absarc(0, 0, 1.2, 0, VOLTA, true); serrilha.holes.push(oco);
  caixa.por('ouro', placaDe(serrilha, .2, .01, 60), { em: [0, 0, -.04] });
  caixa.por('ouro', tornoMacio([[1.3, .04], [1.375, .06], [1.38, .12], [1.32, .2], [1.22, .235], [1.14, .2], [1.1, .12]], 96, 24), { giro: DEITA }).por('ouro', roda([[1.3, -.14], [1.375, -.16], [1.36, -.24], [1.26, -.32], [1.12, -.33], [1.06, -.27]]), { giro: DEITA });
  // Pescoço, coroa e argola.
  caixa.por('ouro', tornoMacio([[.2, 1.3], [.15, 1.4], [.13, 1.5], [.17, 1.56]], 32, 14)).por('ouro', bola(.075), { em: [-.24, 1.62, 0] }).por('ouro', bola(.075), { em: [.24, 1.62, 0] });
  const argola = fio([[-.24, 1.62, 0], [-.4, 1.86, 0], [-.3, 2.16, 0], [0, 2.28, 0], [.3, 2.16, 0], [.4, 1.86, 0], [.24, 1.62, 0]], .05, 60, false, 12); caixa.por('ouro', argola);
  // A corrente sobe e some por cima do palco.
  for (let i = 0; i < 9; i++) caixa.por(i % 2 ? 'latao' : 'ouro', aro(.1, .027, 28), { escala: [.78, 1.25, 1], giro: [0, i % 2 ? .25 : Math.PI / 2 + .25, 0], em: [0, 2.38 + i * .185, 0] });
  // Dobradiça.
  for (const y of [-.2, 0, .2]) caixa.por(y ? 'ouro' : 'latao', haste(.055, .18, 14), { em: [DOBRA, y, .22] });
  montar(caixa, corpo);
  const coroa = new Group(); coroa.position.y = 1.74; montar(new Bancada().por('ouro', placaDe((() => { const s = new Shape(); for (let i = 0; i <= 40; i++) { const a = i / 40 * VOLTA, r = i % 2 ? .17 : .146; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return s; })(), .2, .02), { giro: DEITA }).por('ouro', torno([[0, .15], [.1, .13], [.145, .09]], 28)), coroa); corpo.add(coroa);

  // O mostrador, com a janela do volante recortada.
  const pintura = mostrador(), folha = new Shape(); folha.absarc(0, 0, FACE, 0, VOLTA, false); const recorte = new Path(); recorte.absarc(0, JANELA.y, JANELA.r, 0, VOLTA, true); folha.holes.push(recorte);
  const face = new ShapeGeometry(folha, 72), pos = face.getAttribute('position'), uv = face.getAttribute('uv'); for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / FACE / 2 + .5, pos.getY(i) / FACE / 2 + .5);
  const esmalte = new MeshPhysicalMaterial({ map: pintura.cor, metalnessMap: pintura.metal, roughnessMap: pintura.metal, metalness: 1, roughness: 1, clearcoat: .2, clearcoatRoughness: .2, envMapIntensity: .5, emissive: '#ffffff', emissiveMap: pintura.cor, emissiveIntensity: .55 }), costas = new MeshStandardMaterial({ color: '#0b1630', metalness: .25, roughness: .55, envMapIntensity: .5 }); usados.push(face, esmalte, costas, pintura.cor, pintura.metal);
  const placa = new Mesh(face, esmalte); placa.position.z = .07; corpo.add(placa);
  const arco = new RingGeometry(.61, .685, 160, 1), reserva = new Mesh(arco, pele(RESERVA_V, RESERVA_F, false)); reserva.position.z = .078; corpo.add(reserva); usados.push(arco);
  montar(new Bancada().por('ouro', aro(JANELA.r, .022, 56), { em: [0, JANELA.y, .08] }).por('latao', new CircleGeometry(1.15, 64), { em: [0, 0, -.06] }).por('fundo', new CircleGeometry(JANELA.r + .04, 40), { em: [0, JANELA.y, -.045] }), corpo);

  const disco = new CircleGeometry(1.15, 64), traseira = new Mesh(disco, costas); traseira.rotation.y = Math.PI; traseira.position.z = -.07; corpo.add(traseira); usados.push(disco);

  // Dentro da janela: o volante com a mola, a ponte e o rubi, e a roda que o empurra.
  const volante = new Group(), mola: [number, number, number][] = []; volante.position.set(0, JANELA.y, .02);
  for (let i = 0; i <= 90; i++) { const a = i / 90 * VOLTA * 4, r = .02 + i / 90 * .115; mola.push([Math.cos(a) * r, Math.sin(a) * r, .02]); }
  const bv = new Bancada().por('ouro', aro(.2, .017, 48)).por('prata', fio(mola, .0042, 260, false, 5));
  for (let i = 0; i < 3; i++) bv.por('ouro', haste(.011, .4, 8), { giro: [0, 0, i * Math.PI / 3] }); for (let i = 0; i < 6; i++) bv.por('latao', bola(.02), { em: [Math.cos(i * Math.PI / 3) * .216, Math.sin(i * Math.PI / 3) * .216, 0] });
  montar(bv, volante); corpo.add(volante);
  montar(new Bancada().por('gema', pedraLapidada(.036, .04), { giro: DEITA, em: [0, JANELA.y, .055] }), corpo);

  // O fundo de vidro: as rodas que aparecem quando ele gira.
  const rodas = ([[-.36, .3, .5, 44, 1], [.38, .16, .3, 28, -44 / 28], [.12, -.46, .4, 36, 44 / 36], [-.5, -.42, .24, 22, -2]] as const).map(([x, y, r, d, v], i) => { const g = new Group(); g.position.set(x, y, -.13 - (i % 2) * .05); clarear(montar(new Bancada().por(i % 2 ? 'prata' : 'ouro', engrenagem(r, d)).por('latao', haste(.05, .1, 16), { giro: DEITA }).por('gema', pedraLapidada(.04, .05), { giro: [-Math.PI / 2, 0, 0], em: [0, 0, -.05] }), g)); corpo.add(g); return { g, v }; });

  // Os ponteiros, em alturas diferentes.
  const eixo = (g: BufferGeometry, z: number, metal: 'ouro' | 'prata' | 'gema') => { const grupo = new Group(); clarear(montar(new Bancada().por(metal, g, { em: [0, 0, z] }), grupo)); corpo.add(grupo); return grupo; };
  const horas = eixo(ponteiro(.58, .06, .034), .115, 'ouro'), minutos = eixo(ponteiro(.9, .05, .026), .15, 'ouro');
  const fino = new Shape(); fino.moveTo(-.011, -.22); fino.lineTo(.011, -.22); fino.lineTo(.004, .98); fino.lineTo(-.004, .98); fino.closePath(); const segundos = eixo(placaDe(fino, .012, .002, 2), .18, 'prata');
  montar(new Bancada().por('ouro', haste(.05, .14, 24), { giro: DEITA, em: [0, 0, .13] }).por('gema', pedraLapidada(.034, .04), { giro: DEITA, em: [0, 0, .205] }), corpo);
  const cupula = (lado: number) => torno([[0, .34], [.4, .325], [.75, .285], [1, .22], [1.12, .16]].map(([r, z]) => [r, z * lado] as const), 64).rotateX(Math.PI / 2);
  const cristal = pele(CRISTAL_V, CRISTAL_F);
  for (const lado of [1, -1]) { const g = cupula(lado), v = new Mesh(g, cristal); v.renderOrder = 4; corpo.add(v); usados.push(g); }

  // A tampa gravada: raios em volta e a chama do ofício no meio. Gira na dobradiça, à esquerda.
  const tampa = new Group(), bt = new Bancada(); tampa.position.set(DOBRA, 0, .24); const cx = -DOBRA;
  bt.por('ouro', tornoMacio([[0, .16], [.5, .15], [.95, .11], [1.24, .04], [1.35, -.01], [1.33, -.04], [1.22, 0], [.9, .07], [.5, .11], [0, .12]], 96, 60), { giro: DEITA, em: [cx, 0, 0] });
  bt.por('ouro', aro(1.17, .022, 96), { em: [cx, 0, .062] }).por('ouro', aro(.62, .018, 80), { em: [cx, 0, .143] });
  for (let i = 0; i < 48; i++) { const a = i / 48 * VOLTA, longo = i % 2 ? .3 : .42, r = .68 + longo / 2; bt.por('latao', haste(.011, longo, 6), { giro: [0, 0, a - Math.PI / 2], em: [cx + Math.cos(a) * r, Math.sin(a) * r, .125 - (r - .6) * .1] }); }
  bt.por('latao', placaDe(labareda(1.02), .05, .018, 14), { em: [cx, 0, .16] }).por('luz', placaDe(formaDeChama(.42), .05, .018, 12), { em: [cx, -.18, .195] });
  // Por dentro, latão escovado, e a chama é só um filete.
  bt.por('latao', torno([[1.24, -.012], [.92, .056], [.5, .096], [0, .106]], 72), { giro: DEITA, em: [cx, 0, 0] });
  bt.por('ouro', fio(labareda(.86).getPoints(9).slice(0, -1).map(p => [p.x + cx, p.y, .09] as const), .016, 70, true, 8)).por('ouro', aro(.72, .014, 72), { em: [cx, 0, .072] });
  montar(bt, tampa); corpo.add(tampa);

  const plano = new PlaneGeometry(1, 1), halo = new Mesh(plano, pele(PLANO_V, HALO_F)); halo.position.set(0, 0, -1.6); halo.scale.setScalar(7.5); halo.renderOrder = -1; cena.add(halo); usados.push(plano);
  const pontos = (quantos: number, semente: number, vertices: string, ordem: number) => { const forma = new BufferGeometry(); forma.setAttribute('position', new BufferAttribute(new Float32Array(quantos * 3), 3)); forma.setAttribute('aG', new BufferAttribute(sorteados(quantos, semente), 4)); const malha = new Points(forma, pele(vertices, PONTO_F)); malha.frustumCulled = false; malha.renderOrder = ordem; cena.add(malha); usados.push(forma); return malha; };
  pontos(36, 91, POEIRA_V, 7); const faiscas = pontos(80, 210, FAISCA_V, 8);

  let abre = -1, vel = 0, feito = -1, pausa = 0, ouro = 0, ritmo = 0, fase = 0, mostra = -1, corda = 0, giroDaCoroa = 0, balanco = 0;
  return {
    medir: (largura, alturaDaTela, densidade, palco) => {
      renderer.setPixelRatio(densidade); renderer.setSize(largura, alturaDaTela, false);
      const escala = Math.min(palco.altura / ALTURA, palco.largura / LARGURA), longe = alturaDaTela / escala / 2 / Math.tan(camera.fov * Math.PI / 360);
      camera.aspect = largura / alturaDaTela; camera.position.set(0, MEIO + longe * .07, longe); camera.near = Math.max(.5, longe - 9); camera.far = longe + 9; camera.lookAt(0, MEIO, 0);
      camera.setViewOffset(largura, alturaDaTela, largura / 2 - (palco.x + palco.largura / 2), alturaDaTela / 2 - (palco.y + palco.altura / 2), largura, alturaDaTela);
      u.uPx.value = alturaDaTela * densidade / (2 * Math.tan(camera.fov * Math.PI / 360));
    },
    // Dar corda: a coroa gira e ele balança um pouco.
    virar: aoChegar => { corda = 1; balanco = 1; aoChegar?.(); },
    rajada: quanto => { u.uIdade.value = 0; u.uForca.value = quanto; balanco = Math.max(balanco, quanto * .7); },
    desenhar: (dt, giro, estado) => {
      const parada = dt === 0, ir = (de: number, para: number, r: number) => parada ? para : de + (para - de) * (1 - Math.exp(-dt * r));
      const dentro = (estado.forca ?? 0) > 0, anda = dentro && estado.correndo, alvo = dentro ? 1 : 0;
      if (abre < 0 || parada) { abre = alvo; vel = 0; } else { vel += ((alvo - abre) * 26 - vel * 7.2) * dt; abre = abre + vel * dt; if (abre < 0) { abre = 0; vel = Math.max(0, -vel * .25); } }
      feito = feito < 0 ? 0 : ir(feito, dentro ? Math.min(1, Math.max(0, estado.fracao)) : 0, 1.5); if (parada) feito = Math.min(1, Math.max(0, estado.fracao));
      pausa = ir(pausa, dentro && !estado.correndo ? 1 : 0, 3); ouro = ir(ouro, estado.cumprido ? 1 : 0, 1.6); ritmo = ir(ritmo, anda ? 1 : 0, 2.2);
      u.uT.value += dt; u.uIdade.value += dt; const t = u.uT.value, aberta = Math.min(1, abre);
      // Parado, mostra a hora em que parou; ao voltar, os ponteiros correm até agora.
      const agora = new Date(anda || !dentro || !estado.hora ? Date.now() : estado.hora), hoje = (agora.getHours() % 12) * 3600 + agora.getMinutes() * 60 + agora.getSeconds() + (parada ? 0 : Math.floor(agora.getMilliseconds() / 200) * .2);
      if (mostra < 0 || parada) mostra = hoje; else { let falta = hoje - mostra; if (falta > 21600) falta -= 43200; if (falta < -21600) falta += 43200; mostra = Math.abs(falta) < 1.5 ? hoje : mostra + falta * (1 - Math.exp(-dt * 3.4)); }
      horas.rotation.z = -mostra / 43200 * VOLTA; minutos.rotation.z = -mostra / 3600 * VOLTA; segundos.rotation.z = -mostra / 60 * VOLTA;
      fase += dt * ritmo; volante.rotation.z = Math.sin(fase * 9.4) * 2.1; rodas.forEach(({ g, v }) => { g.rotation.z = fase * .5 * v; });
      corda = Math.max(0, corda - dt / 1.1); giroDaCoroa += dt * (corda > 0 ? 13 * Math.min(1, corda * 3) : 0); coroa.rotation.y = giroDaCoroa; balanco *= Math.exp(-dt * .9);
      tampa.rotation.y = -ABERTA * abre;
      u.uFeito.value = feito; u.uPausa.value = pausa; u.uOuro.value = ouro; u.uLuz.value = (dentro ? 1 : .55) * (1 - pausa * .35); u.uEnergia.value = (.35 + .65 * aberta) * (1 - pausa * .7); faiscas.visible = u.uIdade.value < 1.8;
      brasa.intensity = (1.4 + 1.6 * aberta) * (1 - pausa * .3); brasa.color.set(pausa > .5 ? '#6f97ff' : '#ff9a4a');
      // Ele não é igual dos três lados: cada parada do dedo é uma volta inteira, e o embalo miúdo fica miúdo.
      const sobra = giro - Math.round(giro / TERCO) * TERCO, longe = Math.min(1, Math.max(0, (Math.abs(sobra) - .15) / .55));
      corpo.rotation.y = sobra * (1 + 2 * longe * longe * (3 - 2 * longe)) + .12; corpo.rotation.x = -.2; corpo.position.x = aberta * .78;
      pendulo.rotation.z = parada ? 0 : Math.sin(t * 1.15) * .012 + Math.sin(t * 2.6) * .05 * balanco;
      renderer.render(cena, camera);
    },
    soltar: () => { grupos.forEach(soltar); usados.forEach(item => item.dispose()); renderer.dispose(); renderer.forceContextLoss(); },
  };
}
