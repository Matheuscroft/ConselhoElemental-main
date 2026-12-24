import { useSyncExternalStore } from 'react';

/**
 * O lugar de onde a pessoa olha o céu (Matheus, 24/12/2026): uma fonte só para o Sol, a Lua, as estações, as horas planetárias e a luz das
 * cenas. Vem da localização do aparelho, pedida ao entrar, ou da cidade que a pessoa escolheu. Sem nenhuma das duas, vale o Recife.
 * Guarda só a cidade, nunca a posição exata, e só neste aparelho: não vai para a conta, nem para a cópia.
 */
export interface SanctuaryCity {
  readonly id: string;
  readonly name: string;
  /** Estado no Brasil, país fora dele. */
  readonly region: string;
  readonly latitude: number;
  readonly longitude: number;
  /** Metres above sea level, used by the refraction model. */
  readonly elevation: number;
  readonly timeZone: string;
}
/** `padrao`: ainda não se sabe. `localizacao` se atualiza sozinha; `escolha` fica até a pessoa mudar. */
export type OrigemDoLugar = 'padrao' | 'localizacao' | 'escolha';
export interface Lugar { readonly city: SanctuaryCity; readonly origem: OrigemDoLugar }

export const SANCTUARY_CITIES: readonly SanctuaryCity[] = [
  { id: 'recife', name: 'Recife', region: 'Pernambuco', latitude: -8.0476, longitude: -34.877, elevation: 4, timeZone: 'America/Recife' },
  { id: 'olinda', name: 'Olinda', region: 'Pernambuco', latitude: -8.0089, longitude: -34.8553, elevation: 10, timeZone: 'America/Recife' },
];

const LUGAR = 'ce:sanctuary:place', CIDADE_ANTIGA = 'ce:sanctuary:city', LATITUDE = 'ce:user-latitude', MUDOU = 'ce:sanctuary:city:changed';

const fusoValido = (fuso: unknown): fuso is string => {
  if (typeof fuso !== 'string' || !fuso) return false;
  try { new Intl.DateTimeFormat('en-US', { timeZone: fuso }); return true; } catch { return false; }
};
const entre = (valor: unknown, limite: number): valor is number => typeof valor === 'number' && Number.isFinite(valor) && Math.abs(valor) <= limite;

function lerLugar(guardado: string | null, antiga: string | null): Lugar {
  try {
    const { name, region, latitude, longitude, timeZone, origem } = JSON.parse(guardado ?? 'null') ?? {};
    if (typeof name === 'string' && name && entre(latitude, 90) && entre(longitude, 180) && fusoValido(timeZone) && (origem === 'localizacao' || origem === 'escolha')) {
      return { origem, city: { id: `${name}:${latitude}:${longitude}`, name, region: typeof region === 'string' ? region : '', latitude, longitude, elevation: 10, timeZone } };
    }
  } catch { /* o que não se lê vale como nada guardado */ }
  // Até 24/12/2026 só havia Recife e Olinda. A escolha antiga vale enquanto a localização não chega.
  return { origem: 'padrao', city: SANCTUARY_CITIES.find(city => city.id === antiga) ?? SANCTUARY_CITIES[0] };
}

/** O mesmo objeto enquanto nada muda, para as telas não recalcularem o céu à toa. */
let lido: { chave: string; lugar: Lugar } | null = null;
export function lugarDoCeu(): Lugar {
  let guardado: string | null = null, antiga: string | null = null;
  try { guardado = window.localStorage.getItem(LUGAR); antiga = window.localStorage.getItem(CIDADE_ANTIGA); } catch { /* sem armazenamento, vale o padrão */ }
  const chave = `${guardado}|${antiga}`;
  if (lido?.chave !== chave) lido = { chave, lugar: lerLugar(guardado, antiga) };
  return lido.lugar;
}

export function guardarLugar({ name, region, latitude, longitude, timeZone }: Pick<SanctuaryCity, 'name' | 'region' | 'latitude' | 'longitude' | 'timeZone'>, origem: 'localizacao' | 'escolha'): void {
  try {
    window.localStorage.setItem(LUGAR, JSON.stringify({ name, region, latitude, longitude, timeZone, origem }));
    window.localStorage.setItem(LATITUDE, String(latitude));
  } catch { return; }
  window.dispatchEvent(new Event(MUDOU));
}

const PADRAO: Lugar = { origem: 'padrao', city: SANCTUARY_CITIES[0] };
const assinar = (avisar: () => void) => {
  window.addEventListener('storage', avisar);
  window.addEventListener(MUDOU, avisar);
  return () => { window.removeEventListener('storage', avisar); window.removeEventListener(MUDOU, avisar); };
};
export const useSanctuaryCityPreference = (): Lugar => useSyncExternalStore(assinar, lugarDoCeu, () => PADRAO);
