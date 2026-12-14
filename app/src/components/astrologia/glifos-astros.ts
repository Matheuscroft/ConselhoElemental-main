import type { TipoDeAspecto } from '@/lib/astrologia/aspectos';
import type { AstroId } from '@/lib/astrologia/astros';
import type { PontoExtraId } from '@/lib/astrologia/pontos';

/** Símbolos dos 10 astros desenhados na grade 24x24, para não virarem emoji no celular. */
export const GLIFOS_DOS_ASTROS: Record<AstroId, string> = {
  sol: 'M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16Z M12 11a1 1 0 1 0 0 2 1 1 0 1 0 0-2Z',
  lua: 'M9 3.5a8.5 8.5 0 0 1 0 17 11 11 0 0 0 0-17Z',
  mercurio: 'M12 7a4.5 4.5 0 1 0 0 9 4.5 4.5 0 1 0 0-9Z M12 16v6 M9 19h6 M8 3a4 4 0 0 0 8 0',
  venus: 'M12 3a5.5 5.5 0 1 0 0 11 5.5 5.5 0 1 0 0-11Z M12 14v8 M8.5 18h7',
  marte: 'M10 9a6 6 0 1 0 0 12 6 6 0 1 0 0-12Z M14.5 10.5 20 5 M14.5 4.5h6v6',
  jupiter: 'M5 8a4 4 0 0 1 8 0c0 4-4 7-8 9h14 M16 4v17',
  saturno: 'M8 3v13 M5 6h6 M8 12c1.5-2 3-3 4.5-3a3.5 3.5 0 0 1 3.5 3.5c0 3-3 4.5-3 6.5a2 2 0 0 0 3.5 1.5',
  urano: 'M5 3v11 M19 3v11 M5 8.5h14 M12 3v13 M12 16a3 3 0 1 0 0 6 3 3 0 1 0 0-6Z',
  netuno: 'M5 4v3a7 7 0 0 0 14 0V4 M12 3v19 M8 18h8',
  plutao: 'M12 3a3.5 3.5 0 1 0 0 7 3.5 3.5 0 1 0 0-7Z M6 7a6 6 0 0 0 12 0 M12 13v9 M8.5 18h7',
};

export const GLIFOS_DOS_PONTOS: Record<PontoExtraId, string> = {
  quiron: 'M12 14a3.5 3.5 0 1 0 0 7 3.5 3.5 0 1 0 0-7Z M12 3v11 M17 3l-5 5.5 5 5.5',
  lilith: 'M15 3a6 6 0 1 0 0 11 7.5 7.5 0 0 1 0-11Z M11 14v8 M7.5 18h7',
  nodoNorte: 'M8 17c-2-3-3-4.500-3-7a7 7 0 0 1 14 0c0 2.500-1 4-3 7 M7 16.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 1 0 0-5Z M17 16.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 1 0 0-5Z',
  nodoSul: 'M8 7c-2 3-3 4.500-3 7a7 7 0 0 0 14 0c0-2.500-1-4-3-7 M7 2.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 1 0 0-5Z M17 2.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 1 0 0-5Z',
  fortuna: 'M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16Z M6.3 6.3l11.4 11.4 M17.7 6.3 6.3 17.7',
};

/** Os símbolos tradicionais dos aspectos: ☌ ⚹ □ △ ☍. */
export const GLIFOS_DOS_ASPECTOS: Record<TipoDeAspecto, string> = {
  conjuncao: 'M9 10.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 1 0 0-9Z M12.2 11.8 20 4',
  sextil: 'M12 4v16 M5 8l14 8 M19 8 5 16',
  quadratura: 'M5.500 5.500h13v13h-13Z',
  trigono: 'M12 4.500 20.500 19h-17Z',
  oposicao: 'M7 14a3.500 3.500 0 1 0 0 7 3.500 3.500 0 1 0 0-7Z M17 3a3.500 3.500 0 1 0 0 7 3.500 3.500 0 1 0 0-7Z M9.500 15l5-6',
};
