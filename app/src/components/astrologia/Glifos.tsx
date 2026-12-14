import { GLIFOS_SIGNO, SIGNOS_CEU } from '@/components/elemental/glifos-ceu';
import { GLIFOS_DOS_ASPECTOS, GLIFOS_DOS_ASTROS, GLIFOS_DOS_PONTOS } from './glifos-astros';
import type { AstroId } from '@/lib/astrologia/astros';
import type { CorpoComAspecto, TipoDeAspecto } from '@/lib/astrologia/aspectos';
import type { PontoExtraId } from '@/lib/astrologia/pontos';

/** Glifo solto, na cor do texto. Decorativo: o nome sempre vem escrito ao lado. */
export function Glifo({ d, size = 18 }: { d: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className="astro-glifo"><path d={d} /></svg>;
}

export const GlifoAstro = ({ astro, size }: { astro: AstroId; size?: number }) => <Glifo d={GLIFOS_DOS_ASTROS[astro]} size={size} />;
export const GlifoPonto = ({ ponto, size }: { ponto: PontoExtraId; size?: number }) => <Glifo d={GLIFOS_DOS_PONTOS[ponto]} size={size} />;
export const GlifoCorpo = ({ corpo, size }: { corpo: CorpoComAspecto; size?: number }) =>
  corpo === 'quiron' || corpo === 'lilith' ? <GlifoPonto ponto={corpo} size={size} /> : <GlifoAstro astro={corpo} size={size} />;
/** O símbolo do aspecto, na cor do tipo dele. */
export const GlifoAspecto = ({ tipo, size = 16 }: { tipo: TipoDeAspecto; size?: number }) =>
  <span className="astro-simbolo" data-tipo={tipo}><Glifo d={GLIFOS_DOS_ASPECTOS[tipo]} size={size} /></span>;
export const GlifoSigno = ({ signo, size }: { signo: number; size?: number }) => <Glifo d={GLIFOS_SIGNO[SIGNOS_CEU[signo]].traco} size={size} />;
