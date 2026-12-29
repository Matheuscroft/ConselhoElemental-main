/**
 * O que se escolhe na criação e como isso vira o personagem 3D. Só aparência: nada aqui toca XP, Prana ou pontuação,
 * A primeira escolha é homem ou mulher, e a tela só oferece as peças feitas para aquela pessoa (`para`).
 * O perfil guarda a ficha inteira: as quatro escolhas de sempre e, ao lado, os detalhes (`lib/personagem`).
 */
import type { Detalhes, Escolhas, Forma, Linhagem } from '@/lib/personagem/personagem';
import type { NomeDoRosto, NomeDoTraje } from './dados';
import type { Papel } from './tinta';

export type Corte = 'nenhum' | 'ondulado' | 'moldura';
export type Barba = 'nenhuma' | 'curta';
export type Oculos = 'nenhum' | 'redondo';
export type Marca = 'nenhuma' | 'sardas';
export type Sobrancelha = 'mago' | 'maga' | 'natural';

export interface Ficha {
  /** Homem ou mulher: a primeira escolha, o que decide quais peças a tela oferece e o que o perfil guarda. */
  forma: Forma;
  rosto: NomeDoRosto;
  pele: string;
  marca: Marca;
  corte: Corte;
  cabelo: string;
  barba: Barba;
  /** `null`: a barba acompanha a cor do cabelo. */
  corDaBarba: string | null;
  olho: string;
  sobrancelha: Sobrancelha;
  oculos: Oculos;
  /** centímetros */
  altura: number;
  traje: NomeDoTraje;
  elemento: Linhagem;
}

export interface Peca<T extends string> {
  id: T;
  nome: string;
  /** Como o leitor de tela chama a peça, quando o nome curto não basta. */
  rotulo?: string;
  /** De quem é a peça. Sem isto, serve para os dois. */
  para?: Forma;
}
/** As peças que a tela mostra para esta pessoa. */
export const pecasDe = <T extends string>(lista: readonly Peca<T>[], forma: Forma) => lista.filter((p) => !p.para || p.para === forma);
/** Como a tela chama cada um. */
export const DO_MAGO: Record<Forma, { pessoa: string; nome: string; seu: string }> = {
  masculino: { pessoa: 'Homem', nome: 'Mago', seu: 'Seu mago' },
  feminino: { pessoa: 'Mulher', nome: 'Maga', seu: 'Sua maga' },
};

export const ROSTOS: readonly Peca<NomeDoRosto>[] = [
  { id: 'n5', nome: 'Firme', rotulo: 'Rosto firme, de queixo largo', para: 'masculino' },
  { id: 'h6', nome: 'Suave', rotulo: 'Rosto suave, de queixo fino', para: 'feminino' },
];
export const MARCAS: readonly Peca<Marca>[] = [{ id: 'nenhuma', nome: 'Sem marca' }, { id: 'sardas', nome: 'Sardas' }];
export const CORTES_DA_TELA: readonly Peca<Corte>[] = [
  { id: 'nenhum', nome: 'Sem cabelo' },
  { id: 'ondulado', nome: 'Curto', rotulo: 'Curto e ondulado' },
  { id: 'moldura', nome: 'Comprido', rotulo: 'Comprido, em ondas' },
];
export const BARBAS_DA_TELA: readonly Peca<Barba>[] = [{ id: 'nenhuma', nome: 'Sem barba' }, { id: 'curta', nome: 'Curta', rotulo: 'Barba curta com bigode', para: 'masculino' }];
export const SOBRANCELHAS_DA_TELA: readonly Peca<Sobrancelha>[] = [
  { id: 'mago', nome: 'Reta', rotulo: 'Sobrancelha reta e cheia' },
  { id: 'maga', nome: 'Arqueada', rotulo: 'Sobrancelha arqueada' },
  { id: 'natural', nome: 'Leve', rotulo: 'Sobrancelha leve' },
];
export const OCULOS_DA_TELA: readonly Peca<Oculos>[] = [{ id: 'nenhum', nome: 'Sem óculos' }, { id: 'redondo', nome: 'Redondos', rotulo: 'Óculos redondos' }];
export const TRAJES: readonly Peca<NomeDoTraje>[] = [
  { id: 'calice', nome: 'Casaca', rotulo: 'Casaca aberta sobre túnica', para: 'masculino' },
  { id: 'gala', nome: 'Vestes', rotulo: 'Vestes longas com saia', para: 'feminino' },
];

/** Do mais claro ao mais escuro; entre um tom e outro a régua mistura. */
export const TONS_DE_PELE = ['#e6c7b3', '#dcb9a4', '#c99f82', '#b48c74', '#ae826e', '#93654a', '#7d5139', '#6b4330', '#553526', '#452a1f'] as const;
export const TONS_DE_CABELO = ['#1a1412', '#281e18', '#46311f', '#5a3a22', '#7a3b1e', '#8a6a45', '#b8935f', '#9a9a98', '#e6e2da'] as const;
export const TONS_DE_OLHO = ['#2e1c12', '#52301a', '#7a4a22', '#8a6a34', '#5f6b3a', '#4f7a68', '#5b86a0', '#7f8c95'] as const;

export const ALTURA = { min: 120, max: 220, passo: 1 } as const;
export const alturaValida = (cm: number) => Math.min(ALTURA.max, Math.max(ALTURA.min, Math.round(cm)));

/** As duas pessoas aprovadas em 28/12/2026. São também de onde a criação parte. */
export const PESSOAS: readonly Ficha[] = [
  { forma: 'masculino', rosto: 'n5', pele: '#b48c74', marca: 'nenhuma', corte: 'ondulado', cabelo: '#46311f', barba: 'curta', corDaBarba: null, olho: '#553a24', sobrancelha: 'mago', oculos: 'redondo', altura: 177, traje: 'calice', elemento: 'agua' },
  { forma: 'feminino', rosto: 'h6', pele: '#ae826e', marca: 'nenhuma', corte: 'moldura', cabelo: '#281e18', barba: 'nenhuma', corDaBarba: null, olho: '#52301a', sobrancelha: 'maga', oculos: 'nenhum', altura: 165, traje: 'gala', elemento: 'fogo' },
];

/** A pessoa pronta de onde cada um parte. */
export const partida = (forma: Forma): Ficha => PESSOAS[forma === 'feminino' ? 1 : 0];

/** A peça guardada, se ainda existir para esta pessoa; senão, a da pessoa pronta. */
const conhecida = <T extends string>(lista: readonly Peca<T>[], id: string, forma: Forma, base: T): T => pecasDe(lista, forma).find((p) => p.id === id)?.id ?? base;

/** A ficha de quem já tem um personagem guardado (com ou sem os detalhes do 3D), ou de quem chega agora. */
export function fichaInicial(salvo: (Escolhas & { detalhes?: Detalhes }) | null, sorte = Math.random): Ficha {
  if (!salvo) return PESSOAS[sorte() < 0.5 ? 0 : 1];
  const base = partida(salvo.forma), d = salvo.detalhes, { forma } = salvo;
  if (d) {
    return {
      forma, elemento: salvo.elemento,
      pele: d.pele, cabelo: d.cabelo, olho: d.olho, corDaBarba: d.corDaBarba, altura: alturaValida(d.altura),
      rosto: conhecida(ROSTOS, d.rosto, forma, base.rosto),
      marca: conhecida(MARCAS, d.marca, forma, base.marca),
      corte: conhecida(CORTES_DA_TELA, d.corte, forma, base.corte),
      barba: conhecida(BARBAS_DA_TELA, d.barba, forma, 'nenhuma'),
      sobrancelha: conhecida(SOBRANCELHAS_DA_TELA, d.sobrancelha, forma, base.sobrancelha),
      oculos: conhecida(OCULOS_DA_TELA, d.oculos, forma, base.oculos),
      traje: conhecida(TRAJES, d.traje, forma, base.traje),
    };
  }
  return { ...base, elemento: salvo.elemento, barba: salvo.forma === 'masculino' && salvo.barba ? 'curta' : 'nenhuma' };
}

/** O que a ficha tem além das quatro escolhas de sempre. */
export const detalhesDa = ({ rosto, pele, marca, corte, cabelo, barba, corDaBarba, olho, sobrancelha, oculos, altura, traje }: Ficha): Detalhes =>
  ({ rosto, pele, marca, corte, cabelo, barba, corDaBarba, olho, sobrancelha, oculos, altura, traje });

/** As quatro escolhas de sempre, que todo aparelho sabe desenhar. O chapéu ainda não existe em 3D: fica como estava. */
export const escolhasDa = (ficha: Ficha, chapeu: boolean): Escolhas => ({
  forma: ficha.forma,
  elemento: ficha.elemento,
  chapeu,
  barba: ficha.barba !== 'nenhuma',
});

// ---------- cor ----------
export type Rgb = readonly [number, number, number];
export const rgbDe = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as Rgb;
export const hexDe = (rgb: Rgb) => `#${rgb.map((v) => Math.min(255, Math.max(0, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
/** Aceita "#a1b2c3", "a1b2c3" e "abc"; devolve `null` se não for uma cor. */
export function lerHex(texto: string): string | null {
  const t = texto.trim().replace(/^#/, '').toLowerCase();
  if (/^[0-9a-f]{6}$/.test(t)) return `#${t}`;
  return /^[0-9a-f]{3}$/.test(t) ? `#${[...t].map((c) => c + c).join('')}` : null;
}
/** matiz em voltas (0 a 1), saturação e valor de 0 a 1 */
export function hsvDe(hex: string): [number, number, number] {
  const [r, g, b] = rgbDe(hex).map((v) => v / 255);
  const v = Math.max(r, g, b), d = v - Math.min(r, g, b);
  const h = d === 0 ? 0 : v === r ? ((g - b) / d + 6) % 6 : v === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, v === 0 ? 0 : d / v, v];
}
export function hexDeHsv(h: number, s: number, v: number): string {
  const f = (n: number) => { const k = (n + h * 6) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
  return hexDe([f(5) * 255, f(3) * 255, f(1) * 255]);
}
/** Passos da régua de pele: múltiplo dos intervalos entre os tons, para cada tom cair exatamente num passo. */
export const PASSOS_DA_REGUA = (TONS_DE_PELE.length - 1) * 20;
/** O tom na posição `x` (0 a 1) da régua de pele. */
export function tomEm(tons: readonly string[], x: number): string {
  const q = Math.min(1, Math.max(0, x)) * (tons.length - 1), i = Math.min(tons.length - 2, Math.floor(q)), f = q - i;
  const a = rgbDe(tons[i]), b = rgbDe(tons[i + 1]);
  return hexDe([0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * f) as unknown as Rgb);
}
/** A posição da régua mais próxima de uma cor. */
export function posicaoDoTom(tons: readonly string[], hex: string): number {
  const c = rgbDe(hex);
  let melhor = 0, menor = Infinity;
  for (let i = 0; i <= PASSOS_DA_REGUA; i++) {
    const t = rgbDe(tomEm(tons, i / PASSOS_DA_REGUA)), d = (t[0] - c[0]) ** 2 + (t[1] - c[1]) ** 2 + (t[2] - c[2]) ** 2;
    if (d < menor) { menor = d; melhor = i / PASSOS_DA_REGUA; }
  }
  return melhor;
}

// ---------- sorteio ----------
const um = <T,>(lista: readonly T[], sorte: () => number) => lista[Math.min(lista.length - 1, Math.floor(sorte() * lista.length))];
/**
 * Sorteia uma pessoa que poderia existir: tons naturais, e a cor do cabelo combina com a da pele na maior parte das vezes.
 * Mago continua mago e maga continua maga: rosto, barba e traje partem da pessoa escolhida no primeiro passo.
 */
export function sorteia(forma: Forma, sorte = Math.random): Ficha {
  const base = partida(forma);
  const tom = sorte();
  const cabelos = tom > 0.55 && sorte() < 0.85 ? TONS_DE_CABELO.slice(0, 3) : TONS_DE_CABELO;
  const olhos = tom > 0.55 && sorte() < 0.85 ? TONS_DE_OLHO.slice(0, 4) : TONS_DE_OLHO;
  return {
    forma,
    rosto: base.rosto,
    pele: tomEm(TONS_DE_PELE, tom),
    marca: sorte() < 0.25 ? 'sardas' : 'nenhuma',
    corte: sorte() < 0.12 ? 'nenhum' : um(CORTES_DA_TELA.slice(1), sorte).id,
    cabelo: um(cabelos, sorte),
    barba: forma === 'masculino' && sorte() < 0.5 ? 'curta' : 'nenhuma',
    corDaBarba: null,
    olho: um(olhos, sorte),
    sobrancelha: um(SOBRANCELHAS_DA_TELA, sorte).id,
    oculos: sorte() < 0.35 ? 'redondo' : 'nenhum',
    altura: alturaValida(150 + sorte() * 42),
    traje: base.traje,
    elemento: um<Linhagem>(['fogo', 'agua', 'terra', 'ar', 'tempo'], sorte),
  };
}

// ---------- ficha → motor ----------
/** Pedra do portal e das joias de cada linhagem. */
export const LUZ_DA_LINHAGEM: Record<Linhagem, string> = { fogo: '#e0703a', agua: '#4aa3e0', terra: '#7fb257', ar: '#cfeaf2', tempo: '#8f86ff' };
const OURO = { fio: '#c79a4a', metal: '#b08a48' }, PRATA = { fio: '#aeb6c2', metal: '#9aa3b0' }, BRONZE = { fio: '#b07a42', metal: '#8f6236' };
export const TECIDOS: Record<NomeDoTraje, Record<Linhagem, Partial<Record<Papel, string>>>> = {
  calice: {
    fogo: { capa: '#4a1216', forro: '#5a1a1c', camisa: '#2c1a14', pedra: '#b8371c', ...OURO },
    agua: { capa: '#12304f', forro: '#1d4a70', camisa: '#1b2530', pedra: '#2b7fc4', ...PRATA },
    terra: { capa: '#2b3a22', forro: '#43502c', camisa: '#33261a', pedra: '#5d8f3a', ...BRONZE },
    ar: { capa: '#64859a', forro: '#8ba7b6', camisa: '#3d4a57', pedra: '#cfe9f2', ...PRATA },
    tempo: { capa: '#1a2048', forro: '#312f66', camisa: '#23222f', pedra: '#8f86ff', ...PRATA },
  },
  gala: {
    fogo: { capa: '#431713', forro: '#6d1f2a', saia: '#3a1a17', camisa: '#a8967a', pedra: '#8c1420', ...OURO },
    agua: { capa: '#143454', forro: '#2a5f8c', saia: '#10263c', camisa: '#a9b0b6', pedra: '#2b7fc4', ...PRATA },
    terra: { capa: '#2f3d25', forro: '#6a5a2e', saia: '#33261a', camisa: '#a8967a', pedra: '#5d8f3a', ...BRONZE },
    ar: { capa: '#6a8a9e', forro: '#a9c0cc', saia: '#465b69', camisa: '#b9bfc2', pedra: '#cfe9f2', ...PRATA },
    tempo: { capa: '#1c2450', forro: '#46409a', saia: '#181b36', camisa: '#a4a4b4', pedra: '#8f86ff', ...PRATA },
  },
};

export const LUZ = {
  key: [0.44, 0.6, 0.67], keyC: [0.98, 0.905, 0.825],
  amb: [[[0, 1, 0.25], [0.066, 0.078, 0.088], 0.8], [[0.3, 0.3, 0.9], [0.09, 0.08, 0.072], 0.58], [[-0.85, 0.1, 0.6], [0.064, 0.074, 0.082], 0.6], [[0, -1, 0.2], [0.048, 0.038, 0.034], 0.75]],
  recC: [0.17, 0.215, 0.24], rec2C: [0.08, 0.095, 0.105],
};
/** O acabamento de cada rosto, como ficou nas pessoas aprovadas. */
const ACABAMENTO: Record<NomeDoRosto, any> = {
  n5: {
    cilios: { l: 0.62, n: 1, g: 0.62, tufo: 0.3, sobe: 0.5, b: 1.5, gb: 1.3, m: 0.45, c: 0.72, cb: 1, k: 1.1 },
    rimel: 0.62, dobra: 0.4, bordaL: 0.9, asa: 0.6, olheira: 0.2, sardas: 0.8, poro: 0.75, foto: 1.1, corado: 0.45, sombraOlho: 0.3, labio: 0.45,
    testa: 0.05, brancoL: 1.75, retrato: 'ret2', retF: 0.85, voltaO: 2.2, cantoF: 0.4, margem: [0.66, 0.77, 0.9], palpebra: { abre: 0.004, sobe: 0.016 }, nariz: [0.12, 0.7, -0.352],
  },
  h6: {
    cilios: { l: 1, n: 0.9, g: 1, b: 1.2, gb: 1.5, cb: 1, leque: 1 },
    rimel: 1.3, dobra: 0.55, bordaL: 0.8, asa: 0.55, olheira: 0.2, sardas: 1.4, poro: 0.6, foto: 0.7, corado: 0.45, sombraOlho: 1, labio: 0.84,
    testa: 0.04, brancoL: 1, retrato: 'ret1', retF: 0.9, cantoF: 0.4, margem: [0.55, 0.6, 0.62], palpebra: { abre: 0.014, sobe: 0.012 }, carL: 0.8, nariz: 0.4,
  },
};
const SEMENTE: Record<Corte, number> = { nenhum: 5, ondulado: 5, moldura: 3 };
export const forcaDasSardas = (ficha: Ficha): number => (ficha.marca === 'sardas' ? 5.2 : ACABAMENTO[ficha.rosto].sardas);

/** O pedido completo para `montar`. */
export function paraMotor(ficha: Ficha, manto: unknown) {
  return {
    ...ACABAMENTO[ficha.rosto],
    rosto: ficha.rosto,
    corte: ficha.corte === 'nenhum' ? null : ficha.corte,
    semente: SEMENTE[ficha.corte],
    cabelo: ficha.cabelo,
    brilho: ficha.corte === 'ondulado' ? 0.9 : 1,
    fiosC: 1,
    olho: ficha.olho,
    pele: ficha.pele,
    sardas: forcaDasSardas(ficha),
    sobrancelha: { tipo: ficha.sobrancelha, n: 0.7, g: 1.45 },
    barba: ficha.barba === 'nenhuma' ? null : { tipo: ficha.barba, cor: ficha.corDaBarba ?? ficha.cabelo },
    oculos: ficha.oculos === 'nenhum' ? null : {},
    roupa: { modelo: ficha.traje, manto, ...TECIDOS[ficha.traje][ficha.elemento] },
    elo: LUZ_DA_LINHAGEM[ficha.elemento],
    cm: ficha.altura,
    luz: LUZ,
    expo: 0.94, pisca: 0.02, queixo: 0, alto: -0.07, dist: 13,
  };
}

/** Só estas escolhas pedem montar de novo; cor, sardas, altura e elemento mudam na pessoa que já está no palco. */
export const chaveDaMontagem = (f: Ficha) => [f.rosto, f.corte, f.barba, f.sobrancelha, f.oculos, f.traje].join('|');
