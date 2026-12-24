/** A folha com as 32 fases da Lua (8 colunas por 4 linhas, uma a cada 11,25 graus, com o norte para cima). */
export const FOLHA_DAS_FASES = '/temporal/moon/fases-32.webp';

/** O quadro da folha para um ângulo do ciclo, em graus: 0 na Nova, 90 no Quarto Crescente, 180 na Cheia. */
export function quadroDaFase(volta: number): { coluna: number; linha: number } {
  const quadro = ((Math.round(volta / 11.25) % 32) + 32) % 32;
  return { coluna: quadro % 8, linha: Math.floor(quadro / 8) };
}
