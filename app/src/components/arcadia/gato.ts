/** O gato da ilha: a cabeça e as patas, para espiar da borda de alguma coisa. Olha em volta, pisca e cochila. */
import { ConeGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry, type BufferGeometry, type Material } from 'three';
import { fio } from '@/components/reliquias/oficina';
import { suave } from '@/components/foco/cena-comum';
import { Monte, pintada } from './ilha-pecas';

const PELO = '#e39a4c', CLARO = '#f7ead2';

/** `tinta` pinta por vértice; o que ele cria entra em `usados`, para quem chama soltar. */
export function criarGato(tinta: Material, usados: { dispose(): void }[]) {
  const no = new Group(), cabeca = new Group(), olhos = new Group(), patas = new Monte(), cara = new Monte();
  const malha = (g: BufferGeometry, m: Material, dono: Group) => { const nova = new Mesh(g, m); dono.add(nova); usados.push(g); return nova; };
  cara.por(pintada(new SphereGeometry(.082, 26, 20), PELO, .1), { escala: [1.1, .94, .96] }).por(pintada(new SphereGeometry(.036, 16, 12), CLARO, .03), { escala: [1.25, .8, .9], em: [0, -.024, .06] }).por(pintada(new SphereGeometry(.0095, 10, 8), '#8a3d3a', 0), { em: [0, -.008, .094] });
  for (const l of [-1, 1]) {
    cara.por(pintada(new ConeGeometry(.033, .062, 4), PELO, .05), { giro: [-.1, 0, l * -.3], em: [l * .052, .082, 0] }).por(pintada(new ConeGeometry(.018, .038, 4), '#e8a99a', 0), { giro: [.05, 0, l * -.3], em: [l * .051, .08, .015] });
    patas.por(pintada(new SphereGeometry(.03, 16, 12), CLARO, .03), { escala: [1, .85, 1.3], em: [l * .05, 0, 0] });
    const pupila = new MeshStandardMaterial({ color: '#20140c', roughness: .12 }), olho = malha(new SphereGeometry(.0145, 12, 10), pupila, olhos); usados.push(pupila); olho.position.set(l * .034, .014, .07);
  }
  for (const i of [-1, 0, 1]) cara.por(pintada(fio([[i * .02, .078, .03], [i * .016, .06, .056]], .0045, 5, false, 5), '#b56a28', 0));
  malha(cara.fechar(), tinta, cabeca); cabeca.add(olhos); no.add(cabeca); malha(patas.fechar(), tinta, no).position.set(0, -.062, .088);
  /** `sono` de 0 a 1; `alto` é o quanto ele olha para cima. */
  const mover = (t: number, sono: number, alto: number, parada: boolean) => {
    const pisca = !parada && t % 3.7 < .13 ? .1 : 1, vento = parada ? 0 : 1; olhos.scale.y = Math.max(.1, pisca * (1 - sono * .92));
    cabeca.rotation.set(-.1 - alto * .3 * (1 - sono) + sono * .34, (suave(Math.sin(t * .43) * 2 + .5) - .5) * 1.1 * (1 - sono), Math.sin(t * .6) * .06 * vento + sono * .22); cabeca.position.y = Math.sin(t * 1.6) * .003 * vento - sono * .022;
  };
  return { no, mover };
}
