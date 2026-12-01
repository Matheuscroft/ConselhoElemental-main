/**
 * The areas at a glance, as a single short line under the "Nova área" button.
 * Only a count of what already exists, never a score or a target.
 */
export function ResumoDominios({ total, proprias }: { total: number; proprias: number }) {
  return <p className="dom-legenda">{total} {total === 1 ? 'área' : 'áreas'}{proprias ? `, ${proprias} ${proprias === 1 ? 'criada' : 'criadas'} por você` : ''}</p>;
}
