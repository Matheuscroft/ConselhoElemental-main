import type { TipoDeVicio } from '@/lib/enfermaria/tipos';

const TRACOS: Record<TipoDeVicio | 'onda', string> = {
  cigarro: 'M8 38h34v8H8zM34 38v8M46 38v8M52 38v8M46 30c0-6 6-5 6-11M53 30c0-4 4-4 4-9',
  vape: 'M26 26h12v30H26zM29 18h6v8h-6zM29 36h6M32 44v4M34 12c0-4 5-3 5-8',
  bebida: 'M18 10h28l-3 20a11 11 0 0 1-22 0zM32 41v13M22 54h20M20 22h24',
  redes: 'M20 8h24v48H20zM28 50h8M26 18h12M26 25h12M26 32h7M40 33l5 5 5-5M45 38V26',
  apostas: 'M10 26 28 16l18 10v20L28 56 10 46zM10 26l18 10 18-10M28 36v20M19 40h.1M37 40h.1M28 26h.1',
  outro: 'M32 10a22 22 0 1 0 .1 0M32 22v20M22 32h20',
  onda: 'M4 46c8 0 10-6 14-14 5-10 14-16 24-12 7 3 8 11 3 14-4 2-8-1-7-5M18 46c10 0 12-6 20-6s10 6 22 6',
};
/** Um traço por vício, e a onda. Enfeite: o nome vai sempre ao lado. */
export function DesenhoDoVicio({ de, size = 40 }: { de: TipoDeVicio | 'onda'; size?: number }) {
  return <svg viewBox="0 0 64 64" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={size < 30 ? 3.4 : 2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={TRACOS[de]} /></svg>;
}
