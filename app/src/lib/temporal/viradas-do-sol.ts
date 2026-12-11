import { SearchSunLongitude } from 'astronomy-engine';

/**
 * As entradas do Sol nos signos, calculadas, e as estações, que começam em quatro delas (ADR-015). Puro e só de exibição.
 * Uma conta para o app inteiro: as tabelas fixas de antes erravam o dia de boa parte dos signos e discordavam entre si.
 * O dia vale inteiro: o signo (e a estação) começa no dia local em que o Sol entra.
 */
export type Hemisphere = 'north' | 'south';

export interface ViradaDoSol {
  /** 0 é Áries. */
  readonly signo: number;
  /** O instante exato. */
  readonly quando: Date;
}

const CAPRICORNIO = 9;
const DIA_MS = 86_400_000;
const porAno = new Map<number, readonly ViradaDoSol[]>();

/** As 12 entradas do ano civil, de Aquário (janeiro) a Capricórnio (dezembro). Nenhuma cai perto da virada do ano. */
export function viradasDoAno(ano: number): readonly ViradaDoSol[] {
  const guardadas = porAno.get(ano);
  if (guardadas) return guardadas;
  const viradas: ViradaDoSol[] = [];
  // `setUTCFullYear` porque Date.UTC lê 0 a 99 como 1900 a 1999.
  let cursor = new Date(0);
  cursor.setUTCFullYear(ano, 0, 1);
  for (let i = 0; i < 12; i += 1) {
    const signo = (CAPRICORNIO + 1 + i) % 12;
    const achada = SearchSunLongitude(signo * 30, cursor, 40);
    if (!achada) break;
    viradas.push({ signo, quando: achada.date });
    cursor = new Date(achada.date.getTime() + DIA_MS);
  }
  porAno.set(ano, viradas);
  return viradas;
}

const mesmoDiaOuAntes = (a: Date, b: Date) =>
  a.getMonth() < b.getMonth() || (a.getMonth() === b.getMonth() && a.getDate() <= b.getDate());

/** O signo do Sol no dia local (0 é Áries). */
export function signoDoDia(data: Date): number {
  let signo = CAPRICORNIO;
  for (const virada of viradasDoAno(data.getFullYear())) {
    if (!mesmoDiaOuAntes(virada.quando, data)) break;
    signo = virada.signo;
  }
  return signo;
}

/** A entrada do Sol que acontece neste dia local, se houver. */
export const viradaNoDia = (data: Date): ViradaDoSol | null =>
  viradasDoAno(data.getFullYear()).find(({ quando }) => quando.getMonth() === data.getMonth() && quando.getDate() === data.getDate()) ?? null;

export function getHemisphereFromLatitude(latitude?: number | null): Hemisphere {
  if (typeof latitude !== 'number' || Number.isNaN(latitude)) return 'south';
  return latitude >= 0 ? 'north' : 'south';
}

/** A estação que cada signo cardinal abre no Norte; no Sul, a oposta. */
const ESTACOES = [
  { name: 'Primavera', icon: '🌸' }, { name: 'Verão', icon: '☀️' }, { name: 'Outono', icon: '🍂' }, { name: 'Inverno', icon: '❄️' },
] as const;

export function getSeason(
  date: Date = new Date(),
  options?: { hemisphere?: Hemisphere; latitude?: number | null },
): { name: string; icon: string } {
  const hemisphere = options?.hemisphere ?? getHemisphereFromLatitude(options?.latitude);
  const doNorte = Math.floor(signoDoDia(date) / 3);
  return { ...ESTACOES[hemisphere === 'north' ? doNorte : (doNorte + 2) % 4] };
}
