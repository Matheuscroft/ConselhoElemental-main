/**
 * A Tabela Brasileira de Composição de Alimentos (TACO, NEPA/Unicamp), como arquivo estático lido só quando a busca abre.
 * Cada linha de `public/dados/taco.json`: [número, nome, kcal, carbo, proteína, gordura, fibra, sódio]; `null` = não analisado.
 */
import type { Alimento } from './alimentos';

type Linha = [number, string, number, number | null, number | null, number | null, number | null, number | null];

export const daTaco = ([numero, nome, kcal, carbo, proteina, gordura, fibra, sodio]: Linha): Alimento => ({
  id: `taco:${numero}`, nome, base: 'g', medidas: [], kcal, carbo, proteina, gordura, fibra, sodio,
  acucares: null, acucaresAdicionados: null, saturadas: null, trans: null,
});

let carregada: Promise<Alimento[]> | null = null;

/** Vazia quando o arquivo não existe; uma falha de rede pode ser tentada de novo. */
export function carregarTaco(): Promise<Alimento[]> {
  carregada ??= fetch('/dados/taco.json')
    .then(async resposta => resposta.ok ? ((await resposta.json()) as { alimentos: Linha[] }).alimentos.map(daTaco) : [])
    .catch(() => { carregada = null; return []; });
  return carregada;
}
