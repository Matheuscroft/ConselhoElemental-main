/**
 * Pontos do Espelho (ADR-024; Matheus, 20/12/2026). Nenhuma fórmula nova: só regras que já existem.
 * - **Manutenção** (corte, barba, lâmina, unha): ciclo "a cada N dias, da última vez", base 5, sem tempo previsto, como um ciclo
 *   comum e os cuidados da Morada. Fica de fora da Harmonia (regra do ADR-009).
 * - **Rotina** (pele, banho, cabelo, barba): ciclo com passos, pela régua dos Ciclos com o tempo previsto da rotina.
 * - Sem Prana. Faísca de Fogo, marcos e equilíbrio como em qualquer ciclo.
 * - Produto, peça, look, foto, "usei hoje" e compra não pagam (fases seguintes).
 * Quem muda isto é Matheus.
 */
export const BASE_DA_MANUTENCAO = 5;
