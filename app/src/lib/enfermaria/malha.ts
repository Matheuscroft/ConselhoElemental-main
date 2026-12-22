/**
 * O corpo humano da Enfermaria (ADR-020): lê os arquivos feitos por `scripts/gerar-corpo.mjs`. Uma malha só para os três
 * corpos; cada vértice sabe de que parte do corpo é. Puro: só bytes, sem desenho.
 */
import { chaveDoLocal, type Lado, type Local, type ParteId } from './corpo';

/** A ordem é a do gerador: os arquivos guardam a posição nesta lista. Não reordenar sem gerar de novo. */
export const PARTES_DA_MALHA: readonly ParteId[] = [
  'cabeca', 'olhos', 'ouvidos', 'nariz-garganta', 'boca-dentes', 'pescoco', 'peito', 'barriga', 'pelve', 'coluna-cervical', 'coluna-toracica', 'coluna-lombar', 'costas', 'gluteos',
  'ombro', 'braco', 'cotovelo', 'antebraco', 'punho-mao', 'quadril', 'coxa', 'joelho', 'perna', 'tornozelo-pe',
];

export const CORPOS = [{ id: 'neutro', nome: 'Neutro' }, { id: 'feminino', nome: 'Feminino' }, { id: 'masculino', nome: 'Masculino' }] as const;
export type CorpoId = typeof CORPOS[number]['id'];

export interface Malha {
  vertices: number;
  indices: Uint16Array<ArrayBuffer>;
  /** A parte de cada vértice, como posição em `locais`. */
  parteDe: Uint8Array;
  locais: readonly Local[];
  labio: Uint8Array<ArrayBuffer>; unha: Uint8Array<ArrayBuffer>; calcao: Uint8Array<ArrayBuffer>; faixa: Uint8Array<ArrayBuffer>; cabelo: Uint8Array<ArrayBuffer>;
}
export interface CorpoDaMalha { posicoes: Float32Array<ArrayBuffer>; sombra: Uint8Array<ArrayBuffer>; /** Fundo (0) a saltado (255): dá o relevo dos músculos e das dobras. */ relevo: Uint8Array<ArrayBuffer>; olhos: readonly [readonly [number, number, number], readonly [number, number, number]] }

const LADO: Record<number, Lado | undefined> = { 0: undefined, 1: 'esquerdo', 2: 'direito' };

export function lerMalha(bytes: ArrayBuffer): Malha {
  const vista = new DataView(bytes), vertices = vista.getUint32(0, true), triangulos = vista.getUint32(4, true), indices = new Uint16Array(triangulos * 3);
  let em = 8;
  for (let i = 0; i < indices.length; i++, em += 2) indices[i] = vista.getUint16(em, true);
  const fatia = () => { const f = new Uint8Array(bytes.slice(em, em + vertices)); em += vertices; return f; };
  const codigos = fatia(), locais: Local[] = [], ondeFica = new Map<number, number>(), parteDe = new Uint8Array(vertices);
  codigos.forEach((codigo, i) => {
    let onde = ondeFica.get(codigo);
    if (onde === undefined) { onde = locais.length; ondeFica.set(codigo, onde); const lado = LADO[codigo >> 5]; locais.push(lado ? { parte: PARTES_DA_MALHA[codigo & 31], lado } : { parte: PARTES_DA_MALHA[codigo & 31] }); }
    parteDe[i] = onde;
  });
  return { vertices, indices, parteDe, locais, labio: fatia(), unha: fatia(), calcao: fatia(), faixa: fatia(), cabelo: fatia() };
}

export function lerCorpo(bytes: ArrayBuffer, vertices: number): CorpoDaMalha {
  const vista = new DataView(bytes), posicoes = new Float32Array(vertices * 3);
  for (let i = 0; i < posicoes.length; i++) posicoes[i] = vista.getInt16(i * 2, true) / 3200 + (i % 3 === 1 ? 8 : 0);
  const n = (k: number) => vista.getFloat32(vertices * 8 + k * 4, true);
  return { posicoes, sombra: new Uint8Array(bytes.slice(vertices * 6, vertices * 7)), relevo: new Uint8Array(bytes.slice(vertices * 7, vertices * 8)), olhos: [[n(0), n(1), n(2)], [n(3), n(4), n(5)]] };
}

/** Quanto cada vértice pertence às partes escolhidas, de 0 a 1, com a borda suave. */
export function pertence(malha: Malha, chaves: ReadonlySet<string>, voltas = 2): Float32Array<ArrayBuffer> {
  const dentro = malha.locais.map(l => chaves.has(chaveDoLocal(l)));
  let peso = new Float32Array(malha.vertices);
  if (!dentro.includes(true)) return peso;
  malha.parteDe.forEach((p, i) => { peso[i] = dentro[p] ? 1 : 0; });
  const { indices } = malha;
  for (let volta = 0; volta < voltas; volta++) {
    const soma = new Float32Array(malha.vertices), quantos = new Float32Array(malha.vertices);
    for (let t = 0; t < indices.length; t += 3) for (let k = 0; k < 3; k++) { const a = indices[t + k]; soma[a] += peso[indices[t + (k + 1) % 3]] + peso[indices[t + (k + 2) % 3]]; quantos[a] += 2; }
    peso = soma.map((s, i) => (peso[i] + (quantos[i] ? s / quantos[i] : peso[i])) / 2);
  }
  return peso;
}
