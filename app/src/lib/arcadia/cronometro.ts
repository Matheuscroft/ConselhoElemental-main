/**
 * O cronômetro da Arcádia (ADR-025, fase 2): um por vez, guardado só no aparelho. Serve para preencher a duração; quem registra é
 * a pessoa, ao parar. Nada aqui paga. Guarda a subárea e o id do item da fila, nunca o título. Puro.
 */
import { LIMITES, SUBAREAS_DO_LAZER, type SubareaDoLazer } from './tipos';

export interface Cronometro {
  subarea: SubareaDoLazer;
  filaId?: string;
  /** Milissegundos; a pausa empurra o começo para a frente quando termina. */
  inicio: number;
  pausadoEm?: number;
  /** AAAA-MM-DD do começo: a sessão que passa da meia-noite fica no dia em que começou. */
  dia: string;
}

const instante = (valor: unknown): valor is number => typeof valor === 'number' && Number.isFinite(valor) && valor > 0;
/** Lê o que estava guardado; o que não fizer sentido é como não ter cronômetro. */
export function lerCronometro(texto: string | null): Cronometro | null {
  let bruto: Partial<Cronometro> | null;
  try { bruto = JSON.parse(texto ?? 'null'); } catch { return null; }
  if (!bruto || typeof bruto !== 'object' || !SUBAREAS_DO_LAZER.some(item => item.id === bruto.subarea) || !instante(bruto.inicio) || !/^\d{4}-\d{2}-\d{2}$/.test(String(bruto.dia))) return null;
  return {
    subarea: bruto.subarea!, inicio: bruto.inicio, dia: bruto.dia!,
    ...(typeof bruto.filaId === 'string' ? { filaId: bruto.filaId } : {}), ...(instante(bruto.pausadoEm) ? { pausadoEm: bruto.pausadoEm } : {}),
  };
}

export const segundosDe = (cronometro: Cronometro, agora: number): number => Math.max(0, Math.floor(((cronometro.pausadoEm ?? agora) - cronometro.inicio) / 1000));
/** Os minutos que vão para o registro: de 1 a 24 horas. */
export const minutosDe = (cronometro: Cronometro, agora: number): number => Math.min(LIMITES.minutos, Math.max(1, Math.round(segundosDe(cronometro, agora) / 60)));

export const pausar = (cronometro: Cronometro, agora: number): Cronometro => cronometro.pausadoEm === undefined ? { ...cronometro, pausadoEm: agora } : cronometro;
export function continuar({ pausadoEm, ...cronometro }: Cronometro, agora: number): Cronometro {
  return pausadoEm === undefined ? cronometro : { ...cronometro, inicio: cronometro.inicio + Math.max(0, agora - pausadoEm) };
}
