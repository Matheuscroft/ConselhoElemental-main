import { useId, type ReactNode } from 'react';
import type { TipoDePlano } from '@/lib/enfermaria/tipos';

const DENTE = 'M16 20C16 12 24 11 32 15C40 11 48 12 48 20C48 30 46 36 46 44C46 54 44 70 40 70C36 70 37 54 32 54C27 54 28 70 24 70C20 70 18 54 18 44C18 36 16 30 16 20Z';
const COROA = 'M16 20C16 12 24 11 32 15C40 11 48 12 48 20C48 30 46.5 37 46 43C39 46 25 46 18 43C17.5 37 16 30 16 20Z';
const BRILHO = (x: number, y: number, r: number) => `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`;

/** O dente em corte, com a gengiva e o osso: o que cada plano faz se vê pelo desenho. */
function Corte({ plano, p }: { plano: TipoDePlano | 'saudavel'; p: string }): ReactNode {
  const dente = <path d={DENTE} fill={`url(#${p}-esmalte)`} stroke="#6b5636" strokeWidth="1.2" />;
  const cova = <path d="M18.5 45C18.5 55 20 70.5 24 70.500S27 54.5 32 54.500S36 70.5 40 70.500S45.5 55 45.5 45Z" fill="#3a1a20" />;
  switch (plano) {
    case 'implante': return <>
      <path d="M27 45H37L35.5 68Q32 74 28.5 68Z" fill={`url(#${p}-metal)`} stroke="#39424d" strokeWidth="1" />
      {[50, 55, 60, 65].map(y => <path key={y} d={`M${26 + (y - 50) * .09} ${y}L${38 - (y - 50) * .09} ${y - 2.4}`} stroke="#39424d" strokeWidth="1.5" strokeLinecap="round" />)}
      <path d="M28 38H36V46H28Z" fill="#9aa6b3" stroke="#39424d" strokeWidth="1" />
      <path d={COROA} transform="translate(0 -4)" fill={`url(#${p}-esmalte)`} stroke="#6b5636" strokeWidth="1.2" />
    </>;
    case 'coroa': return <>{dente}<path d={COROA} transform="translate(32 28) scale(1.09) translate(-32 -28.5)" fill={`url(#${p}-ouro)`} stroke="#7a5516" strokeWidth="1.1" /><path d="M21 19Q24 15.5 28 17" fill="none" stroke="#fff6d8" strokeWidth="2" strokeLinecap="round" opacity=".85" /></>;
    case 'canal': return <>{dente}<path d="M25 27Q32 23 39 27Q40 35 39.5 43Q40 58 39.5 65Q37 55 36 47Q32 44 28 47Q27 55 24.5 65Q24 58 24.5 43Q24 35 25 27Z" fill="#c2473f" stroke="#8e2a26" strokeWidth="1" strokeLinejoin="round" /></>;
    case 'extracao': return <>{cova}<g transform="translate(0 -11)">{dente}</g><path d="M55 34V18M50.5 22.500L55 17.500L59.5 22.5" fill="none" stroke="#f0dca8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></>;
    case 'faceta': return <>{dente}<path d="M13 19C13 11 20 9.5 24 11C18.5 15 18.5 22 19 28C19.3 34 20 38 20 42.500C17 42.5 15.8 41 15.6 38C15.2 31 13 26 13 19Z" fill="#8fd6f2" fillOpacity=".92" stroke="#2f83a8" strokeWidth="1.1" /></>;
    case 'clareamento': return <><path d={DENTE} fill="#fdfcf7" stroke="#b9ad92" strokeWidth="1.1" /><path d={BRILHO(49, 15, 8)} fill="#fff3c9" /><path d={BRILHO(14, 30, 5)} fill="#fff3c9" /><path d={BRILHO(27, 24, 5)} fill="#ffe39a" /></>;
    case 'saudavel': return <>{dente}<path d={BRILHO(47, 16, 7)} fill="#fff3c9" /></>;
    case 'outro': return <>{dente}<path d="M41 38V14L57 20L41 26" fill="#37b3a2" stroke="#e9fbf6" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" /></>;
  }
}

/** A figura de um plano. Com `etapas`, um anel com um gomo por etapa, aceso nas prontas. */
export function FiguraDoPlano({ plano, etapas, tamanho = 60 }: { plano: TipoDePlano | 'saudavel'; etapas?: ReadonlyArray<{ pronta: boolean }>; tamanho?: number }) {
  const p = useId().replace(/:/g, ''), total = etapas?.length ?? 0, folga = total > 1 ? Math.min(3, 30 / total) : 0;
  return <svg className="enf-amostra" viewBox="0 0 100 100" width={tamanho} height={tamanho} aria-hidden="true">
    <defs>
      <radialGradient id={`${p}-esmalte`} cx=".36" cy=".2" r=".95"><stop offset="0" stopColor="#fffaec" /><stop offset=".55" stopColor="#ebe0c8" /><stop offset="1" stopColor="#b19d78" /></radialGradient>
      <linearGradient id={`${p}-ouro`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fbe7ae" /><stop offset=".5" stopColor="#d9a93c" /><stop offset="1" stopColor="#94691c" /></linearGradient>
      <linearGradient id={`${p}-metal`}><stop offset="0" stopColor="#7c8997" /><stop offset=".4" stopColor="#edf2f7" /><stop offset="1" stopColor="#66727f" /></linearGradient>
      <linearGradient id={`${p}-osso`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#a4606a" /><stop offset=".22" stopColor="#8a4c57" /><stop offset=".3" stopColor="#6d5548" /><stop offset="1" stopColor="#463830" /></linearGradient>
      <clipPath id={`${p}-roda`}><circle cx="50" cy="50" r="42" /></clipPath>
    </defs>
    <g clipPath={`url(#${p}-roda)`}>
      <circle cx="50" cy="50" r="42" fill="#132244" />
      <path d="M4 58Q18 52 30 57H70Q82 52 96 58V96H4Z" fill={`url(#${p}-osso)`} />
      <g transform="translate(18 12)"><Corte plano={plano} p={p} /></g>
    </g>
    {total ? <g fill="none" strokeWidth="5">{etapas!.map((etapa, i) => <circle key={i} cx="50" cy="50" r="46" pathLength={360} transform="rotate(-90 50 50)"
      stroke={etapa.pronta ? '#e8c873' : 'rgb(200 212 240 / .24)'} strokeDasharray={`${360 / total - folga} 360`} strokeDashoffset={-(i * 360 / total + folga / 2)} />)}</g>
      : <circle cx="50" cy="50" r="43" fill="none" stroke="#d8b765" strokeOpacity=".55" strokeWidth="1.5" />}
  </svg>;
}

/** O espelhinho do dentista, para a parte das idas ainda vazia. */
export function Espelhinho({ tamanho = 60 }: { tamanho?: number }) {
  const p = useId().replace(/:/g, '');
  return <svg className="enf-amostra" viewBox="0 0 100 100" width={tamanho} height={tamanho} aria-hidden="true">
    <defs><linearGradient id={`${p}-aco`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f2f6fa" /><stop offset=".5" stopColor="#8b98a7" /><stop offset="1" stopColor="#d5dde6" /></linearGradient>
      <radialGradient id={`${p}-vidro`} cx=".35" cy=".3" r=".9"><stop offset="0" stopColor="#dff1fb" /><stop offset=".6" stopColor="#7fb2cc" /><stop offset="1" stopColor="#35627d" /></radialGradient></defs>
    <path d="M58 58L88 90" stroke={`url(#${p}-aco)`} strokeWidth="7" strokeLinecap="round" /><path d="M70 71L84 86" stroke="#59636f" strokeWidth="1.5" strokeDasharray="1 3" />
    <circle cx="40" cy="40" r="28" fill={`url(#${p}-vidro)`} stroke={`url(#${p}-aco)`} strokeWidth="5" />
    <path d="M30 34C30 28 35 27.5 40 30C45 27.5 50 28 50 34C50 40 48.5 43 48 48C47.5 53 46 56 44.5 56C42.5 56 43 48 40 48S37.5 56 35.5 56C34 56 32.5 53 32 48C31.5 43 30 40 30 34Z" fill="#fffaec" stroke="#6b5636" strokeWidth="1.2" /><path d="M22 34Q25 24 34 20" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".8" />
  </svg>;
}
