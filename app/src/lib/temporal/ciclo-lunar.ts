/**
 * O ciclo da Lua para a tela da Lua: achar o instante de uma fase, as noites de um mês e quanto falta, em português.
 * Puro e só de exibição: nada daqui entra em pontuação.
 */
import { Body, Illumination, KM_PER_AU, MoonPhase, NextMoonQuarter, SearchMoonPhase, SearchMoonQuarter } from 'astronomy-engine';
import { chaveDoDia, diasEntre } from '@/lib/metas-do-ceu/periodos';

export const DIA_MS = 86_400_000, HORA_MS = 3_600_000;
/** De uma Lua Nova à outra, em média. */
export const CICLO_MS = 29.530588 * DIA_MS;
export const QUARTOS = ['Lua Nova', 'Quarto Crescente', 'Lua Cheia', 'Quarto Minguante'] as const;
/** Cheia a menos disto da Terra é a que se chama de superlua. */
const PERTO_KM = 361_000;

/** De -180 a 180: quanto falta de um ângulo a outro pelo lado mais curto. */
export const ladoCurto = (graus: number): number => ((graus + 540) % 360 + 360) % 360 - 180;
/** O ângulo da Lua no ciclo, em graus: 0 na Nova, 90 no Quarto Crescente, 180 na Cheia. */
export const voltaEm = (quando: number): number => MoonPhase(new Date(quando));
/** O dia do ciclo, de 1 a 30. No instante da Lua Nova o ângulo pode vir um triz antes de fechar a volta: ali já é o 1º dia. */
export const diaDoCiclo = (volta: number): number => Math.min(30, Math.floor((volta + .3) % 360 / 360 * CICLO_MS / DIA_MS) + 1);

/** O instante mais perto de `perto` em que a Lua está naquele ângulo do ciclo. */
export function instanteDaVolta(perto: number, graus: number): number {
  let quando = perto;
  for (let i = 0; i < 6; i += 1) {
    const falta = ladoCurto(graus - voltaEm(quando));
    quando += falta / 360 * CICLO_MS;
    if (Math.abs(falta) < .002) break;
  }
  return quando;
}

/** A próxima vez que uma das quatro fases acontece (0 Nova, 1 Quarto Crescente, 2 Cheia, 3 Quarto Minguante). */
export const proximaFase = (de: number, quarto: number): number => SearchMoonPhase(quarto * 90, new Date(de), 40)?.date.getTime() ?? de;

/** A fase principal que vem primeiro. */
export function faseSeguinte(de: number): { quarto: number; quando: number } {
  const evento = SearchMoonQuarter(new Date(de));
  return { quarto: evento.quarter, quando: evento.time.date.getTime() };
}

export const distanciaDaLua = (quando: number): number => Illumination(Body.Moon, new Date(quando)).geo_dist * KM_PER_AU;
/** Se a Lua Cheia mais próxima deste instante acontece com a Lua perto da Terra. */
export const ehSuperlua = (quando: number): boolean => distanciaDaLua(instanteDaVolta(quando, 180)) < PERTO_KM;

export interface Noite {
  /** AAAA-MM-DD, no horário local. */
  readonly chave: string;
  readonly dia: number;
  /** Às 21h do dia, ou no instante exato da fase principal que cai nele. */
  readonly quando: number;
  readonly volta: number;
  readonly acesa: number;
  readonly quarto: number | null;
}

/** As noites de um mês civil, com as fases principais no dia em que acontecem. */
export function noitesDoMes(ano: number, mes: number): readonly Noite[] {
  const fim = new Date(ano, mes + 1, 1).getTime(), exatas = new Map<string, { quarto: number; quando: number }>();
  for (let evento = SearchMoonQuarter(new Date(ano, mes, 1)); evento.time.date.getTime() < fim; evento = NextMoonQuarter(evento)) exatas.set(chaveDoDia(evento.time.date), { quarto: evento.quarter, quando: evento.time.date.getTime() });
  return Array.from({ length: new Date(ano, mes + 1, 0).getDate() }, (_, i) => {
    const chave = chaveDoDia(new Date(ano, mes, i + 1, 12)), exata = exatas.get(chave), quando = exata?.quando ?? new Date(ano, mes, i + 1, 21).getTime();
    return { chave, dia: i + 1, quando, volta: voltaEm(quando), acesa: Illumination(Body.Moon, new Date(quando)).phase_fraction, quarto: exata?.quarto ?? null };
  });
}

/** Quanto falta, do jeito que se fala: "em 47 minutos", "em 5 horas", "amanhã", "em 6 dias". */
export function quantoFalta(de: number, ate: number): string {
  const falta = ate - de, dias = diasEntre(chaveDoDia(new Date(de)), chaveDoDia(new Date(ate)));
  if (falta < 60_000) return 'agora';
  if (falta < HORA_MS) { const minutos = Math.floor(falta / 60_000); return minutos === 1 ? 'em 1 minuto' : `em ${minutos} minutos`; }
  if (dias === 0 || falta < 6 * HORA_MS) { const horas = Math.floor(falta / HORA_MS); return horas === 1 ? 'em 1 hora' : `em ${horas} horas`; }
  return dias === 1 ? 'amanhã' : `em ${dias} dias`;
}

export const horaDe = (quando: number): string => new Date(quando).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
/** "quarta-feira, 23 de dezembro", com o ano quando não é o de agora. */
export const diaDe = (quando: number, agora: number): string => {
  const data = new Date(quando), outro = data.getFullYear() !== new Date(agora).getFullYear();
  return data.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', ...(outro ? { year: 'numeric' } : {}) });
};
/** "24 de dezembro", com o ano quando não é o de agora. */
export const dataDe = (quando: number, agora: number): string => {
  const data = new Date(quando), outro = data.getFullYear() !== new Date(agora).getFullYear();
  return data.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', ...(outro ? { year: 'numeric' } : {}) });
};
/** "hoje", "amanhã", "ontem" ou "sex, 25 dez". */
export const quandoDito = (quando: number, agora: number): string => {
  const dias = diasEntre(chaveDoDia(new Date(agora)), chaveDoDia(new Date(quando)));
  if (Math.abs(dias) <= 1) return ['ontem', 'hoje', 'amanhã'][dias + 1];
  return new Date(quando).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '').replace(/ de /g, ' ');
};
