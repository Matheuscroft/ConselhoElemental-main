/**
 * O Sol e a Lua no horizonte de uma cidade: a que altura estão, quando nascem e quando se põem. Puro e só de exibição:
 * nada daqui entra em pontuação. A cidade é a do Santuário, escolhida pela pessoa.
 */
import { Body, Equator, Horizon, Observer, SearchRiseSet } from 'astronomy-engine';
import type { SanctuaryCity } from './sanctuary-city';

export type Astro = 'sol' | 'lua';
type Lugar = Pick<SanctuaryCity, 'latitude' | 'longitude' | 'elevation'>;
const CORPO = { sol: Body.Sun, lua: Body.Moon } as const;
const observador = ({ latitude, longitude, elevation }: Lugar) => new Observer(latitude, longitude, elevation);

/** Quantos graus acima do horizonte o astro está; negativo é embaixo. */
export function alturaNoCeu(astro: Astro, quando: number, lugar: Lugar): number {
  const data = new Date(quando), onde = observador(lugar), { ra, dec } = Equator(CORPO[astro], data, onde, true, true);
  return Horizon(data, onde, ra, dec, 'normal').altitude;
}

export interface Passagem { /** Em ms. */ readonly nasce: number; readonly poe: number }
/** A passagem pelo céu que contém este instante ou, com o astro embaixo do horizonte, a próxima. Nula onde ele não nasce nem se põe em dois dias. */
export function passagemNoCeu(astro: Astro, quando: number, lugar: Lugar): Passagem | null {
  const onde = observador(lugar), busca = (direcao: 1 | -1, de: number, dias: number) => SearchRiseSet(CORPO[astro], onde, direcao, new Date(de), dias)?.date.getTime() ?? null;
  const poe = busca(-1, quando, 2), nasce = busca(1, quando, 2);
  if (poe === null || nasce === null) return null;
  // Se ele se põe antes de nascer de novo, está no céu agora: o nascer é o de antes.
  if (poe > nasce) return { nasce, poe };
  const antes = busca(1, poe - 60_000, -2);
  return antes === null ? null : { nasce: antes, poe };
}

const naCidade = new Map<string, Intl.DateTimeFormat>();
/** A hora no relógio da cidade: "05:04". */
export function horaNaCidade(quando: number, { timeZone }: Pick<SanctuaryCity, 'timeZone'>): string {
  let formato = naCidade.get(timeZone);
  if (!formato) naCidade.set(timeZone, formato = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone }));
  return formato.format(quando);
}
/** O meio-dia, no relógio da cidade, do dia em que este instante cai. É por ele que se pede o Sol de um dia. */
export function meioDiaNaCidade(quando: number, { timeZone }: Pick<SanctuaryCity, 'timeZone'>): number {
  const partes = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: 'numeric', hourCycle: 'h23', timeZone }).formatToParts(quando), numero = (tipo: string) => Number(partes.find(parte => parte.type === tipo)?.value ?? 0);
  return quando + (12 - numero('hour')) * 3_600_000 - numero('minute') * 60_000;
}
