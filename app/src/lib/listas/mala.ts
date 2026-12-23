/**
 * Mala de viagem (ADR-028, fase 3): modelos que a pessoa ajusta e a mala de cada viagem, que é uma cópia. Os modelos prontos moram aqui
 * e só são gravados quando a pessoa mexe neles, com ids fixos: dois aparelhos que ajustam o mesmo chegam ao mesmo. Nada paga. Puro.
 */
import { chaveDoNome } from './corredores';
import { lerItem, type ItemLido } from './regras';
import { itensDaLista, listasDe, type ItemDeLista, type Lista, type RegistroDasListas } from './tipos';

const SEMPRE = ['Documento com foto', 'Carteira', 'Chaves de casa', 'Carregador do celular', 'Escova e pasta de dente', 'Desodorante', 'Remédios de uso', 'Roupa íntima', 'Roupa de dormir'];
export const MALAS_PRONTAS: ReadonlyArray<{ id: string; titulo: string; itens: readonly string[] }> = [
  { id: 'mala:praia', titulo: 'Praia', itens: [...SEMPRE, 'Camisetas', 'Bermudas', 'Roupa de banho', 'Chinelo', 'Toalha de praia', 'Protetor solar', 'Óculos de sol', 'Boné ou chapéu', 'Saco para roupa molhada'] },
  { id: 'mala:trabalho', titulo: 'Trabalho', itens: [...SEMPRE, 'Roupa de trabalho', 'Sapato', 'Meias', 'Computador e carregador', 'Fone de ouvido', 'Crachá', 'Caderno e caneta'] },
  { id: 'mala:fim-de-semana', titulo: 'Fim de semana', itens: [...SEMPRE, '2 camisetas', 'Calça', 'Agasalho', 'Meias', 'Tênis'] },
  { id: 'mala:frio', titulo: 'Frio', itens: [...SEMPRE, 'Casaco', 'Blusas de frio', 'Segunda pele', 'Calças', 'Meias grossas', 'Gorro, luvas e cachecol', 'Bota ou tênis fechado', 'Protetor labial', 'Hidratante'] },
];
export const malaPronta = (id: string) => MALAS_PRONTAS.find(modelo => modelo.id === id);
export const idDoItemPronto = (modeloId: string, nome: string) => `${modeloId}:${chaveDoNome(nome)}`;

export interface ModeloDeMala { id: string; titulo: string; /** Já gravado: feito ou ajustado pela pessoa. */ gravado: boolean }
const malasDe = (registros: readonly RegistroDasListas[]) => listasDe(registros).filter(lista => lista.tipo === 'mala');
/** Os prontos, na ordem deles e com o ajuste da pessoa, e depois os que ela criou. */
export function modelosDeMala(registros: readonly RegistroDasListas[]): ModeloDeMala[] {
  const dela = malasDe(registros).filter(lista => lista.modelo);
  return [
    ...MALAS_PRONTAS.map(pronta => { const ajustada = dela.find(lista => lista.id === pronta.id); return { id: pronta.id, titulo: ajustada?.titulo ?? pronta.titulo, gravado: !!ajustada }; }),
    ...dela.filter(lista => !malaPronta(lista.id)).sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR')).map(({ id, titulo }) => ({ id, titulo, gravado: true })),
  ];
}
/** As malas em andamento, a mais nova primeiro. */
export const viagensDe = (registros: readonly RegistroDasListas[]) => malasDe(registros).filter(lista => !lista.modelo).reverse();

/** O que vai na cópia: os itens gravados do modelo ou, se a pessoa nunca mexeu nele, os prontos. */
export function itensDoModelo(registros: readonly RegistroDasListas[], modeloId: string): ItemLido[] {
  if (malasDe(registros).some(lista => lista.id === modeloId)) return itensDaLista(registros, modeloId).map(({ nome, quantidade, unidade }) => ({ nome, quantidade, unidade }));
  return (malaPronta(modeloId)?.itens ?? []).flatMap(texto => lerItem(texto) ?? []);
}
/** Na volta, só o que a pessoa levou: o que ficou em casa não está no hotel. */
export const itensDaMala = (lista: Pick<Lista, 'volta'>, itens: readonly ItemDeLista[]) => lista.volta ? itens.filter(item => !item.ficou) : [...itens];

export function resumoDaMala(lista: Pick<Lista, 'volta'>, itens: readonly ItemDeLista[]) {
  const vale = itensDaMala(lista, itens), total = vale.length, dentro = vale.filter(item => item.marcado).length, pronta = total > 0 && dentro === total;
  return { total, dentro, pronta, texto: !total ? 'Vazia' : pronta ? (lista.volta ? 'Tudo de volta' : 'Mala pronta') : `${dentro} de ${total} ${lista.volta ? 'de volta na mala' : 'na mala'}` };
}
