/**
 * O instrumento da Lua, feito por código: a Lua de verdade no meio (`lua-pele`), um anel de latão gravado com os trinta dias do ciclo e um
 * Sol de ouro preso à roda dentada de fora. Onde o Sol está é de onde vem a luz: atrás da Lua ela é Nova, na nossa frente ela é Cheia.
 * De perto, o anel se abre para fora da tela, a Lua cresce e os nomes dos lugares acompanham o balanço dela.
 */
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, CustomBlending, DirectionalLight, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, NoBlending, PerspectiveCamera, PlaneGeometry, PointLight, Points,
  SRGBColorSpace, Scene, ShaderMaterial, SrcAlphaFactor, Vector3, WebGLRenderer, ZeroFactor, type IUniform, type Material,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Bancada, aro, bloco, bola, criarMateriais, criarReflexo, por, soltar, sorte, torno } from '@/components/reliquias/oficina';
import { FAISCA_V, PONTO_F, sorteados, suave, type AmpulhetaEmCena } from '@/components/foco/cena-comum';
import { CEU_V, NUVEM } from '@/components/arcadia/ceu';
import { criarPeleDaLua } from '@/components/temporal/celestial/lua-pele';
import { vistaDaLua, type VistaDaLua } from '@/lib/temporal/lua-no-tempo';
import { LUGARES_DA_LUA, noDisco } from '@/lib/temporal/lugares-da-lua';
import type { ElementId } from '@/types';
import { coroa, criarEsmalte } from './aro-esmalte';
import { DENTRO, ENGASTE, FASES, FORA, INCLINA, RODA, escalaDaLua, quantoCresce } from './lua-medidas';

const VOLTA = Math.PI * 2, CICLO = 29.530588 * 86_400_000;

/** O céu da noite: escuro em cima, azul embaixo, a poeira da Via Láctea e a luz que a Lua espalha. Mede-se pelo palco (`p.y` de 0 a 1), continua atrás do cabeçalho e some no pé para virar a página. */
const NOITE_F = `uniform float uT,uLargo,uEscala,uPe,uClara; uniform vec2 uCentro; uniform vec2 uLado; varying vec2 vU; ${NUVEM}
void main(){ vec2 p=vec2(vU.x*uLargo,vU.y)*uEscala, q=p-uCentro; vec3 c=mix(vec3(.022,.05,.15),vec3(.006,.013,.045),smoothstep(0.,1.,p.y));
 float faixa=exp(-pow((q.x*.62+q.y-.12)*2.6,2.)), n=fb(p*3.1+vec2(uT*.004,0.)); c+=vec3(.03,.045,.11)*faixa*smoothstep(.3,.85,n)*(1.-uClara*.7);
 float d=length(q-uLado*.05); c+=vec3(.12,.18,.36)*exp(-d*d*9.)*(.1+uClara*.55)+vec3(.035,.06,.15)*exp(-d*2.4)*uClara*.45;
 float bruma=fb(vec2(p.x*1.7+uT*.012,p.y*4.6)); c+=vec3(.03,.05,.12)*smoothstep(.4,.85,bruma)*smoothstep(.5,.05,p.y)*(.35+uClara*.5);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 gl_FragColor*=smoothstep(0.,uPe,vU.y);
}`;
const ESTRELA_V = `attribute vec4 aE; uniform float uT,uNitidez,uClara; varying float vF,vC; void main(){ vC=aE.w; float pisca=.6+.4*sin(uT*(.6+aE.w*2.)+aE.z*40.); vF=pisca*(.25+.75*aE.w)*(1.-uClara*(.45+.4*(1.-aE.w))); gl_Position=vec4(aE.xy*2.-1.,.9998,1.); gl_PointSize=uNitidez*(1.6+3.4*pow(aE.w,5.)); }`;
const ESTRELA_F = `varying float vF,vC; void main(){ vec2 p=gl_PointCoord*2.-1.; float d=length(p), cruz=exp(-abs(p.x*p.y)*60.)*exp(-d*3.)*smoothstep(.82,1.,vC); float a=(exp(-d*d*7.)+cruz*.7)*(1.-smoothstep(.75,1.,d)); gl_FragColor=vec4(mix(vec3(.74,.84,1.),vec3(1.,.93,.8),fract(vC*17.)),a*vF);
 #include <colorspace_fragment>
}`;
const BRILHO_V = `varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
/** Entre longe e perto, o anel cruza o pé da cena. Este véu, desenhado por último, apaga os `PE` pontos finais: sem ele, o anel terminaria num corte reto. */
const PE = 20;
const PE_V = 'uniform float uFaixa; varying float vA; void main(){ vA=uv.y; gl_Position=vec4(position.x,uv.y*uFaixa-1.,0.,1.); }', PE_F = 'varying float vA; void main(){ gl_FragColor=vec4(0.,0.,0.,smoothstep(0.,1.,vA)); }';
const HALO_F = `uniform vec3 uC; uniform float uForca,uChao; uniform vec2 uLado; varying vec2 vU; void main(){ float d=length(vU)*2.4, lado=.5+.5*dot(normalize(vU+1e-4),uLado); float a=(exp(-max(0.,d-.94)*3.2)*.5+exp(-max(0.,d-.94)*11.)*.55)*uForca*mix(1.,lado,min(1.,length(uLado)))*(1.-smoothstep(1.9,2.4,d))*smoothstep(0.,uChao,gl_FragCoord.y); gl_FragColor=vec4(uC,a);
 #include <colorspace_fragment>
}`;
const SOL_F = `uniform float uT,uForca; varying vec2 vU; void main(){ float d=length(vU), a=atan(vU.y,vU.x); float raios=.72+.28*sin(a*12.+uT*.5)*sin(a*7.-uT*.3); float b=(exp(-d*d*30.)*.42+exp(-d*4.6)*.46*raios)*(1.-smoothstep(.7,1.,d)); gl_FragColor=vec4(mix(vec3(1.,.5,.13),vec3(1.,.84,.5),exp(-d*7.)),b*uForca);
 #include <colorspace_fragment>
}`;

/** Um disco esmaltado com a fase: noite azul e o marfim da parte acesa, com os mares riscados. `lado` 1 acende à direita. */
function esmalte(c: CanvasRenderingContext2D, x: number, l: number, fase: number, lado: number) {
  const r = l / 2, meio = x + r; c.save(); c.beginPath(); c.arc(meio, r, r - 2, 0, VOLTA); c.clip();
  const fundo = c.createRadialGradient(meio, r * .7, r * .1, meio, r, r); fundo.addColorStop(0, '#2c4384'); fundo.addColorStop(1, '#0b1536'); c.fillStyle = fundo; c.fillRect(x, 0, l, l);
  if (fase) {
    c.beginPath(); if (fase === 2) c.arc(meio, r, r * .84, 0, VOLTA); else c.arc(meio, r, r * .84, lado > 0 ? -Math.PI / 2 : Math.PI / 2, lado > 0 ? Math.PI / 2 : -Math.PI / 2);
    c.closePath(); c.save(); c.clip(); c.fillStyle = '#f7ead0'; c.fillRect(x, 0, l, l); c.fillStyle = 'rgb(176 150 116 / .55)';
    for (const [a, b, q] of [[-.3, -.32, .2], [.22, -.2, .15], [.3, .18, .2], [-.1, .1, .12], [-.38, .28, .1], [.02, .46, .13]]) { c.beginPath(); c.arc(meio + a * r, r + b * r, q * r, 0, VOLTA); c.fill(); }
    c.restore();
  }
  c.strokeStyle = 'rgb(247 234 208 / .5)'; c.lineWidth = l * .022; c.beginPath(); c.arc(meio, r, r * .86, 0, VOLTA); c.stroke(); c.restore();
}

/** O que está incrustado no esmalte do anel: um risco por dia, um ponto por meio dia e o nome da fase em cada quarto de volta. */
function gravar(c: CanvasRenderingContext2D, w: number, h: number, sul: boolean) {
  const em = (fase: number) => ((sul ? 1 - fase : fase) % 1 + 1) % 1 * w;
  c.lineWidth = 7; for (const y of [.31]) { c.beginPath(); c.moveTo(0, h * y); c.lineTo(w, h * y); c.stroke(); }
  for (let i = 0; i < 60; i++) { const x = em(i / 60), dia = i % 2 === 0, cinco = i % 10 === 0; c.lineWidth = cinco ? 13 : 8; if (dia) { c.beginPath(); c.moveTo(x, h * .05); c.lineTo(x, h * (cinco ? .31 : .23)); c.stroke(); } else { c.beginPath(); c.arc(x, h * .14, 5, 0, VOLTA); c.fill(); } }
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${h * .5}px Cinzel, Georgia, serif`; if ('letterSpacing' in c) c.letterSpacing = `${h * .07}px`;
  ['CRESCENTE', 'GIBOSA', 'GIBOSA', 'BALSÂMICA'].forEach((nome, i) => {
    const fase = .125 + i * .25, x = em(fase), baixo = i === 1 || i === 2; c.save(); c.translate(x, h * .64); if (baixo) c.rotate(Math.PI); c.fillText(nome, 0, h * .03); c.restore();
    for (const l of [-1, 1]) { const y = h * .63, px = x + l * h * (nome.length * .27 + .55); c.beginPath(); c.moveTo(px, y - 12); c.lineTo(px + 9, y); c.lineTo(px, y + 12); c.lineTo(px - 9, y); c.fill(); }
  });
}

export function montarLua(canvas: HTMLCanvasElement, elemento: ElementId): AmpulhetaEmCena | null {
  let renderer: WebGLRenderer;
  try { renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' }); } catch { return null; }
  renderer.setClearColor(0, 0);
  const cena = new Scene(), camera = new PerspectiveCamera(17, 1, .5, 60), mat = criarMateriais(elemento), reflexo = criarReflexo(renderer, elemento, '#41669f'); cena.environment = reflexo.textura; cena.environmentIntensity = .85;
  // Latão antigo, como o da moldura do app: menos amarelo, com sombra parda.
  (mat.ouro as MeshStandardMaterial).color = new Color('#bda981'); (mat.latao as MeshStandardMaterial).color = new Color('#74654c');
  const u: Record<string, IUniform> = { uT: { value: 0 }, uPx: { value: 1 }, uNitidez: { value: 1 }, uLargo: { value: 1 }, uEscala: { value: 1 }, uPe: { value: .2 }, uClara: { value: 0 }, uCentro: { value: new Float32Array([.5, .5]) }, uLado: { value: new Float32Array([0, 0]) }, uIdade: { value: 9 }, uForca: { value: 1 }, uC: { value: new Color('#ffd98a') }, uD: { value: new Color('#ffffff') } };
  const usados: { dispose(): void }[] = [mat, reflexo], grupos: Group[] = [], ponto = new Vector3();
  const malha = <M extends Material>(g: BufferGeometry, m: M, ordem = 0) => { const no = new Mesh(g, m); no.renderOrder = ordem; usados.push(g, m); return no; };

  const noite = malha(new PlaneGeometry(2, 2), new ShaderMaterial({ vertexShader: CEU_V, fragmentShader: NOITE_F, uniforms: u, blending: NoBlending, depthWrite: false, depthTest: false }), -10); noite.frustumCulled = false; cena.add(noite);
  const pe = malha(new PlaneGeometry(2, 2), new ShaderMaterial({ vertexShader: PE_V, fragmentShader: PE_F, uniforms: { uFaixa: { value: 0 } }, blending: CustomBlending, blendSrc: ZeroFactor, blendDst: SrcAlphaFactor, transparent: true, depthWrite: false, depthTest: false }), 99); pe.frustumCulled = false; cena.add(pe);
  { const n = 320, dados = new Float32Array(n * 4); for (let i = 0; i < n; i++) dados.set([sorte(i), .12 + .88 * sorte(i + 300), sorte(i + 600), sorte(i + 900)], i * 4); const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aE', new BufferAttribute(dados, 4)); const m = new ShaderMaterial({ vertexShader: ESTRELA_V, fragmentShader: ESTRELA_F, uniforms: u, transparent: true, depthWrite: false, blending: AdditiveBlending }), no = new Points(g, m); no.frustumCulled = false; no.renderOrder = -9; usados.push(g, m); cena.add(no); }

  // A Lua: um quadrado virado para nós, no meio do anel. A parte de trás do anel passa por trás dela.
  let ultimo: Parameters<AmpulhetaEmCena['desenhar']> | null = null, tela = { largura: 1, altura: 1, palco: { x: 0, y: 0, largura: 1, altura: 1 } };
  const repintar = () => { if (ultimo?.[0] === 0) viva.desenhar(...ultimo); };
  const pele = criarPeleDaLua(repintar), lua = new Mesh(new PlaneGeometry(2.08, 2.08), pele.material); lua.renderOrder = 3; cena.add(lua); usados.push(lua.geometry, { dispose: pele.soltar });
  const halo = malha(new PlaneGeometry(4.8, 4.8), new ShaderMaterial({ vertexShader: BRILHO_V, fragmentShader: HALO_F, uniforms: { uC: { value: new Color('#a9c4ff') }, uForca: { value: 0 }, uChao: { value: 1 }, uLado: u.uLado }, transparent: true, depthWrite: false, blending: AdditiveBlending }), -5); halo.position.z = -.6; cena.add(halo);

  // O anel.
  const anel = new Group(); cena.add(anel);
  const corpo = new Bancada()
    .por('latao', torno([[DENTRO, -.045], [FORA, -.045], [FORA, .012], [DENTRO, .012], [DENTRO, -.045]], 160))
    .por('ouro', torno([[DENTRO - .012, -.05], [DENTRO + .022, -.05], [DENTRO + .022, .02], [DENTRO + .012, .034], [DENTRO - .004, .034], [DENTRO - .012, .024], [DENTRO - .012, -.05]], 160))
    .por('ouro', torno([[FORA - .02, -.05], [FORA + .01, -.05], [FORA + .01, .024], [FORA + .002, .034], [FORA - .012, .034], [FORA - .02, .02], [FORA - .02, -.05]], 160));
  const esmaltado = criarEsmalte(116, (c, w, h, sul) => gravar(c, w, h, sul)); usados.push(esmaltado); esmaltado.pintar(true);
  anel.add(malha(coroa(DENTRO + .015, FORA - .015, .0135, .0135), esmaltado.material));
  // As quatro fases, esmaltadas, cada uma no seu engaste.
  const vidros = document.createElement('canvas'); vidros.width = 512; vidros.height = 128; const esmaltes = new CanvasTexture(vidros); esmaltes.colorSpace = SRGBColorSpace; esmaltes.anisotropy = 8; usados.push(esmaltes);
  const pintarFases = (sul: boolean) => { const c = vidros.getContext('2d')!; c.clearRect(0, 0, 512, 128); for (let i = 0; i < 4; i++) esmalte(c, i * 128, 128, i, (i === 1 ? 1 : -1) * (sul ? -1 : 1)); esmaltes.needsUpdate = true; };
  pintarFases(true);
  const joias = FASES.map((_, i) => { const g = new CircleGeometry(.098, 40).rotateX(-Math.PI / 2), uv = g.getAttribute('uv') as BufferAttribute; for (let k = 0; k < uv.count; k++) uv.setX(k, (uv.getX(k) + i) / 4); const m = new MeshPhysicalMaterial({ map: esmaltes, roughness: .2, clearcoat: 1, clearcoatRoughness: .08, emissiveMap: esmaltes, emissive: new Color('#dfe8ff'), emissiveIntensity: .35 }), no = malha(g, m); no.position.y = .05; anel.add(no); return { no, m, luz: 0 }; });
  const engastes = FASES.map(() => { const b = new Bancada().por('ouro', torno([[.09, 0], [.125, 0], [.128, .03], [.118, .052], [.104, .056], [.099, .046], [.099, 0]], 40)); for (let k = 0; k < 4; k++) b.por('ouro', bola(.017), { em: [Math.sin(k / 4 * VOLTA + .785) * .128, .03, Math.cos(k / 4 * VOLTA + .785) * .128] }); const g = b.montar(mat); anel.add(g); grupos.push(g); return g; });
  { const g = corpo.montar(mat); anel.add(g); grupos.push(g); }
  // A roda dentada gira com o Sol.
  const roda = new Group(); anel.add(roda);
  { const b = new Bancada().por('latao', torno([[FORA + .02, -.034], [RODA + .035, -.034], [RODA + .035, .004], [FORA + .02, .004], [FORA + .02, -.034]], 160)).por('ouro', aro(RODA + .004, .008, 160), { giro: [Math.PI / 2, 0, 0], em: [0, .006, 0] }); const dentes: BufferGeometry[] = []; for (let i = 0; i < 90; i++) { const a = i / 90 * VOLTA; dentes.push(por(por(bloco(.052, .036, .05, .007), { em: [0, -.015, RODA + .056] }), { giro: [0, a, 0] })); } b.por('latao', mergeGeometries(dentes)); dentes.forEach(g => g.dispose()); const g = b.montar(mat); roda.add(g); grupos.push(g); }
  const sol = new Group(), ouroSol = new MeshStandardMaterial({ color: '#ffd68a', metalness: .85, roughness: .28, emissive: new Color('#ff9226'), emissiveIntensity: .34 });
  { const raios: BufferGeometry[] = []; for (let i = 0; i < 16; i++) { const longo = i % 2 === 0, c = longo ? .088 : .058, g = torno([[.024, 0], [.0001, c]], 4); g.deleteAttribute('uv'); raios.push(por(por(g, { giro: [Math.PI / 2, 0, 0], em: [0, 0, .078] }), { giro: [0, i / 16 * VOLTA, 0] })); } const g = mergeGeometries(raios)!; raios.forEach(r => r.dispose()); sol.add(malha(g, ouroSol)); const disco = bola(.086); disco.scale(1, .62, 1); sol.add(malha(disco, ouroSol)); }
  sol.position.y = .055; anel.add(sol);
  const clarao = malha(new PlaneGeometry(1.5, 1.5), new ShaderMaterial({ vertexShader: BRILHO_V, fragmentShader: SOL_F, uniforms: { uT: u.uT, uForca: { value: 1 } }, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending }), 8); cena.add(clarao);
  const lume = new PointLight('#ffc987', 1.3, 1.6, 1.4), prata = new PointLight('#bcd2ff', 0, 2.6, 1.2), chave = new DirectionalLight('#fff1dd', .95); chave.position.set(-3, 5, 5); sol.add(lume); lume.position.y = .3; cena.add(prata, chave);
  const faiscas = (() => { const n = 60, g = new BufferGeometry(), m = new ShaderMaterial({ vertexShader: FAISCA_V, fragmentShader: PONTO_F, uniforms: u, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending }); g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aG', new BufferAttribute(sorteados(n, 41), 4)); const no = new Points(g, m); no.frustumCulled = false; no.renderOrder = 9; no.scale.setScalar(.5); usados.push(g, m); cena.add(no); return no; })();

  let ladoSul: boolean | null = null, fonte = false, nasceu = 0, quarto = -1, nitidez = 1, leve = false, soma = 0, vezes = 0, partida = 0, vista: VistaDaLua | null = null, visto = NaN, zoom = 0, porRaio = 1, cresce = 1.6, nomeado: HTMLElement | null = null, onde = '';
  const arrumar = (sul: boolean) => {
    ladoSul = sul; visto = NaN; esmaltado.pintar(sul); pintarFases(sul); // O disco vira junto: a pele se refaz mesmo com a data parada.
    FASES.forEach((_, i) => { const e = i / 4 * VOLTA, x = Math.sin(e) * (sul ? -1 : 1) * ENGASTE, z = -Math.cos(e) * ENGASTE; joias[i].no.position.set(x, .05, z); engastes[i].position.set(x, .004, z); });
  };
  /** A nitidez de verdade; a luz em volta da Lua some no pé da tela, junto com o céu. */
  const afinar = () => { const n = leve ? Math.min(1.4, nitidez) : nitidez; renderer.setPixelRatio(n); renderer.setSize(tela.largura, tela.altura, false); halo.material.uniforms.uChao.value = u.uPe.value * tela.altura * n; };
  const viva: AmpulhetaEmCena = {
    medir: (largura, altura, densidade, palco) => {
      nitidez = densidade; tela = { largura, altura, palco }; cresce = quantoCresce(palco.largura, palco.altura);
      const escala = porRaio = escalaDaLua(palco.largura, palco.altura), longe = altura / escala / 2 / Math.tan(camera.fov * Math.PI / 360); camera.aspect = largura / altura; camera.setViewOffset(largura, altura, largura / 2 - (palco.x + palco.largura / 2), altura / 2 - (palco.y + palco.altura / 2), largura, altura);
      camera.position.set(0, 0, longe); u.uNitidez.value = densidade; u.uPx.value = altura * densidade / (2 * Math.tan(camera.fov * Math.PI / 360)); u.uLargo.value = largura / altura;
      const alto = altura - Math.max(0, palco.y - 6); u.uEscala.value = altura / alto; u.uPe.value = .2 * alto / altura; pe.material.uniforms.uFaixa.value = 2 * PE / altura; (u.uCentro.value as Float32Array).set([(palco.x + palco.largura / 2) / alto, (altura - palco.y - palco.altura / 2) / alto]); afinar();
    },
    virar: aoChegar => { aoChegar?.(); },
    rajada: quanto => { u.uForca.value = quanto; u.uIdade.value = 0; },
    desenhar: (dt, giro, estado) => {
      const dela = estado.ceu; if (!dela) return; ultimo = [dt, giro, estado]; const seco = dt === 0, v = dela.viagem.current; u.uT.value += dt; u.uIdade.value += dt; const t = u.uT.value;
      if (!fonte) { fonte = true; void document.fonts?.load('700 60px Cinzel').then(() => { if (ladoSul !== null) { esmaltado.pintar(ladoSul); repintar(); } }, () => {}); }
      if (dela.sul !== ladoSul) arrumar(dela.sul);
      if (!leve && dt && dt < .05) { soma += dt; if (++vezes === 60) { if (soma / vezes > 1 / 42) { leve = true; afinar(); } vezes = soma = 0; } }
      // Na chegada, o Sol percorre o ciclo desde a Lua Nova até hoje. Depois, segue o dedo; longe demais, pula ciclos inteiros, que na roda são a mesma volta.
      if (seco) { v.agora = v.alvo; nasceu = 1; }
      else if (nasceu < 1) { if (!nasceu) { const inteira = vistaDaLua(new Date(v.alvo)).volta / VOLTA; partida = v.alvo - Math.max(.1, inteira) * CICLO; } nasceu = v.puxando ? 1 : Math.min(1, nasceu + dt / 2.3); v.agora = partida + (v.alvo - partida) * (1 - (1 - nasceu) ** 3); }
      else { const falta = v.alvo - v.agora, voltas = Math.trunc(falta / CICLO); if (Math.abs(falta) > CICLO * 1.35) v.agora += voltas * CICLO; const passo = (v.alvo - v.agora) * (1 - Math.exp(-dt * (v.puxando ? 20 : 3.6))), teto = CICLO * dt * .62; v.agora += v.puxando ? passo : Math.max(-teto, Math.min(teto, passo)); }
      if (v.agora !== visto) { visto = v.agora; vista = vistaDaLua(new Date(v.agora)); pele.ajustar(vista.sol, vista.face, dela.sul ? Math.PI : 0); }
      if (!vista) return;
      const lado = dela.sul ? -1 : 1, e = vista.volta, claro = vista.acesa, x = Math.sin(e) * lado, z = -Math.cos(e), chega = seco ? 1 : suave(nasceu * 1.4);
      const [sx, sy] = [vista.sol[0] * lado, vista.sol[1] * lado]; (u.uLado.value as Float32Array).set([sx, sy]); u.uClara.value = claro; halo.material.uniforms.uForca.value = (.1 + claro * .62) * chega; 
      const querPerto = dela.perto ? 1 : 0; zoom = seco || Math.abs(querPerto - zoom) < .001 ? querPerto : zoom + (querPerto - zoom) * (1 - Math.exp(-dt * 5.5)); const vem = 1 + (cresce - 1) * zoom, raio = vista.tamanho * .95 * (.9 + .1 * chega) * vem; lua.scale.setScalar(raio); halo.scale.setScalar(vem);
      anel.rotation.set(INCLINA + (seco ? 0 : Math.sin(t * .31) * .022) - (1 - chega) * .5, 0, (seco ? 0 : Math.sin(t * .23) * .02)); anel.scale.setScalar((.8 + .2 * chega) * (1 + 2.6 * zoom * zoom)); anel.visible = clarao.visible = zoom < .97;
      esmaltado.acender(0, e / VOLTA); roda.rotation.y = -Math.atan2(x, -z); sol.position.set(x * RODA, .055, z * RODA); sol.rotation.y = seco ? 0 : t * .12; ouroSol.emissiveIntensity = seco ? .34 : .34 + Math.sin(t * 1.6) * .06;
      prata.position.set(sx * 1.15, sy * 1.15, .55); prata.intensity = claro * 2.6; anel.updateMatrixWorld(true); sol.getWorldPosition(ponto); clarao.position.copy(ponto); clarao.position.z += .02; clarao.material.uniforms.uForca.value = (ponto.z < -.2 && Math.hypot(ponto.x, ponto.y) < 1.05 ? .4 : .8) * chega;
      const perto = (Math.round(e / VOLTA * 4) % 4 + 4) % 4, falta = Math.abs(((e / VOLTA * 4 - Math.round(e / VOLTA * 4)))) * 90, aceso = falta < 7 ? 1 - falta / 7 : 0;
      joias.forEach((joia, i) => { const quer = i === perto ? aceso : 0; joia.luz = seco ? quer : joia.luz + (quer - joia.luz) * (1 - Math.exp(-dt * 6)); joia.m.emissiveIntensity = .3 + joia.luz * .42; });
      // Passou por uma das quatro fases: ela solta faíscas.
      if (aceso > .75) { if (quarto !== perto && !seco && nasceu >= 1) { u.uForca.value = .55; u.uIdade.value = 0; } quarto = perto; } else if (aceso === 0) quarto = -1;
      joias[Math.max(0, quarto < 0 ? perto : quarto)].no.getWorldPosition(faiscas.position); faiscas.visible = u.uIdade.value < 1.8;
      renderer.render(cena, camera);
      // Os nomes seguem a Lua: o lugar de cada um no disco deste dia e a luz que chega nele.
      const nomes = dela.nomes?.current; if (nomes) { const chave = `${visto} ${(raio * porRaio).toFixed(1)} ${lado}`; if (nomes !== nomeado || chave !== onde) { nomeado = nomes; onde = chave; nomes.style.setProperty('--lua-raio', `${(raio * porRaio).toFixed(1)}px`); for (const nome of nomes.querySelectorAll<HTMLElement>('[data-id]')) { const lugar = LUGARES_DA_LUA.find(({ id }) => id === nome.dataset.id); if (!lugar) continue; const { x, y, luz } = noDisco(lugar, vista, dela.sul); nome.style.setProperty('--x', x.toFixed(4)); nome.style.setProperty('--y', y.toFixed(4)); nome.toggleAttribute('data-noite', luz < .02); } } }
      const noPalco = (no: { getWorldPosition(v: Vector3): Vector3 }) => { no.getWorldPosition(ponto).project(camera); return { x: (ponto.x + 1) / 2 * tela.largura - tela.palco.x, y: (1 - ponto.y) / 2 * tela.altura - tela.palco.y }; };
      FASES.forEach((nome, i) => { dela.lugares.current[nome] = noPalco(joias[i].no); }); const la = dela.lugares.current.sol = noPalco(sol), alca = dela.alca.current; if (alca) { const { largura, altura } = tela.palco; alca.style.translate = `${Math.min(largura - 28, Math.max(28, la.x)).toFixed(1)}px ${Math.min(altura - 28, Math.max(28, la.y)).toFixed(1)}px`; alca.toggleAttribute('data-longe', zoom > .5); }
    },
    soltar: () => { grupos.forEach(soltar); usados.forEach(item => item.dispose()); renderer.dispose(); renderer.forceContextLoss(); },
  };
  return viva;
}
