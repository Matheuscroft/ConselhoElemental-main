/**
 * Os outros pontos do mapa (ADR-013): Quíron, Lilith média (o apogeu da Lua), Nodos Lunares médios e Parte da
 * Fortuna. Aparecem junto dos astros, mas não entram em aspectos, elementos, trânsitos nem relações. Nodos e Lilith
 * saem das fórmulas de Meeus ("Astronomical Algorithms", cap. 47); Quíron, de uma tabela do JPL Horizons; todos
 * conferidos com o Swiss Ephemeris. Nada daqui toca pontos.
 */
import { MakeTime } from 'astronomy-engine';
import { casaDe, type Angulos } from './casas';
import { QUIRON_INICIO, QUIRON_LONGITUDES, QUIRON_PASSO_DIAS } from './quiron-dados';
import { diferenca, volta } from './zodiaco';

export type PontoExtraId = 'quiron' | 'lilith' | 'nodoNorte' | 'nodoSul' | 'fortuna';
export const NOME_DO_PONTO_EXTRA: Record<PontoExtraId, string> = {
  quiron: 'Quíron', lilith: 'Lilith', nodoNorte: 'Nodo Norte', nodoSul: 'Nodo Sul', fortuna: 'Parte da Fortuna',
};
export interface PontoExtra { id: PontoExtraId; nome: string; longitude: number; casa: number | null; retrogrado: boolean }

const RAD = Math.PI / 180;
/** Inclinação média da órbita da Lua, em graus: o apogeu está nesse plano e é projetado na eclíptica. */
const INCLINACAO_DA_LUA = 5.145396;

/** Séculos julianos de 2000 até o instante, em Tempo Terrestre. */
const seculos = (quando: Date): number => MakeTime(quando).tt / 36525;

export function nodoNorteEm(quando: Date): number {
  const t = seculos(quando);
  return volta(125.0445479 - 1934.1362891 * t + 0.0020754 * t ** 2 + t ** 3 / 467441 - t ** 4 / 60616000);
}

export function lilithEm(quando: Date): number {
  const t = seculos(quando);
  const perigeu = 83.3532465 + 4069.0137287 * t - 0.01032 * t ** 2 - t ** 3 / 80053 + t ** 4 / 18999000;
  const apogeu = volta(perigeu + 180);
  const nodo = nodoNorteEm(quando);
  const argumento = (apogeu - nodo) * RAD;
  return volta(nodo + Math.atan2(Math.sin(argumento) * Math.cos(INCLINACAO_DA_LUA * RAD), Math.cos(argumento)) / RAD);
}

/**
 * Parte da Fortuna: de dia (Sol acima do horizonte, casas 7 a 12) é Ascendente + Lua − Sol; de noite, o inverso.
 * Precisa do Ascendente, então só existe com a hora de nascimento.
 */
export function fortunaDe(sol: number, lua: number, angulos: Angulos): number {
  const deDia = casaDe(sol, angulos.cuspides) >= 7;
  return volta(angulos.ascendente + (deDia ? lua - sol : sol - lua));
}

/** Quíron entre as amostras da tabela, por um polinômio de quatro pontos. Fora de 1900 a 2100, nulo. */
export function quironEm(quando: Date): number | null {
  const posicao = (quando.getTime() - QUIRON_INICIO) / (QUIRON_PASSO_DIAS * 86_400_000);
  const i = Math.floor(posicao);
  if (i < 0 || i + 1 >= QUIRON_LONGITUDES.length) return null;
  const primeiro = Math.min(Math.max(i - 1, 0), QUIRON_LONGITUDES.length - 4);
  const x = posicao - primeiro;
  const base = QUIRON_LONGITUDES[primeiro];
  // Distâncias a partir da primeira amostra, para a passagem por 360° não quebrar a curva.
  const [a, b, c, d] = [0, 1, 2, 3].map(k => diferenca(QUIRON_LONGITUDES[primeiro + k], base));
  const valor = a * ((x - 1) * (x - 2) * (x - 3)) / -6 + b * (x * (x - 2) * (x - 3)) / 2
    + c * (x * (x - 1) * (x - 3)) / -2 + d * (x * (x - 1) * (x - 2)) / 6;
  return volta(base + valor);
}

export function pontosExtrasEm(quando: Date, sol: number, lua: number, angulos: Angulos | null): PontoExtra[] {
  const nodo = nodoNorteEm(quando);
  const quiron = quironEm(quando);
  const depois = quironEm(new Date(quando.getTime() + 43_200_000));
  const antes = quironEm(new Date(quando.getTime() - 43_200_000));
  const longitudes: [PontoExtraId, number][] = [
    ...(quiron === null ? [] : [['quiron', quiron] as [PontoExtraId, number]]),
    ['lilith', lilithEm(quando)], ['nodoNorte', nodo], ['nodoSul', volta(nodo + 180)],
  ];
  if (angulos) longitudes.push(['fortuna', fortunaDe(sol, lua, angulos)]);
  return longitudes.map(([id, longitude]) => ({
    id, nome: NOME_DO_PONTO_EXTRA[id], longitude, casa: angulos ? casaDe(longitude, angulos.cuspides) : null,
    // Só Quíron vai e volta; os Nodos médios andam sempre para trás e não são marcados.
    retrogrado: id === 'quiron' && antes !== null && depois !== null && diferenca(depois, antes) < 0,
  }));
}
