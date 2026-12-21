/**
 * Do registro das faxinas à conclusão do ciclo de uma lista (ADR-026). Cada dia tem no máximo uma conclusão por lista, calculada só
 * a partir das faxinas: assim dois aparelhos chegam ao mesmo resultado. Puro.
 */
import type { XpShare } from '../cycles/area-split';
import { dividirFaxina, pontosDaFaxina, type PontosDaFaxina } from './pontos';
import type { ItemDaLista, Lista, RegistroDaMorada, RegistroDeCuidado, RegistroDeFaxina } from './tipos';

export interface ConclusaoDaMorada { listaId: string; faxinaIds: string[]; marcados: number; pagos: number; minutos: number }
export interface DiaDaFaxina { minutos: number; marcados: number; pontos: number; detalhe: PontosDaFaxina; parcelas: XpShare[]; conclusao: ConclusaoDaMorada }

export const faxinasDoDia = (registros: readonly RegistroDaMorada[], listaId: string, dia: string): RegistroDeFaxina[] =>
  registros.filter((item): item is RegistroDeFaxina => item.kind === 'faxina' && item.paiId === listaId && item.dia === dia && item.marcados.length > 0)
    .sort((a, b) => a.id < b.id ? -1 : 1);

/**
 * O dia de uma lista: a régua vale uma vez sobre a soma dos minutos do dia, e cada item paga uma vez no dia, mesmo marcado em duas
 * faxinas. Só contam os itens que a lista ainda tem. `null` sem itens marcados.
 */
export function diaDeLista(registros: readonly RegistroDaMorada[], lista: Pick<Lista, 'id' | 'itens' | 'esforco' | 'subarea'>, dia: string): DiaDaFaxina | null {
  const faxinas = faxinasDoDia(registros, lista.id, dia);
  if (!faxinas.length) return null;
  const existentes = new Set(lista.itens.map(item => item.id));
  const marcados = new Set(faxinas.flatMap(faxina => faxina.marcados).filter(id => existentes.has(id)));
  const minutos = faxinas.reduce((soma, faxina) => soma + Math.max(0, faxina.minutos), 0);
  const detalhe = pontosDaFaxina(marcados.size, minutos, lista.esforco);
  const parcelas = dividirFaxina(detalhe.total, lista.subarea);
  if (!parcelas.length) return null;
  return {
    minutos, marcados: marcados.size, pontos: detalhe.total, detalhe, parcelas,
    conclusao: { listaId: lista.id, faxinaIds: faxinas.map(faxina => faxina.id), marcados: marcados.size, pagos: detalhe.pagos, minutos },
  };
}

/** A última faxina da lista, até `hoje`. */
export const ultimaFaxina = (registros: readonly RegistroDaMorada[], listaId: string, hoje: string): RegistroDeFaxina | undefined =>
  registros.filter((item): item is RegistroDeFaxina => item.kind === 'faxina' && item.paiId === listaId && item.dia <= hoje && item.marcados.length > 0)
    .sort((a, b) => a.dia < b.dia ? 1 : a.dia > b.dia ? -1 : a.id < b.id ? 1 : -1)[0];

/** Os itens da lista na ordem de hoje: o que ficou de fora da última faxina pela metade vem primeiro (ADR-026 §4). */
export function itensNaOrdemDeHoje(lista: Pick<Lista, 'id' | 'itens'>, registros: readonly RegistroDaMorada[], hoje: string): ItemDaLista[] {
  const ultima = ultimaFaxina(registros, lista.id, hoje);
  if (!ultima) return [...lista.itens];
  const feitos = new Set(ultima.marcados), sobraram = lista.itens.filter(item => !feitos.has(item.id));
  return sobraram.length === lista.itens.length || !sobraram.length ? [...lista.itens] : [...sobraram, ...lista.itens.filter(item => feitos.has(item.id))];
}

/** Há quantos dias foi a última faxina da lista; `null` se nunca houve. */
export const diasDesdeAFaxina = (registros: readonly RegistroDaMorada[], listaId: string, hoje: string): number | null => {
  const ultima = ultimaFaxina(registros, listaId, hoje);
  return ultima ? Math.round((Date.UTC(+hoje.slice(0, 4), +hoje.slice(5, 7) - 1, +hoje.slice(8, 10)) - Date.UTC(+ultima.dia.slice(0, 4), +ultima.dia.slice(5, 7) - 1, +ultima.dia.slice(8, 10))) / 86_400_000) : null;
};

export const detalhesDoCuidado = (registros: readonly RegistroDaMorada[], cuidadoId: string): RegistroDeCuidado[] =>
  registros.filter((item): item is RegistroDeCuidado => item.kind === 'historico' && item.paiId === cuidadoId).sort((a, b) => a.dia < b.dia ? 1 : -1);
