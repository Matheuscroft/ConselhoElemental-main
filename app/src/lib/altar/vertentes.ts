/**
 * Tradições com vertentes (Matheus, 24/12/2026): na lista aparece só a de origem, e as vertentes moram dentro dela. Cada uma continua com o
 * seu id, a sua ficha e a chance de ser escolhida sozinha. Leve de propósito: a aba Caminhos importa daqui. Puro.
 */
export interface Vertente { id: string; epoca: string }
export const VERTENTES: Readonly<Record<string, readonly Vertente[]>> = {
  hermetismo: [
    { id: 'corpus-hermeticum', epoca: 'Séculos II e III' }, { id: 'tabua-de-esmeralda', epoca: 'Séculos VIII a X' },
    { id: 'caibalion', epoca: '1908' }, { id: 'franz-bardon', epoca: 'Século XX' },
  ],
};
const PAIS = new Map(Object.entries(VERTENTES).flatMap(([pai, filhas]) => filhas.map(({ id }) => [id, pai] as const)));
/** A tradição de que esta é vertente. */
export const paiDaVertente = (id: string) => PAIS.get(id);
/** Para listas sem busca: tira as vertentes, que aparecem dentro da tradição de origem. */
export const semVertentes = <T extends { id: string }>(itens: readonly T[]) => itens.filter(item => !PAIS.has(item.id));
