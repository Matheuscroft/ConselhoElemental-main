/** No Jardim (ADR-031, fase 4): os rituais e preparos do Altar que usam a planta. Sem nenhum, não aparece. */
import { useAppStore } from '@/stores/appStore';

export function PlantaNoAltar({ plantaId }: { plantaId: string }) {
  const nomes = useAppStore(state => state.altarItens).flatMap(item => (item.kind === 'ritual' || item.kind === 'preparo') && !item.guardado && item.plantaIds?.includes(plantaId) ? [item.nome] : []);
  return nomes.length > 0 ? <p className="liceu-nota">No Altar: {nomes.join(', ')}</p> : null;
}
