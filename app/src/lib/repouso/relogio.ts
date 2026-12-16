/** A geometria do relógio da noite (24 h, meia-noite no alto) e da lua, e o "vou dormir" guardado só neste aparelho. */
import { LIMITES, type RegistroDeSono } from './noites.ts';

export const MINUTOS_DO_DIA = 24 * 60;

/** O ponto do mostrador para um minuto do dia. */
export function ponto(minuto: number, raio: number, centro: number): { x: number; y: number } {
  const angulo = (minuto / MINUTOS_DO_DIA) * 2 * Math.PI;
  return { x: +(centro + raio * Math.sin(angulo)).toFixed(2), y: +(centro - raio * Math.cos(angulo)).toFixed(2) };
}

/** O caminho inverso: para onde o dedo aponta no mostrador, em passos de `passo` minutos. */
export function minutoNoMostrador(x: number, y: number, centroX: number, centroY: number, passo = 5): number {
  const volta = (Math.atan2(x - centroX, centroY - y) / (2 * Math.PI) + 1) % 1;
  return (Math.round((volta * MINUTOS_DO_DIA) / passo) * passo) % MINUTOS_DO_DIA;
}
export const naVolta = (minuto: number): number => ((minuto % MINUTOS_DO_DIA) + MINUTOS_DO_DIA) % MINUTOS_DO_DIA;

/** O arco, no sentido do relógio, que começa em `inicio` e dura `minutos` (menos de uma volta). */
export function arco(inicio: number, minutos: number, raio: number, centro: number): string {
  const duracao = Math.max(1, Math.min(minutos, MINUTOS_DO_DIA - 1));
  const a = ponto(inicio, raio, centro), b = ponto(inicio + duracao, raio, centro);
  return `M ${a.x} ${a.y} A ${raio} ${raio} 0 ${duracao > MINUTOS_DO_DIA / 2 ? 1 : 0} 1 ${b.x} ${b.y}`;
}

/** A parte acesa da lua crescente: `fracao` de 0 (nova) a 1 (cheia). */
export function lua(fracao: number, raio: number, centro: number): string {
  const f = Math.max(0, Math.min(1, fracao));
  const alto = centro - raio, baixo = centro + raio;
  return `M ${centro} ${alto} A ${raio} ${raio} 0 0 1 ${centro} ${baixo} A ${+(raio * Math.abs(1 - 2 * f)).toFixed(2)} ${raio} 0 0 ${f > 0.5 ? 1 : 0} ${centro} ${alto} Z`;
}

export const minutoDoDia = (data: Date): number => data.getHours() * 60 + data.getMinutes();

export const NOITES_PARA_RITMO = 3;

/** A média de horas do relógio, pela volta: 23h e 1h dão meia-noite, não meio-dia. */
export function mediaDeHorario(minutos: readonly number[]): number {
  let x = 0, y = 0;
  for (const minuto of minutos) { const a = (minuto / MINUTOS_DO_DIA) * 2 * Math.PI; x += Math.cos(a); y += Math.sin(a); }
  return Math.round((Math.atan2(y, x) / (2 * Math.PI)) * MINUTOS_DO_DIA + MINUTOS_DO_DIA) % MINUTOS_DO_DIA;
}
export const relogioEm = (minuto: number): string => `${String(Math.floor(minuto / 60)).padStart(2, '0')}:${String(minuto % 60).padStart(2, '0')}`;

/** Duração média e horários de costume das noites dadas; nulo com poucas noites para dizer algo. */
export function ritmo(noites: readonly RegistroDeSono[]): { media: number; dorme: string; acorda: string } | null {
  if (noites.length < NOITES_PARA_RITMO) return null;
  return {
    media: Math.round(noites.reduce((soma, noite) => soma + noite.minutos, 0) / noites.length),
    dorme: relogioEm(mediaDeHorario(noites.map(noite => minutoDoDia(new Date(noite.inicio))))),
    acorda: relogioEm(mediaDeHorario(noites.map(noite => minutoDoDia(new Date(noite.fim))))),
  };
}

const CHAVE = 'ce:repouso:deitei';

/** A hora em que a pessoa tocou em "Vou dormir"; vence depois da maior noite que o app aceita. */
export function lerDeitada(bruto: string | null, agora: Date = new Date()): Date | null {
  if (!bruto) return null;
  const inicio = new Date(bruto);
  const passou = (agora.getTime() - inicio.getTime()) / 60_000;
  return Number.isFinite(passou) && passou >= 0 && passou <= LIMITES.noiteMinutos ? inicio : null;
}
export const deitada = (agora: Date = new Date()): Date | null => { try { return lerDeitada(localStorage.getItem(CHAVE), agora); } catch { return null; } };
export const deitar = (agora: Date = new Date()): void => { try { localStorage.setItem(CHAVE, agora.toISOString()); } catch { /* sem armazenamento: vale só nesta visita */ } };
export const levantar = (): void => { try { localStorage.removeItem(CHAVE); } catch { /* nada guardado */ } };
