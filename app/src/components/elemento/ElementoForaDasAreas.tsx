import type { LedgerSource, OutsideAreasEntry } from '@/lib/domain/ledger';
import type { ElementId } from '@/constants';

/** How each origin is named for the person (ADR-008, decisão 15). */
const ORIGEM: Record<LedgerSource, string> = {
  spark: 'Faísca da Ação',
  harmony: 'Harmonia do dia',
  milestone: 'Marcos',
  clarity: 'Clareza',
  planning: 'Planejamento',
  resonance: 'Ressonâncias',
  bonus: 'Bônus de jornadas e obras',
  native: 'Treino',
  cycle: 'Ciclos sem área',
  task: 'Encargos sem área',
  step: 'Passos sem área',
  book: 'Leitura sem área',
};
const ORDEM: LedgerSource[] = ['spark', 'harmony', 'milestone', 'clarity', 'planning', 'resonance', 'bonus', 'native', 'cycle', 'task', 'step', 'book'];

/** The points of this element that belong to no area, by origin. Areas + this block = the element's total. */
export function ElementoForaDasAreas({ elemento, entradas }: { elemento: ElementId; entradas: readonly OutsideAreasEntry[] }) {
  const linhas = entradas.filter((entrada) => entrada.element === elemento && entrada.xp !== 0)
    .sort((a, b) => ORDEM.indexOf(a.source) - ORDEM.indexOf(b.source));
  if (linhas.length === 0) return null;
  const total = Math.round(linhas.reduce((soma, linha) => soma + linha.xp, 0) * 1000) / 1000;
  return <section className="elemento-fora ds-moldura" aria-labelledby="ep-fora-title" data-element={elemento}>
    <h2 id="ep-fora-title" className="ds-titulo-ornado">Fora das áreas</h2>
    <p className="ds-nota">Pontos que entram no elemento sem pertencer a uma área. Somados às áreas, fecham o total.</p>
    <ul className="elemento-fora-lista">
      {linhas.map((linha) => <li key={linha.source} className="ds-linha" data-densa><span>{ORIGEM[linha.source]}</span><strong className="ds-linha-valor">{linha.xp.toLocaleString('pt-BR')}</strong></li>)}
      <li className="ds-linha elemento-fora-total" data-densa><span>Total fora das áreas</span><strong className="ds-linha-valor">{total.toLocaleString('pt-BR')}</strong></li>
    </ul>
  </section>;
}

export default ElementoForaDasAreas;
