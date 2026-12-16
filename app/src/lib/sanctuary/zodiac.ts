import { useEffect, useState } from 'react';
import { Body, Ecliptic, GeoVector } from 'astronomy-engine';
import { ZODIAC_SIGNS } from '@/constants';

/**
 * The sign behind someone's aura, and the aura's own colour and size.
 *
 * The sign is read from where the Sun actually was, with the same
 * `astronomy-engine` the Astrolábio and the Despertar already use. Fixed date
 * ranges would be a table of approximations: the boundaries move by about a
 * day from year to year, so someone born on the edge would be told the wrong
 * sign. Nothing here feeds a game rule; it decides how a light looks.
 */

export type ZodiacElementId = 'fogo' | 'terra' | 'ar' | 'agua';
export type ZodiacModality = 'cardeal' | 'fixo' | 'mutavel';

export interface ZodiacProfile {
  /** 0 is Áries, which is where the zodiac starts. */
  readonly index: number;
  readonly name: string;
  readonly icon: string;
  readonly element: ZodiacElementId;
  readonly modality: ZodiacModality;
  /** Hex, already the colour the aura burns. */
  readonly colour: string;
}

/**
 * The zodiac's own arithmetic, not a table someone typed out. Counting from
 * Áries the elements repeat every four signs and the modalities every three,
 * so both fall out of the index and can never drift away from it.
 */
const ELEMENTS: readonly ZodiacElementId[] = ['fogo', 'terra', 'ar', 'agua'];
const MODALITIES: readonly ZodiacModality[] = ['cardeal', 'fixo', 'mutavel'];

/**
 * One colour for each of the twelve signs, none of them the colour of an
 * element (see AURA in the palette), so the sign is told apart from the element
 * at a glance. Chosen from the colours astrology sites most often give each sign
 * (Áries red, Gêmeos yellow, Câncer white or silver, Leão gold, Virgem olive,
 * Escorpião deep red, Sagitário violet or indigo, Capricórnio graphite,
 * Aquário cobalt, Peixes sea green), moved a little where two of them landed
 * too close to each other or to an element. Libra is purple (Fábio, 15/12/2026).
 * Order is the zodiac's, starting at Áries.
 */
export const AURA_DOS_SIGNOS: readonly string[] = [
  '#ff3b3b', // Áries: red
  '#ff7eb6', // Touro: rose, Venus
  '#fff27a', // Gêmeos: lemon yellow
  '#d6e2f5', // Câncer: pearl, the Moon's silver-white
  '#ffc400', // Leão: radiant sun gold
  '#8a9a2e', // Virgem: olive
  '#c065f5', // Libra: purple
  '#b3124f', // Escorpião: wine crimson
  '#5b4fe8', // Sagitário: indigo
  '#7c8798', // Capricórnio: graphite
  '#2f7dff', // Aquário: cobalt
  '#22c7a9', // Peixes: sea green
];

export const SIGN_COUNT = ZODIAC_SIGNS.length;
const DEGREES_PER_SIGN = 360 / SIGN_COUNT;

const wrapDegrees = (degrees: number): number => ((degrees % 360) + 360) % 360;

/** Where a sign sits inside its own element's trio: 0, 1 or 2. */
export const triadPosition = (index: number): number => Math.floor(index / ELEMENTS.length);

/** The colour a sign's aura burns. */
export const auraColour = (index: number): string => AURA_DOS_SIGNOS[((index % SIGN_COUNT) + SIGN_COUNT) % SIGN_COUNT];

export function zodiacProfile(index: number): ZodiacProfile {
  const safe = ((index % SIGN_COUNT) + SIGN_COUNT) % SIGN_COUNT;
  const sign = ZODIAC_SIGNS[safe];
  return {
    index: safe,
    name: sign.name,
    icon: sign.icon,
    element: ELEMENTS[safe % ELEMENTS.length],
    modality: MODALITIES[safe % MODALITIES.length],
    colour: auraColour(safe),
  };
}

/** Where the Sun stood, turned into a sign. */
export function signIndexAt(date: Date): number {
  const longitude = Ecliptic(GeoVector(Body.Sun, date, true)).elon;
  return Math.floor(wrapDegrees(longitude) / DEGREES_PER_SIGN);
}

export const zodiacProfileAt = (date: Date): ZodiacProfile => zodiacProfile(signIndexAt(date));

/**
 * How far the aura reaches, by level. Logarithmic, so the first levels are
 * when it visibly grows: that is when someone is deciding whether the app is
 * worth returning to, and a linear curve would give them almost nothing.
 */
export const AURA_MIN_SCALE = 1;
export const AURA_MAX_SCALE = 1.75;
export const AURA_FULL_LEVEL = 50;

export function auraScale(level: number): number {
  const steps = Math.max(0, Math.min(level, AURA_FULL_LEVEL) - 1);
  const growth = Math.log1p(steps) / Math.log1p(AURA_FULL_LEVEL - 1);
  return AURA_MIN_SCALE + (AURA_MAX_SCALE - AURA_MIN_SCALE) * growth;
}

// --- preferência por aparelho -------------------------------------------

const BIRTH_KEY = 'ce:sanctuary:nascimento';
const BIRTH_EVENT = 'ce:sanctuary:nascimento:changed';

/** YYYY-MM-DD, read as local noon so a timezone cannot shift the day. */
export function parseBirthDate(raw: string | null): Date | null {
  if (!raw) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
  if (!match) return null;
  const [, year, month, day] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day), 12);
  if (Number.isNaN(date.getTime())) return null;
  if (date.getMonth() !== Number(month) - 1 || date.getDate() !== Number(day)) return null;
  return date;
}

export function getBirthDatePreference(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(BIRTH_KEY);
    return parseBirthDate(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function setBirthDatePreference(value: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (value && parseBirthDate(value)) window.localStorage.setItem(BIRTH_KEY, value);
    else window.localStorage.removeItem(BIRTH_KEY);
    window.dispatchEvent(new CustomEvent<string | null>(BIRTH_EVENT, { detail: value }));
  } catch {
    /* Storage denied: the aura simply keeps its neutral colour. */
  }
}

/** The account's copies of the birth date, whichever module keeps one. */
interface ContaComNascimento {
  readonly astrologia?: { readonly nascimento?: string };
  readonly repouso?: { readonly nascimento?: string };
  readonly alimentacao?: { readonly nascimento?: string };
}

/** The birth date the account carries, in the same order the Astrolábio reads it; null without a valid one. */
export function nascimentoDaConta(user: ContaComNascimento): string | null {
  const copias = [user.astrologia?.nascimento, user.repouso?.nascimento, user.alimentacao?.nascimento];
  return copias.find((data) => typeof data === 'string' && parseBirthDate(data) !== null) ?? null;
}

/** The profile for a stored birth date, or null while nobody has given one. */
export function getZodiacPreference(): ZodiacProfile | null {
  const date = parseBirthDate(getBirthDatePreference());
  return date ? zodiacProfileAt(date) : null;
}

export const useZodiacPreference = () => {
  const [profile, setProfile] = useState<ZodiacProfile | null>(() => getZodiacPreference());

  useEffect(() => {
    const sync = () => setProfile(getZodiacPreference());
    window.addEventListener('storage', sync);
    window.addEventListener(BIRTH_EVENT, sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener(BIRTH_EVENT, sync);
    };
  }, []);

  const update = (value: string | null) => {
    setBirthDatePreference(value);
    setProfile(getZodiacPreference());
  };

  return { profile, birthDate: getBirthDatePreference(), setBirthDate: update };
};
