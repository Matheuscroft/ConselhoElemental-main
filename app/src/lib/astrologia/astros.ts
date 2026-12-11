/**
 * Posição geocêntrica dos 10 astros na eclíptica da data (zodíaco tropical), com `astronomy-engine`.
 * Calculado no aparelho; nada daqui toca pontos (ADR-013).
 */
import { Body, Ecliptic, GeoVector } from 'astronomy-engine';
import { diferenca, volta } from './zodiaco';

export type AstroId = 'sol' | 'lua' | 'mercurio' | 'venus' | 'marte' | 'jupiter' | 'saturno' | 'urano' | 'netuno' | 'plutao';
export interface Astro { id: AstroId; nome: string; corpo: Body }

export const ASTROS: readonly Astro[] = [
  { id: 'sol', nome: 'Sol', corpo: Body.Sun },
  { id: 'lua', nome: 'Lua', corpo: Body.Moon },
  { id: 'mercurio', nome: 'Mercúrio', corpo: Body.Mercury },
  { id: 'venus', nome: 'Vênus', corpo: Body.Venus },
  { id: 'marte', nome: 'Marte', corpo: Body.Mars },
  { id: 'jupiter', nome: 'Júpiter', corpo: Body.Jupiter },
  { id: 'saturno', nome: 'Saturno', corpo: Body.Saturn },
  { id: 'urano', nome: 'Urano', corpo: Body.Uranus },
  { id: 'netuno', nome: 'Netuno', corpo: Body.Neptune },
  { id: 'plutao', nome: 'Plutão', corpo: Body.Pluto },
];
export const nomeDoAstro = (id: AstroId): string => ASTROS.find(astro => astro.id === id)!.nome;

export const longitudeDe = (corpo: Body, quando: Date): number => volta(Ecliptic(GeoVector(corpo, quando, true)).elon);

const MEIO_DIA_MS = 43_200_000;
/** Graus por dia, medidos num intervalo de um dia em volta do instante. Negativo quer dizer retrógrado. */
export const velocidadeDe = (corpo: Body, quando: Date): number =>
  diferenca(longitudeDe(corpo, new Date(quando.getTime() + MEIO_DIA_MS)), longitudeDe(corpo, new Date(quando.getTime() - MEIO_DIA_MS)));

export interface Posicao { id: AstroId; nome: string; longitude: number; velocidade: number; retrogrado: boolean }

export const posicoesEm = (quando: Date): Posicao[] => ASTROS.map(({ id, nome, corpo }) => {
  const velocidade = velocidadeDe(corpo, quando);
  return { id, nome, longitude: longitudeDe(corpo, quando), velocidade, retrogrado: velocidade < 0 };
});
