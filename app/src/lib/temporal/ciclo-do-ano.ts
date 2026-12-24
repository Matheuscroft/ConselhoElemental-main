/**
 * O ano do Sol, para a tela das Estações: em que ponto da volta ele está, quando chega a um ponto e quanto dura o dia. Puro e só de exibição.
 * O ângulo é a longitude do Sol: 0° é a entrada em Áries (o equinócio de março) e cada signo tem 30°.
 */
import { SunPosition } from 'astronomy-engine';
import type { Hemisphere } from './viradas-do-sol';
import { DIA_MS, ladoCurto } from './ciclo-lunar';

export const ANO_MS = 365.2422 * DIA_MS;
const RAD = Math.PI / 180;

export const longitudeDoSol = (ms: number): number => SunPosition(new Date(ms)).elon;

/** O instante em que o Sol passa por `graus`, o mais perto de `perto`. */
export function instanteDoSol(perto: number, graus: number): number {
  let quando = perto;
  for (let i = 0; i < 5; i += 1) quando += ladoCurto(graus - longitudeDoSol(quando)) / 360 * ANO_MS;
  return quando;
}

/** De 0 a 4: 0 é o começo da primavera; 1, do verão; 2, do outono; 3, do inverno. A parte quebrada diz quanto da estação já passou. */
export const estacaoEm = (longitude: number, hemisferio: Hemisphere): number => (((longitude + (hemisferio === 'south' ? 180 : 0)) % 360 + 360) % 360) / 90;
/** A longitude do Sol num ponto do ano: o contrário de `estacaoEm`. */
export const longitudeDa = (estacao: number, hemisferio: Hemisphere): number => ((estacao * 90 + (hemisferio === 'south' ? 180 : 0)) % 360 + 360) % 360;

/** A latitude em que o Sol passa a pino ao meio-dia: de 23,4° ao norte a 23,4° ao sul. */
export const solAPino = (ms: number): number => Math.asin(Math.sin(23.4393 * RAD) * Math.sin(longitudeDoSol(ms) * RAD)) / RAD;

/** "12h34". */
export const horasEmTexto = (horas: number): string => { const minutos = Math.round(horas * 60); return `${Math.floor(minutos / 60)}h${String(minutos % 60).padStart(2, '0')}`; };
