import { metaDe, type MetaDoCeu } from './metas';
import { dataDaChave, diasEntre, periodoEm, periodoSeguinte, signosDaEstacao, somarDias, type Periodo } from './periodos';

/**
 * A memória das metas (ADR-015, fase 3): o ano civil e os selos. Puro: tudo sai das metas guardadas, sem saldo.
 * Cada meta entra no ano em que cai o meio da sua estação. Assim o verão que começa em 21/12/2026 é de 2027, com
 * Capricórnio e as Luas dele, e cada ano fica com quatro estações e doze signos inteiros.
 */
const meio = (periodo: Pick<Periodo, 'inicio' | 'fim'>): string => somarDias(periodo.inicio, Math.floor(diasEntre(periodo.inicio, periodo.fim) / 2));
const anoDoDia = (dia: string): number => dataDaChave(dia).getFullYear();

/** O ano da meta na retrospectiva. */
export function anoDe(meta: Pick<MetaDoCeu, 'tipo' | 'inicio' | 'fim'>): number {
  if (meta.tipo === 'year') return anoDoDia(meta.inicio);
  return anoDoDia(meio(periodoEm('season', meio(meta))));
}

/** As quatro estações do ano, em ordem: a primeira começa em dezembro do ano anterior. */
export function estacoesDoAno(ano: number): readonly Periodo[] {
  const primeira = periodoEm('season', `${String(ano).padStart(4, '0')}-02-01`);
  const estacoes = [primeira];
  for (let i = 1; i < 4; i += 1) estacoes.push(periodoSeguinte(estacoes[i - 1]));
  return estacoes;
}

/** O selo nasce do "Cumpri" e some ao reabrir: é só visual, nunca paga nada. */
export const temSelo = (meta: Pick<MetaDoCeu, 'fechamento'>): boolean => meta.fechamento?.como === 'cumpri';

export interface EstacaoDoAno {
  readonly periodo: Periodo;
  readonly meta?: MetaDoCeu;
  readonly etapas: readonly { readonly periodo: Periodo; readonly meta?: MetaDoCeu }[];
  /** As intenções da Lua cujo ciclo tem o meio dentro da estação. */
  readonly luas: readonly MetaDoCeu[];
}
export interface Retrospectiva {
  readonly ano: number;
  readonly tema?: MetaDoCeu;
  readonly estacoes: readonly EstacaoDoAno[];
  /** Os selos do ano, na ordem do tempo. */
  readonly selos: readonly MetaDoCeu[];
  readonly total: number;
}

export function retrospectiva(metas: readonly MetaDoCeu[], ano: number): Retrospectiva {
  const doAno = metas.filter(meta => anoDe(meta) === ano);
  const estacoes = estacoesDoAno(ano).map(periodo => ({
    periodo,
    meta: metaDe(doAno, periodo),
    etapas: signosDaEstacao(periodo).map(signo => ({ periodo: signo, meta: metaDe(doAno, signo) })),
    luas: doAno.filter(meta => meta.tipo === 'moon' && periodo.inicio <= meio(meta) && meio(meta) <= periodo.fim).sort((a, b) => a.inicio.localeCompare(b.inicio)),
  }));
  const selos = doAno.filter(temSelo).sort((a, b) => a.fim.localeCompare(b.fim) || a.inicio.localeCompare(b.inicio));
  return { ano, tema: doAno.find(meta => meta.tipo === 'year'), estacoes, selos, total: doAno.length };
}

/** Os anos que têm alguma meta, do mais novo para o mais antigo, sempre com o ano de hoje. */
export function anosComMetas(metas: readonly MetaDoCeu[], hoje: string): number[] {
  return [...new Set([anoDoDia(hoje), ...metas.map(anoDe)])].sort((a, b) => b - a);
}
