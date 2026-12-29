/**
 * O rosto de quem se olha no espelho: a foto de perto da pessoa criada em 3D (ou o retrato pronto, para quem não tem 3D) sobre um relevo de verdade (crânio, nariz, queixo, pescoço e ombros),
 * que respira, pisca, olha para onde o dedo vai e muda de luz ao virar. Mede 3 × 4, com o meio do retrato na origem.
 */
import { BufferAttribute, BufferGeometry, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, SRGBColorSpace, ShaderMaterial, Texture, Vector2, Vector3, Vector4 } from 'three';
import { RETRATOS, RETRATOS_3D, enderecoDoRosto, type MedidasDoRosto } from '@/lib/espelho/rosto';
import { temBarba } from '@/lib/personagem/personagem';
import { esperaRetrato, type ComDetalhes } from '@/lib/personagem/retrato';

const L = 864, A = 1152, U = 288, COLUNAS = 108, LINHAS = 144;
export interface RostoEmCena { grupo: Group; /** `olhar` vai de -1 a 1: para onde a cabeça e os olhos seguem. */ mover(dt: number, olhar: { x: number; y: number }): void; /** A cor da luz do lugar e quanto ela pesa. */ iluminar(quanto: number): void; soltar(): void }
/** O que a cena precisa para dar vida a um rosto. `fechado` é a faixa dos olhos fechados da foto e onde ela entra. */
export interface RostoPronto { foto: CanvasImageSource & TexImageSource; medidas: MedidasDoRosto; fechado?: { foto: HTMLImageElement; faixa: readonly [number, number, number, number] } }

const abrir = (url: string) => new Promise<HTMLImageElement>((ok, falha) => { const img = new Image(); img.onload = () => ok(img); img.onerror = falha; img.src = url; });
/** O retrato pronto, com a barba se houver. */
async function rostoDesenhado({ forma, barba }: Pick<ComDetalhes, 'forma' | 'barba'>): Promise<RostoPronto | null> {
  try {
    const partes = await Promise.all([enderecoDoRosto(forma), ...(barba && forma === 'masculino' ? [enderecoDoRosto('barba')] : [])].map(abrir));
    const canvas = document.createElement('canvas'); canvas.width = L; canvas.height = A; const c = canvas.getContext('2d'); if (!c) return null; partes.forEach(img => c.drawImage(img, 0, 0, L, A)); return { foto: canvas, medidas: RETRATOS[forma] };
  } catch { return null; }
}
/** A pessoa criada em 3D, assim que a foto dela ficar pronta; quem não tem 3D vê o retrato pronto. Nulo se nada vier: o espelho segue sem o rosto. */
export async function trazerRosto(mago: ComDetalhes): Promise<RostoPronto | null> {
  const retrato = await esperaRetrato(mago, 'perto');
  if (!retrato) return rostoDesenhado({ forma: mago.forma, barba: mago.barba && temBarba(mago) });
  try {
    const [foto, fechado] = await Promise.all([retrato.url, retrato.fechado].map(abrir));
    return { foto, medidas: RETRATOS_3D[mago.forma], fechado: { foto: fechado, faixa: retrato.faixa } };
  } catch { return null; }
}

const sino = (x: number, meio: number, largo: number) => Math.exp(-(((x - meio) / largo) ** 2)), macio = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
/** A altura do relevo num ponto do retrato, em pixels da imagem. */
function relevo(x: number, y: number, m: MedidasDoRosto): number {
  const { meio, olhos, nariz, boca, queixo, cabeca } = m, bola = (cx: number, cy: number, rx: number, ry: number, alto: number) => alto * Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2)), yo = (olhos[0].y + olhos[1].y) / 2;
  const cranio = bola(cabeca.x, cabeca.y, cabeca.rx, cabeca.ry, 205), face = bola(meio, (yo + queixo) / 2 - 20, m.face, queixo - yo + 75, 238);
  let z = Math.max(cranio, face) + Math.min(cranio, face) * .04;
  // O nariz sobe da raiz até a ponta e acaba de repente; as órbitas afundam; lábios e queixo saem um pouco.
  const k = Math.min(1, Math.max(0, (y - yo + 14) / (nariz - yo + 14))); z += (12 + 52 * k ** 1.5) * sino(x, meio, 17 + 23 * k) * macio(yo - 40, yo, y) * (1 - macio(nariz + 2, nariz + 26, y));
  for (const o of olhos) z += -20 * sino(x, o.x, 44) * sino(y, o.y - 4, 24) + 8 * sino(x, o.x, 30) * sino(y, o.y, 17);
  z += 13 * sino(x, meio, 62) * sino(y, boca, 26) + 15 * sino(x, meio, 48) * sino(y, queixo - 32, 32) + 9 * sino(y, yo - 52, 22) * sino(x, meio, 125);
  // O pescoço, um cilindro mais atrás, e os ombros, que caem para os lados.
  const pescoco = 118 * Math.sqrt(Math.max(0, 1 - ((x - meio) / 165) ** 2)) * macio(queixo - 90, queixo, y), ombros = (62 + 62 * (1 - Math.min(1, Math.abs(x - meio) / 470) ** 2)) * macio(queixo + 70, queixo + 260, y);
  return Math.max(z, pescoco, ombros) - 60;
}

const VERTICES = `uniform float uT,uAr,uGiro,uSobe,uInclina,uNuca; varying vec2 vU; varying vec3 vN,vN0;
mat3 vira(float y,float x,float z){ float a=cos(y),b=sin(y),c=cos(x),d=sin(x),e=cos(z),f=sin(z); return mat3(a,0.,-b,0.,1.,0.,b,0.,a)*mat3(1.,0.,0.,0.,c,d,0.,-d,c)*mat3(e,f,0.,-f,e,0.,0.,0.,1.); }
void main(){ vU=uv; vec3 p=position; float solta=smoothstep(uNuca-.42,uNuca+.38,p.y); float peito=1.-smoothstep(-1.2,uNuca,p.y);
 p.y+=uAr*(.012+.008*solta); p.z+=uAr*.05*peito; p.x*=1.+uAr*.006*peito;
 mat3 r=vira(uGiro*solta+uGiro*.16,uSobe*solta,uInclina*solta); vec3 eixo=vec3(0.,uNuca,-.35); p=r*(p-eixo)+eixo;
 vN0=normal; vN=normalize(normalMatrix*(r*normal)); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`;
/** As pálpebras descem de verdade: a pele de cima do olho estica até a linha de baixo, com os cílios na ponta. */
const PIXELS = `uniform sampler2D uFoto,uFechado; uniform vec4 uOlho[2],uFaixa; uniform vec2 uCanto,uMira; uniform float uPisca,uLuz,uClaro,uReal,uSurge; varying vec2 vU; varying vec3 vN,vN0;
void main(){ vec2 p=vec2(vU.x*${L}.,(1.-vU.y)*${A}.), q=p; float sombra=1.;
 for(int i=0;i<2;i++){ vec4 o=uOlho[i]; float c=i==0?uCanto.x:uCanto.y; float x=(p.x-o.x)/o.z, dentro=1.-x*x; float eixo=o.y+c*x, cima=eixo-o.w*max(0.,dentro), baixo=eixo+7.*max(0.,dentro);
  if(abs(x)<1.25 && abs(p.y-o.y)<64.){ float aberto=smoothstep(0.,.35,dentro)*smoothstep(cima-1.,cima+4.,p.y)*(1.-smoothstep(baixo-3.,baixo+2.,p.y)); q.x-=uMira.x*5.5*aberto; q.y-=uMira.y*2.6*aberto;
   if(dentro>0.){ float topo=cima-13., beira=mix(cima,baixo+3.,uPisca)+3.; if(uReal<.5 && uPisca>.001 && p.y>topo && p.y<beira){ float k=(p.y-topo)/(beira-topo); q=vec2(p.x,topo+(cima+3.-topo)*pow(k,mix(1.,1.5,uPisca))); sombra*=1.-.16*uPisca*smoothstep(.55,1.,k)*dentro; } } } }
 vec4 cor=texture2D(uFoto,vec2(q.x/${L}.,1.-q.y/${A}.)); if(cor.a<.01) discard;
 // Na foto da pessoa a pálpebra é a dela: os olhos fechados descem por cima dos abertos.
 vec2 f=(p-uFaixa.xy)/uFaixa.zw, dentroDela=smoothstep(vec2(.01),vec2(.08),f)*(1.-smoothstep(vec2(.92),vec2(.99),f)); vec3 fechados=texture2D(uFechado,clamp(vec2(f.x,1.-f.y),.005,.995)).rgb;
 if(uReal>.5 && uPisca>.001){ vec4 o=p.x<(uOlho[0].x+uOlho[1].x)*.5?uOlho[0]:uOlho[1]; float linha=mix(o.y-o.w-8.,o.y+20.,uPisca); cor.rgb=mix(cor.rgb,fechados,(1.-smoothstep(linha-4.,linha+3.,p.y))*dentroDela.x*dentroDela.y); }
 vec3 n=normalize(vN), n0=normalize(vN0), foco=normalize(vec3(-.5,.45,.75)); float muda=dot(n,foco)-dot(n0,foco); vec3 c=cor.rgb*sombra*(1.+1.15*muda)*uClaro;
 // A luz do lugar: velas quentes à esquerda, luar na beira direita.
 float beira=pow(1.-clamp(n.z,0.,1.),2.2); c=mix(c,c*vec3(1.14,.98,.8),uLuz*.55*smoothstep(-.3,.8,-n.x+.2)); c=mix(c,c*vec3(.7,.86,1.2),uLuz*.55*smoothstep(-.1,.8,n.x)); c+=uLuz*beira*(vec3(1.,.58,.24)*max(0.,-n.x)*.16+vec3(.32,.5,1.)*max(0.,n.x)*.2)*(.25+cor.rgb);
 gl_FragColor=vec4(c,cor.a*uSurge);
 #include <colorspace_fragment>
}`;

export function criarRosto({ foto, medidas: m, fechado }: RostoPronto): RostoEmCena {
  const g = new BufferGeometry(), n = (COLUNAS + 1) * (LINHAS + 1), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), faces: number[] = [];
  for (let j = 0; j <= LINHAS; j++) for (let i = 0; i <= COLUNAS; i++) { const k = j * (COLUNAS + 1) + i, x = i / COLUNAS * L, y = j / LINHAS * A; pos.set([(x - L / 2) / U, (A / 2 - y) / U, relevo(x, y, m) / U], k * 3); uv.set([i / COLUNAS, 1 - j / LINHAS], k * 2); if (i < COLUNAS && j < LINHAS) faces.push(k, k + COLUNAS + 1, k + 1, k + 1, k + COLUNAS + 1, k + COLUNAS + 2); }
  // O crânio acaba num degrau: duas passadas de média deixam a passagem macia.
  for (let volta = 0; volta < 3; volta++) { const z = Float32Array.from({ length: n }, (_, k) => pos[k * 3 + 2]); for (let j = 1; j < LINHAS; j++) for (let i = 1; i < COLUNAS; i++) { const k = j * (COLUNAS + 1) + i, d = COLUNAS + 1; pos[k * 3 + 2] = (z[k] * 2 + z[k - 1] + z[k + 1] + z[k - d] + z[k + d]) / 6; } }
  g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('uv', new BufferAttribute(uv, 2)); g.setIndex(faces); g.computeVertexNormals();
  const tecer = (imagem: RostoPronto['foto']) => { const textura = new Texture(imagem as HTMLImageElement); textura.colorSpace = SRGBColorSpace; textura.generateMipmaps = true; textura.minFilter = LinearMipmapLinearFilter; textura.magFilter = LinearFilter; textura.anisotropy = 4; textura.needsUpdate = true; return textura; };
  const textura = tecer(foto), palpebras = fechado ? tecer(fechado.foto) : null;
  const u = { uFoto: { value: textura }, uT: { value: 0 }, uAr: { value: 0 }, uGiro: { value: 0 }, uSobe: { value: 0 }, uInclina: { value: 0 }, uNuca: { value: (A / 2 - m.queixo - 20) / U }, uPisca: { value: 0 }, uFechado: { value: palpebras }, uFaixa: { value: new Vector4(...(fechado?.faixa ?? [0, 0, 1, 1])) }, uReal: { value: fechado ? 1 : 0 }, uSurge: { value: 0 }, uLuz: { value: 1 }, uClaro: { value: 1 }, uMira: { value: new Vector2() }, uCanto: { value: new Vector2(m.olhos[0].cai, m.olhos[1].cai) }, uOlho: { value: m.olhos.map(o => new Vector4(o.x, o.y, o.meio, o.alto)) } };
  const pele = new ShaderMaterial({ vertexShader: VERTICES, fragmentShader: PIXELS, uniforms: u, transparent: true }), malha = new Mesh(g, pele), grupo = new Group(); malha.frustumCulled = false; grupo.add(malha);
  let t = 0, pisca = 2.2, dobro = false, foge = new Vector3(), troca = 3;
  return {
    grupo,
    iluminar: quanto => { u.uLuz.value = quanto; },
    mover: (dt, olhar) => {
      if (!dt) { u.uSurge.value = 1; u.uAr.value = 0; u.uPisca.value = 0; u.uGiro.value = olhar.x * .2; u.uSobe.value = olhar.y * .1; u.uMira.value.set(0, 0); return; }
      t += dt; u.uSurge.value = Math.min(1, u.uSurge.value + dt / .7); const segue = (de: number, para: number, r: number) => de + (para - de) * (1 - Math.exp(-dt * r));
      u.uAr.value = Math.sin(t * 1.35 + Math.sin(t * .31) * .4);
      // Pisca a cada poucos segundos, às vezes duas vezes seguidas.
      const d = t - pisca; u.uPisca.value = d < 0 ? 0 : d < .075 ? macio(0, .075, d) : d < .115 ? 1 : d < .28 ? 1 - macio(.115, .28, d) : 0; if (d >= .28) { dobro = !dobro && Math.random() < .2; pisca = t + (dobro ? .12 : 2.2 + Math.random() * 3.6); }
      // Sozinho, ele olha em volta; os olhos vão na frente e a cabeça acompanha.
      if (t > troca) { foge = foge.lengthSq() ? new Vector3() : new Vector3((Math.random() - .5) * 1.5, (Math.random() - .5) * .8, (Math.random() - .5) * .05); troca = t + (foge.lengthSq() ? 1.1 + Math.random() * 1.2 : 2.6 + Math.random() * 3); }
      const x = Math.max(-1, Math.min(1, olhar.x + foge.x * .55)), y = Math.max(-1, Math.min(1, olhar.y + foge.y * .5));
      u.uMira.value.set(segue(u.uMira.value.x, x - u.uGiro.value * 2.2, 14), segue(u.uMira.value.y, y - u.uSobe.value * 4, 14));
      u.uGiro.value = segue(u.uGiro.value, x * .27 + Math.sin(t * .43) * .025, 3.4); u.uSobe.value = segue(u.uSobe.value, y * .13 + Math.sin(t * .57) * .012, 3.4); u.uInclina.value = segue(u.uInclina.value, foge.z + x * -.035 + Math.sin(t * .37) * .01, 2.4);
    },
    soltar: () => { g.dispose(); pele.dispose(); textura.dispose(); palpebras?.dispose(); },
  };
}
