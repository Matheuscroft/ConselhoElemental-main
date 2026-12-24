/**
 * Busca na lista de cidades de nascimento (ADR-013). A lista vem junto com o app, num pedaço carregado só quando
 * o cadastro abre; a cidade digitada não sai do aparelho. Gerada por `scripts/gerar-cidades.mjs` (GeoNames, CC BY 4.0).
 * A mesma lista serve ao lugar de onde a pessoa olha o céu (`temporal/localizacao`), que é outra preferência.
 */
import type { Cidade } from './nascimento';

export interface ListaDeCidades {
  fusos: string[];
  regioes: string[];
  /** [nome, índice da região, latitude, longitude, índice do fuso], da mais populosa para a menos. */
  cidades: [string, number, number, number, number][];
}

export const carregarCidades = async (): Promise<ListaDeCidades> =>
  (await import('@/data/astrologia/cidades.json')).default as unknown as ListaDeCidades;

const simples = (texto: string): string => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[’'.,()/-]+/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * Primeiro o nome igual, depois o que começa com o texto, depois o que tem uma palavra começando assim; dentro de
 * cada grupo, a ordem da lista (população). A região pode vir junto: "santa maria rs".
 */
export function buscarCidades(lista: ListaDeCidades, busca: string, limite = 8): Cidade[] {
  const termo = simples(busca);
  if (termo.length < 2) return [];
  const grupos: Cidade[][] = [[], [], []];
  for (const [nome, regiao, latitude, longitude, fuso] of lista.cidades) {
    const n = simples(nome);
    const completo = `${n} ${simples(lista.regioes[regiao])}`;
    const grupo = n === termo || completo === termo ? 0 : completo.startsWith(termo) ? 1 : ` ${completo}`.includes(` ${termo}`) ? 2 : -1;
    if (grupo >= 0 && grupos[grupo].length < limite) grupos[grupo].push({ nome, regiao: lista.regioes[regiao], latitude, longitude, fuso: lista.fusos[fuso] });
  }
  return grupos.flat().slice(0, limite);
}
