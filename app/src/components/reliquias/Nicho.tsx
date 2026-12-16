import type { ItemDaEstante } from '@/lib/ofensiva/reliquias';
import './reliquias.css';

export const imagemDaReliquia = (id: string) => `/reliquias/${id}.webp`;

/** One place of the shelf: an arched niche with the relic, or its shadow while it has not been found. Decorative: the parent names it. */
export function Nicho({ item, tem = item.vezes > 0, chegou = false }: { item: ItemDaEstante; tem?: boolean; chegou?: boolean }) {
  return (
    <span className="rq-nicho" data-element={item.reliquia.elemento} data-tem={tem || undefined} data-chegou={chegou || undefined} aria-hidden="true">
      <img src={imagemDaReliquia(item.reliquia.id)} alt="" width={320} height={320} loading="lazy" decoding="async" draggable={false} />
      {tem && item.vezes > 1 && <b className="rq-vezes">×{item.vezes}</b>}
    </span>
  );
}
