/** A cesta de vime com o pano xadrez, e como as peças se empilham dentro dela. */
import { BufferAttribute, BufferGeometry, Color, CylinderGeometry, Group, Mesh, type Material } from 'three';
import { fio, tornoMacio, type P2 } from '@/components/reliquias/oficina';
import { Monte, VOLTA, pintada } from '@/components/arcadia/ilha-pecas';
import { criarVime } from '@/components/arcadia/vime';

type Trio = readonly [number, number, number];
/** A pilha da cesta: um miolo e anéis, cada andar mais estreito. */
export function pilha(quantas: number): { em: Trio; tamanho: number }[] {
  const tamanho = Math.max(.29, .6 - quantas * .026), feitas: { em: Trio; tamanho: number }[] = []; let andar = 0;
  while (feitas.length < quantas) { const cabem = Math.min(quantas - feitas.length, [6, 6, 4, 2][Math.min(3, andar)]), raio = cabem === 1 ? 0 : (cabem === 2 ? .17 : .25) - andar * .03; for (let i = 0; i < cabem; i++) { const a = (i + andar * .5) / cabem * VOLTA + .5; feitas.push({ em: [Math.sin(a) * raio, .27 + andar * tamanho * .5, Math.cos(a) * raio * .92], tamanho }); } andar++; }
  return feitas;
}

/** `tinta` pinta por vértice; o que ela cria entra em `usados`, para quem chama soltar. */
export function criarCesta(tinta: Material, usados: { dispose(): void }[]): Group {
  const no = new Group(), malha = (g: BufferGeometry, m: Material, dono: Group) => { dono.add(new Mesh(g, m)); usados.push(g); };
  const vime = criarVime(30, 5, usados), corpo: readonly P2[] = [[.33, 0], [.37, .06], [.43, .24], [.5, .4]]; malha(tornoMacio(corpo, 60, 14), vime, no); malha(new CylinderGeometry(.34, .34, .02, 40).translate(0, .03, 0), vime, no);
  const tranca = new Monte(); for (const volta of [0, Math.PI]) { const p: Trio[] = []; for (let i = 0; i < 120; i++) { const a = i / 120 * VOLTA, t = a * 26 + volta; p.push([Math.cos(a) * (.5 + Math.cos(t) * .017), .405 + Math.sin(t) * .017, Math.sin(a) * (.5 + Math.cos(t) * .017)]); } tranca.por(pintada(fio(p, .019, 420, true, 6), volta ? '#d9a35c' : '#a06a30', .1)); const alca: Trio[] = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI, t = a * 13 + volta; alca.push([Math.cos(a) * .49 + Math.cos(t) * .016, .4 + Math.sin(a) * .62 + Math.sin(t) * .016, -.1 * Math.sin(a) + Math.sin(t) * .012]); } tranca.por(pintada(fio(alca, .02, 90, false, 7), volta ? '#d9a35c' : '#a06a30', .1)); }
  malha(tranca.fechar(), tinta, no);
  { const nu = 96, nv = 8, pos: number[] = [], cor: number[] = [], indice: number[] = [], azul = new Color('#2c5cc6'), creme = new Color('#f5ead2');
    for (let v = 0; v <= nv; v++) for (let i = 0; i <= nu; i++) { const a = i / nu * VOLTA, t = v / nv, onda = Math.sin(a * 12) * .016 * t + Math.sin(a * 5 + 1) * .02 * t, bico = Math.abs(((a * 6 / VOLTA) % 1) - .5) * 2; const r = t < .4 ? .44 + t * .2 : .535 + onda + (t - .4) * .03, y = t < .4 ? .3 + t * .33 : .437 - (t - .4) * (.12 + (1 - bico) * .22); pos.push(Math.cos(a) * r, y, Math.sin(a) * r); const xadrez = (Math.floor(i / 3) % 2 ? .5 : 0) + (v % 2 ? .5 : 0), c = creme.clone().lerp(azul, xadrez * .92); cor.push(c.r, c.g, c.b); }
    for (let v = 0; v < nv; v++) for (let i = 0; i < nu; i++) { const a = v * (nu + 1) + i; indice.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2); }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(cor), 3)); g.setIndex(indice); g.computeVertexNormals(); malha(g, tinta, no); }
  return no;
}
