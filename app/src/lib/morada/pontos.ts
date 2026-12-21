/**
 * Pontos da Morada (ADR-026; Matheus, 21/12/2026).
 *
 * Faxina (lista de limpeza), a conta B:
 *   pontos = itens marcados × 1 + 5 × régua de tempo dos ciclos (`getTimeMultiplier`) × multiplicador de esforço da lista
 * - Sem cronômetro, só os itens pagam (a parte do tempo é zero).
 * - Uma faxina paga por dia por lista: a régua vale uma vez sobre os minutos do dia e cada item paga no máximo uma vez por dia.
 * - Trava contra lista inflada: com cronômetro, os itens pagam no máximo 1 a cada 2 minutos cronometrados.
 * - Teto por esforço do capítulo 02 §2.4 sobre o total (1 = 10, 2 = 25, 3 = 50, 4 = 100, 5 = 200).
 * - 100% na subárea da lista (Casa & Ambiente › Limpeza por padrão). Prana não muda; a Faísca de Fogo paga como nos outros módulos.
 *
 * Cuidado de bem (ciclo "a cada N dias, da última vez"): base 5 para "eu" e "profissional", como um ciclo comum e as contas do
 * Cofre, sem tempo previsto. Leitura, cadastro de bem e custo não pagam. Ficam em `BASE_DO_CUIDADO`.
 *
 * Fica fora de `calculateTaskScore`, que não muda, como o Ofício, o Liceu e o Ateliê. Puro: só constantes.
 */
import { getTimeMultiplier } from '../../constants';
import { EFFORT_MULTIPLIERS } from '../../constants/effort';
import type { XpShare } from '../cycles/area-split';
import { milesimos } from '../liceu/pontos';
import { AREA_CASA, type Esforco } from './tipos';

export const REGRA_DA_MORADA = 'morada-v1';
export const PONTOS_POR_ITEM = 1;
export const BASE_DO_TEMPO = 5;
export const BASE_DO_CUIDADO = 5;
/** Um item pago a cada tantos minutos cronometrados. */
export const MINUTOS_POR_ITEM = 2;
/** Teto por execução, por esforço (02-Motor §2.4). */
export const TETO_POR_ESFORCO: Record<number, number> = { 1: 10, 2: 25, 3: 50, 4: 100, 5: 200 };

export interface PontosDaFaxina {
  /** Itens marcados no dia (cada um uma vez). */
  marcados: number;
  /** Quantos desses pagam, depois da trava dos 2 minutos. */
  pagos: number;
  minutos: number;
  /** A parte dos itens e a parte do tempo, antes do teto. */
  dosItens: number;
  doTempo: number;
  /** O total, depois do teto. */
  total: number;
  /** O teto mordeu. */
  noTeto: boolean;
}

/** Quantos itens pagam: todos sem cronômetro; com cronômetro, no máximo 1 a cada 2 minutos. */
export const itensPagos = (marcados: number, minutosCronometrados: number): number =>
  minutosCronometrados > 0 ? Math.min(marcados, Math.floor(minutosCronometrados / MINUTOS_POR_ITEM)) : marcados;

export function pontosDaFaxina(marcados: number, minutosCronometrados: number, esforco: Esforco | number): PontosDaFaxina {
  const itens = Number.isInteger(marcados) && marcados > 0 ? marcados : 0;
  const minutos = Number.isFinite(minutosCronometrados) && minutosCronometrados > 0 ? minutosCronometrados : 0;
  const multiplicador = EFFORT_MULTIPLIERS[esforco as Esforco];
  if (!multiplicador) return { marcados: itens, pagos: 0, minutos, dosItens: 0, doTempo: 0, total: 0, noTeto: false };
  const pagos = itensPagos(itens, minutos);
  const dosItens = pagos * PONTOS_POR_ITEM;
  // Cronômetro ligado sem nenhum item pago não rende: a parte do tempo acompanha a faxina feita (a confirmar com Matheus).
  const doTempo = minutos > 0 && pagos > 0 ? BASE_DO_TEMPO * getTimeMultiplier(minutos) * multiplicador : 0;
  const bruto = dosItens + doTempo, teto = TETO_POR_ESFORCO[esforco] ?? Infinity;
  return { marcados: itens, pagos, minutos, dosItens, doTempo: milesimos(doTempo), total: milesimos(Math.min(bruto, teto)), noTeto: bruto > teto };
}

/** 100% na subárea da lista: Terra › Casa & Ambiente. */
export function dividirFaxina(pontos: number, subarea: string): XpShare[] {
  return pontos > 0 ? [{ areaId: AREA_CASA, subareaId: subarea, elementId: 'terra', xp: milesimos(pontos) }] : [];
}
