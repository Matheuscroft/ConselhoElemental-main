/**
 * O diário do Caldeirão (ADR-011): um lançamento por linha em `foodEntries`, as refeições da pessoa e a regra do
 * "dia registrado". Puro: sem stores nem rede.
 */
import { porQuantidade, type Alimento, type Medida } from './alimentos';
import { DIAS_ABAIXO_PARA_APOIO, FRACAO_MUITO_ABAIXO } from './limites';
import type { Meta, PerfilDeMeta } from './metas';

export const SUBAREA_ALIMENTACAO = 'sub-nutricao-alimentacao-saudavel';
/** A base do ciclo comum (+10 de Terra), sem a régua de tempo. */
export const BASE_DO_CALDEIRAO = 10;
export const DIAS_PARA_TRAS = 7;
export const LIMITES_DO_LANCAMENTO = { gramas: 5000, quantidade: 1000, kcal: 10_000, proteina: 1000, nota: 500, nome: 80, refeicoes: 10 } as const;

export interface Refeicao { id: string; nome: string; principal: boolean }
export const REFEICOES_PADRAO: ReadonlyArray<Refeicao> = [
  { id: 'cafe', nome: 'Café da manhã', principal: true },
  { id: 'almoco', nome: 'Almoço', principal: true },
  { id: 'lanche', nome: 'Lanche', principal: false },
  { id: 'jantar', nome: 'Jantar', principal: true },
  { id: 'ceia', nome: 'Ceia', principal: false },
];

/** Fica em `user.alimentacao`. */
export interface AlimentacaoSettings extends PerfilDeMeta {
  nascimento?: string;
  refeicoes?: Refeicao[];
  /** Ids de alimentos da despensa ou da tabela (`taco:12`). */
  favoritos?: string[];
  /** Refeições salvas ("meu café de sempre"). */
  salvas?: RefeicaoSalva[];
}

/** Um item de refeição salva: o alimento e os valores de quando foi salva. */
export type ItemSalvo = Pick<Lancamento, 'origem' | 'alimentoId' | 'nome' | 'quantidade' | 'unidade' | 'gramas' | 'kcal' | 'proteina' | 'carbo' | 'gordura' | 'fibra' | 'sodio' | 'acucares'>;
export interface RefeicaoSalva { id: string; nome: string; itens: ItemSalvo[] }
export const LIMITES_DAS_SALVAS = { refeicoes: 20, itens: 15, nome: 40 } as const;

export type Origem = 'taco' | 'despensa' | 'receita' | 'rapido' | 'nao_comi';

/** Os valores ficam calculados no lançamento: editar o alimento depois não reescreve o passado. */
export interface Lancamento {
  id: string;
  /** Dia local, `YYYY-MM-DD`. */
  dia: string;
  refeicaoId: string;
  origem: Origem;
  alimentoId: string | null;
  nome: string;
  quantidade: number | null;
  /** "g", "ml" ou o nome da medida. */
  unidade: string | null;
  gramas: number | null;
  kcal: number;
  proteina: number | null;
  carbo: number | null;
  gordura: number | null;
  fibra: number | null;
  sodio: number | null;
  acucares: number | null;
  /** A meta que valia ao lançar; mudar o peso ou o objetivo não reescreve o passado. */
  meta: Meta | null;
  criadoEm: string;
  /** Lançado a partir de uma dose da Botica (`da-botica.ts`). */
  dose?: string;
}

const DIA = /^\d{4}-\d{2}-\d{2}$/;
const REFEICAO_VALIDA = (item: unknown): item is Refeicao => !!item && typeof item === 'object'
  && typeof (item as Refeicao).id === 'string' && typeof (item as Refeicao).nome === 'string';

export function lerAlimentacao(bruto: unknown): AlimentacaoSettings {
  if (!bruto || typeof bruto !== 'object') return {};
  const dados = bruto as Record<string, unknown>;
  return {
    ...(dados as AlimentacaoSettings),
    refeicoes: Array.isArray(dados.refeicoes) ? dados.refeicoes.filter(REFEICAO_VALIDA) : undefined,
    favoritos: Array.isArray(dados.favoritos) ? dados.favoritos.filter((item): item is string => typeof item === 'string') : undefined,
    salvas: Array.isArray(dados.salvas) ? dados.salvas.filter((item): item is RefeicaoSalva => REFEICAO_VALIDA(item) && Array.isArray((item as unknown as RefeicaoSalva).itens)) : undefined,
  };
}

export const refeicoesDe = (settings: AlimentacaoSettings): Refeicao[] =>
  settings.refeicoes?.length ? settings.refeicoes : REFEICOES_PADRAO.map(item => ({ ...item }));

export function validarRefeicoes(lista: readonly Refeicao[]): Refeicao[] {
  const out = lista.map(item => ({ id: item.id, nome: item.nome.trim(), principal: !!item.principal }));
  if (!out.length || out.length > LIMITES_DO_LANCAMENTO.refeicoes) throw new Error(`Use de 1 a ${LIMITES_DO_LANCAMENTO.refeicoes} refeições.`);
  if (out.some(item => !item.nome || item.nome.length > 30)) throw new Error('Cada refeição precisa de um nome com até 30 letras.');
  if (!out.some(item => item.principal)) throw new Error('Deixe pelo menos uma refeição principal.');
  return out;
}

export const doDia = (lista: readonly Lancamento[], dia: string): Lancamento[] =>
  lista.filter(item => item.dia === dia).sort((a, b) => a.criadoEm.localeCompare(b.criadoEm));
export const ehAlimento = (item: Lancamento): boolean => item.origem !== 'nao_comi';

/** Cada refeição principal com lançamento ou "não comi", e pelo menos um alimento no dia (decisão 7). */
export function diaRegistrado(lista: readonly Lancamento[], refeicoes: readonly Refeicao[], dia: string): boolean {
  const itens = lista.filter(item => item.dia === dia);
  return itens.some(ehAlimento) && refeicoes.filter(item => item.principal).every(refeicao => itens.some(item => item.refeicaoId === refeicao.id));
}

export interface Totais { kcal: number; proteina: number; carbo: number; gordura: number; fibra: number; sodio: number; acucares: number; /** Algum lançamento sem os macros. */ incompleto: boolean }
export function somar(itens: readonly Lancamento[]): Totais {
  const total: Totais = { kcal: 0, proteina: 0, carbo: 0, gordura: 0, fibra: 0, sodio: 0, acucares: 0, incompleto: false };
  for (const item of itens.filter(ehAlimento)) {
    for (const campo of ['kcal', 'proteina', 'carbo', 'gordura', 'fibra', 'sodio', 'acucares'] as const) total[campo] += item[campo] ?? 0;
    if (item.proteina === null || item.carbo === null || item.gordura === null) total.incompleto = true;
  }
  for (const campo of ['kcal', 'proteina', 'carbo', 'gordura', 'fibra', 'sodio', 'acucares'] as const) total[campo] = Math.round(total[campo]);
  return total;
}

/** A meta do dia: a do último lançamento que guardou uma. */
export const metaDoDia = (lista: readonly Lancamento[], dia: string): Meta | null =>
  [...doDia(lista, dia)].reverse().find(item => item.meta)?.meta ?? null;

export interface Quantidade { quantidade: number; /** Índice em `medidas`; ausente = em g ou ml. */ medida?: number }

export function gramasDe(alimento: { base: string; medidas: readonly Medida[] }, { quantidade, medida }: Quantidade): { gramas: number; unidade: string } {
  if (!Number.isFinite(quantidade) || quantidade <= 0) throw new Error('Informe a quantidade.');
  const escolhida = medida === undefined ? null : alimento.medidas[medida];
  if (medida !== undefined && !escolhida) throw new Error('Escolha uma medida.');
  const gramas = Math.round(quantidade * (escolhida?.quantidade ?? 1) * 10) / 10;
  if (gramas > LIMITES_DO_LANCAMENTO.gramas) throw new Error(`Isso dá ${gramas.toLocaleString('pt-BR')} ${alimento.base}. Confira a quantidade.`);
  return { gramas, unidade: escolhida?.nome ?? alimento.base };
}

export function lancarAlimento(
  alimento: Alimento, origem: 'taco' | 'despensa' | 'receita', quanto: Quantidade,
  onde: { id: string; dia: string; refeicaoId: string; meta: Meta | null; criadoEm: string },
): Lancamento {
  const { gramas, unidade } = gramasDe(alimento, quanto);
  const valores = porQuantidade(alimento, gramas);
  return {
    ...onde, origem, alimentoId: alimento.id, nome: alimento.marca ? `${alimento.nome} (${alimento.marca})` : alimento.nome,
    quantidade: quanto.quantidade, unidade, gramas,
    kcal: valores.kcal, proteina: valores.proteina, carbo: valores.carbo, gordura: valores.gordura,
    fibra: valores.fibra, sodio: valores.sodio, acucares: valores.acucares,
  };
}

/** Só as calorias (e a proteína, se souber): restaurante, festa. */
export function lancarRapido(
  entrada: { nome?: string; kcal: number; proteina?: number | null },
  onde: { id: string; dia: string; refeicaoId: string; meta: Meta | null; criadoEm: string },
): Lancamento {
  const nome = (entrada.nome ?? '').trim();
  if (nome.length > LIMITES_DO_LANCAMENTO.nome) throw new Error(`O nome vai até ${LIMITES_DO_LANCAMENTO.nome} letras.`);
  if (!Number.isFinite(entrada.kcal) || entrada.kcal <= 0 || entrada.kcal > LIMITES_DO_LANCAMENTO.kcal) throw new Error('Informe as calorias.');
  const proteina = entrada.proteina ?? null;
  if (proteina !== null && (!Number.isFinite(proteina) || proteina < 0 || proteina > LIMITES_DO_LANCAMENTO.proteina)) throw new Error('Confira a proteína.');
  return {
    ...onde, origem: 'rapido', alimentoId: null, nome: nome || 'Lançamento rápido', quantidade: null, unidade: null, gramas: null,
    kcal: entrada.kcal, proteina, carbo: null, gordura: null, fibra: null, sodio: null, acucares: null,
  };
}

export const naoComi = (onde: { id: string; dia: string; refeicaoId: string; meta: Meta | null; criadoEm: string }): Lancamento => ({
  ...onde, origem: 'nao_comi', alimentoId: null, nome: 'Não comi', quantidade: null, unidade: null, gramas: null,
  kcal: 0, proteina: null, carbo: null, gordura: null, fibra: null, sodio: null, acucares: null,
});

/** Guarda os alimentos de uma refeição para lançar de novo num toque. */
export function salvarRefeicao(nome: string, itens: readonly Lancamento[], id: string): RefeicaoSalva {
  const limpo = nome.trim(), comidas = itens.filter(ehAlimento);
  if (!limpo || limpo.length > LIMITES_DAS_SALVAS.nome) throw new Error(`Dê um nome com até ${LIMITES_DAS_SALVAS.nome} letras.`);
  if (!comidas.length) throw new Error('A refeição está vazia.');
  if (comidas.length > LIMITES_DAS_SALVAS.itens) throw new Error(`Uma refeição salva leva até ${LIMITES_DAS_SALVAS.itens} itens.`);
  return {
    id, nome: limpo,
    itens: comidas.map(({ origem, alimentoId, nome: item, quantidade, unidade, gramas, kcal, proteina, carbo, gordura, fibra, sodio, acucares }) =>
      ({ origem, alimentoId, nome: item, quantidade, unidade, gramas, kcal, proteina, carbo, gordura, fibra, sodio, acucares })),
  };
}

/** Os alimentos usados mais recentemente (o último lançamento de cada um). */
export function recentes(lista: readonly Lancamento[], limite = 12): Lancamento[] {
  const vistos = new Set<string>(), out: Lancamento[] = [];
  for (const item of [...lista].sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))) {
    if (!item.alimentoId || vistos.has(item.alimentoId)) continue;
    vistos.add(item.alimentoId); out.push(item);
    if (out.length === limite) break;
  }
  return out;
}

/** Muitos dias registrados seguidos muito abaixo do gasto basal: sugerir conversar com um profissional. */
export function sugerirProfissional(lista: readonly Lancamento[], refeicoes: readonly Refeicao[], basal: number | null, hoje: string): boolean {
  if (!basal) return false;
  const dias = [...new Set(lista.map(item => item.dia))].filter(dia => dia < hoje && diaRegistrado(lista, refeicoes, dia)).sort().reverse();
  const recente = dias.slice(0, DIAS_ABAIXO_PARA_APOIO);
  return recente.length === DIAS_ABAIXO_PARA_APOIO && recente.every(dia => somar(doDia(lista, dia)).kcal < basal * FRACAO_MUITO_ABAIXO);
}

export const diaValido = (dia: string): boolean => DIA.test(dia);
