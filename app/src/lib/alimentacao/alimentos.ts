/**
 * Os alimentos do Caldeirão (ADR-011): a despensa pessoal (copiada do rótulo) e a tabela pública, sempre por 100 g ou 100 ml.
 * Puro: sem stores nem rede.
 */
import type { Receita } from './receitas';

export type Base = 'g' | 'ml';
/** Os campos do rótulo, na ordem em que aparecem nele. `null` = a pessoa não informou. */
export interface Nutrientes {
  kcal: number;
  carbo: number | null;
  acucares: number | null;
  acucaresAdicionados: number | null;
  proteina: number | null;
  gordura: number | null;
  saturadas: number | null;
  trans: number | null;
  fibra: number | null;
  sodio: number | null;
}
export const CAMPOS_DO_ROTULO: ReadonlyArray<{ id: keyof Nutrientes; nome: string; unidade: string; recuo?: boolean; principal?: boolean }> = [
  { id: 'kcal', nome: 'Valor energético', unidade: 'kcal', principal: true },
  { id: 'carbo', nome: 'Carboidratos', unidade: 'g', principal: true },
  { id: 'acucares', nome: 'Açúcares totais', unidade: 'g', recuo: true },
  { id: 'acucaresAdicionados', nome: 'Açúcares adicionados', unidade: 'g', recuo: true },
  { id: 'proteina', nome: 'Proteínas', unidade: 'g', principal: true },
  { id: 'gordura', nome: 'Gorduras totais', unidade: 'g', principal: true },
  { id: 'saturadas', nome: 'Gorduras saturadas', unidade: 'g', recuo: true },
  { id: 'trans', nome: 'Gorduras trans', unidade: 'g', recuo: true },
  { id: 'fibra', nome: 'Fibra alimentar', unidade: 'g', principal: true },
  { id: 'sodio', nome: 'Sódio', unidade: 'mg', principal: true },
];

/** Uma medida caseira ou a porção da embalagem: "1 fatia" = 30 g. */
export interface Medida { nome: string; quantidade: number }
export interface Alimento extends Nutrientes {
  id: string;
  nome: string;
  marca?: string;
  base: Base;
  /** A porção da embalagem, quando houver, é a primeira. */
  medidas: Medida[];
  /** O código de barras do produto, quando veio dele. */
  codigo?: string;
  /** Presente quando o alimento é uma receita montada pela pessoa. */
  receita?: Receita;
  arquivado?: boolean;
}
export type EntradaDeAlimento = Omit<Alimento, 'id' | 'arquivado'>;

export const LIMITES_DO_ALIMENTO = { nome: 80, marca: 60, medidas: 6, nomeDaMedida: 40, quantidade: 5000 } as const;

const aparar = (texto: string | undefined) => (texto ?? '').trim();

export function validarAlimento(entrada: EntradaDeAlimento, id: string): Alimento {
  const nome = aparar(entrada.nome), marca = aparar(entrada.marca);
  if (!nome || nome.length > LIMITES_DO_ALIMENTO.nome) throw new Error(`Dê um nome com até ${LIMITES_DO_ALIMENTO.nome} letras.`);
  if (marca.length > LIMITES_DO_ALIMENTO.marca) throw new Error(`A marca vai até ${LIMITES_DO_ALIMENTO.marca} letras.`);
  if (entrada.base !== 'g' && entrada.base !== 'ml') throw new Error('Escolha por 100 g ou por 100 ml.');
  const nutrientes = {} as Record<keyof Nutrientes, number | null>;
  for (const campo of CAMPOS_DO_ROTULO) {
    const valor = entrada[campo.id];
    if (valor === null || valor === undefined) {
      if (campo.id === 'kcal') throw new Error('Informe as calorias (valor energético).');
      nutrientes[campo.id] = null;
      continue;
    }
    // Por 100 g: até 900 kcal (gordura pura), 100 g de cada nutriente e 100 000 mg de sódio.
    const teto = campo.id === 'kcal' ? 900 : campo.id === 'sodio' ? 100_000 : 100;
    if (!Number.isFinite(valor) || valor < 0 || valor > teto) throw new Error(`Confira ${campo.nome.toLowerCase()}: por 100 ${entrada.base} vai de 0 a ${teto.toLocaleString('pt-BR')} ${campo.unidade}.`);
    nutrientes[campo.id] = valor;
  }
  const medidas = (entrada.medidas ?? []).map(item => ({ nome: aparar(item.nome), quantidade: item.quantidade })).filter(item => item.nome || item.quantidade);
  if (medidas.length > LIMITES_DO_ALIMENTO.medidas) throw new Error(`Até ${LIMITES_DO_ALIMENTO.medidas} medidas por alimento.`);
  for (const medida of medidas) {
    if (!medida.nome || medida.nome.length > LIMITES_DO_ALIMENTO.nomeDaMedida) throw new Error('Dê um nome curto à porção (por exemplo, "1 fatia").');
    if (!Number.isFinite(medida.quantidade) || medida.quantidade <= 0 || medida.quantidade > LIMITES_DO_ALIMENTO.quantidade) throw new Error(`Informe quantos ${entrada.base} tem "${medida.nome}".`);
  }
  const codigo = aparar(entrada.codigo);
  if (codigo && !/^\d{8,14}$/.test(codigo)) throw new Error('Confira o código de barras.');
  return { id, nome, ...(marca ? { marca } : {}), ...(codigo ? { codigo } : {}), base: entrada.base, medidas, ...(nutrientes as unknown as Nutrientes) };
}

/** Aviso, sem bloquear: as calorias ficam longe de 4·carbo + 4·proteína + 9·gordura. */
export function caloriasEstranhas(valores: Pick<Nutrientes, 'kcal' | 'carbo' | 'proteina' | 'gordura'>): number | null {
  const { kcal, carbo, proteina, gordura } = valores;
  if (carbo === null || proteina === null || gordura === null) return null;
  const pelosMacros = Math.round(4 * carbo + 4 * proteina + 9 * gordura);
  return Math.abs(kcal - pelosMacros) > Math.max(20, kcal * 0.2) ? pelosMacros : null;
}

/** Os nutrientes de `gramas` (ou ml) de um alimento. */
export function porQuantidade(alimento: Nutrientes, gramas: number): Nutrientes {
  const out = {} as Record<keyof Nutrientes, number | null>;
  for (const { id } of CAMPOS_DO_ROTULO) {
    const valor = alimento[id];
    out[id] = valor === null ? null : Math.round(valor * gramas / 100 * 10) / 10;
  }
  return out as unknown as Nutrientes;
}

export const semAcento = (texto: string): string => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Todas as palavras da busca no nome ou na marca; quem começa pela busca vem primeiro. */
export function buscarAlimentos<T extends { nome: string; marca?: string }>(lista: readonly T[], busca: string, limite = 40): T[] {
  const palavras = semAcento(busca).split(/\s+/).filter(Boolean);
  if (!palavras.length) return lista.slice(0, limite);
  const comeca = (item: T) => semAcento(item.nome).startsWith(palavras[0]) ? 0 : 1;
  return lista.filter(item => { const alvo = semAcento(`${item.nome} ${item.marca ?? ''}`); return palavras.every(palavra => alvo.includes(palavra)); })
    .sort((a, b) => comeca(a) - comeca(b) || a.nome.length - b.nome.length).slice(0, limite);
}
