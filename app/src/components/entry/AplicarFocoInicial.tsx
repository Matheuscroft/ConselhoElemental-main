import { useEffect } from 'react';
import { clearOpeningAreas } from '@/lib/sanctuary/first-run';

/**
 * Versions before 01/12/2026 let the opening choose areas and handed them to the app here. Every area now belongs
 * to everyone (Matheus, 01/12/2026), so a choice left on the device is only removed. Renders nothing.
 */
export function AplicarFocoInicial() {
  useEffect(() => { clearOpeningAreas(); }, []);
  return null;
}

export default AplicarFocoInicial;
