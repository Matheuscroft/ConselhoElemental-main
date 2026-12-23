/**
 * O que os outros módulos pedem para comprar (ADR-028, fase 2). O item e o estoque dele continuam no módulo; a lista guarda só o
 * pedido, com `origem` apontando para lá, e lê o nome de lá. O Espelho já tinha a marca "na lista" (`naLista`): ela segue sendo a única
 * verdade, e o pedido só é gravado aqui quando a pessoa marca ou ajusta. Puro: sem loja, armazenamento ou rede.
 */
import type { Alimento } from '@/lib/alimentacao/alimentos';
import type { BoticaSettings } from '@/lib/botica/itens';
import { DA_BOTICA } from '@/lib/botica/nome';
import { moraNaBoca } from '@/lib/espelho/catalogo';
import { produtoVisivel } from '@/lib/espelho/prateleira';
import { SEM_INTERRUPTORES, produtosDe, type AjustesDoEspelho, type Desejo as DesejoDeRoupa, type ItemDoEspelho } from '@/lib/espelho/tipos';
import type { Bem, ItemDaMorada } from '@/lib/morada/tipos';
import { corredorDe, idDeSempre } from './regras';
import { ID_DO_MERCADO, itensDaLista, type CorredorId, type DeSempre, type ItemDeLista, type ModuloDeOrigem, type OrigemDoItem, type RegistroDasListas } from './tipos';

export interface FontesDasListas { espelhoItens: readonly ItemDoEspelho[]; botica: BoticaSettings; pantryFoods: readonly Alimento[]; moradaItens: readonly ItemDaMorada[] }
const DE_ONDE: Record<ModuloDeOrigem, string> = { espelho: 'Do Espelho', botica: `D${DA_BOTICA.slice(1)}`, caldeirao: 'Do Caldeirão', morada: 'Da Morada', jardim: 'Do Jardim', boca: 'Da Boca', bestiario: 'Do Bestiário' };
/** O que a Boca pede (ADR-027): a escova da troca, que mora com as manutenções do Espelho. */
export const NOME_DA_ESCOVA = 'Escova de dente';

/** Id fixo por item de origem: dois aparelhos que pedem a mesma coisa chegam a um pedido só. A Morada pede várias peças por bem. */
export const idDoPedido = (origem: OrigemDoItem) => `pedido:${origem.modulo}:${origem.id}`;

/** O nome do item no módulo de origem, se ele ainda está em uso. Na Morada, o nome é o da peça e mora na lista. */
export function nomeNaOrigem(fontes: FontesDasListas, origem: OrigemDoItem): string | undefined {
  if (origem.modulo === 'espelho') return produtosDe(fontes.espelhoItens).find(item => item.id === origem.id && !item.arquivado)?.nome;
  if (origem.modulo === 'botica') return fontes.botica.itens.find(item => item.id === origem.id && !item.arquivado)?.nome;
  if (origem.modulo === 'caldeirao') return fontes.pantryFoods.find(item => item.id === origem.id && !item.arquivado)?.nome;
  if (origem.modulo === 'boca') return fontes.espelhoItens.some(item => item.kind === 'manutencao' && item.id === origem.id && moraNaBoca(item) && !item.arquivado) ? NOME_DA_ESCOVA : undefined;
  return undefined;
}
/** O nome só muda no módulo; na lista, a pessoa ajusta quantidade, corredor e nota. */
export const nomeVemDaOrigem = (fontes: FontesDasListas, item: Pick<ItemDeLista, 'origem'>) => !!item.origem && nomeNaOrigem(fontes, item.origem) !== undefined;

/** O selo: "Do Espelho", ou o bem da Morada para onde a peça vai. */
export function seloDaOrigem(fontes: FontesDasListas, item: Pick<ItemDeLista, 'origem'>): string {
  if (!item.origem) return '';
  const { modulo, id } = item.origem;
  const bem = modulo === 'morada' && id ? fontes.moradaItens.find((outro): outro is Bem => outro.kind === 'bem' && outro.id === id)?.nome : undefined;
  return [DE_ONDE[modulo], bem].filter(Boolean).join(' · ');
}

/** O corredor sugerido. O que o nome não diz, o módulo diz. */
export function corredorDaOrigem(registros: readonly RegistroDasListas[], origem: OrigemDoItem, nome: string): CorredorId {
  if (origem.modulo === 'espelho' || origem.modulo === 'botica' || origem.modulo === 'boca') return 'higiene';
  // O que é dos bichos fica no corredor Pet, mesmo que o nome lembre outro, a não ser que a pessoa já tenha escolhido onde vai.
  if (origem.modulo === 'bestiario') { const id = idDeSempre(ID_DO_MERCADO, nome); return registros.find((item): item is DeSempre => item.kind === 'sempre' && item.id === id)?.corredor ?? 'pet'; }
  const sugerido = corredorDe(registros, ID_DO_MERCADO, nome);
  return sugerido !== 'outros' ? sugerido : origem.modulo === 'caldeirao' ? 'mercearia' : origem.id || origem.modulo === 'jardim' ? 'outros' : 'limpeza';
}

export const interruptoresDe = (itens: readonly ItemDoEspelho[]) => itens.find((item): item is AjustesDoEspelho => item.kind === 'ajustes')?.interruptores ?? SEM_INTERRUPTORES;

/**
 * Os itens de uma lista com os pedidos dos módulos e os nomes de lá. No Espelho vale a marca "na lista": o pedido gravado só traz
 * quantidade, corredor e carrinho, e sem a marca ele não aparece. Item arquivado ou apagado nos outros módulos fica com o último
 * nome: a pessoa ainda pode querer comprar.
 */
export function itensComPedidos(registros: readonly RegistroDasListas[], listaId: string, fontes: FontesDasListas): ItemDeLista[] {
  const gravados = new Map<string, ItemDeLista>(), saida: ItemDeLista[] = [];
  for (const item of itensDaLista(registros, listaId)) {
    if (item.origem?.modulo === 'espelho') { gravados.set(item.id, item); continue; }
    const nome = item.origem && nomeNaOrigem(fontes, item.origem);
    saida.push(nome && nome !== item.nome ? { ...item, nome } : item);
  }
  if (listaId !== ID_DO_MERCADO) return saida;
  const interruptores = interruptoresDe(fontes.espelhoItens);
  for (const produto of produtosDe(fontes.espelhoItens)) {
    if (!produto.naLista || produto.arquivado || !produtoVisivel(produto, interruptores)) continue;
    const origem: OrigemDoItem = { modulo: 'espelho', id: produto.id }, id = idDoPedido(origem), gravado = gravados.get(id);
    saida.push(gravado ? { ...gravado, nome: produto.nome } : { id, kind: 'item', paiId: ID_DO_MERCADO, nome: produto.nome, corredor: 'higiene', origem, cadastro: '' });
  }
  return saida;
}
/** O pedido de um item de origem, se está na lista agora. */
export const pedidoDe = (registros: readonly RegistroDasListas[], fontes: FontesDasListas, origem: OrigemDoItem) =>
  itensComPedidos(registros, ID_DO_MERCADO, fontes).find(item => item.origem?.modulo === origem.modulo && item.origem.id === origem.id);

/** O que volta para "os de sempre": comida e coisa da casa. Remédio, produto do Espelho e escova são pedidos de novo no módulo deles. */
export const entraNosDeSempre = (item: Pick<ItemDeLista, 'origem'>) => item.origem?.modulo !== 'botica' && item.origem?.modulo !== 'espelho' && item.origem?.modulo !== 'boca';

/** As roupas que a pessoa quer: moram no guarda-roupa do Espelho e aparecem em Desejos enquanto o interruptor Roupas estiver ligado. */
export const roupasDesejadas = (itens: readonly ItemDoEspelho[]): DesejoDeRoupa[] =>
  interruptoresDe(itens).roupas ? itens.filter((item): item is DesejoDeRoupa => item.kind === 'desejo') : [];
