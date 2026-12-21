/**
 * Faxina por cômodo (ADR-026, fase 2): o ritmo de cada item, o rodízio dos itens longos e a faxina rápida. Nada aqui paga ponto:
 * só diz o que aparece na faxina e em que ordem. A conta B segue em `pontos.ts`. Puro.
 */
import { diasEntre, relogioDaUltimaVez, type RelogioDaUltimaVez } from '../temporal/ultima-vez';
import { MINUTOS_POR_ITEM } from './pontos';
import { itensNaOrdemDeHoje } from './registros';
import type { ItemDaLista, Lista, RegistroDaMorada, RegistroDeFaxina } from './tipos';

/** Um item "longo" tem ritmo de 30 dias ou mais (vidros, atrás da geladeira): são os que o rodízio espalha. */
export const DIAS_DO_ITEM_LONGO = 30;
/** Quantos itens longos atrasados entram numa mesma faxina; os outros ficam para a próxima. */
export const LONGOS_POR_FAXINA = 2;
/** O ritmo que a faxina rápida supõe para um item sem ritmo próprio e numa lista sem "a cada N dias": uma vez por semana. */
export const RITMO_PADRAO_DO_ITEM = 7;
export const MINUTOS_DA_RAPIDA = 15;

/** Os dias em que o item foi marcado, de qualquer faxina da lista, até `hoje`. */
export function diasDoItem(registros: readonly RegistroDaMorada[], listaId: string, itemId: string, hoje: string): string[] {
  const dias = registros
    .filter((registro): registro is RegistroDeFaxina => registro.kind === 'faxina' && registro.paiId === listaId && registro.dia <= hoje && registro.marcados.includes(itemId))
    .map(registro => registro.dia);
  return [...new Set(dias)].sort();
}

/** O ritmo que vale para o item: o dele, o "a cada N dias" da lista ou, na faxina rápida, o padrão de uma semana. */
export const ritmoEfetivo = (lista: Pick<Lista, 'ritmo'>, item: ItemDaLista): number =>
  item.cadaDias ?? (lista.ritmo?.tipo === 'cada' ? lista.ritmo.cadaDias : RITMO_PADRAO_DO_ITEM);

export interface SituacaoDoItem {
  item: ItemDaLista;
  /** O ritmo que vale (próprio, da lista ou o padrão). */
  cadaDias: number;
  /** `true` quando o ritmo é do próprio item. */
  proprio: boolean;
  longo: boolean;
  relogio: RelogioDaUltimaVez;
  /** Venceu ou vence hoje. */
  devido: boolean;
  /** Dias além do vencimento; 0 quando não passou. */
  atraso: number;
}

/** Nunca marcado conta a partir do cadastro da lista: o item recém-criado já pode entrar na primeira faxina. */
export function situacaoDoItem(lista: Pick<Lista, 'id' | 'ritmo' | 'cadastro'>, item: ItemDaLista, registros: readonly RegistroDaMorada[], hoje: string): SituacaoDoItem {
  const cadaDias = ritmoEfetivo(lista, item);
  const relogio = relogioDaUltimaVez(diasDoItem(registros, lista.id, item.id, hoje), cadaDias, hoje, lista.cadastro);
  const devido = relogio.estado === 'atrasado' || relogio.estado === 'hoje';
  return { item, cadaDias, proprio: item.cadaDias !== undefined, longo: item.cadaDias !== undefined && item.cadaDias >= DIAS_DO_ITEM_LONGO, relogio, devido, atraso: relogio.atraso };
}

export type MotivoGuardado = 'em-dia' | 'proxima';
export interface ItemGuardado { item: ItemDaLista; motivo: MotivoGuardado; texto: string }

const maisAtrasadoPrimeiro = (a: SituacaoDoItem, b: SituacaoDoItem) => b.atraso - a.atraso || (a.item.id < b.item.id ? -1 : 1);

/**
 * Os itens de uma faxina de lista. Item sem ritmo próprio aparece sempre. Item com ritmo próprio só aparece se venceu; os longos
 * vencidos entram até `LONGOS_POR_FAXINA` por vez, os mais atrasados primeiro, e os demais esperam a próxima (o rodízio).
 * Quem fica de fora vem em `guardados`, para a tela oferecer "mostrar também".
 */
export function itensDaFaxina(lista: Pick<Lista, 'id' | 'itens' | 'ritmo' | 'cadastro'>, registros: readonly RegistroDaMorada[], hoje: string): { itens: ItemDaLista[]; guardados: ItemGuardado[] } {
  const situacoes = new Map(lista.itens.map(item => [item.id, situacaoDoItem(lista, item, registros, hoje)] as const));
  const longosVencidos = [...situacoes.values()].filter(situacao => situacao.proprio && situacao.longo && situacao.devido).sort(maisAtrasadoPrimeiro);
  const entram = new Set(longosVencidos.slice(0, LONGOS_POR_FAXINA).map(situacao => situacao.item.id));
  const guardados: ItemGuardado[] = [];
  const itens = itensNaOrdemDeHoje(lista, registros, hoje).filter(item => {
    const situacao = situacoes.get(item.id)!;
    if (!situacao.proprio) return true;
    if (!situacao.devido) { guardados.push({ item, motivo: 'em-dia', texto: situacao.relogio.texto }); return false; }
    if (situacao.longo && !entram.has(item.id)) { guardados.push({ item, motivo: 'proxima', texto: 'Fica para a próxima faxina' }); return false; }
    return true;
  });
  return { itens, guardados };
}

export interface ItemDaRapida { listaId: string; itemId: string; titulo: string; listaTitulo: string; comodo?: string; atraso: number }

/**
 * "Tenho 15 minutos": os itens mais atrasados de todas as listas, o que cabe no tempo (um item a cada `MINUTOS_POR_ITEM` minutos,
 * a mesma medida da trava dos pontos). Itens longos seguem o rodízio: até `LONGOS_POR_FAXINA` por lista. Lista arquivada fica de fora.
 */
export function montarRapida(listas: readonly Lista[], registros: readonly RegistroDaMorada[], hoje: string, minutos = MINUTOS_DA_RAPIDA): ItemDaRapida[] {
  const capacidade = Math.max(1, Math.floor(minutos / MINUTOS_POR_ITEM));
  const candidatos: { lista: Lista; situacao: SituacaoDoItem }[] = [];
  for (const lista of listas.filter(item => !item.arquivado)) {
    const devidos = lista.itens.map(item => situacaoDoItem(lista, item, registros, hoje)).filter(situacao => situacao.devido).sort(maisAtrasadoPrimeiro);
    let longos = 0;
    for (const situacao of devidos) {
      if (situacao.proprio && situacao.longo && ++longos > LONGOS_POR_FAXINA) continue;
      candidatos.push({ lista, situacao });
    }
  }
  return candidatos
    .sort((a, b) => b.situacao.atraso - a.situacao.atraso || (a.lista.titulo < b.lista.titulo ? -1 : a.lista.titulo > b.lista.titulo ? 1 : a.situacao.item.id < b.situacao.item.id ? -1 : 1))
    .slice(0, capacidade)
    .map(({ lista, situacao }) => ({ listaId: lista.id, itemId: situacao.item.id, titulo: situacao.item.titulo, listaTitulo: lista.titulo, comodo: lista.comodo, atraso: situacao.atraso }));
}

/**
 * Reparte os minutos do cronômetro entre as listas pela quantidade de itens marcados em cada uma, sem perder nem criar minuto
 * (maior resto). Sem cronômetro (0), ninguém ganha tempo.
 */
export function repartirMinutos(minutos: number, itensPorLista: readonly number[]): number[] {
  const total = itensPorLista.reduce((soma, quantos) => soma + quantos, 0);
  if (!(minutos > 0) || !total) return itensPorLista.map(() => 0);
  const exatos = itensPorLista.map(quantos => (minutos * quantos) / total);
  const base = exatos.map(Math.floor);
  let sobra = Math.round(minutos) - base.reduce((soma, valor) => soma + valor, 0);
  [...exatos.keys()].sort((a, b) => (exatos[b] - base[b]) - (exatos[a] - base[a]) || a - b).forEach(indice => { if (sobra > 0) { base[indice] += 1; sobra -= 1; } });
  return base;
}

/** Quantos dias o item está sem ser marcado (a partir do cadastro, se nunca foi); para a frase da lista. */
export const diasSemMarcar = (lista: Pick<Lista, 'id' | 'cadastro'>, itemId: string, registros: readonly RegistroDaMorada[], hoje: string): number =>
  diasEntre(diasDoItem(registros, lista.id, itemId, hoje).at(-1) ?? lista.cadastro, hoje);
