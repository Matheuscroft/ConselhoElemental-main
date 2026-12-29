 

import * as T from 'three';
import * as COR from './cores';
import { alisaTesta } from './testa';
import { cabeca } from './cabeca';
import { uniformesDeLuz, ambienteEmHarmonicos, RUIDO, VIDA } from './luz';
import { Banho } from './banho';
import { PELE_V, PELE_F, texturaDePoros } from './pele';
import { olhos, cilios, palpebras } from './olhos';
import { Fios, FIO_V, FIO_F } from './fios';
import { dado, un, soma } from './base';
import { banco } from './dados';
import * as PECAS from './pecas';
import { Assado } from './assado';
import { LuzDosFios } from './luzfio';
import { NEVOA, portal } from './portal';

const carrega = (u: any) => new Promise((k, e) => {
  const i = new Image();
  i.onload = () => k(i);
  i.onerror = e;
  i.src = u;
});

const palpas = (i: any) => [...palpebras(i, 'E').p, ...palpebras(i, 'D').p],
  cantos = (i: any) => {
    const a = palpebras(i, 'E'), b = palpebras(i, 'D');
    return new T.Vector4(a.xi, a.xe, b.xi, b.xe);
  };

const linear = (h: any) => new T.Color(h); // três já converte para linear

const PROF_V = VIDA + 'varying float vZ; void main(){\n#ifdef PARADO\nvec3 q=position;\n#else\nvec3 q=vivo(position);\n#endif\nvec4 p=viewMatrix*modelMatrix*vec4(q,1.); vZ=-p.z; gl_Position=projectionMatrix*p; }',
  PROF_F = 'varying float vZ; void main(){ gl_FragColor=vec4(vZ,0.,0.,1.); }';

export const PADRAO = {
  rosto: 'a',
  pele: '#a0705e',
  olho: '#5a3a22',
  cabelo: '#2a1a12',
  corte: null,
  barba: null,
  sobrancelha: {},
  oculos: null,
  roupa: null,
  sardas: .7,
  couro: 0,
  giro: 0,
  alto: 0,
  zoom: 1,
  alvo: [0, -.3, 0],
  fov: 18,
  dist: 12.5,
  dpr: 2,
  luz: {},
  fundo: true,
  /** sem fundo de verdade: a página aparece em volta da pessoa */
  vazado: false,
  barro: 0,
  pisca: 0,
  olhar: [0, 0],
  expo: 1,
  queixo: 0
};

export async function montar(caixa: any, ped = {}) {
  const t0 = performance.now(),
    op: any = { ...PADRAO, ...ped },
    folga = () => op.leve ? new Promise(k => setTimeout(k, 0)) : null;
  const W = op.largura || innerWidth, H = op.altura || innerHeight;
  /* tela opaca de verdade: o recorte dos fios grava alfa menor que 1 e, sem isto, o fundo da página vaza no cabelo */

  const tela = document.createElement('canvas'),
    contexto = tela.getContext('webgl2', { alpha: !!op.vazado, antialias: true, depth: true, stencil: false, preserveDrawingBuffer: !!op.guarda, powerPreference: 'high-performance' });
  if (!contexto) throw new Error('sem WebGL2');

  const r = new T.WebGLRenderer({ canvas: tela, context: contexto, antialias: true, alpha: !!op.vazado, preserveDrawingBuffer: !!op.guarda, powerPreference: 'high-performance' });
  r.setPixelRatio(op.dpr);
  r.setSize(W, H);
  caixa.append(r.domElement);
  r.outputColorSpace = T.LinearSRGBColorSpace;
  r.toneMapping = T.NoToneMapping;
  r.debug.onShaderError = (gl: any, p, v, f) => {
    const e = [gl.getShaderInfoLog(v), gl.getShaderInfoLog(f), gl.getProgramInfoLog(p)].filter(Boolean).join('\n').slice(0, 1200);
    const fonte = gl.getShaderSource(gl.getShaderInfoLog(f) ? f : v).split('\n');
    const n = +(e.match(/0:(\d+)/)?.[1] || 0);
    throw new Error(e + '\n' + fonte.slice(Math.max(0, n - 2), n + 1).join('\n').slice(0, 900));
  };

  const cena = new T.Scene(), gira = new T.Group(), cam = new T.PerspectiveCamera(op.fov, W / H, 1, 60);
  cena.add(gira);

  const cab: any = cabeca(op.rosto, op.testa, op.palpebra === 0 ? null : op.palpebra || {}),
    novo = (v: any) => ({ value: v }),
    CEN = {
      uR: novo(W / H),
      uT: novo(0),
      uPortal: novo(0),
      uTela: novo(new T.Vector2(1, 1)),
      uDaLuz2: novo(new T.Matrix4()),
      uElo: novo(linear(op.elo || '#4fb6c4')),
      /* o elemento no palco: quanto o portal toma a cor dele, a onda que troca o traje (altura e brilho) e as faíscas (jeito e força) */
      uClima: novo(0),
      uOnda: novo(new T.Vector2(0, 0)),
      uFaisca: novo(new T.Vector2(0, 0)),
      uPes: novo([new T.Vector4(0, 0, 1, 1), new T.Vector4(0, 0, 1, 1)])
    };
  cab.vestida(!!op.roupa);
  const luz = uniformesDeLuz(),
    u: any = {
      ...luz,
      ...CEN,
      uPele: { value: COR.pele(linear(op.pele)) },
      uEsc: { value: COR.escuro(linear(op.pele)) },
      uCabelo: { value: linear(op.cabelo) },
      uSobra: { value: COR.sobra(linear(op.sobrancelha?.cor || op.cabelo), linear(op.pele)) },
      uBarbaC: { value: linear(op.barba?.cor || op.cabelo) },
      uOlho: { value: COR.iris(linear(op.olho)) },
      uClaraI: { value: COR.irisClara(linear(op.olho)) },
      uE: { value: new T.Vector3(...cab.info.olhos[0].c) },
      uD: { value: new T.Vector3(...cab.info.olhos[1].c) },
      uMedia: { value: new T.Vector3(.72, .42, .28) },
      uSardas: { value: op.sardas },
      uBarba: { value: op.barba?.sombra ?? 0 },
      uCouro: { value: op.couro },
      uBarro: { value: op.barro },
      uRaio: { value: cab.info.olhos[0].r },
      uBoca: { value: cab.info.marcos.estomio },
      uRimel: { value: op.rimel ?? 1 },
      uLabio: { value: op.labio ?? .62 },
      uFoto: { value: op.foto ?? .45 },
      uCorado: { value: op.corado ?? 1 },
      uSombraOlho: { value: op.sombraOlho ?? .5 },
      uPoro: { value: op.poro ?? .6 },
      uPalpA: { value: palpas(cab.info) },
      uCantosA: { value: cantos(cab.info) },
      uBocaX: { value: cab.info.labio?.x || 0 },
      uDobraX: { value: new T.Vector2(...(cab.info.dobra?.x || [0, 0])) },
      uDobraA: { value: cab.info.dobra?.y || Array(16).fill(0) },
      uDobraF: { value: op.dobra ?? 1 },
      uDobraN: { value: new T.Vector3(...(op.dobraN || [0, 0, 0])) },
      uOlheira: { value: op.olheira ?? 0 },
      uVidaO: { value: op.vidaOlho ?? 0 },
      uBrancoL: { value: op.brancoL ?? 1.25 },
      uVoltaO: { value: op.voltaO ?? 1 },
      uNariz: { value: new T.Vector3(...(Array.isArray(op.nariz) ? op.nariz : [op.nariz ?? 0, 0, -.352])) },
      uCantoF: { value: op.cantoF ?? .5 },
      uMargem: { value: new T.Vector3(...(op.margem || [1, 1, 1])) },
      uCarL: { value: op.carL ?? 1 },
      uAsa: { value: new T.Vector4(...(cab.info.asa || [0, 0, 0]), op.asa ?? (cab.info.asa ? 1 : 0)) },
      uBordaL: { value: op.bordaL ?? .5 },
      uBocaA: { value: Array.from({ length: 16 }, (_, i) => new T.Vector4(...(cab.info.labio?.c[i] || [0, 0, 0]), 0)) },
      uMasc: { value: cab.info.sexo === 'male' ? 1 : 0 },
      uPisca: { value: op.pisca },
      tPele: { value: null },
      tRet: { value: null },
      uRet: { value: 0 },
      uRetR: { value: op.labioR ?? .35 },
      tPoro: { value: texturaDePoros() },
      uPx: { value: 0 },
      uBrilho: { value: op.brilho ?? 1 },
      uDens: { value: op.densidade ?? 85 },
      uTinta: { value: new T.Color(0, 0, 0) },
      uMisturaTinta: { value: 0 },
      uClaro: { value: 1 },
      uVira: { value: op.vira ?? .72 },
      uRaizL: { value: 1 },
      uFiosC: { value: op.fiosC ?? 1 },
      uVao: { value: new T.Vector3(...(op.vao || [.12, .50, .24])) },
      uDegrau: { value: op.degrau ?? .034 },
      uTorce: { value: op.torce ?? .035 },
      uFundo: { value: .60 },
      uMechaC: { value: op.mechaC ?? .18 },
      uRaizS: { value: 1 },
      uOrelha: { value: [new T.Vector4(0, 0, 0, 0), new T.Vector4(1, 1, 1, 1)] },
      uRiscaA: { value: [0, 1, 2, 3].map(() => new T.Vector2(9, 9)) }
    };

  const im: any = await carrega(banco().fotos.pele1), tp = new T.Texture(im);
  tp.needsUpdate = true;
  tp.anisotropy = 8;
  tp.generateMipmaps = true;
  u.tPele.value = tp;
  {
    const c = document.createElement('canvas');
    c.width = c.height = 8;
    const x: any = c.getContext('2d');
    x.drawImage(im, im.width * .62, im.height * .30, im.width * .2, im.height * .1, 0, 0, 8, 8);
    const d = x.getImageData(0, 0, 8, 8).data, m: any = [0, 0, 0];
    for (let i = 0; i < 64; i++) for (let k = 0; k < 3; k++) m[k] += Math.pow(d[i * 4 + k] / 255, 2.2) / 64;
    u.uMedia.value.set(...m);
  }

  if (op.retrato) {
    const a = await carrega(banco().fotos[op.retrato]), t = new T.Texture(a);
    t.needsUpdate = true;
    t.anisotropy = 8;
    t.generateMipmaps = true;
    t.minFilter = T.LinearMipmapLinearFilter;
    u.tRet.value = t;
    u.uRet.value = op.retF ?? 1;
  }
  // --- fundo petróleo com névoa: escuro no alto e mais claro embaixo, para o cabelo escuro se soltar dele; poeira parada no ar

  const fundo = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { uR: u.uR, uT: u.uT },
    vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,1.,1.); }',
    fragmentShader: `varying vec2 u; ${RUIDO} ${NEVOA}
    void main(){ vec2 p=vec2((u.x-.5)*uR,u.y); vec3 c=nevoa(u);
      float po=0.; for(int i=0;i<10;i++){ float k=float(i); vec2 m=vec2((h31(vec3(k*3.7,1.7,3.1))-.5)*uR,h31(vec3(k*5.3,8.2,1.3)))+.016*vec2(sin(uT*.13+k*2.1),cos(uT*.10+k*1.3)); float r=mix(.0015,.0040,h31(vec3(k*2.9,4.4,6.6))); po+=smoothstep(r,r*.2,length(p-m))*mix(.07,.20,h31(vec3(k*7.1,9.1,2.2))); }
      c+=po*vec3(.62,.70,.72)+(ign(gl_FragCoord.xy)-.5)/255.*1.5; gl_FragColor=vec4(c,1.); }`
  }));
  fundo.frustumCulled = false;
  fundo.renderOrder = -10;
  cena.add(fundo);
  if (!op.fundo) fundo.visible = false;
  /* vazado: pele, pano e mechas gravam alfa menor que 1 na borda do recorte. Uma folha no fundo da cena enche o alfa só onde
     alguma peça sólida ficou na frente dela; os fios soltos, que não gravam profundidade, continuam se misturando com a página */
  const cheia = op.vazado ? new T.Scene() : null;
  if (cheia) {
    const folha = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
      vertexShader: 'void main(){ gl_Position=vec4(position.xy,1.,1.); }',
      fragmentShader: 'void main(){ gl_FragColor=vec4(0.,0.,0.,1.); }',
      transparent: true,
      depthWrite: false,
      depthFunc: T.GreaterDepth,
      blending: T.CustomBlending,
      blendSrc: T.ZeroFactor,
      blendDst: T.OneFactor,
      blendSrcAlpha: T.OneFactor,
      blendDstAlpha: T.ZeroFactor
    }));
    folha.frustumCulled = false;
    cheia.add(folha);
  }
  // --- peças

  const assado = new Assado(r, cab, u, op.assaQ || 1);
  const pecas = [];
  const mPele = new T.Mesh(cab.geo, new T.ShaderMaterial({ uniforms: { ...u, uBaseBanho: { value: 0 } }, vertexShader: PELE_V, fragmentShader: PELE_F, defines: op.oculos ? { NBUSCA: 16 } : {} }));
  gira.add(mPele);
  pecas.push({ m: mPele, p: cab.geo.attributes.position.array, n: cab.geo.attributes.normal.array });

  const glob: any = olhos(cab, u);
  glob.forEach((m: any) => gira.add(m));
  if (op.caruncula !== 0) glob.carunculas.forEach((m: any) => gira.add(m));

  const sort = dado(op.semente || 5), nCil: any = new Fios(op.cilios?.m ?? .9);
  if (op.cilios !== 0) for (const c of cilios(cab, sort, op.cilios?.n ?? 1, op.cilios?.l ?? 1, op.cilios?.g ?? 1, op.cilios?.b ?? 1, op.cilios?.gb ?? 1, op.cilios?.tufo ?? 1, op.cilios?.sobe ?? 1, op.cilios?.leque ?? 0)) {
    const arco = (q: any) => [0, .25, .5, .75, 1].map(t => {
      const a = 1 - t;
      return [0, 1, 2].map(j => q.raiz[j] * a * a + 2 * q.meio[j] * a * t + q.ponta[j] * t * t);
    }),
      ab = arco(c),
      fe = arco(c.f);
    nCil.por(ab, (t: any) => c.grosso * (1 - t * .80), un(soma(c.raiz, [0, 0, 1], .4)), sort(), (t: any) => (c.cima ? .88 * (op.cilios?.c ?? 1) : .50 * (op.cilios?.cb ?? 1)) * (1 - .62 * t), op.cilios?.k ?? 1, 1, .4);
    ab.forEach((p, i) => {
      const d = [0, 1, 2].map(j => fe[i][j] - p[j]);
      nCil.D.push(...d);
    });
  }

  const luzFio = new LuzDosFios(r, u);
  const matFio = (x = {}) => new T.ShaderMaterial({
    uniforms: { uVida: u.uVida, uCorpo: u.uCorpo, uPx: u.uPx, uPisca: u.uPisca, uE: u.uE, uD: u.uD, tLuzFio: u.tLuzFio, uBaseBanho: { value: 0 } },
    vertexShader: FIO_V,
    fragmentShader: FIO_F,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    ...x
  });

  if (nCil.P.length) {
    const m = new T.Mesh(nCil.geo(), matFio({ defines: { PISCA: 1 } }));
    m.frustumCulled = false;
    gira.add(m);
    pecas.push({ m, p: nCil.linhas(), n: null, f: nCil });
  }

  const ctx = { r, T, op, cab, u, gira, pecas, matFio, sort, linear };
  const conta: any = {};
  await folga();
  await (PECAS as any).vestir(ctx, conta, folga);
  await folga();
  {
    const t = performance.now();
    assado.mat.uniforms.uCouro = u.uCouro;
    assado.assar();
    conta.assa = Math.round(performance.now() - t);
  }
  if (op.testaLisa !== 0) alisaTesta(cab.geo);

  await folga();
  // --- luzes

  const Lz: any = {
    key: [.80, .56, .54],
    keyC: [.92, .86, .79],
    rec: [-.82, .30, -.62],
    recC: [.20, .30, .37],
    rec2: [.86, .36, -.55],
    rec2C: [.18, .21, .23],
    amb: [[[0, 1, .25], [.090, .108, .126], .75], [[.62, .45, .72], [.105, .093, .082], .45], [[-.85, .1, .6], [.078, .096, .110], .5], [[0, -1, .2], [.044, .035, .032], .7]],
    ...op.luz
  };

  u.uKey.value.set(...Lz.key).normalize();
  u.uKeyC.value.setRGB(...Lz.keyC);
  u.uRec.value.set(...Lz.rec).normalize();
  u.uRecC.value.setRGB(...Lz.recC);
  u.uRec2.value.set(...Lz.rec2).normalize();
  u.uRec2C.value.setRGB(...Lz.rec2C);
  u.uExpo.value = op.expo;
  u.uNeutro.value = op.neutro ?? 1;
  // --- banho de luz

  let oCen: any = null;
  const cenario: any = () => oCen;
  const matProf = new T.ShaderMaterial({ uniforms: { uVida: u.uVida, uCorpo: u.uCorpo }, vertexShader: PROF_V, fragmentShader: PROF_F, side: T.DoubleSide }),
    trocar = (f: any) => {
      const g: any = [], cv = cenario()?.visible;
      if (cenario()) cenario().visible = false;
      fundo.visible = false;
      gira.traverse((m: any) => {
        if (m.isMesh) {
          g.push([m, m.material, m.visible, m.geometry]);
          if (m.userData.semSombra) m.visible = false;
          m.material = m.userData.prof || matProf;
          if (m.userData.geoSombra) m.geometry = m.userData.geoSombra;
        }
      });
      f();
      for (const [m, a, v, e] of g) {
        m.material = a;
        m.visible = v;
        m.geometry = e;
      }
      if (cenario()) cenario().visible = cv;
      fundo.visible = op.fundo;
    };

  const banho = new Banho(r), ini = banho.receber(pecas.map((q: any) => ({ p: q.p, n: q.n, corpo: q.corpo })));
  pecas.forEach((q, k) => q.m.material.uniforms.uBaseBanho.value = ini[k]);
  gira.rotation.y = 0;
  gira.updateMatrixWorld(true);
  const tb = performance.now();
  trocar(() => banho.correr(cena, op.raios || 72));
  u.tBanho.value = banho.saida.texture;
  luzFio.receber(pecas, ini, banho);
  conta.banho = Math.round(performance.now() - tb);

  { // olhos: ambiente médio lido da pele em volta (basta o valor de fora)

    const px = new Uint16Array(4 * 512);
    const f = (x: any) => {
      const s = (x & 0x8000) ? -1 : 1, e = (x >> 10) & 31, m = x & 1023;
      return s * (e ? Math.pow(2, e - 15) * (1 + m / 1024) : Math.pow(2, -14) * m / 1024);
    };
    const P = cab.geo.attributes.position.array;
    cab.info.olhos.forEach((o: any, k: any) => {
      const s = [0, 0, 0, 0];
      let q = 0;
      for (let i = 0; i < cab.n; i++) {
        const x = P[i * 3] - o.c[0], y = P[i * 3 + 1] - o.c[1], z = P[i * 3 + 2] - o.c[2], d = Math.hypot(x, y);
        if (d < .2 || d > .27 || z < 0) continue;
        if (q > 40) break;
        r.readRenderTargetPixels(banho.saida, i % 512, i >> 9, 1, 1, px);
        for (let j = 0; j < 4; j++) s[j] += f(px[j]);
        q++;
      }
      if (q) glob[k].material.uniforms.uBanhoOlho.value.set(s[0] / q, s[1] / q, s[2] / q, s[3] / q);
    });
  }

  await folga();
  // --- mapa de sombra da luz principal
  /* girando, a sombra é refeita num mapa menor, que custa a metade; ao parar, volta o inteiro */
  const mapa = (n: any) => {
    const a = new T.WebGLRenderTarget(n, n, { format: T.RedFormat, type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter }),
      d = new T.DepthTexture(n, n, T.UnsignedIntType);
    d.compareFunction = T.LessEqualCompare;
    d.minFilter = d.magFilter = T.LinearFilter;
    a.depthTexture = d;
    return a;
  };
  const LS = op.sombra || 2048, alvo = mapa(LS), alvoG = mapa(LS / 2);
  let sombraG = false;
  const mei = new T.Vector3(0, -.7, -.55), RS = 2.5, lc = new T.OrthographicCamera(-RS, RS, RS, -RS, 3, 15);
  lc.position.copy(mei).addScaledVector(u.uKey.value, 9);
  lc.lookAt(mei);
  lc.updateMatrixWorld(true);
  u.uSombraPx.value = 1 / 2048;
  const daLuz = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(lc.projectionMatrix).multiply(lc.matrixWorldInverse);
  u.tSombra.value = alvo.depthTexture;
  u.tSombraZ.value = alvo.texture;
  /* corpo inteiro: um mapa largo, da cabeça ao chão, só com pele e roupa */
  const temCorpo = pecas.some((q: any) => q.corpo),
    R2 = 11.2,
    alvo2: any = temCorpo ? mapa(LS) : null,
    lc2 = new T.OrthographicCamera(-R2, R2, R2, -R2, 6, 46);
  if (temCorpo) {
    const m2 = new T.Vector3(0, -8.5, -.8);
    lc2.position.copy(m2).addScaledVector(u.uKey.value, 26);
    lc2.lookAt(m2);
    lc2.updateMatrixWorld(true);
    u.tSombra2.value = alvo2.depthTexture;
    u.tSombraZ2.value = alvo2.texture;
  }
  const daLuz2 = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(lc2.projectionMatrix).multiply(lc2.matrixWorldInverse);

  const FSO = 'void main(){ gl_FragColor=vec4(gl_FragCoord.z,0.,0.,1.); }',
    matSo = new T.ShaderMaterial({ uniforms: { uVida: u.uVida, uCorpo: u.uCorpo }, vertexShader: PROF_V, fragmentShader: FSO, side: T.DoubleSide }),
    matSoOlho = new T.ShaderMaterial({ uniforms: { uVida: u.uVida, uCorpo: u.uCorpo }, defines: { PARADO: 1 }, vertexShader: PROF_V, fragmentShader: FSO });
  glob.forEach((m: any) => m.userData.sombra = matSoOlho);
  const sombrear = (leve = false) => {
    const al = leve ? alvoG : alvo;
    sombraG = leve;
    u.tSombra.value = al.depthTexture;
    u.tSombraZ.value = al.texture;
    gira.userData.fitas?.userData.daLuz.olha(estado.giro);
    const g: any = [];
    gira.traverse((m: any) => {
      if (m.isMesh) {
        g.push([m, m.userData.prof]);
        if (m.userData.sombra) m.userData.prof = m.userData.sombra; else m.userData.prof = matSo;
      }
    });
    r.setClearColor(new T.Color(1, 1, 1), 1);
    trocar(() => {
      r.setRenderTarget(al);
      r.clear();
      r.render(cena, lc);
      r.setRenderTarget(null);
    });
    for (const [m, p] of g) m.userData.prof = p;
    u.uSombraM.value.multiplyMatrices(daLuz, gira.matrixWorld);
    u.uVidaS.value.copy(u.uVida.value);
  };

  const sombrear2 = () => {
    if (!temCorpo) return;
    const g: any = [];
    fundo.visible = false;
    const cv = cen?.visible;
    if (cen) cen.visible = false;
    gira.traverse((m: any) => {
      if (m.isMesh) {
        g.push([m, m.material, m.visible]);
        if (m.userData.corpo || m === mPele) m.material = matSo; else m.visible = false;
      }
    });
    r.setClearColor(new T.Color(1, 1, 1), 1);
    r.setRenderTarget(alvo2);
    r.clear();
    r.render(cena, lc2);
    r.setRenderTarget(null);
    for (const [m, a, v] of g) {
      m.material = a;
      m.visible = v;
    }
    fundo.visible = op.fundo;
    if (cen) cen.visible = cv;
    u.uDaLuz2.value.copy(daLuz2);
    u.uSombraM2.value.multiplyMatrices(daLuz2, gira.matrixWorld);
  };

  const amb0 = [new T.Vector4(), new T.Vector4(), new T.Vector4()];
  ambienteEmHarmonicos(Lz.amb, amb0);

  u.uVida.value.z = op.queixo;
  if (op.queixo && !op.olhar[1]) op.olhar = [op.olhar[0], -op.queixo];
  let giroDaSombra: any = null, quadro = 0;
  const estado: any = { giro: op.giro, alto: op.alto, zoom: op.zoom, alvo: op.alvo, olhar: op.olhar, ritmo: 1, dpr: op.dpr },
    PIVO = new T.Vector3(0, -1.02, -.80),
    qC = new T.Quaternion(),
    qO = new T.Quaternion(),
    eC = new T.Euler(0, 0, 0, 'YXZ'),
    eO = new T.Euler(),
    v3 = new T.Vector3(),
    m4 = new T.Matrix4(),
    um = new T.Vector3();

  const EIXO = .68; /* o corpo gira em torno do meio da cabeça, não dos olhos */
  /* altura em centímetros: a cabeça muda menos que o corpo, como nas pessoas de verdade; a cena é que cresce ou encolhe em volta dela */

  const manto = op.roupa?.manto, topo = cab.info.topo ?? cab.topo ?? 1.12, cen: any = manto ? portal(u) : null;
  if (cen) {
    cena.add(cen);
    cen.visible = false;
    oCen = cen;
  }

  const altura = (cm: any) => {
    if (!manto) return;
    const h = cm / 10,
      H0 = topo - manto.chao,
      kH = Math.pow(h / H0, .6),
      D = -1 - manto.chao,
      Lp = h / kH - topo - 1,
      s = (Lp - .6) / (D - .6);
    u.uCorpo.value.set(s, Math.pow(s, .8));
    estado.cm = cm;
    estado.escala = 1 / kH;
    estado.chao = -1 - Lp;
    estado.topo = topo;
    estado.novaSombra = true;
    cen.scale.setScalar(1 / kH);
    cen.position.set(0, estado.chao, -.85);
    cen.updateMatrixWorld(true);
    const l = Math.pow(s, .8) * kH;
    [-1, 1].forEach((q, i) => {
      const a = manto.juntas.lpe, x = (a[0][0] + a[1][0]) / 2 * q * l, z = (a[0][2] + a[1][2]) / 2 + .85;
      u.uPes.value[i].set(x, z * l, .62 * l, 1.25 * l);
    });
  };

  const desenha = () => {
    quadro++;
    if (cen) {
      const p = u.uPortal.value = estado.portal ?? 0;
      cen.visible = p > .003;
    }
    if (estado.vivo) u.uT.value = performance.now() / 1000;
    const V = u.uVida.value, S = u.uVidaS.value;
    const c = Math.cos(estado.giro), s = Math.sin(estado.giro);
    gira.rotation.y = estado.giro;
    gira.position.set(EIXO * s, 0, -EIXO * (1 - c));
    gira.updateMatrixWorld(true);
    luzFio.vez();
    gira.userData.fitas?.userData.daCamera.olha(estado.giro + V.y * .5);
    [u.uAmbR, u.uAmbG, u.uAmbB].forEach((q, k) => {
      const a = amb0[k];
      q.value.set(a.x, a.y, a.z * c + a.w * s, a.w * c - a.z * s);
    });
    // os olhos giram na órbita, e a órbita gira com a cabeça

    qC.setFromEuler(eC.set(V.z, V.y, V.w, 'YXZ'));
    glob.forEach((m: any) => {
      const D = m.userData;
      qO.setFromEuler(eO.set(estado.olhar[1], D.rot + estado.olhar[0], 0));
      m.quaternion.copy(qC).multiply(qO);
      m.position.copy(v3.copy(D.c).sub(PIVO).applyQuaternion(qC).add(PIVO));
      m.updateMatrixWorld(true);
      m.material.uniforms.uLocal.value.compose(D.c, qO, um.setScalar(D.raio));
      m.material.uniforms.uInv.value.setFromMatrix4(m4.extractRotation(m.matrixWorld).invert());
    });
    /* aproxima pela lente, não pela distância: de perto o rosto mantém a proporção de retrato, sem cara de foto de celular */
    const d = estado.dist ?? op.dist, al: any = estado.alvo;
    {
      const pe = Math.max(1, d - 14), lo = d + 47;
      if (cam.near !== pe) {
        cam.near = pe;
        cam.far = lo;
        cam.updateProjectionMatrix();
      }
    }
    if (cam.zoom !== estado.zoom) {
      cam.zoom = estado.zoom;
      cam.updateProjectionMatrix();
    }
    /* `lado`: a câmera anda em volta da pessoa. A luz não muda, e por isso sai de graça */
    const la = estado.lado || 0, raio = Math.cos(estado.alto) * d;
    cam.position.set(al[0] + Math.sin(la) * raio, al[1] + Math.sin(estado.alto) * d, al[2] + Math.cos(la) * raio);
    (cam as any).lookAt(...al);
    cam.updateMatrixWorld(true);
    // sombra e luz dos fios só mudam quando o corpo vira; em movimento elas se revezam entre os quadros

    const virou: any = giroDaSombra === null || estado.novaSombra || (sombraG && estado.ritmo < 2) || Math.abs(giroDaSombra - estado.giro) > .0008 || Math.abs(S.y - V.y) + Math.abs(S.z - V.z) + Math.abs(S.w - V.w) > .030;
    if (virou && (giroDaSombra === null || estado.ritmo < 2 || quadro % estado.ritmo === 0)) {
      sombrear(estado.ritmo > 1 && giroDaSombra !== null);
      if (giroDaSombra === null || (estado.dist ?? op.dist) > 14 || estado.ritmo < 2) sombrear2();
      giroDaSombra = estado.giro;
      estado.novaSombra = false;
      estado.novaLuz = true;
    }

    if (estado.novaLuz && !estado.vivo) {
      luzFio.acender(gira.matrixWorld, cam.position);
      estado.novaLuz = false;
    }
    u.uPx.value = 2 * Math.tan(op.fov * Math.PI / 360) / (estado.H * estado.dpr * estado.zoom);
    if (cheia) r.setClearColor(0x000000, 0);
    r.render(cena, cam);
    if (cheia) {
      r.autoClear = false;
      r.render(cheia, cam);
      r.autoClear = true;
    }
    if (estado.novaLuz && luzFio.adiantar(gira.matrixWorld, cam.position)) estado.novaLuz = false;
  };

  estado.H = H;
  const medida = (w: any, h: any, dpr: any) => {
    estado.H = h;
    estado.dpr = dpr;
    r.setPixelRatio(dpr);
    r.setSize(w, h);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    u.uR.value = w / h;
    r.getDrawingBufferSize(u.uTela.value);
  };

  if (manto) altura(op.cm || Math.round((topo - manto.chao) * 10));
  r.getDrawingBufferSize(u.uTela.value);
  desenha();
  conta.triangulos = r.info.render.triangles;
  conta.chamadas = r.info.render.calls;
  conta.ms = Math.round(performance.now() - t0); /** solta tudo da placa de vídeo; o desenho some junto */

  const fim = () => {
    cheia?.traverse((m: any) => {
      m.geometry?.dispose();
      m.material?.dispose();
    });
    cena.traverse((m: any) => {
      m.geometry?.dispose();
      m.userData?.geoSombra?.dispose();
      for (const x of [m.material, m.userData?.prof, m.userData?.sombra]) x?.dispose?.();
    });
    for (const x of [tp, u.tPoro.value, u.tMecha?.value, alvo, alvo.depthTexture, alvo2, alvo2?.depthTexture, alvoG, alvoG.depthTexture, matProf, matSo, matSoOlho]) x?.dispose?.();
    assado.fim();
    banho.fim();
    luzFio.fim();
    r.renderLists.dispose();
    r.dispose();
    r.forceContextLoss();
    r.domElement.remove();
  };

  return { r, cena, cam, gira, fundo, u, estado, desenha, medida, altura, conta, op, fim };

}
