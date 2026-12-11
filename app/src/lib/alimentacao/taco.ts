/**
 * As tabelas públicas que vão no app, como arquivos estáticos lidos só quando a busca abre:
 * TACO (NEPA/Unicamp) em `public/dados/taco.json` e, só com o que ela não tem, IBGE (POF 2008-2009) em `ibge.json`.
 * Cada linha: [número ou código, nome, kcal, carbo, proteína, gordura, fibra, sódio]; `null` = não analisado.
 */
import type { Alimento } from './alimentos';

type Linha = [number | string, string, number, number | null, number | null, number | null, number | null, number | null];

const daTabela = (tabela: 'taco' | 'ibge') => ([numero, nome, kcal, carbo, proteina, gordura, fibra, sodio]: Linha): Alimento => ({
  id: `${tabela}:${numero}`, nome, base: 'g', medidas: [], kcal, carbo, proteina, gordura, fibra, sodio,
  acucares: null, acucaresAdicionados: null, saturadas: null, trans: null,
});
export const daTaco = daTabela('taco');
export const daIbge = daTabela('ibge');
export const nomeDaTabela = (id: string): 'TACO' | 'IBGE' => id.startsWith('ibge:') ? 'IBGE' : 'TACO';

let carregada: Promise<Alimento[]> | null = null;

/** Sem o arquivo, a tabela fica de fora; uma falha de rede pode ser tentada de novo. */
export function carregarTabelas(): Promise<Alimento[]> {
  const ler = (tabela: 'taco' | 'ibge') => fetch(`/dados/${tabela}.json`)
    .then(async resposta => resposta.ok ? ((await resposta.json()) as { alimentos: Linha[] }).alimentos.map(daTabela(tabela)) : []);
  carregada ??= Promise.all([ler('taco'), ler('ibge')])
    .then(listas => listas.flat())
    .catch(() => { carregada = null; return []; });
  return carregada;
}
