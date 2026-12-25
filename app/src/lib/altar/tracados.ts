/**
 * De onde sai e para onde vai cada estrela da magia cerimonial (ADR-031, seção 31). Os pentagramas e os hexagramas são os do Liber O
 * (1909), conferidos nas figuras do original. As pontas ficam num círculo de raio 1, com o centro em 0,0 e o y para baixo, vistas por quem
 * traça. Puro.
 */
export type Ponto = readonly [number, number];
export type Modo = 'invocar' | 'banir';

const noCirculo = (graus: number): Ponto => [Math.sin(graus * Math.PI / 180), -Math.cos(graus * Math.PI / 180)];

export type PontaId = 'espirito' | 'ar' | 'agua' | 'terra' | 'fogo';
/** As cinco pontas e o elemento de cada uma. */
export const PONTAS: Readonly<Record<PontaId, Ponto>> = { espirito: noCirculo(0), agua: noCirculo(72), fogo: noCirculo(144), terra: noCirculo(216), ar: noCirculo(288) };
export type PoderId = 'terra' | 'ar' | 'agua' | 'fogo' | 'ativo' | 'passivo';

/** A linha única que faz a estrela. */
const LINHA: readonly PontaId[] = ['espirito', 'fogo', 'ar', 'agua', 'terra'];
/** O primeiro risco de quem invoca. Banir é o mesmo risco ao contrário. */
export const PRIMEIRO_RISCO: Readonly<Record<PoderId, readonly [PontaId, PontaId]>> = {
  terra: ['espirito', 'terra'], fogo: ['espirito', 'fogo'], ar: ['agua', 'ar'], agua: ['ar', 'agua'], ativo: ['fogo', 'ar'], passivo: ['terra', 'agua'],
};
/** As pontas na ordem em que a mão passa; a última é a primeira de novo. */
export function pontasDoPentagrama(poder: PoderId, modo: Modo): PontaId[] {
  const risco = PRIMEIRO_RISCO[poder], [de, ate] = modo === 'invocar' ? risco : [risco[1], risco[0]], inicio = LINHA.indexOf(de), passo = LINHA[(inicio + 1) % 5] === ate ? 1 : -1;
  return Array.from({ length: 6 }, (_, i) => LINHA[(inicio + passo * i + 10) % 5]);
}
export const pentagrama = (poder: PoderId, modo: Modo): Ponto[] => pontasDoPentagrama(poder, modo).map(ponta => PONTAS[ponta]);

export type PlanetaDaEstrela = 'saturno' | 'jupiter' | 'marte' | 'venus' | 'mercurio' | 'lua';
/** A ponta de cada planeta; o Sol é o centro, e por isso se faz com os seis. */
export const GRAUS_DO_PLANETA: Readonly<Record<PlanetaDaEstrela, number>> = { saturno: 0, jupiter: 60, venus: 120, lua: 180, mercurio: 240, marte: 300 };
const triangulo = (inicio: number, modo: Modo): Ponto[] => [0, 1, 2, 3].map(i => noCirculo(inicio + (modo === 'invocar' ? 120 : -120) * i));
/** Dois triângulos: o que tem a ponta do planeta e, depois, o que começa na ponta oposta. Invocar vai como o relógio; banir, ao contrário. */
export const hexagrama = (planeta: PlanetaDaEstrela, modo: Modo): Ponto[][] => [triangulo(GRAUS_DO_PLANETA[planeta], modo), triangulo(GRAUS_DO_PLANETA[planeta] + 180, modo)];

export type FormaDoHexagrama = 'fogo' | 'terra' | 'ar' | 'agua';
const mover = (pontos: readonly Ponto[], dy: number, escala: number): Ponto[] => pontos.map(([x, y]) => [x * escala, y * escala + dy]);
/** As quatro formas do ritual menor. O primeiro triângulo é sempre o de ponta para cima; no do Fogo, os dois são. */
export function hexagramaMenor(forma: FormaDoHexagrama, modo: Modo): Ponto[][] {
  const alto = triangulo(0, modo), baixo = triangulo(180, modo);
  if (forma === 'fogo') return [mover(alto, -.28, .72), mover(alto, .44, .72)];
  if (forma === 'terra') return [alto, baixo];
  if (forma === 'ar') return [mover(alto, -.33, .66), mover(baixo, .33, .66)];
  return [mover(alto, .66, .66), mover(baixo, -.66, .66)];
}

/** A cruz e, depois, o círculo que começa no braço direito e segue o relógio. */
export const rosaCruz = (): Ponto[][] => [[[0, -1], [0, 1]], [[-.78, -.18], [.78, -.18]], Array.from({ length: 37 }, (_, i): Ponto => { const a = i * 10 * Math.PI / 180; return [Math.cos(a) * .42, Math.sin(a) * .42 - .18]; })];

export const comprimento = (pontos: readonly Ponto[]) => pontos.slice(1).reduce((soma, [x, y], i) => soma + Math.hypot(x - pontos[i][0], y - pontos[i][1]), 0);
/** O que já se riscou de um traçado, de 0 a 1, com a posição da mão no fim da lista. */
export function ate(tracos: readonly (readonly Ponto[])[], parte: number): Ponto[][] {
  let falta = tracos.reduce((soma, traco) => soma + comprimento(traco), 0) * Math.max(0, Math.min(1, parte));
  const feitos: Ponto[][] = [];
  for (const traco of tracos) {
    if (falta <= 0) break;
    const feito: Ponto[] = [traco[0]];
    for (let i = 1; i < traco.length && falta > 0; i++) { const [ax, ay] = traco[i - 1], [bx, by] = traco[i], lado = Math.hypot(bx - ax, by - ay), k = Math.min(1, lado ? falta / lado : 1); feito.push([ax + (bx - ax) * k, ay + (by - ay) * k]); falta -= lado; }
    feitos.push(feito);
  }
  return feitos;
}

/** Quanto um dedo pode errar a ponta, no raio da estrela. */
export const FOLGA = .42;
/** As pontas por onde o dedo passou, na ordem. Nenhum risco da estrela passa perto de uma ponta que não é dele. */
export function pontasTocadas(gesto: readonly Ponto[]): PontaId[] {
  const tocadas: PontaId[] = [];
  for (const [x, y] of gesto) {
    const perto = (Object.entries(PONTAS) as [PontaId, Ponto][]).find(([, [a, b]]) => Math.hypot(a - x, b - y) <= FOLGA)?.[0];
    if (perto && tocadas.at(-1) !== perto) tocadas.push(perto);
  }
  return tocadas;
}
export type NotaDoTracado = { certo: boolean; pontas: PontaId[]; /** O que fez, quando é uma estrela inteira de outro tipo. */ foi?: { poder: PoderId; modo: Modo } };
/** Compara o gesto com o traçado pedido. */
export function conferir(gesto: readonly Ponto[], poder: PoderId, modo: Modo): NotaDoTracado {
  const pontas = pontasTocadas(gesto), igual = (a: readonly PontaId[]) => a.length === pontas.length && a.every((ponta, i) => ponta === pontas[i]);
  if (igual(pontasDoPentagrama(poder, modo))) return { certo: true, pontas };
  for (const outro of Object.keys(PRIMEIRO_RISCO) as PoderId[]) for (const jeito of ['invocar', 'banir'] as const) if (igual(pontasDoPentagrama(outro, jeito))) return { certo: false, pontas, foi: { poder: outro, modo: jeito } };
  return { certo: false, pontas };
}
