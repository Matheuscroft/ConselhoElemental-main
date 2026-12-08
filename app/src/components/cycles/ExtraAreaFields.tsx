import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AREA_PERCENTS } from '@/lib/cycles/area-split';
import type { Area } from '@/types';

export interface AreaExtra { areaId: string; subareaId: string }
export const SEM_AREAS_EXTRAS: readonly [AreaExtra, AreaExtra] = [{ areaId: 'none', subareaId: 'none' }, { areaId: 'none', subareaId: 'none' }];

const NOMES = ['secundária', 'terciária'] as const;

/**
 * Áreas secundária e terciária do ciclo, cada uma com subárea, e a divisão do total que elas dão.
 * A terciária só aparece depois de escolhida a secundária; uma área não se repete.
 */
export function ExtraAreaFields({ areas, principal, extras, subareasDe, onChange }: {
  areas: readonly Area[];
  principal: string;
  extras: readonly [AreaExtra, AreaExtra];
  subareasDe: (areaId: string) => readonly Area[];
  onChange: (extras: [AreaExtra, AreaExtra]) => void;
}) {
  const visiveis = extras[0].areaId === 'none' && extras[1].areaId === 'none' ? 1 : 2;
  const escolhidas = [principal, ...extras.map((extra) => extra.areaId).filter((id) => id !== 'none')];
  const quantas = new Set(escolhidas).size;
  const trocar = (indice: number, extra: AreaExtra) => onChange([indice === 0 ? extra : extras[0], indice === 1 ? extra : extras[1]]);

  return (
    <div className="space-y-3">
      {extras.slice(0, visiveis).map((extra, indice) => {
        const area = areas.find((item) => item.id === extra.areaId);
        return (
          <div key={NOMES[indice]} className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm text-white/70 mb-2 block">Área {NOMES[indice]}</label>
              <Select value={extra.areaId} onValueChange={(areaId) => trocar(indice, { areaId, subareaId: 'none' })}>
                <SelectTrigger aria-label={`Área ${NOMES[indice]}`} className="w-full min-w-0 bg-white/5 border-white/10" style={area ? { borderColor: `${area.color}80` } : undefined}>
                  <SelectValue placeholder="Nenhuma" />
                </SelectTrigger>
                <SelectContent className="bg-mystic-purple border-white/10">
                  <SelectItem value="none">Nenhuma</SelectItem>
                  {areas.filter((item) => item.id === extra.areaId || !escolhidas.includes(item.id)).map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      <span className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                        <span style={{ color: item.color }}>{item.name}</span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm text-white/70 mb-2 block">Subárea {NOMES[indice]}</label>
              <Select value={extra.subareaId} onValueChange={(subareaId) => trocar(indice, { ...extra, subareaId })} disabled={!area}>
                <SelectTrigger aria-label={`Subárea ${NOMES[indice]}`} className="w-full min-w-0 bg-white/5 border-white/10" style={area ? { borderColor: `${area.color}60` } : undefined}>
                  <SelectValue placeholder="Nenhuma" />
                </SelectTrigger>
                <SelectContent className="bg-mystic-purple border-white/10">
                  <SelectItem value="none">Nenhuma</SelectItem>
                  {(area ? subareasDe(area.id) : []).map((subarea) => (
                    <SelectItem key={subarea.id} value={subarea.id}>{subarea.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        );
      })}
      {quantas > 1 && <p className="text-xs text-white/50">Os pontos se dividem em {AREA_PERCENTS[Math.min(quantas, 3) - 1].join(' / ')}%. O total não muda.</p>}
    </div>
  );
}
