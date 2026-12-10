/**
 * O que a IA do Caldeirão devolve (função `caldeirao-ler`), conferido antes de chegar à tela. A IA só lê o rótulo e
 * separa a descrição: os valores nutricionais saem do rótulo, da despensa ou da TACO, nunca de estimativa dela.
 * Puro: quem envia é `lib/alimentacao/enviar.ts`.
 */
import { CAMPOS_DO_ROTULO, buscarAlimentos, semAcento, type Alimento, type Nutrientes } from './alimentos';
import type { RascunhoDeAlimento } from './codigo';

const objeto = (valor: unknown): Record<string, unknown> => valor && typeof valor === 'object' ? valor as Record<string, unknown> : {};
const numeroEm = (valor: unknown, teto: number): number | null =>
  typeof valor === 'number' && Number.isFinite(valor) && valor >= 0 && valor <= teto ? Math.round(valor * 10) / 10 : null;
const textoEm = (valor: unknown, limite: number): string => typeof valor === 'string' ? valor.trim().slice(0, limite) : '';

/** Do rótulo lido para o cadastro; sem calorias legíveis, nada. */
export function doRotulo(lido: unknown): RascunhoDeAlimento | null {
  const dados = objeto(lido);
  if (dados.legivel === false) return null;
  const nutrientes = Object.fromEntries(CAMPOS_DO_ROTULO.map(({ id }) =>
    [id, numeroEm(dados[id], id === 'kcal' ? 900 : id === 'sodio' ? 100_000 : 100)])) as unknown as Record<keyof Nutrientes, number | null>;
  if (nutrientes.kcal === null) return null;
  const porcao = numeroEm(dados.porcao, 5000);
  return {
    ...(nutrientes as unknown as Nutrientes), nome: textoEm(dados.nome, 80), base: dados.base === 'ml' ? 'ml' : 'g',
    medidas: porcao ? [{ nome: textoEm(dados.medidaCaseira, 40) || '1 porção', quantidade: porcao }] : [],
  };
}

export interface ItemDescrito {
  nome: string;
  /** Como a pessoa falou ("2 ovos"). */
  dito: string;
  gramas: number | null;
  /** As opções da despensa e da TACO, a mais provável primeiro; vazia = não achou. */
  opcoes: Alimento[];
}

const LIGACOES = new Set(['de', 'da', 'do', 'com', 'e', 'em', 'um', 'uma', 'a', 'o']);

/** Procura com todas as palavras; sem achar, vai tirando a última. */
export function opcoesPara(nome: string, fontes: readonly Alimento[], limite = 6): Alimento[] {
  const palavras = semAcento(nome).split(/[^a-z0-9]+/).filter(palavra => palavra && !LIGACOES.has(palavra));
  for (let usar = palavras.length; usar > 0; usar -= 1) {
    const achados = buscarAlimentos(fontes, palavras.slice(0, usar).join(' '), limite);
    if (achados.length) return achados;
  }
  return [];
}

/** `fontes` na ordem de preferência: a despensa antes da tabela. */
export function daDescricao(lido: unknown, fontes: readonly Alimento[]): ItemDescrito[] {
  const itens = objeto(lido).itens;
  if (!Array.isArray(itens)) return [];
  return itens.slice(0, 20).flatMap(item => {
    const nome = textoEm(objeto(item).nome, 80);
    if (!nome) return [];
    return [{ nome, dito: textoEm(objeto(item).dito, 80), gramas: numeroEm(objeto(item).gramas, 5000) || null, opcoes: opcoesPara(nome, fontes) }];
  });
}
