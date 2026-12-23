/** O voo do cronômetro da Arcádia: quanto mais tempo, mais alto. Só desenho: não há meta, e a altura não conta para nada. Puro. */

/** De 0 (saindo da ilha) a perto de 1 (entre as estrelas). Sobe depressa no começo e nunca chega ao fim. */
export const alturaDoVoo = (segundos: number): number => 1 - Math.exp(-Math.max(0, segundos) / 3600);

export interface FaixaDoVoo { /** A partir de quantos minutos. */ de: number; nome: string }
export const FAIXAS: readonly FaixaDoVoo[] = [
  { de: 0, nome: 'Saindo da ilha' }, { de: 5, nome: 'Entre as nuvens' }, { de: 30, nome: 'Acima das nuvens' }, { de: 60, nome: 'No alto do céu' }, { de: 120, nome: 'Entre as estrelas' },
];
export const faixaDoVoo = (segundos: number): FaixaDoVoo => FAIXAS.filter(faixa => segundos >= faixa.de * 60).at(-1) ?? FAIXAS[0];
