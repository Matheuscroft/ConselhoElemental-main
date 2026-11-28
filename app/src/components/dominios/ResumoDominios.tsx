/**
 * The areas at a glance, as a single short line under the "Nova área" button.
 * Only a count of what already exists, never a score or a target.
 */
export function ResumoDominios({ total, vinculadas }: { total: number; vinculadas: number }) {
  const plural = total !== 1;
  return <p className="dom-legenda">{vinculadas} de {total} {plural ? 'áreas vinculadas' : 'área vinculada'}</p>;
}
