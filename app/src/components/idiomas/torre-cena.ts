/**
 * A torre de um idioma em 3D, toda feita por código: pedra, frisos dourados, torrinhas, telhado de ardósia e uma janela por
 * tópico. A câmera é de frente e quase sem perspectiva, para cada andar cair onde `faixasDosAndares` diz.
 */
import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, Group, HemisphereLight, IcosahedronGeometry,
  InstancedBufferAttribute, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshStandardMaterial, Object3D, PerspectiveCamera, PlaneGeometry, RepeatWrapping, SRGBColorSpace, Scene, ShaderMaterial,
  Shape, ShapeGeometry, SphereGeometry, Vector2, WebGLRenderer, type Material,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { EstadoDoTopico } from '@/lib/idiomas/idiomas';
import { CORPO_ATE, CORPO_DE, QUADRO_ATE, QUADRO_DE, gradeDeJanelas, raioEm } from '@/lib/idiomas/torre';

export interface TorreEmCena {
  medir(largura: number, altura: number, densidade: number): void;
  /** Troca as janelas. Com `acender`, as que mudaram nascem agora; sem ele, já aparecem como estão. */
  trocar(andares: readonly (readonly EstadoDoTopico[])[], instante: number, acender: 'todas' | 'mudadas' | 'prontas'): void;
  desenhar(segundos: number, giro: number): void;
  soltar(): void;
}

/** O telhado muda um pouco de um idioma para outro; a pedra é sempre a mesma, azul-marinho. */
const TELHADOS: Record<string, string> = { en: '#4a55a0', es: '#8a4f4a', it: '#3f7a66', fr: '#4470a8', de: '#6d5a86', ja: '#93475f', ko: '#3f7f90', zh: '#8c6a3a' };
const LUZ: Record<EstadoDoTopico, { cor: string; halo: number }> = {
  'nao-vi': { cor: '#0b1326', halo: 0 }, estudando: { cor: '#b79df2', halo: .62 }, domino: { cor: '#eeb455', halo: .6 }, revisar: { cor: '#8a642c', halo: .2 },
};
const ABERTURA = 1.06;

/** Sorteio fixo: a mesma torre sai sempre igual. */
const sorteio = (semente: number) => () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647; };

const TELAS = new Map<boolean, HTMLCanvasElement>();
function telaDePedra(telha: boolean) {
  const pronta = TELAS.get(telha); if (pronta) return pronta;
  const lado = 512, tela = document.createElement('canvas'); tela.width = tela.height = lado;
  const g = tela.getContext('2d')!, acaso = sorteio(telha ? 77 : 31), linhas = telha ? 20 : 16, alto = lado / linhas;
  g.fillStyle = telha ? '#2c2c34' : '#4b4f58'; g.fillRect(0, 0, lado, lado);
  for (let l = 0; l < linhas; l++) {
    const colunas = telha ? 18 : 9, largo = lado / colunas;
    for (let c = -1; c <= colunas; c++) {
      const tom = Math.round((telha ? 150 : 158) + acaso() * 62), x = (c + (l % 2) * .5) * largo + (telha ? 0 : acaso() * 5), folga = telha ? 1.5 : 2.5;
      const luz = g.createLinearGradient(0, l * alto, 0, (l + 1) * alto);
      luz.addColorStop(0, `rgb(${tom} ${tom} ${tom + 8})`); luz.addColorStop(1, `rgb(${tom - 46} ${tom - 46} ${tom - 38})`);
      g.fillStyle = luz;
      if (telha) { g.beginPath(); g.moveTo(x + folga, l * alto); g.lineTo(x + largo - folga, l * alto); g.lineTo(x + largo - folga, (l + .62) * alto); g.quadraticCurveTo(x + largo / 2, (l + 1.16) * alto, x + folga, (l + .62) * alto); g.fill(); }
      else g.fillRect(x + folga, l * alto + folga, largo - folga * 2 - acaso() * 4, alto - folga * 2);
    }
  }
  for (let i = 0; i < (telha ? 600 : 2600); i++) { g.fillStyle = `rgba(${acaso() > .5 ? '255,255,255' : '0,0,0'},${acaso() * .07})`; g.fillRect(acaso() * lado, acaso() * lado, 1 + acaso() * 4, 1 + acaso() * 3); }
  TELAS.set(telha, tela);
  return tela;
}
function texturaDePedra(telha: boolean) {
  const textura = new CanvasTexture(telaDePedra(telha)); textura.wrapS = textura.wrapT = RepeatWrapping; textura.colorSpace = SRGBColorSpace; textura.anisotropy = 4;
  return textura;
}

const no = (geometria: BufferGeometry, x: number, y: number, z: number, giroY = 0) => { const peca = new Object3D(); peca.position.set(x, y, z); peca.rotation.y = giroY; peca.updateMatrix(); return geometria.applyMatrix4(peca.matrix); };
const repetir = (geometria: BufferGeometry, u: number, v: number) => { const uv = geometria.attributes.uv as BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v); return geometria; };
const tubo = (raioDeCima: number, raioDeBaixo: number, altura: number, y: number, lados = 40, tampa = true) =>
  repetir(no(new CylinderGeometry(raioDeCima, raioDeBaixo, altura, lados, 1, !tampa), 0, y + altura / 2, 0), Math.max(1, Math.round(raioDeBaixo * 2.4)), altura / 2.3);
const naBorda = (raio: number, angulo: number): [number, number] => [Math.sin(angulo) * raio, Math.cos(angulo) * raio];

/** Um telhado de chapéu de bruxo: abre na aba, afina depressa e entorta de leve na ponta. */
function telhado(raio: number, altura: number, y: number, torto: number) {
  const pontos = [[1.18, 0], [1.1, .03], [.82, .11], [.56, .24], [.37, .42], [.215, .63], [.095, .84], [.012, 1]].map(([r, h]) => new Vector2(r * raio, h * altura));
  const geometria = repetir(new LatheGeometry(pontos, 36), Math.max(3, Math.round(raio * 4)), altura * .75), p = geometria.attributes.position as BufferAttribute;
  for (let i = 0; i < p.count; i++) { const t = p.getY(i) / altura; p.setX(i, p.getX(i) + torto * Math.pow(Math.max(0, t - .3), 2)); p.setY(i, p.getY(i) + y); }
  geometria.computeVertexNormals();
  return geometria;
}

function montarPedra(andares: number) {
  const pedra: BufferGeometry[] = [], ouro: BufferGeometry[] = [], ardosia: BufferGeometry[] = [], rocha: BufferGeometry[] = [];
  const alto = (CORPO_ATE - CORPO_DE) / andares;
  const friso = (raio: number, y: number, misulas: number) => {
    pedra.push(tubo(raio + .13, raio + .05, .1, y - .1), tubo(raio + .13, raio + .13, .07, y));
    ouro.push(no(new CylinderGeometry(raio + .145, raio + .145, .028, 48, 1, true), 0, y + .035, 0));
    for (let i = 0; i < misulas; i++) { const a = (i + .5) / misulas * Math.PI * 2, [x, z] = naBorda(raio + .05, a); pedra.push(repetir(no(new BoxGeometry(.07, .13, .12), x, y - .15, z, a), .1, .1)); }
  };
  // O pé alarga na rocha, o corpo sobe e cada andar fecha num friso.
  pedra.push(tubo(raioEm(CORPO_DE), raioEm(CORPO_DE) + .34, .95, CORPO_DE - .95));
  for (let i = 0; i < andares; i++) {
    const de = CORPO_DE + i * alto;
    pedra.push(tubo(raioEm(de + alto), raioEm(de), alto, de));
    friso(raioEm(de + alto), de + alto - .06, 34);
  }
  friso(raioEm(CORPO_DE) + .02, CORPO_DE + .02, 36);
  // Contrafortes nos lados, longe das janelas.
  for (const a of [1.42, -1.42, 2.3, -2.3, Math.PI]) {
    const alturaDele = CORPO_ATE - CORPO_DE, [x, z] = naBorda(1.86, a), pilar = new BoxGeometry(.3, alturaDele, .5, 1, 6, 1), p = pilar.attributes.position as BufferAttribute;
    for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + alturaDele / 2) / alturaDele; p.setZ(i, p.getZ(i) * (1.1 - t * .25) + (.22 - t * .46)); }
    pedra.push(repetir(no(pilar, x, CORPO_DE + alturaDele / 2, z, a), .3, 3));
  }
  // A galeria de ameias, a sala da lanterna e o telhado.
  const r = raioEm(CORPO_ATE);
  pedra.push(tubo(r + .34, r + .02, .34, CORPO_ATE), tubo(r + .34, r + .34, .16, CORPO_ATE + .34), tubo(r * .74, r * .78, .78, CORPO_ATE + .4));
  ouro.push(no(new CylinderGeometry(r + .36, r + .36, .035, 48, 1, true), 0, CORPO_ATE + .37, 0));
  for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2, [x, z] = naBorda(r + .25, a); pedra.push(repetir(no(new BoxGeometry(.25, .22, .16), x, CORPO_ATE + .6, z, a), .15, .1)); }
  const doTelhado = CORPO_ATE + 1.16;
  pedra.push(tubo(r * .9, r * .76, .12, doTelhado - .1)); ouro.push(no(new CylinderGeometry(r * .93, r * .93, .035, 48, 1, true), 0, doTelhado + .03, 0));
  ardosia.push(telhado(r * .84, 2.5, doTelhado + .02, .26));
  ouro.push(no(new CylinderGeometry(.018, .03, .34, 8), .127, doTelhado + 2.66, 0), no(new SphereGeometry(.07, 14, 10), .127, doTelhado + 2.6, 0));
  // Três torrinhas presas ao corpo, fora da frente das janelas.
  for (const [a, y, raio, altura, ponta] of [[-1.5, 3.1, .5, 2.25, 1.35], [1.56, 4.75, .4, 1.5, 1.1], [1.78, 1.05, .46, 1.55, 1.15]] as const) {
    const [x, z] = naBorda(raioEm(y) + raio * .42, a);
    const peca = (geometria: BufferGeometry) => no(geometria, x, 0, z);
    pedra.push(peca(tubo(raio, raio * .1, .62, y - .62, 20)), peca(tubo(raio * .97, raio, altura, y, 20)), peca(tubo(raio * 1.2, raio, .12, y + altura - .1, 20)), peca(tubo(raio * 1.1, raio * 1.02, .08, y, 20)));
    ouro.push(peca(no(new CylinderGeometry(raio * 1.21, raio * 1.21, .028, 28, 1, true), 0, y + altura + .03, 0)), peca(no(new SphereGeometry(.042, 10, 8), 0, y + altura + ponta + .03, 0)));
    ardosia.push(peca(telhado(raio * 1.12, ponta, y + altura + .02, a < 0 ? -.07 : .07)));
  }
  // A ala baixa do castelo e a rocha.
  pedra.push(repetir(no(new BoxGeometry(1.7, 1.25, 1.3), -2.35, .45, -.5), .9, .55));
  const ala = new CylinderGeometry(.02, 1.02, 1.1, 4, 1); ala.rotateY(Math.PI / 4); ala.scale(1.32, 1, 1.05);
  ardosia.push(repetir(no(ala, -2.35, 1.62, -.5), 3, .9));
  const acaso = sorteio(9);
  for (let i = 0; i < 15; i++) {
    const pedregulho = new IcosahedronGeometry(.5 + acaso() * .55, 1), p = pedregulho.attributes.position as BufferAttribute, f = acaso() * 9;
    for (let v = 0; v < p.count; v++) { const e = 1 + .16 * Math.sin(p.getX(v) * 5 + f) * Math.cos(p.getY(v) * 4 + p.getZ(v) * 5); p.setXYZ(v, p.getX(v) * e * 1.5, p.getY(v) * e * .72, p.getZ(v) * e); }
    const a = (i / 15 - .5) * 3.5; pedregulho.computeVertexNormals();
    rocha.push(no(pedregulho, Math.sin(a) * (2.2 + acaso() * .5), -.2 - acaso() * .2, Math.cos(a) * 1.5));
  }
  const juntar = (partes: BufferGeometry[]) => { const soltas = partes.map(item => item.index ? item.toNonIndexed() : item), junta = mergeGeometries(soltas)!; partes.forEach(item => item.dispose()); soltas.forEach(item => item.dispose()); return junta; };
  return { pedra: juntar(pedra), ouro: juntar(ouro), ardosia: juntar(ardosia), rocha: juntar(rocha) };
}

/** O arco ogival das janelas, com 1 de largura e 1,75 de altura, centrado. */
function arco() {
  const f = new Shape(); f.moveTo(-.5, -.875); f.lineTo(.5, -.875); f.lineTo(.5, .2); f.quadraticCurveTo(.46, .62, 0, .875); f.quadraticCurveTo(-.46, .62, -.5, .2); f.closePath();
  return new ShapeGeometry(f, 5);
}

const VIDRO_V = `attribute vec3 aCor; attribute float aNasce; uniform float uT; varying vec2 vP; varying vec3 vCor; varying float vVivo;
void main(){ vP=position.xy; vCor=aCor; vVivo=smoothstep(0.,.55,uT-aNasce); gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }`;
const VIDRO_F = `varying vec2 vP; varying vec3 vCor; varying float vVivo;
void main(){ float luz=step(.12,max(vCor.r,vCor.b)); vec3 apagada=vec3(.006,.011,.026)*(1.+1.6*smoothstep(-.2,.9,vP.y));
 vec3 acesa=vCor*(.78+.30*smoothstep(.7,-.5,vP.y)); float caixilho=max(smoothstep(.07,.03,abs(vP.x)),smoothstep(.07,.03,abs(vP.y-.12))); acesa*=1.-.34*caixilho;
 gl_FragColor=vec4(mix(apagada,acesa,vVivo*luz),1.);
 #include <colorspace_fragment>
}`;
const HALO_V = `attribute vec3 aCor; attribute float aNasce; attribute vec2 aLuz; uniform float uT; varying vec2 vP; varying vec3 vCor; varying float vF;
void main(){ vP=position.xy*2.; vCor=aCor; float idade=uT-aNasce; float pisca=.88+.12*sin(uT*(1.1+aLuz.y*1.7)+aLuz.y*40.)*step(.55,aLuz.y); vF=aLuz.x*smoothstep(0.,.5,idade)*pisca*(1.+1.5*exp(-idade*2.6)*step(0.,idade));
 gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position*(1.+.5*exp(-max(idade,0.)*3.)),1.); }`;
const HALO_F = `varying vec2 vP; varying vec3 vCor; varying float vF; void main(){ float d=length(vP); float l=exp(-d*d*4.2)*(1.-smoothstep(.75,1.,d)); gl_FragColor=vec4(vCor,l*vF*.42); }`;
const NEVOA_F = `uniform float uT; varying vec2 vP; void main(){ float o=sin(vP.x*5.+uT*.16)*.5+sin(vP.x*11.-uT*.23)*.3; float a=smoothstep(1.,-.35,vP.y+o*.16)*smoothstep(1.,.35,abs(vP.x)); gl_FragColor=vec4(vec3(.055,.085,.155)*a*.95,a*.95); }`;
const SIMPLES_V = `varying vec2 vP; void main(){ vP=position.xy*2.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;

/** Prepara a torre num canvas. Nulo quando o aparelho não tem WebGL: quem chama mostra o desenho simples. */
export function montarTorre(canvas: HTMLCanvasElement, codigo: string | null, andares: number, desvio = 0): TorreEmCena | null {
  let renderer: WebGLRenderer;
  try { renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' }); } catch { return null; }
  renderer.setClearColor(0, 0);
  const cena = new Scene(), torre = new Group(), alturaDoQuadro = QUADRO_ATE - QUADRO_DE, longe = 46;
  const camera = new PerspectiveCamera(2 * Math.atan(alturaDoQuadro / 2 / longe) * 180 / Math.PI, 1, 1, 90);
  camera.position.set(0, (QUADRO_ATE + QUADRO_DE) / 2, longe);
  torre.position.x = desvio; cena.add(torre);
  const lua = new DirectionalLight('#a8bcf2', 3.2), contra = new DirectionalLight('#6f7fe0', 1.5), morna = new DirectionalLight('#ffce8a', .3);
  lua.position.set(-9, 8, 5); contra.position.set(9, 5, -3); morna.position.set(3, -2, 9);
  cena.add(lua, contra, morna, new HemisphereLight('#41598f', '#0b1120', .72));

  const texturaPedra = texturaDePedra(false), texturaTelha = texturaDePedra(true);
  const materiais: Material[] = [], material = (opcoes: ConstructorParameters<typeof MeshStandardMaterial>[0]) => { const feito = new MeshStandardMaterial(opcoes); materiais.push(feito); return feito; };
  const partes = montarPedra(andares);
  torre.add(
    new Mesh(partes.pedra, material({ color: '#7d8bab', map: texturaPedra, bumpMap: texturaPedra, bumpScale: 1.4, roughness: .92 })),
    new Mesh(partes.ouro, material({ color: '#d9ae5c', metalness: .55, roughness: .42, emissive: '#6b4a16', emissiveIntensity: .55 })),
    new Mesh(partes.ardosia, material({ color: TELHADOS[codigo ?? ''] ?? '#4a55a0', map: texturaTelha, bumpMap: texturaTelha, bumpScale: 1.6, roughness: .7 })),
    new Mesh(partes.rocha, material({ color: '#1c2740', roughness: 1, flatShading: true })),
  );

  const relogio = { value: 0 };
  const sombreador = (vertexShader: string, fragmentShader: string, soma: boolean) => { const feito = new ShaderMaterial({ vertexShader, fragmentShader, uniforms: { uT: relogio }, transparent: soma, depthWrite: !soma, depthTest: !soma, ...(soma ? { blending: AdditiveBlending } : {}) }); materiais.push(feito); return feito; };
  const vidro = sombreador(VIDRO_V, VIDRO_F, false), brilho = sombreador(HALO_V, HALO_F, true);
  const nevoa = new ShaderMaterial({ vertexShader: SIMPLES_V, fragmentShader: NEVOA_F, uniforms: { uT: relogio }, transparent: true, depthWrite: false }); nevoa.premultipliedAlpha = true; materiais.push(nevoa);
  const veu = new Mesh(new PlaneGeometry(1, 1), nevoa); veu.scale.set(8.4, 1.5, 1); veu.position.set(0, .12, 3.2); cena.add(veu);
  // A lanterna do topo e a estrela da ponta ficam sempre acesas: são da torre, e não de um tópico.
  const formaDaJanela = arco(), quadrado = new PlaneGeometry(1, 1), caixilhos = material({ color: '#a9a79f', roughness: .8 });

  let janelas: Object3D[] = [], anteriores: (readonly EstadoDoTopico[])[] = [], nascimentos: number[][] = [];
  const limpar = () => { for (const item of janelas) { torre.remove(item); if (item instanceof InstancedMesh) { item.geometry.dispose(); item.dispose(); } } janelas = []; };

  const trocar: TorreEmCena['trocar'] = (lista, instante, acender) => {
    limpar();
    interface Posta { m: Matrix4; halo: Matrix4; moldura: Matrix4; cor: Color; forca: number; nasce: number; acaso: number }
    const postas: Posta[] = [], alto = (CORPO_ATE - CORPO_DE) / andares, peca = new Object3D(), acaso = sorteio(5);
    const por = (raio: number, angulo: number, y: number, tamanho: number, cor: string, forca: number, nasce: number) => {
      const [x, z] = naBorda(raio + .014, angulo); peca.position.set(x, y, z); peca.rotation.set(0, angulo, 0); peca.scale.setScalar(tamanho); peca.updateMatrix(); const m = peca.matrix.clone();
      const [mx, mz] = naBorda(raio + .006, angulo); peca.position.set(mx, y, mz); peca.scale.set(tamanho * 1.34, tamanho * 1.2, 1); peca.updateMatrix(); const moldura = peca.matrix.clone();
      const [hx, hz] = naBorda(raio + .05, angulo); peca.position.set(hx, y, hz); peca.scale.set(tamanho * 4.6, tamanho * 5.4, 1); peca.updateMatrix();
      postas.push({ m, moldura, halo: peca.matrix.clone(), cor: new Color(cor), forca, nasce, acaso: acaso() });
    };
    const novos: number[][] = [];
    lista.forEach((estados, i) => {
      const meio = CORPO_DE + (i + .5) * alto, raio = raioEm(meio), largura = 2 * raio * ABERTURA, util = alto - .4;
      const { colunas, linhas } = gradeDeJanelas(estados.length, largura, util), passoY = util / linhas, passoX = largura / colunas, tamanho = Math.min(passoX * .56, passoY * .46, .2);
      novos[i] = estados.map((estado, j) => {
        const linha = Math.floor(j / colunas), naLinha = Math.min(colunas, estados.length - linha * colunas), coluna = j % colunas - (naLinha - 1) / 2, y = meio + util / 2 - passoY * (linha + .5) - .075;
        const nasce = acender === 'prontas' ? -99 : acender === 'todas' ? instante + .25 + i * .22 + acaso() * .5 : anteriores[i]?.[j] === estado ? nascimentos[i]?.[j] ?? -99 : instante + .1 + acaso() * .25;
        por(raioEm(y), coluna * passoX / raio, y, tamanho, LUZ[estado].cor, LUZ[estado].halo, nasce);
        return nasce;
      });
    });
    anteriores = lista.map(item => [...item]); nascimentos = novos;
    const r = raioEm(CORPO_ATE) * .75;
    for (const a of [-.95, -.48, 0, .48, .95]) por(r + .01, a, CORPO_ATE + .83, .2, '#eeb455', .5, -99);
    const total = postas.length, cores = new Float32Array(total * 3), nasce = new Float32Array(total), luz = new Float32Array(total * 2);
    postas.forEach((item, i) => { item.cor.toArray(cores, i * 3); nasce[i] = item.nasce; luz[i * 2] = item.forca; luz[i * 2 + 1] = item.acaso; });
    const grupo = (forma: BufferGeometry, pele: Material, qual: 'm' | 'halo' | 'moldura') => {
      const geometria = forma.clone();
      geometria.setAttribute('aCor', new InstancedBufferAttribute(cores, 3)); geometria.setAttribute('aNasce', new InstancedBufferAttribute(nasce, 1)); geometria.setAttribute('aLuz', new InstancedBufferAttribute(luz, 2));
      const malha = new InstancedMesh(geometria, pele, total); postas.forEach((item, i) => malha.setMatrixAt(i, item[qual])); malha.frustumCulled = false; torre.add(malha); janelas.push(malha); return malha;
    };
    grupo(formaDaJanela, caixilhos, 'moldura'); grupo(formaDaJanela, vidro, 'm'); grupo(quadrado, brilho, 'halo').renderOrder = 2;
  };

  return {
    medir: (largura, altura, densidade) => { renderer.setPixelRatio(densidade); renderer.setSize(largura, altura, false); camera.aspect = largura / altura; camera.updateProjectionMatrix(); },
    trocar,
    desenhar: (segundos, giro) => { relogio.value = segundos; torre.rotation.y = giro; renderer.render(cena, camera); },
    soltar: () => {
      limpar(); [partes.pedra, partes.ouro, partes.ardosia, partes.rocha, formaDaJanela, quadrado, veu.geometry].forEach(item => item.dispose());
      materiais.forEach(item => item.dispose()); texturaPedra.dispose(); texturaTelha.dispose(); renderer.dispose(); renderer.forceContextLoss();
    },
  };
}

/** A foto parada de uma torre, para as miniaturas. Uma de cada vez e guardada: a mesma torre não é desenhada duas vezes. */
const FOTOS = new Map<string, HTMLCanvasElement>();
let fila: Promise<unknown> = Promise.resolve();
export function fotografarTorre(codigo: string | null, andares: readonly (readonly EstadoDoTopico[])[], largura: number, altura: number, densidade: number): Promise<HTMLCanvasElement | null> {
  const chave = `${codigo}|${largura}x${altura}@${densidade}|${andares.map(item => item.map(estado => estado[0]).join('')).join('/')}`;
  const tirar = async () => {
    const guardada = FOTOS.get(chave); if (guardada) return guardada;
    await new Promise(resolver => setTimeout(resolver, 0));
    const tela = document.createElement('canvas'), torre = montarTorre(tela, codigo, andares.length);
    if (!torre) return null;
    torre.medir(largura, altura, densidade); torre.trocar(andares, 0, 'prontas'); torre.desenhar(50, 0);
    const foto = document.createElement('canvas'); foto.width = tela.width; foto.height = tela.height; foto.getContext('2d')?.drawImage(tela, 0, 0);
    torre.soltar();
    if (FOTOS.size > 24) FOTOS.delete(FOTOS.keys().next().value!);
    FOTOS.set(chave, foto);
    return foto;
  };
  const vez = fila.then(tirar, tirar); fila = vez; return vez;
}
