import type { Leitura } from '@/lib/oraculo/leitura';

/** A ligação com o Oráculo (ADR-015, fase 3). Puro e só de leitura. */
/** As leituras feitas na janela, da mais antiga para a mais nova. A carta do dia vira uma linha só, com a conta. */
export function leiturasNaJanela(leituras: readonly Leitura[], inicio: string, fim: string) {
  const dentro = leituras.filter(leitura => inicio <= leitura.dia && leitura.dia <= fim)
    .sort((a, b) => a.dia.localeCompare(b.dia) || a.registradaEm.localeCompare(b.registradaEm));
  return { tiragens: dentro.filter(leitura => !leitura.cartaDoDia), cartasDoDia: dentro.filter(leitura => leitura.cartaDoDia).length };
}
