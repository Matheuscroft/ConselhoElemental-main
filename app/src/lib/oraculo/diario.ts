/** Buscas do Oráculo (ADR-014, fase 1): no diário, por carta ou pela pergunta; no baralho, por nome. Sem acento e sem maiúscula. */
import { CARTAS, cartaPorId, type Carta } from './cartas';
import type { Leitura } from './leitura';

const simples = (texto: string): string => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
/** As figuras e os números também respondem pelo algarismo: "3 de copas" acha o Três de Copas. */
const nomesDa = (carta: Carta): string => simples(`${carta.nome} ${carta.tipo === 'menor' && !carta.figura ? carta.nome.replace(/^\S+/, String(carta.numero)) : ''}`);

export const buscarCartas = (termo: string): Carta[] => {
  const busca = simples(termo);
  return busca ? CARTAS.filter(carta => nomesDa(carta).includes(busca)) : [...CARTAS];
};

/** Da mais nova para a mais antiga, pelo dia da leitura e depois pelo instante do registro. */
export const emOrdem = (leituras: readonly Leitura[]): Leitura[] =>
  [...leituras].sort((a, b) => b.dia.localeCompare(a.dia) || b.registradaEm.localeCompare(a.registradaEm));

/** Só procura em carta já virada: uma leitura aberta não conta o que ainda está fechado na mesa. */
export function buscarLeituras(leituras: readonly Leitura[], termo: string): Leitura[] {
  const busca = simples(termo);
  return emOrdem(leituras).filter(leitura => !busca || simples(leitura.pergunta ?? '').includes(busca)
    || leitura.mesa.some(item => { const carta = item.virada ? cartaPorId(item.carta) : undefined; return !!carta && nomesDa(carta).includes(busca); }));
}
