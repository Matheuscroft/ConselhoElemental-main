/**
 * As tabelas públicas que vão no app, como arquivos estáticos lidos só quando a busca abre:
 * TACO (NEPA/Unicamp) em `public/dados/taco.json`, IBGE (POF 2008-2009) em `ibge.json` e, só com o que elas não têm,
 * USDA FoodData Central (SR Legacy, domínio público) em `usda.json`. As medidas caseiras (colher, fatia, unidade…)
 * vêm de `medidas.json`, ligadas pelo id do alimento (`taco:53`, `ibge:8001401`, `usda:173177`).
 * Cada linha: [número ou código, nome, kcal, carbo, proteína, gordura, fibra, sódio]; `null` = não analisado.
 */
import type { Alimento, Medida } from './alimentos';

type Linha = [number | string, string, number, number | null, number | null, number | null, number | null, number | null];
type Tabela = 'taco' | 'ibge' | 'usda';
type Medidas = Record<string, Array<[string, number]>>;

const daTabela = (tabela: Tabela) => ([numero, nome, kcal, carbo, proteina, gordura, fibra, sodio]: Linha, medidas: Medidas = {}): Alimento => {
  const id = `${tabela}:${numero}`;
  return {
    id, nome, base: 'g', medidas: (medidas[id] ?? []).map(([medida, quantidade]): Medida => ({ nome: medida, quantidade })),
    kcal, carbo, proteina, gordura, fibra, sodio, acucares: null, acucaresAdicionados: null, saturadas: null, trans: null,
  };
};
export const daTaco = (linha: Linha) => daTabela('taco')(linha);
export const daIbge = (linha: Linha) => daTabela('ibge')(linha);
export const daUsda = (linha: Linha) => daTabela('usda')(linha);
export const nomeDaTabela = (id: string): 'TACO' | 'IBGE' | 'USDA' => id.startsWith('ibge:') ? 'IBGE' : id.startsWith('usda:') ? 'USDA' : 'TACO';

let carregada: Promise<Alimento[]> | null = null;

/** Sem o arquivo, a tabela fica de fora; sem as medidas, só em gramas; uma falha de rede pode ser tentada de novo. */
export function carregarTabelas(): Promise<Alimento[]> {
  const ler = (tabela: Tabela, medidas: Medidas) => fetch(`/dados/${tabela}.json`)
    .then(async resposta => resposta.ok ? ((await resposta.json()) as { alimentos: Linha[] }).alimentos.map(linha => daTabela(tabela)(linha, medidas)) : []);
  const medidasCaseiras = (): Promise<Medidas> => fetch('/dados/medidas.json')
    .then(async resposta => resposta.ok ? ((await resposta.json()) as { medidas: Medidas }).medidas : {}).catch(() => ({}));
  carregada ??= medidasCaseiras()
    .then(medidas => Promise.all([ler('taco', medidas), ler('ibge', medidas), ler('usda', medidas)]))
    .then(listas => listas.flat())
    .catch(() => { carregada = null; return []; });
  return carregada;
}
