/** O que a banca mostra: os caixotes, na ordem dos corredores da pessoa, e o que a lousa diz. Puro. */
import { diaFalado, gruposDaLista, ordemDosCorredores, type DiaDaCompra, type GrupoDaLista } from './regras';
import { retratoDaLista, retratoDoItem, type Retrato } from './retratos';
import { ID_DO_MERCADO, type ItemDeLista, type Lista } from './tipos';

export interface Caixote { id: string; itens: { id: string; retrato: Retrato; naCesta: boolean }[] }
/** Os itens por corredor com os marcados no lugar deles: marcar risca, e nenhuma linha pula debaixo do dedo. */
export function corredoresDaLista(lista: Lista, itens: readonly ItemDeLista[]): GrupoDaLista[] {
  const deVerdade = new Map(itens.map(item => [item.id, item]));
  return gruposDaLista(lista, itens.map(item => ({ ...item, marcado: undefined }))).map(grupo => ({ ...grupo, itens: grupo.itens.map(item => deVerdade.get(item.id)!) }));
}

/** Para quem abre a lista pela primeira vez, sem nada "de sempre" ainda: o básico de cada tipo, cada um com a sua figura. */
export const O_BASICO: Readonly<Record<string, readonly string[]>> = {
  mercado: ['arroz', 'leite', 'ovos', 'pão', 'café', 'banana', 'tomate', 'papel higiênico'],
  remedio: ['curativo', 'algodão', 'protetor solar', 'sabonete'],
  osso: ['ração', 'petisco', 'xampu', 'antipulga'],
  ferramenta: ['tinta', 'cimento', 'parafuso', 'fita crepe'],
};
/** O básico do tipo da lista; vazio quando o nome dela não diz o que é. */
export const basicoDaLista = (lista: Pick<Lista, 'id' | 'titulo'>): readonly string[] => O_BASICO[lista.id === ID_DO_MERCADO ? 'mercado' : retratoDaLista(lista)] ?? [];
/** O exemplo dentro do campo, com coisas daquela lista. */
export function exemploDaLista(lista: Pick<Lista, 'id' | 'titulo'>): string {
  if (lista.id === ID_DO_MERCADO) return 'arroz, 2 leites, pão…';
  const basico = basicoDaLista(lista);
  return basico.length ? `${basico[0]}, ${basico[1]}…` : 'O que comprar';
}
/** O básico que ainda dá para sugerir: some quando a pessoa escreve algo dela. */
export function basicoQueFalta(lista: Pick<Lista, 'id' | 'titulo'>, itens: readonly Pick<ItemDeLista, 'nome'>[]): readonly string[] {
  const basico = basicoDaLista(lista), nomes = new Set(itens.map(item => item.nome));
  return [...nomes].every(nome => basico.includes(nome)) ? basico.filter(nome => !nomes.has(nome)) : [];
}

/** Numa lista sem corredores, quantos itens dividem um caixote e quantos caixotes cabem. */
const POR_CAIXOTE = 4, CAIXOTES = 8;

/** Um caixote por corredor com itens, mesmo que já estejam todos na cesta: ele só some quando a compra termina. */
export function caixotesDaBanca(lista: Lista, itens: readonly ItemDeLista[]): Caixote[] {
  const peca = (item: ItemDeLista) => ({ id: item.id, retrato: retratoDoItem(item), naCesta: !!item.marcado });
  if (lista.porCorredor) return ordemDosCorredores(lista).flatMap(corredor => {
    const deles = itens.filter(item => (item.corredor ?? 'outros') === corredor);
    return deles.length ? [{ id: corredor, itens: deles.map(peca) }] : [];
  });
  const cabem = Math.max(POR_CAIXOTE, Math.ceil(itens.length / CAIXOTES));
  return Array.from({ length: Math.ceil(itens.length / cabem) }, (_, i) => ({ id: `caixote-${i + 1}`, itens: itens.slice(i * cabem, (i + 1) * cabem).map(peca) }));
}

/** A lousa: o nome da lista e o dia da compra aberta, sem cobrança quando ele passou. */
export function lousaDaLista(lista: Pick<Lista, 'titulo'>, compra: DiaDaCompra | null, hoje: string): readonly [string, string] {
  return [lista.titulo, !compra || compra.feito ? 'Que dia?' : compra.dia ? diaFalado(compra.dia, hoje) : 'Sem dia'];
}
