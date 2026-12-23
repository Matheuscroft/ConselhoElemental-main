/**
 * O ingrediente de uma receita com o nome que se usa no mercado. As tabelas de alimentos escrevem "Carne, bovina, patinho, sem gordura,
 * cru" ou "Banana prata crua"; na lista isso é "Patinho" e "Banana prata". Também diz o que já está na lista com outro nome. Puro.
 */
import type { Alimento } from '@/lib/alimentacao/alimentos';
import { chaveDoNome } from './corredores';

const semAcento = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Como foi preparado ou medido não muda o que se compra. Vale do segundo termo em diante: "Torrada" sozinha é o produto. */
const PREPAROS = new Set(['cozido', 'cru', 'assado', 'frito', 'grelhado', 'refogado', 'ensopado', 'salteado', 'mexido', 'sauté', 'saute', 'fatiado', 'escorrido', 'picado', 'cortado', 'inteiro', 'preparado', 'caseiro']
  .flatMap(palavra => [palavra, palavra.replace(/o$/, 'a').replace(/^cru$/, 'crua')]).flatMap(palavra => [palavra, `${palavra}s`]));
/** Trechos que as tabelas acrescentam e ninguém escreve numa lista. */
const SOBRAS = /\s*\b(?:(?:com|sem) (?:pele|casca|sementes?|cabeça|ossos?|capa de gordura)|tipo \d|in natura|em salada|na água|de qualquer sabor|não especificad[oa])(?![\p{L}])/giu;
/** Carnes: a tabela escreve o bicho antes do corte. */
const CORTES: ReadonlyArray<readonly [RegExp, (corte: string) => string]> = [
  [/^carne,? bovina,? /i, corte => /^(?:seca|moída)/i.test(corte) ? `carne ${corte}` : /^(?:peito|fígado|língua|coração|costela)$/i.test(corte) ? `${corte} de boi` : corte],
  [/^frango, /i, corte => /^(?:com |à |a |caipira)/i.test(corte) ? `frango ${corte}` : `${corte} de frango`], [/^porco, /i, corte => `${corte} de porco`],
];

/** "Arroz, tipo 1, cozido" é "Arroz"; "Frango, peito, sem pele, cru" é "Peito de frango". */
export function nomeDeMercado(nome: string): string {
  // Depois de "cozido(a)", o IBGE só descreve modos de preparo.
  const limpo = nome.replace(/,[^,]*\([ao]\).*$/, '').replace(/\([^)]*\)/g, ' ').replace(/,? molho (?:vermelho|branco)$/i, '').replace(SOBRAS, ' ')
    .replace(/, (?:com|sem) gordura/i, '').replace(/^(leite,?) de vaca/i, '$1').replace(/^(ovo,?) de galinha/i, '$1').replace(/\s+/g, ' ').trim();
  const semPreparo = limpo.split(/\s*,\s*/).filter(Boolean).map((parte, i) => parte.split(' ').filter((palavra, j) => i + j === 0 || !PREPAROS.has(semAcento(palavra))).join(' ')).filter(Boolean).join(', ');
  const corte = CORTES.find(([de]) => de.test(semPreparo));
  const texto = (corte ? corte[1](semPreparo.replace(corte[0], '')) : semPreparo).replace(/,/g, '').replace(/(?: em)?\s+pó$/i, ' em pó').trim();
  return texto ? texto[0].toLocaleUpperCase('pt-BR') + texto.slice(1) : nome.trim();
}

/** A variedade que não vira outra compra: quem escreveu "banana" já conta com a prata. "Batata" e "batata doce" continuam duas. */
const VARIEDADES: Record<string, string> = {
  arroz: 'branco polido agulhinha', feijao: 'carioca', banana: 'prata nanica caturra', laranja: 'pera', batata: 'inglesa', leite: 'integral', mamao: 'papaia formosa', limao: 'tahiti taiti', maca: 'fuji gala',
  alface: 'crespa lisa americana', acucar: 'refinado cristal', sal: 'refinado', oleo: 'de soja', azeite: 'de oliva', mel: 'de abelha', cebola: 'branca', ovo: 'branco', cenoura: '', tomate: 'italiano',
};
export function chaveDeMercado(nome: string): string {
  const [primeira, ...resto] = chaveDoNome(nomeDeMercado(nome)).split(' '), neutras = (VARIEDADES[primeira] ?? '').split(' ').map(chaveDoNome);
  return [primeira, ...resto.filter(palavra => !neutras.includes(palavra))].join(' ');
}

export interface IngredienteDaCompra {
  chave: string;
  nome: string;
  /** Presente quando o ingrediente é da despensa: o pedido fica ligado a ele. */
  alimentoId?: string;
  /** O nome com que já está na lista. */
  naLista?: string;
}
/** O que a receita pede, uma vez cada. Receita dentro de receita entra pelos ingredientes dela. */
export function ingredientesDaCompra(receita: Alimento, despensa: readonly Alimento[], naLista: readonly string[]): IngredienteDaCompra[] {
  const presentes = new Map(naLista.map(nome => [chaveDeMercado(nome), nome])), saida = new Map<string, IngredienteDaCompra>(), abertas = new Set([receita.id]);
  const juntar = (de: Alimento) => {
    for (const { alimentoId, nome } of de.receita?.ingredientes ?? []) {
      const dela = despensa.find(item => item.id === alimentoId);
      if (dela?.receita) { if (!abertas.has(dela.id)) { abertas.add(dela.id); juntar(dela); } continue; }
      const daDespensa = dela && !dela.arquivado, titulo = daDespensa ? dela.nome : nomeDeMercado(nome), chave = chaveDeMercado(titulo);
      if (!saida.has(chave)) saida.set(chave, { chave, nome: titulo, ...(daDespensa ? { alimentoId } : {}), ...(presentes.has(chave) ? { naLista: presentes.get(chave) } : {}) });
    }
  };
  juntar(receita);
  return [...saida.values()];
}
