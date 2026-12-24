/**
 * A árvore da ilha, feita por código: a madeira, as moitas da copa e a folhagem. As folhas são cartas: cada uma é um raminho desenhado, virado para quem olha e
 * iluminado como a superfície da moita, então a copa se lê cheia e redonda. É uma macieira: flor, folha, maçã, folha seca e galho nu.
 */
import { BufferAttribute, BufferGeometry, CanvasTexture, IcosahedronGeometry, SphereGeometry, Vector3 } from 'three';
import { Monte, VOLTA, pintada, ruido } from '@/components/arcadia/ilha-pecas';
import { sorte } from '@/components/reliquias/oficina';
import { INCLINA } from './estacoes-medidas';
import { ARVORE, relevo } from './estacoes-pecas';

type P3 = readonly [number, number, number];
/** O meio e o raio. */
type Moita = readonly [number, number, number, number];

/** Um galho que afina: uma curva por três pontos. */
function galho(p: Vector3, q: Vector3, s: Vector3, r0: number, r1: number, lados = 7, passos = 7): BufferGeometry {
  const pos: number[] = [], indice: number[] = [], t = new Vector3(), u = new Vector3(), v = new Vector3(), c = new Vector3();
  for (let i = 0; i <= passos; i++) {
    const f = i / passos, g = 1 - f; c.set(0, 0, 0).addScaledVector(p, g * g).addScaledVector(q, 2 * g * f).addScaledVector(s, f * f); t.copy(q).sub(p).multiplyScalar(g).addScaledVector(v.copy(s).sub(q), f).normalize();
    u.set(Math.abs(t.z) > .8 ? 1 : 0, 0, Math.abs(t.z) > .8 ? 0 : 1).cross(t).normalize(); v.crossVectors(t, u);
    for (let k = 0; k < lados; k++) { const a = k / lados * VOLTA, r = (r0 + (r1 - r0) * f) * (1 + (ruido(c.x * 30 + k * 2.3, c.y * 16 + 9) - .5) * .4); pos.push(c.x + (u.x * Math.cos(a) + v.x * Math.sin(a)) * r, c.y + (u.y * Math.cos(a) + v.y * Math.sin(a)) * r, c.z + (u.z * Math.cos(a) + v.z * Math.sin(a)) * r); }
    if (i < passos) for (let k = 0; k < lados; k++) { const a = i * lados + k, b = i * lados + (k + 1) % lados; indice.push(a, b, a + lados, b, b + lados, a + lados); }
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setIndex(indice); g.computeVertexNormals(); return g;
}

/** As moitas, a partir do pé da árvore: juntas fazem uma copa larga e redonda, com duas pontas que passam por cima do balanço e da lanterna. */
const MOITAS: readonly Moita[] = [
  [.02, 1.2, -.05, .22], [-.21, 1.13, .04, .2], [.23, 1.12, .02, .2], [-.03, 1.07, -.25, .2], [.02, 1.05, .2, .21], [-.42, .98, .0, .205], [.42, .97, -.03, .2],
  [-.24, .94, .25, .2], [.25, .92, .27, .195], [-.27, .95, -.28, .2], [.28, .94, -.28, .195], [.01, .88, .33, .18], [-.61, .82, .06, .16], [.6, .83, .02, .15], [-.45, .8, .22, .155], [.45, .79, .2, .15], [-.46, .8, -.24, .16], [.46, .79, -.24, .155], [0, .84, -.42, .17],
];

export interface Arvore { madeira: BufferGeometry; moitas: readonly Moita[]; /** Dois galhos fortes: o do balanço e o da lanterna. */ balanco: P3; lanterna: P3 }
export function arvore(): Arvore {
  const m = new Monte(), y0 = relevo(ARVORE.x, ARVORE.z), aqui = (x: number, y: number, z: number) => new Vector3(ARVORE.x + x, y0 + y, ARVORE.z + z), moitas = MOITAS.map(([x, y, z, r]): Moita => [ARVORE.x + x, y0 + y, ARVORE.z + z, r]); let s = 40;
  const casca = (g: BufferGeometry, claro = false) => m.por(pintada(g, claro ? '#6f5644' : '#5d4636', .22, .12)), na = (p: Vector3, q: Vector3, r: Vector3, f: number) => new Vector3().addScaledVector(p, (1 - f) ** 2).addScaledVector(q, 2 * f * (1 - f)).addScaledVector(r, f * f);
  // Raízes, tronco em S e a flecha.
  for (let i = 0; i < 7; i++) { const a = i / 7 * VOLTA + sorte(i + 3) * .5, l = .17 + sorte(i + 8) * .1, x = Math.sin(a), z = Math.cos(a); casca(galho(aqui(x * .03, .13, z * .03), aqui(x * .08, .03, z * .08), new Vector3(ARVORE.x + x * l, relevo(ARVORE.x + x * l, ARVORE.z + z * l) - .012, ARVORE.z + z * l), .042, .008, 6, 5)); }
  casca(galho(aqui(0, -.04, 0), aqui(.075, .2, .02), aqui(-.01, .4, .01), .098, .066, 10, 9)); casca(galho(aqui(-.01, .39, .01), aqui(-.06, .55, .01), aqui(.02, .74, -.02), .067, .04, 9, 7)); casca(galho(aqui(.02, .73, -.02), aqui(.0, .86, -.02), aqui(.03, 1.02, -.03), .04, .014, 7, 6));
  // Os galhos fortes saem para o lado e se erguem para a luz.
  const nos = [aqui(.02, .74, -.02), aqui(.01, .87, -.02), aqui(.03, 1, -.03)], fortes: [number, number, number, number][] = [[-1.62, .42, .5, .43], [1.35, .45, .47, .47], [.5, .62, .4, .56], [-.75, .66, .4, .6], [2.7, .6, .42, .54], [-2.55, .6, .42, .5]];
  for (const [az, el, l, h] of fortes) { const de = aqui(-.02, h, .01), dir = new Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)), meio = de.clone().addScaledVector(dir, l * .5), fim = de.clone().addScaledVector(dir, l); fim.y += l * .16; meio.y -= l * .03; casca(galho(de, meio, fim, .038, .016)); for (const f of [.42, .7, 1]) nos.push(na(de, meio, fim, f)); }
  // Para cada moita sobe um galho da madeira mais próxima, e dele se abrem os raminhos.
  const centro = aqui(0, .86, 0);
  for (const [x, y, z, r] of moitas) {
    const fim = new Vector3(x, y, z), custo = (no: Vector3) => no.distanceTo(fim) + Math.max(0, no.y - fim.y + .07) * 3, de = nos.reduce((perto, no) => custo(no) < custo(perto) ? no : perto), meio = de.clone().lerp(fim, .55).add(new Vector3((sorte(++s) - .5) * .06, -.025, (sorte(++s) - .5) * .06)), fora = fim.clone().sub(centro).normalize(); casca(galho(de, meio, fim, .017, .0075, 5, 5), true);
    for (let k = 0; k < 9; k++) {
      const no = na(de, meio, fim, .4 + k * .075), para = new Vector3(sorte(++s) - .5, sorte(++s) - .3, sorte(++s) - .5).normalize().addScaledVector(fora, .7).normalize(), l = r * (.75 + sorte(++s) * .55), ate = no.clone().addScaledVector(para, l), dobra = no.clone().lerp(ate, .5).add(new Vector3(0, -.012, 0)); ate.y += l * .14; casca(galho(no, dobra, ate, .0062, .0018, 3, 3), true);
      for (const lado of [-1, 1]) { const daqui = na(no, dobra, ate, .55), vai = para.clone().add(new Vector3(sorte(++s) - .5, sorte(++s) * .5, sorte(++s) - .5).multiplyScalar(1.7 * lado)).normalize(), fio = daqui.clone().addScaledVector(vai, l * .42); casca(galho(daqui, daqui.clone().lerp(fio, .5), fio, .0034, .0012, 3, 1), true); }
    }
  }
  const emCima = (k: number, f: number): P3 => { const [az, el, l, h] = fortes[k]; return [ARVORE.x - .02 + Math.sin(az) * Math.cos(el) * l * f, y0 + h + Math.sin(el) * l * f + l * .16 * f * f - .012, ARVORE.z + .01 + Math.cos(az) * Math.cos(el) * l * f]; };
  return { madeira: m.fechar(), moitas, balanco: emCima(0, .74), lanterna: emCima(1, .82) };
}

const OLHAR = new Vector3(0, Math.sin(INCLINA), Math.cos(INCLINA));
/** Uma direção por vez, espalhada por igual numa esfera. */
const espalhar = (i: number, quantas: number, gira: number, para: Vector3) => { const h = 1 - (i + .5) / quantas * 2, r = Math.sqrt(1 - h * h), v = i * 2.39996 + gira; return para.set(Math.cos(v) * r, h, Math.sin(v) * r); };

/**
 * As cartas da folhagem: `position` é onde cada uma está presa, `aQ` leva até o canto dela, `uv` é o lugar no desenho e `aS` traz a sorte (hora de mudar, cor, tamanho)
 * e quanto ela está para fora da copa. O material decide, pela estação, se ela é flor, folha ou folha seca.
 */
export function folhagem(moitas: Arvore['moitas']): BufferGeometry {
  const pos: number[] = [], canto: number[] = [], nor: number[] = [], dado: number[] = [], uv: number[] = [], indice: number[] = [], centro = new Vector3(), dir = new Vector3(), n = new Vector3(), a = new Vector3(), b = new Vector3(), fora = new Vector3(); let s = 700;
  for (const [x, y, z] of moitas) centro.add(new Vector3(x, y, z)); centro.divideScalar(moitas.length); centro.y -= .1;
  const carta = (p: P3, meia: number, borda: number) => {
    n.copy(OLHAR).addScaledVector(dir, .45).add(new Vector3(sorte(++s) - .5, sorte(++s) - .5, sorte(++s) - .5).multiplyScalar(.5)).normalize(); a.set(0, 1, 0).cross(n).normalize(); b.crossVectors(n, a); const g = (sorte(++s) - .5) * 2.4, c = Math.cos(g) * meia, q = Math.sin(g) * meia, k = pos.length / 3, sorteio = [sorte(++s), sorte(++s), sorte(++s)];
    // A luz vem da superfície da moita e da copa inteira, não da carta.
    fora.set((p[0] - centro.x) / .62, (p[1] - centro.y) / .42, (p[2] - centro.z) / .5); const longe = Math.min(1, fora.length()); fora.normalize().multiplyScalar(.75).addScaledVector(dir, .7).normalize();
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(...p); canto.push(a.x * (u * c - v * q) + b.x * (u * q + v * c), a.y * (u * c - v * q) + b.y * (u * q + v * c), a.z * (u * c - v * q) + b.z * (u * q + v * c)); nor.push(fora.x, fora.y, fora.z); uv.push((u + 1) / 2, (v + 1) / 2); dado.push(...sorteio, borda * (.35 + .65 * longe)); }
    indice.push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  for (const [x, y, z, r] of moitas) {
    const quantas = Math.round(34 * (r / .2) ** 2), gira = sorte(++s) * VOLTA;
    // De dentro para fora: o que fica atrás da moita não se vê, e as pontas soltas quebram o contorno.
    for (let i = 0; i < quantas; i++) { espalhar(i, quantas, gira, dir); if (dir.dot(OLHAR) < -.35) continue; const d = r * (.66 + sorte(++s) * .28); carta([x + dir.x * d, y + dir.y * d, z + dir.z * d], r * (.42 + sorte(++s) * .14), .3 + .7 * Math.max(0, Math.min(1, dir.y * .75 + .42))); }
    for (let i = 0; i < 9; i++) { espalhar(i, 9, gira + 1.3, dir); if (dir.dot(OLHAR) < -.2) continue; const d = r * (1.0 + sorte(++s) * .16); carta([x + dir.x * d, y + dir.y * d, z + dir.z * d], r * (.2 + sorte(++s) * .1), 1); }
  }
  const g = new BufferGeometry(); for (const [nome, lista, por] of [['position', pos, 3], ['aQ', canto, 3], ['normal', nor, 3], ['uv', uv, 2], ['aS', dado, 4]] as const) g.setAttribute(nome, new BufferAttribute(new Float32Array(lista), por)); g.setIndex(indice); return g;
}

/** Esferas presas a um ponto (`aC`), para encolherem no lugar; `aS` é a sorte de cada uma. Servem ao miolo escuro das moitas e às maçãs. */
function presas(esferas: readonly (readonly [Vector3, number, number])[], forma: (raio: number) => BufferGeometry): BufferGeometry {
  const pos: number[] = [], nor: number[] = [], meio: number[] = [], dado: number[] = [];
  for (const [c, raio, sorteio] of esferas) { const f = forma(raio), solta = f.index ? f.toNonIndexed() : f, p = solta.getAttribute('position'), n = solta.getAttribute('normal'); for (let i = 0; i < p.count; i++) { pos.push(p.getX(i) + c.x, p.getY(i) + c.y, p.getZ(i) + c.z); nor.push(n.getX(i), n.getY(i), n.getZ(i)); meio.push(c.x, c.y, c.z); dado.push(sorteio); } f.dispose(); if (solta !== f) solta.dispose(); }
  const g = new BufferGeometry(); for (const [nome, lista, por] of [['position', pos, 3], ['normal', nor, 3], ['aC', meio, 3], ['aS', dado, 1]] as const) g.setAttribute(nome, new BufferAttribute(new Float32Array(lista), por)); return g;
}
/** A massa escura por dentro de cada moita: é ela que não deixa ver o céu através da copa. */
export const miolo = (moitas: Arvore['moitas']) => presas(moitas.map(([x, y, z, r], i) => [new Vector3(x, y, z), r * .66, sorte(i + 11)] as const), raio => new IcosahedronGeometry(raio, 2));
/** As maçãs, na face da copa que se vê. */
export const macas = (moitas: Arvore['moitas']) => presas([4, 7, 8, 11, 14, 15, 5, 6, 1, 13, 12].map((k, i) => { const [x, y, z, r] = moitas[k], d = OLHAR.clone().multiplyScalar(.8).add(new Vector3((sorte(i + 5) - .5) * 1.1, -.35 + (sorte(i + 21) - .5) * .5, .1)).normalize(); return [new Vector3(x + d.x * r, y + d.y * r, z + d.z * r), .027 + sorte(i + 33) * .006, sorte(i + 47)] as const; }), raio => new SphereGeometry(raio, 14, 10));

/** O desenho das cartas: à esquerda, um buquê; à direita, um raminho de folhas. O vermelho é a luz, o verde é o tom e o azul é o miolo da flor. */
export function desenhoDaFolhagem(): CanvasTexture {
  const L = 256, tela = document.createElement('canvas'); tela.width = L * 2; tela.height = L; const c = tela.getContext('2d')!; let s = 300; const cor = (luz: number, tom: number, dentro = 0) => `rgb(${[luz, tom, dentro].map(v => Math.round(Math.min(1, v) * 255)).join(' ')})`;
  // De fora para dentro: as flores e as folhas da frente ficam no meio.
  for (let i = 27; i >= 0; i--) {
    const a = i * 2.4, r = Math.sqrt(i / 27) * L * .37, q = L * (.082 + sorte(++s) * .034), gira = sorte(++s) * VOLTA, luz = .74 + .26 * sorte(++s), tom = sorte(++s); c.save(); c.translate(L / 2 + Math.cos(a) * r, L / 2 + Math.sin(a) * r); c.rotate(gira);
    for (let k = 0; k < 5; k++) { c.rotate(VOLTA / 5); const g = c.createLinearGradient(q * .1, 0, q * 1.05, 0); g.addColorStop(0, cor(luz * .62, tom)); g.addColorStop(.55, cor(luz * .95, tom)); g.addColorStop(1, cor(luz, tom)); c.fillStyle = g; c.beginPath(); c.ellipse(q * .56, 0, q * .5, q * .4, 0, 0, VOLTA); c.fill(); }
    c.fillStyle = cor(.95, tom, 1); c.beginPath(); c.arc(0, 0, q * .2, 0, VOLTA); c.fill(); c.restore();
  }
  for (let i = 71; i >= 0; i--) {
    const a = i * 2.4, r = Math.sqrt(i / 71) * L * .345, longa = L * (.115 + sorte(++s) * .035), larga = longa * .31, luz = (.6 + .4 * sorte(++s)) * (1 - i / 71 * .2), tom = sorte(++s); c.save(); c.translate(L * 1.5 + Math.cos(a) * r, L / 2 + Math.sin(a) * r); c.rotate(a + (sorte(++s) - .5) * 1.7);
    const g = c.createLinearGradient(0, -larga, 0, larga); g.addColorStop(0, cor(luz, tom)); g.addColorStop(.49, cor(luz * .9, tom)); g.addColorStop(.51, cor(luz * .7, tom)); g.addColorStop(1, cor(luz * .8, tom)); c.fillStyle = g;
    c.beginPath(); c.moveTo(-longa * .12, 0); c.bezierCurveTo(longa * .2, -larga * 1.25, longa * .7, -larga * 1.05, longa * .95, 0); c.bezierCurveTo(longa * .7, larga * 1.05, longa * .2, larga * 1.25, -longa * .12, 0); c.fill(); c.restore();
  }
  // Com a cor já multiplicada pela transparência, a borda das folhas não escurece ao encolher.
  const textura = new CanvasTexture(tela); textura.premultiplyAlpha = true; textura.anisotropy = 4; return textura;
}
