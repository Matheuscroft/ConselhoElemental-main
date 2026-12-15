/**
 * Ascendente, Meio do Céu e casas (ADR-013). Placidus divide em três o arco que cada ponto da eclíptica leva
 * acima e abaixo do horizonte; dentro dos círculos polares há pontos que não nascem nem se põem, então ali
 * valem as casas de signo inteiro, com aviso na tela.
 */
import { e_tilt, MakeTime, SiderealTime } from 'astronomy-engine';
import { diferenca, volta } from './zodiaco';

const RAD = Math.PI / 180;
const sen = (g: number) => Math.sin(g * RAD);
const cos = (g: number) => Math.cos(g * RAD);
const tan = (g: number) => Math.tan(g * RAD);
const atan2 = (y: number, x: number) => volta(Math.atan2(y, x) / RAD);

export type SistemaDeCasas = 'placidus' | 'signo-inteiro';
export interface Angulos {
  ascendente: number;
  meioDoCeu: number;
  /** Onde a eclíptica cruza o primeiro vertical a oeste. Só entra nos percentuais. */
  vertex: number;
  sistema: SistemaDeCasas;
  /** As 12 cúspides em longitude, da casa 1 à 12. */
  cuspides: number[];
}

/** Longitude do ponto da eclíptica que tem a ascensão reta dada. */
const longitudeDaAscensaoReta = (ar: number, e: number): number => atan2(sen(ar), cos(ar) * cos(e));

/**
 * Cúspide intermediária: o ponto cuja distância ao meridiano é `fracao` do seu próprio semiarco.
 * `abaixo` conta a partir do fundo do céu (casas 2 e 3); senão, do Meio do Céu (casas 11 e 12).
 */
function cuspidePlacidus(ramc: number, latitude: number, e: number, fracao: number, abaixo: boolean): number {
  let ar = abaixo ? ramc + 180 - fracao * 90 : ramc + fracao * 90;
  for (let passo = 0; passo < 60; passo += 1) {
    const declinacao = Math.asin(sen(e) * sen(longitudeDaAscensaoReta(ar, e))) / RAD;
    const diferencaAscensional = Math.asin(Math.max(-1, Math.min(1, tan(latitude) * tan(declinacao)))) / RAD;
    const proxima = abaixo
      ? ramc + 180 - fracao * (90 - diferencaAscensional)
      : ramc + fracao * (90 + diferencaAscensional);
    const parou = Math.abs(diferenca(proxima, ar)) < 1e-7;
    ar = proxima;
    if (parou) break;
  }
  return longitudeDaAscensaoReta(ar, e);
}

/** `latitude` e `longitude` em graus, norte e leste positivos. */
export function angulosEm(quando: Date, latitude: number, longitude: number): Angulos {
  const e = e_tilt(MakeTime(quando)).tobl;
  const ramc = volta(SiderealTime(quando) * 15 + longitude);
  const meioDoCeu = longitudeDaAscensaoReta(ramc, e);
  const polar = Math.abs(latitude) >= 90 - e;
  let ascendente = atan2(cos(ramc), -(sen(ramc) * cos(e) + tan(latitude) * sen(e)));
  // Perto dos polos a fórmula pode entregar o ponto do poente: o Ascendente fica sempre a leste do Meio do Céu.
  if (polar && diferenca(ascendente, meioDoCeu) < 0) ascendente = volta(ascendente + 180);

  // O Vértex é a conta do Ascendente feita do lado oposto do céu, com a colatitude.
  let vertex = atan2(-cos(ramc), sen(ramc) * cos(e) - sen(e) / tan(latitude));
  // Perto do equador a fórmula entrega o ponto do nascente: o Vértex fica sempre a oeste do Meio do Céu.
  if (diferenca(vertex, meioDoCeu) > 0) vertex = volta(vertex + 180);

  if (polar) {
    const inicio = Math.floor(ascendente / 30) * 30;
    return { ascendente, meioDoCeu, vertex, sistema: 'signo-inteiro', cuspides: Array.from({ length: 12 }, (_, i) => volta(inicio + i * 30)) };
  }

  const c11 = cuspidePlacidus(ramc, latitude, e, 1 / 3, false);
  const c12 = cuspidePlacidus(ramc, latitude, e, 2 / 3, false);
  const c2 = cuspidePlacidus(ramc, latitude, e, 2 / 3, true);
  const c3 = cuspidePlacidus(ramc, latitude, e, 1 / 3, true);
  const oposto = (g: number) => volta(g + 180);
  return {
    ascendente, meioDoCeu, vertex, sistema: 'placidus',
    cuspides: [ascendente, c2, c3, oposto(meioDoCeu), oposto(c11), oposto(c12), oposto(ascendente), oposto(c2), oposto(c3), meioDoCeu, c11, c12],
  };
}

/** A casa (1 a 12) em que cai uma longitude: de uma cúspide até antes da próxima. */
export function casaDe(longitude: number, cuspides: readonly number[]): number {
  for (let i = 0; i < 12; i += 1) {
    const tamanho = volta(cuspides[(i + 1) % 12] - cuspides[i]);
    if (volta(longitude - cuspides[i]) < tamanho) return i + 1;
  }
  return 12;
}
