/**
 * Bebidas do registro (Fábio, 04/12/2026), no modelo do "Brim": cada uma com seu recipiente, quanto dela
 * conta como hidratação, cafeína ou energia e os modos de servir. Puro: sem stores, armazenamento ou rede.
 * Os valores são médias de uso comum, para bem-estar; não são medição nutricional.
 */
import { formaDe, type Forma } from './brim';
import type { Recipiente } from './meta';

export type Modo = 'frio' | 'ambiente' | 'quente';
export type Rgb = readonly [number, number, number];

export interface Liquido {
  claro: Rgb;
  fundo: Rgb;
  /** 0 transparente, 1 opaco. */
  corpo: number;
  /** Camada de baixo (leite do matcha latte): cor e até que parte da altura. */
  camada?: { cor: Rgb; ate: number };
  bolhas?: boolean;
  sache?: boolean;
}

export interface Bebida {
  id: string;
  nome: string;
  /** Flavours that share one card of the carousel, and the flavour's short name. */
  familia?: string;
  sabor?: string;
  /** Parte do volume que conta para a meta. */
  fator: number;
  cafeinaPor100?: number;
  kcalPor100?: number;
  modos: readonly Modo[];
  modoPadrao: Modo;
  /** Artigo para concordar o modo: "gelada" ou "gelado". */
  feminino?: boolean;
  liquido: Liquido;
  /** Ausente na água: o recipiente é o que a pessoa escolher. */
  forma?: Forma;
  volumes?: readonly number[];
}

const copo = (perfil: Forma['perfil'], extra: Partial<Forma> = {}): Forma => ({ perfil, ...extra });
const AGUA: Liquido = { claro: [.66, .86, .96], fundo: [.14, .48, .74], corpo: .86 };

export const BEBIDAS: readonly Bebida[] = [
  { id: 'agua', nome: 'Água', fator: 1, feminino: true, modos: ['frio', 'ambiente', 'quente'], modoPadrao: 'ambiente', liquido: AGUA },
  { id: 'cafe', nome: 'Café', fator: .98, cafeinaPor100: 40, modos: ['quente', 'frio'], modoPadrao: 'quente',
    liquido: { claro: [.34, .2, .11], fundo: [.07, .035, .02], corpo: .99 },
    forma: copo([[0, 56], [14, 64], [168, 66]], { asa: true }), volumes: [150, 250, 330] },
  { id: 'cha', nome: 'Chá', fator: 1, cafeinaPor100: 20, modos: ['quente', 'frio'], modoPadrao: 'quente',
    liquido: { claro: [.93, .66, .28], fundo: [.66, .3, .07], corpo: .82, sache: true },
    forma: copo([[0, 30], [10, 46], [34, 62], [66, 70], [94, 74]], { asa: true }), volumes: [120, 180, 240] },
  { id: 'gas', nome: 'Água com gás', fator: 1, feminino: true, modos: ['frio', 'ambiente'], modoPadrao: 'frio',
    liquido: { claro: [.88, .95, .97], fundo: [.64, .81, .86], corpo: .5, bolhas: true },
    forma: copo([[0, 33], [8, 37], [196, 38]]), volumes: [150, 200, 270] },
  { id: 'suco', nome: 'Suco de laranja', familia: 'Suco', sabor: 'Laranja', fator: .88, kcalPor100: 45, modos: ['frio', 'ambiente'], modoPadrao: 'frio',
    liquido: { claro: [.99, .66, .3], fundo: [.86, .34, .08], corpo: .97 },
    forma: copo([[0, 42], [10, 47], [168, 56]]), volumes: [150, 220, 300] },
  { id: 'limao', nome: 'Suco de limão', familia: 'Suco', sabor: 'Limão', fator: .9, kcalPor100: 25, modos: ['frio', 'ambiente'], modoPadrao: 'frio',
    liquido: { claro: [.95, .94, .56], fundo: [.78, .76, .2], corpo: .86 },
    forma: copo([[0, 42], [10, 47], [168, 56]]), volumes: [150, 220, 300] },
  { id: 'matcha', nome: 'Matcha latte', fator: .9, cafeinaPor100: 28, modos: ['quente', 'frio'], modoPadrao: 'quente',
    liquido: { claro: [.68, .8, .42], fundo: [.45, .62, .22], corpo: .99, camada: { cor: [.92, .9, .84], ate: .42 } },
    forma: copo([[0, 62], [12, 67], [150, 68]]), volumes: [180, 240, 300] },
  { id: 'leite', nome: 'Leite', fator: .9, kcalPor100: 60, modos: ['frio', 'ambiente', 'quente'], modoPadrao: 'frio',
    liquido: { claro: [.98, .96, .91], fundo: [.86, .83, .76], corpo: .99 },
    forma: copo([[0, 44], [10, 50], [160, 58]]), volumes: [150, 200, 300] },
];

export const bebidaDe = (id?: string): Bebida => BEBIDAS.find(item => item.id === id) ?? BEBIDAS[0];

export function rotuloDoModo(modo: Modo, bebida: Bebida): string {
  const fim = bebida.feminino ? 'a' : 'o';
  if (modo === 'frio') return `Gelad${fim}`;
  if (modo === 'quente') return bebida.id === 'agua' ? 'Morna' : `Quente`;
  return 'Natural';
}

/** O recipiente desenhado: o da bebida ou, na água, o que a pessoa escolheu. */
export const formaDaBebida = (bebida: Bebida, recipiente?: Recipiente): Forma =>
  bebida.forma ?? formaDe(recipiente ?? { tipo: 'copo', volumeMl: 250 });

/** Quanto o volume bebido soma à meta, em ml inteiros. */
export const hidratacaoDe = (bebida: Bebida, volumeMl: number) => Math.round(volumeMl * bebida.fator);
