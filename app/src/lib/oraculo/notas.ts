/**
 * Minha anotação sobre cada carta (ADR-014, fase 2): uma por carta, ao lado das leituras em que ela saiu. Com o tempo
 * vira o livro de tarô da própria pessoa. Conteúdo íntimo: fica no Oráculo, fora de notificação, do cartão do Santuário
 * e da IA. Nada aqui pontua.
 */
import { cartaExiste } from './cartas';
import { emOrdem } from './diario';
import { LIMITES, type Leitura } from './leitura';

export interface NotaDaCarta { id: string; carta: string; texto: string; atualizadaEm: string }
export interface Aparicao { leitura: Leitura; posicao: string; invertida: boolean }

/** O id sai da carta: dois aparelhos escrevendo sobre a mesma carta mexem na mesma nota, sem criar duas. */
export const idDaNota = (carta: string): string => `nota-${carta}`;

/** Texto vazio quer dizer apagar: devolve nada. */
export function notaDaCarta(carta: string, texto: string, agora: Date): NotaDaCarta | null {
  if (!cartaExiste(carta)) throw new Error('Carta desconhecida.');
  const limpo = texto.trim();
  if (limpo.length > LIMITES.anotacao) throw new Error(`A anotação vai até ${LIMITES.anotacao} caracteres.`);
  return limpo ? { id: idDaNota(carta), carta, texto: limpo, atualizadaEm: agora.toISOString() } : null;
}

const notaValida = (item: unknown): item is NotaDaCarta => {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
  const nota = item as Record<string, unknown>;
  return cartaExiste(nota.carta) && nota.id === idDaNota(nota.carta) && typeof nota.texto === 'string' && typeof nota.atualizadaEm === 'string';
};
/** Lê o que veio da conta sem confiar: descarta o que não tem a forma de uma nota. */
export const lerNotas = (bruto: unknown): NotaDaCarta[] => Array.isArray(bruto) ? bruto.filter(notaValida) : [];

/** As leituras em que a carta saiu já virada, da mais nova para a mais antiga. Carta ainda fechada na mesa não conta. */
export function aparicoes(leituras: readonly Leitura[], carta: string): Aparicao[] {
  return emOrdem(leituras).flatMap(leitura => leitura.mesa.filter(item => item.virada && item.carta === carta).map(item => ({
    leitura, posicao: leitura.tiragem.posicoes.find(posicao => posicao.id === item.posicao)?.nome ?? '', invertida: item.invertida,
  })));
}
