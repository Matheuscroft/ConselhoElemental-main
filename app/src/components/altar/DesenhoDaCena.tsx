/** Os desenhos das sete leis e das sete esferas, no traço do Compêndio. Feitos por conta, sem arte de terceiros. */
import type { ReactNode } from 'react';
import type { AstroId } from '@/lib/astrologia/astros';
import { GlifoAstro } from '@/components/astrologia/Glifos';

const onda = (y: number, altura: number, voltas: number) => `M10 ${y}${Array.from({ length: voltas * 2 }, (_, i) => { const passo = 80 / (voltas * 2); return `q${passo / 2} ${i % 2 ? altura : -altura} ${passo} 0`; }).join('')}`;

const LEIS: Readonly<Record<string, ReactNode>> = {
  mentalismo: <><path d="M8 50Q50 12 92 50Q50 88 8 50Z" /><circle cx={50} cy={50} r={17} /><circle cx={50} cy={50} r={9} /><circle className="cheio" cx={50} cy={50} r={3.5} />{[-60, -30, 0, 30, 60].map(giro => <path key={giro} d="M50 22V10" transform={`rotate(${giro} 50 50)`} />)}</>,
  correspondencia: <><path d="M50 8L80 46H20Z" /><path d="M50 92L80 54H20Z" /><path d="M8 50H92" opacity={.5} /><circle cx={50} cy={32} r={6} /><circle className="cheio" cx={50} cy={68} r={6} /></>,
  vibracao: <><path d={onda(24, 12, 2)} /><path d={onda(50, 18, 4)} /><path d={onda(76, 22, 8)} /></>,
  polaridade: <><circle cx={50} cy={50} r={42} opacity={.4} /><path d="M18 50H82" /><circle cx={18} cy={50} r={9} className="vazio com-traco" />{[36, 50, 64].map((x, i) => <circle key={x} className="cheio" cx={x} cy={50} r={3 + i} opacity={.35 + i * .25} />)}<circle className="cheio" cx={82} cy={50} r={9} /></>,
  ritmo: <><path d="M50 10L20 74M50 10L80 74" opacity={.35} /><path d="M20 74Q50 100 80 74" strokeDasharray="2 3" /><g className="cena-pendulo"><path d="M50 10V80" /><circle className="cheio" cx={50} cy={82} r={7} /></g><circle className="cheio" cx={50} cy={10} r={3} /></>,
  'causa-e-efeito': <><circle className="cheio" cx={50} cy={50} r={4} />{[13, 23, 33, 43].map((r, i) => <circle key={r} cx={50} cy={50} r={r} opacity={1 - i * .22} />)}</>,
  genero: <><circle cx={37} cy={50} r={27} /><circle cx={63} cy={50} r={27} /><path className="cheio" d="M50 38Q58 50 50 62Q42 50 50 38Z" /></>,
};

/** Os sete céus vistos de cima, com a Terra no meio: o daqui acende, e a alma está nele. */
const Ceus = ({ indice }: { indice: number }) => <>
  <circle className="cheio" cx={50} cy={50} r={3} />
  {Array.from({ length: 7 }, (_, i) => <circle key={i} cx={50} cy={50} r={9 + i * 5.2} opacity={i === indice ? 1 : i < indice ? .5 : .2} strokeWidth={i === indice ? 1.8 : undefined} />)}
  <circle cx={50} cy={50} r={47} strokeDasharray="1 3" opacity={.6} />
  <circle className="cheio" cx={50} cy={50 - (9 + indice * 5.2)} r={3.2} />
</>;

export const DesenhoDaCena = ({ tipo, id, indice }: { tipo: 'leis' | 'esferas'; id: string; indice: number }) =>
  <svg className="compendio-desenho" viewBox="0 0 100 100" aria-hidden="true">{tipo === 'leis' ? LEIS[id] : <Ceus indice={indice} />}</svg>;

/** O sinal pequeno, no índice: a própria lei, ou o planeta da esfera. */
export const SinalDaCena = ({ tipo, id }: { tipo: 'leis' | 'esferas'; id: string }) =>
  tipo === 'leis' ? <DesenhoDaCena tipo="leis" id={id} indice={0} /> : <GlifoAstro astro={id as AstroId} size={24} />;
